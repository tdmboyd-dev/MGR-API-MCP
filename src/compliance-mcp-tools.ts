/**
 * Apex (MGR Elite Hub) -> MGR API/MCP -> MGR Compliance Buddy, never direct.
 *
 * Register requirements R-B1/R-B2/R-B3:
 * - Conditional tool family, tenant (= office) and scope bound exactly like
 *   the Legacy/Creation/Forge/Code Monster families: identity comes from the
 *   verified access token, never from tool arguments.
 * - Every outbound payload passes the repo privacy firewall before it moves.
 *   The payload is TAX-class return information; this family has no external
 *   model hop — the only destination is the configured first-party Buddy
 *   service — and detected identifiers are handled under the repo's standing
 *   firewall policy (redact PII/FINANCIAL, deny SECRET).
 * - compliance_generate_note is a WRITE: it fails closed until a trusted
 *   server-side approval resolver is connected (deployment config, never
 *   tool arguments), and every call leaves a receipt.
 */
import { randomUUID } from "node:crypto";
import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { authorizeTool, type AuthContext } from "./authz.js";
import { applyPrivacyPolicy, type DataClass } from "./privacy-firewall.js";
import { actionDigest } from "./security.js";
import {
  ComplianceBuddyError, type ComplianceBuddyClient, type ComplianceReturnPayload,
} from "./compliance-client.js";
import type { ComplianceReceipt, ComplianceReceiptSink } from "./compliance-receipts.js";

export interface ComplianceApproval {
  state: "approved";
  actionDigest: string;
  expiresAt: number;
}

/** A trusted approval authority, NOT arbitrary approval data from tool arguments. */
export interface ComplianceApprovalResolver {
  resolve(input: {
    approvalId: string;
    tenantId: string;
    actorId: string;
    method: "note.generate";
    actionDigest: string;
  }): Promise<null | (ComplianceApproval & {
    actorId: string;
    tenantId: string;
    approvalId: string;
  })>;
}

export interface ComplianceMcpOptions {
  auth: AuthContext;
  resourceAudience: string;
  allowedTenantId: string;
  compliance: Pick<ComplianceBuddyClient, "analyze" | "generateNote" | "getReturnRecord">;
  approvalResolver?: ComplianceApprovalResolver;
  receiptSink?: ComplianceReceiptSink;
}

/** Tool-argument shape; tenantId is deliberately absent — it comes from auth. */
export interface ComplianceToolInput {
  returnId: string;
  taxpayer: { name: string; filingStatus?: string };
  facts: Record<string, unknown>;
  interviewRecord?: Record<string, unknown>;
  requestedChecks?: string[];
  preparer?: { name: string; ptin?: string };
}

const BRIDGE_PRIVACY_POLICY: { externalProviderAllowed: boolean; redact: DataClass[]; deny: DataClass[] } = {
  externalProviderAllowed: true,
  redact: ["PII", "FINANCIAL"],
  deny: ["SECRET"],
};

type Screened =
  | { ok: true; payload: ComplianceReturnPayload; decision: string; findingTypes: string[] }
  | { ok: false; reason: string; findingTypes: string[] };

/** Run one payload through the repo privacy firewall before anything moves. */
export function screenCompliancePayload(payload: ComplianceReturnPayload): Screened {
  const result = applyPrivacyPolicy(JSON.stringify(payload), BRIDGE_PRIVACY_POLICY);
  const findingTypes = [...new Set(result.findings.map((f) => f.type))];
  if (result.decision === "DENY") {
    return { ok: false, reason: result.reason ?? "privacy firewall denied this payload", findingTypes };
  }
  if (result.decision === "REDACT") {
    try {
      return { ok: true, payload: JSON.parse(result.text) as ComplianceReturnPayload,
        decision: result.decision, findingTypes };
    } catch {
      return { ok: false, reason: "privacy redaction produced an invalid payload; refusing dispatch", findingTypes };
    }
  }
  return { ok: true, payload, decision: result.decision, findingTypes };
}

function gate(options: ComplianceMcpOptions, scope: "tools:read" | "tools:execute"): string | null {
  try { authorizeTool(options.auth, options.resourceAudience, [scope]); }
  catch (error) { return error instanceof Error ? error.message : "unauthorized"; }
  if (!options.allowedTenantId || options.allowedTenantId !== options.auth.tenantId) {
    return "Compliance Buddy tenant mismatch";
  }
  return null;
}

function buildPayload(options: ComplianceMcpOptions, input: ComplianceToolInput): ComplianceReturnPayload {
  const payload: ComplianceReturnPayload = {
    tenantId: options.auth.tenantId,
    returnId: input.returnId,
    taxpayer: input.taxpayer,
    facts: input.facts,
  };
  if (input.interviewRecord !== undefined) payload.interviewRecord = input.interviewRecord;
  if (input.requestedChecks !== undefined) payload.requestedChecks = input.requestedChecks;
  if (input.preparer !== undefined) payload.preparer = input.preparer;
  return payload;
}

function upstreamFailure(error: unknown): Record<string, unknown> {
  if (error instanceof ComplianceBuddyError) {
    return { accepted: false, state: error.state, status: error.status, reason: error.message };
  }
  return { accepted: false, state: "SOURCE_UNAVAILABLE", status: 0,
    reason: error instanceof Error ? error.message : "Compliance Buddy request failed" };
}

export async function callComplianceAnalyzeReturn(
  options: ComplianceMcpOptions,
  input: ComplianceToolInput,
): Promise<Record<string, unknown>> {
  const denied = gate(options, "tools:execute");
  if (denied) return { accepted: false, state: "DENY", reason: denied };
  const screened = screenCompliancePayload(buildPayload(options, input));
  if (!screened.ok) {
    return { accepted: false, state: "DENY", reason: screened.reason,
      privacy: { decision: "DENY", findingTypes: screened.findingTypes } };
  }
  try {
    const result = await options.compliance.analyze(screened.payload);
    return { accepted: true, state: "COMPLIANCE_RESPONSE",
      privacy: { decision: screened.decision, findingTypes: screened.findingTypes }, result };
  } catch (error) { return upstreamFailure(error); }
}

export async function callComplianceGetReturnRecord(
  options: ComplianceMcpOptions,
  returnId: string,
): Promise<Record<string, unknown>> {
  const denied = gate(options, "tools:read");
  if (denied) return { accepted: false, state: "DENY", reason: denied };
  const screened = screenCompliancePayload({
    tenantId: options.auth.tenantId, returnId, taxpayer: { name: "" }, facts: {},
  });
  if (!screened.ok) {
    return { accepted: false, state: "DENY", reason: screened.reason,
      privacy: { decision: "DENY", findingTypes: screened.findingTypes } };
  }
  try {
    const result = await options.compliance.getReturnRecord(returnId, options.auth.tenantId);
    return { accepted: true, state: "COMPLIANCE_RESPONSE",
      privacy: { decision: screened.decision, findingTypes: screened.findingTypes }, result };
  } catch (error) { return upstreamFailure(error); }
}

export async function callComplianceGenerateNote(
  options: ComplianceMcpOptions,
  input: ComplianceToolInput,
  approvalId?: string,
): Promise<Record<string, unknown>> {
  // R-B3: every call leaves a receipt. Without a receipt sink the write
  // cannot be receipted, so it refuses before anything else happens.
  if (!options.receiptSink) {
    return { accepted: false, state: "RECEIPT_UNAVAILABLE",
      reason: "No compliance receipt sink is connected; note generation refuses without a receipt" };
  }
  const sink = options.receiptSink;
  const finish = async (result: Record<string, unknown>): Promise<Record<string, unknown>> => {
    const receipt: ComplianceReceipt = {
      receiptId: randomUUID(),
      tool: "compliance_generate_note",
      actorId: options.auth.actorId,
      tenantId: options.auth.tenantId,
      returnId: input.returnId,
      timestamp: new Date().toISOString(),
      state: typeof result.state === "string" ? result.state : "UNKNOWN",
      resultHash: actionDigest(result),
    };
    await sink.record(receipt);
    return { ...result, receiptId: receipt.receiptId };
  };

  const denied = gate(options, "tools:execute");
  if (denied) return finish({ accepted: false, state: "DENY", reason: denied });

  const screened = screenCompliancePayload(buildPayload(options, input));
  if (!screened.ok) {
    return finish({ accepted: false, state: "DENY", reason: screened.reason,
      privacy: { decision: "DENY", findingTypes: screened.findingTypes } });
  }

  // Fail closed until a trusted approval authority is connected by the
  // deployment. OAuth scope alone cannot approve a write (Code Monster
  // precedent), and approval data never comes from tool arguments beyond
  // the approvalId reference the authority issued out of band.
  if (!approvalId || !options.approvalResolver) {
    return finish({ accepted: false, state: "APPROVAL_UNAVAILABLE",
      reason: "Trusted, durable approval authority not connected" });
  }
  const digest = actionDigest({
    method: "note.generate", actorId: options.auth.actorId,
    tenantId: options.auth.tenantId, args: screened.payload,
  });
  let record: Awaited<ReturnType<ComplianceApprovalResolver["resolve"]>>;
  try {
    record = await options.approvalResolver.resolve({
      approvalId, actorId: options.auth.actorId, tenantId: options.auth.tenantId,
      method: "note.generate", actionDigest: digest,
    });
  } catch {
    return finish({ accepted: false, state: "APPROVAL_UNAVAILABLE",
      reason: "Trusted approval resolution failed" });
  }
  if (!record || record.state !== "approved" || record.actionDigest !== digest ||
      record.approvalId !== approvalId || record.actorId !== options.auth.actorId ||
      record.tenantId !== options.auth.tenantId || !Number.isSafeInteger(record.expiresAt) ||
      record.expiresAt <= Date.now()) {
    return finish({ accepted: false, state: "DENY", reason: "No valid exact-action approved grant" });
  }

  try {
    const result = await options.compliance.generateNote(screened.payload);
    return finish({ accepted: true, state: "COMPLIANCE_RESPONSE",
      privacy: { decision: screened.decision, findingTypes: screened.findingTypes }, result });
  } catch (error) { return finish(upstreamFailure(error)); }
}

const taxpayerSchema = z.object({
  name: z.string().min(1),
  filingStatus: z.string().min(1).optional(),
}).strict();

const returnInputSchema = {
  returnId: z.string().min(1),
  taxpayer: taxpayerSchema,
  facts: z.record(z.string(), z.unknown()),
  interviewRecord: z.record(z.string(), z.unknown()).optional(),
  requestedChecks: z.array(z.string().min(1)).optional(),
  preparer: z.object({
    name: z.string().min(1),
    ptin: z.string().min(1).optional(),
  }).strict().optional(),
};

function toToolInput(args: {
  returnId: string;
  taxpayer: { name: string; filingStatus?: string | undefined };
  facts: Record<string, unknown>;
  interviewRecord?: Record<string, unknown> | undefined;
  requestedChecks?: string[] | undefined;
  preparer?: { name: string; ptin?: string | undefined } | undefined;
}): ComplianceToolInput {
  const taxpayer: ComplianceToolInput["taxpayer"] = { name: args.taxpayer.name };
  if (args.taxpayer.filingStatus !== undefined) taxpayer.filingStatus = args.taxpayer.filingStatus;
  const input: ComplianceToolInput = { returnId: args.returnId, taxpayer, facts: args.facts };
  if (args.interviewRecord !== undefined) input.interviewRecord = args.interviewRecord;
  if (args.requestedChecks !== undefined) input.requestedChecks = args.requestedChecks;
  if (args.preparer !== undefined) {
    const preparer: { name: string; ptin?: string } = { name: args.preparer.name };
    if (args.preparer.ptin !== undefined) preparer.ptin = args.preparer.ptin;
    input.preparer = preparer;
  }
  return input;
}

export function registerComplianceMcpTools(server: McpServer, options: ComplianceMcpOptions): void {
  const respond = (result: Record<string, unknown>) => ({
    content: [{ type: "text" as const, text: JSON.stringify(result) }],
    isError: result.accepted !== true,
  });

  server.registerTool("compliance_analyze_return", {
    description:
      "Analyze one tax return's facts through MGR Compliance Buddy (facts mode) and return its cited issues. Requires the verified caller's tools:execute scope; tenant (office) and actor come from the access token, not arguments. The payload passes the privacy firewall before it moves; upstream failures are returned as failures.",
    inputSchema: z.object(returnInputSchema).strict(),
  }, async (args) => respond(await callComplianceAnalyzeReturn(options, toToolInput(args))));

  server.registerTool("compliance_generate_note", {
    description:
      "Generate the compliance note for one tax return through MGR Compliance Buddy. This is a WRITE: requires tools:execute AND a server-verified, exact-action approval from the connected approval authority (approvalId reference only); fails closed when no approval authority is connected. Every call leaves a receipt.",
    inputSchema: z.object({
      ...returnInputSchema,
      approvalId: z.string().min(8).max(160),
    }).strict(),
  }, async ({ approvalId, ...rest }) => respond(await callComplianceGenerateNote(options, toToolInput(rest), approvalId)));

  server.registerTool("compliance_get_return_record", {
    description:
      "Read the Compliance Buddy record for one tax return by return ID. Requires the verified caller's tools:read scope; tenant (office) comes from the access token, not arguments.",
    inputSchema: z.object({ returnId: z.string().min(1) }).strict(),
  }, async ({ returnId }) => respond(await callComplianceGetReturnRecord(options, returnId)));
}
