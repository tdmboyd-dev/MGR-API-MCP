/**
 * Compliance bridge family tests (register R-B1/R-B2/R-B3).
 *
 * IMPORTANT: the "Buddy" in these tests is a FAKE upstream — a local loopback
 * HTTP listener (or stub fetcher) that stands in for MGR Compliance Buddy and
 * answers the agreed bridge contract shape. These tests prove THIS repo's
 * half: conditional registration, tenant/scope binding, privacy-firewall
 * screening, fail-closed note writes with receipts, and honest forwarding.
 * The real joined proof against the actual Compliance Buddy service is
 * separate evidence. Approval resolvers passed in tests are fixtures through
 * the real resolver port (the Code Monster test precedent); the shipped
 * http-server wires none, so note generation fails closed there.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { Readable } from "node:stream";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import type { AuthContext } from "../src/authz.js";
import { ComplianceBuddyClient } from "../src/compliance-client.js";
import {
  callComplianceAnalyzeReturn, callComplianceGenerateNote, callComplianceGetReturnRecord,
  type ComplianceApprovalResolver, type ComplianceMcpOptions, type ComplianceToolInput,
} from "../src/compliance-mcp-tools.js";
import { InMemoryComplianceReceiptSink } from "../src/compliance-receipts.js";
import { createAuthorizedMgrMcpHttpHandler } from "../src/mcp-http.js";
import { LegacyEdgeClient } from "../src/legacy-client.js";

const BRIDGE_KEY = "test-bridge-key-not-a-real-secret";
const AUDIENCE = "https://api.mgr.example/mcp";
const auth: AuthContext = {
  actorId: "actor-1", tenantId: "tenant-1", audience: AUDIENCE,
  scopes: ["tools:read", "tools:execute"], expiresAt: Date.now() + 600_000,
};
const input: ComplianceToolInput = {
  returnId: "ret-2026-0001",
  taxpayer: { name: "Test Taxpayer", filingStatus: "single" },
  facts: { hasEitcClaim: true, dependents: 2 },
  requestedChecks: ["eitc-due-diligence"],
};
const analyzeResult = {
  analysisId: "ana-fake-1", returnId: "ret-2026-0001",
  issues: [{ check: "eitc-due-diligence", severity: "review", citation: "Reg. 1.6695-2" }],
};
const noteResult = { noteId: "note-fake-1", returnId: "ret-2026-0001", note: "Fake upstream compliance note." };
const recordResult = { returnId: "ret-2026-0001", status: "analyzed", noteId: "note-fake-1" };

interface SeenRequest { method: string | undefined; url: string | undefined; bridgeKey: string | undefined; body: unknown }

async function startFakeBuddy() {
  const seen: SeenRequest[] = [];
  const server: Server = createServer(async (req, res) => {
    let raw = Buffer.alloc(0);
    for await (const chunk of req) raw = Buffer.concat([raw, Buffer.from(chunk)]);
    seen.push({
      method: req.method, url: req.url,
      bridgeKey: typeof req.headers["x-bridge-key"] === "string" ? req.headers["x-bridge-key"] : undefined,
      body: raw.length ? JSON.parse(raw.toString("utf8")) : null,
    });
    res.setHeader("content-type", "application/json");
    if (req.headers["x-bridge-key"] !== BRIDGE_KEY) {
      res.statusCode = 403;
      res.end(JSON.stringify({ error: "invalid bridge key" }));
      return;
    }
    if (req.method === "POST" && req.url === "/api/bridge/compliance/analyze") res.end(JSON.stringify(analyzeResult));
    else if (req.method === "POST" && req.url === "/api/bridge/compliance/note") res.end(JSON.stringify(noteResult));
    else if (req.method === "GET" && req.url?.startsWith("/api/bridge/compliance/record/ret-2026-0001")) {
      // Real Buddy contract: the record route is tenant-scoped and 400s
      // without ?tenantId= (found by the R-E1 joined proof, 2026-12-04).
      const tenantId = new URL(req.url, "http://fake").searchParams.get("tenantId");
      if (tenantId !== "tenant-1") { res.statusCode = 400; res.end(JSON.stringify({ error: "tenantId query parameter is required" })); }
      else res.end(JSON.stringify(recordResult));
    }
    else { res.statusCode = 404; res.end(JSON.stringify({ error: "not found" })); }
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("fake upstream unavailable");
  return {
    seen,
    baseUrl: `http://127.0.0.1:${address.port}/`,
    close: () => new Promise<void>(resolve => server.close(() => resolve())),
  };
}

function fixtureResolver(actorId = "actor-1"): ComplianceApprovalResolver {
  return {
    async resolve({ approvalId, tenantId, actorId: caller, actionDigest }) {
      if (approvalId !== "approved-abc123") return null;
      return { approvalId, actorId, tenantId, state: "approved", actionDigest, expiresAt: Date.now() + 60_000 };
    },
  };
}

test("fake upstream: analyze forwards token-bound tenant payload with bridge key; record read hits GET route", async () => {
  const fake = await startFakeBuddy();
  try {
    const compliance = new ComplianceBuddyClient({ baseUrl: fake.baseUrl, bridgeKey: BRIDGE_KEY });
    const options: ComplianceMcpOptions = { auth, resourceAudience: AUDIENCE, allowedTenantId: "tenant-1", compliance };
    const analyzed = await callComplianceAnalyzeReturn(options, input);
    assert.equal(analyzed.accepted, true);
    assert.deepEqual(analyzed.result, analyzeResult);
    assert.equal(fake.seen.length, 1);
    assert.equal(fake.seen[0]?.method, "POST");
    assert.equal(fake.seen[0]?.url, "/api/bridge/compliance/analyze");
    assert.equal(fake.seen[0]?.bridgeKey, BRIDGE_KEY);
    assert.deepEqual(fake.seen[0]?.body, { tenantId: "tenant-1", ...input });

    const record = await callComplianceGetReturnRecord(options, "ret-2026-0001");
    assert.equal(record.accepted, true);
    assert.deepEqual(record.result, recordResult);
    assert.equal(fake.seen.length, 2);
    assert.equal(fake.seen[1]?.method, "GET");
    assert.equal(fake.seen[1]?.url, "/api/bridge/compliance/record/ret-2026-0001?tenantId=tenant-1");
  } finally { await fake.close(); }
});

test("scope enforcement both directions and tenant mismatch deny before dispatch", async () => {
  let calls = 0;
  const compliance = {
    async analyze() { calls++; return analyzeResult; },
    async generateNote() { calls++; return noteResult; },
    async getReturnRecord() { calls++; return recordResult; },
  };
  const base: ComplianceMcpOptions = {
    auth, resourceAudience: AUDIENCE, allowedTenantId: "tenant-1", compliance,
    receiptSink: new InMemoryComplianceReceiptSink(),
  };
  const readOnly: ComplianceMcpOptions = { ...base, auth: { ...auth, scopes: ["tools:read"] } };
  assert.equal((await callComplianceAnalyzeReturn(readOnly, input)).state, "DENY");
  assert.equal((await callComplianceGenerateNote(readOnly, input, "approved-abc123")).state, "DENY");
  const executeOnly: ComplianceMcpOptions = { ...base, auth: { ...auth, scopes: ["tools:execute"] } };
  assert.equal((await callComplianceGetReturnRecord(executeOnly, "ret-2026-0001")).state, "DENY");
  const wrongTenant: ComplianceMcpOptions = { ...base, allowedTenantId: "tenant-other" };
  assert.equal((await callComplianceAnalyzeReturn(wrongTenant, input)).state, "DENY");
  assert.equal((await callComplianceGetReturnRecord(wrongTenant, "ret-2026-0001")).state, "DENY");
  assert.equal(calls, 0);
});

test("privacy firewall redacts TAX-return identifiers before dispatch and denies SECRET content", async () => {
  const fake = await startFakeBuddy();
  try {
    const compliance = new ComplianceBuddyClient({ baseUrl: fake.baseUrl, bridgeKey: BRIDGE_KEY });
    const options: ComplianceMcpOptions = { auth, resourceAudience: AUDIENCE, allowedTenantId: "tenant-1", compliance };
    const sensitive: ComplianceToolInput = {
      returnId: "ret-2026-0002",
      taxpayer: { name: "Test Taxpayer" },
      facts: { ssn: "123-45-6789", card: "4111 1111 1111 1111", hasEitcClaim: true },
    };
    const analyzed = await callComplianceAnalyzeReturn(options, sensitive);
    assert.equal(analyzed.accepted, true);
    assert.deepEqual((analyzed.privacy as { findingTypes: string[] }).findingTypes.sort(), ["FINANCIAL", "PII"]);
    const sent = JSON.stringify(fake.seen[0]?.body);
    assert.ok(!sent.includes("123-45-6789"), "raw SSN must never reach the upstream");
    assert.ok(!sent.includes("4111 1111 1111 1111"), "raw card number must never reach the upstream");
    assert.ok(sent.includes("[REDACTED_PII_"), "SSN must be replaced by the firewall placeholder");
    assert.ok(sent.includes("[REDACTED_FINANCIAL_"), "card must be replaced by the firewall placeholder");

    const withSecret: ComplianceToolInput = {
      returnId: "ret-2026-0003",
      taxpayer: { name: "Test Taxpayer" },
      facts: { leaked: "sk-abcdefghij1234567890" },
    };
    const denied = await callComplianceAnalyzeReturn(options, withSecret);
    assert.equal(denied.accepted, false);
    assert.equal(denied.state, "DENY");
    assert.equal(fake.seen.length, 1, "SECRET-class payload must not be dispatched at all");
  } finally { await fake.close(); }
});

test("note write fails closed without an approval resolver and every call leaves a receipt", async () => {
  let calls = 0;
  const compliance = {
    async analyze() { return analyzeResult; },
    async generateNote() { calls++; return noteResult; },
    async getReturnRecord() { return recordResult; },
  };
  const sink = new InMemoryComplianceReceiptSink();
  const noResolver: ComplianceMcpOptions = {
    auth, resourceAudience: AUDIENCE, allowedTenantId: "tenant-1", compliance, receiptSink: sink,
  };
  const refused = await callComplianceGenerateNote(noResolver, input, "approved-abc123");
  assert.equal(refused.accepted, false);
  assert.equal(refused.state, "APPROVAL_UNAVAILABLE");
  assert.equal(calls, 0);
  assert.equal(sink.receipts.length, 1);
  const receipt = sink.receipts[0]!;
  assert.equal(receipt.actorId, "actor-1");
  assert.equal(receipt.tenantId, "tenant-1");
  assert.equal(receipt.returnId, "ret-2026-0001");
  assert.equal(receipt.state, "APPROVAL_UNAVAILABLE");
  assert.match(receipt.resultHash, /^[0-9a-f]{64}$/);
  assert.ok(!Number.isNaN(Date.parse(receipt.timestamp)));
  assert.equal(refused.receiptId, receipt.receiptId);

  const noSink = await callComplianceGenerateNote(
    { auth, resourceAudience: AUDIENCE, allowedTenantId: "tenant-1", compliance }, input, "approved-abc123");
  assert.equal(noSink.state, "RECEIPT_UNAVAILABLE");
  assert.equal(calls, 0);
});

test("note write with a connected resolver: exact-action approval dispatches, forged approval denies, both receipted", async () => {
  const fake = await startFakeBuddy();
  try {
    const compliance = new ComplianceBuddyClient({ baseUrl: fake.baseUrl, bridgeKey: BRIDGE_KEY });
    const sink = new InMemoryComplianceReceiptSink();
    const options: ComplianceMcpOptions = {
      auth, resourceAudience: AUDIENCE, allowedTenantId: "tenant-1", compliance,
      approvalResolver: fixtureResolver(), receiptSink: sink,
    };
    const allowed = await callComplianceGenerateNote(options, input, "approved-abc123");
    assert.equal(allowed.accepted, true);
    assert.deepEqual(allowed.result, noteResult);
    assert.equal(fake.seen.length, 1);
    assert.equal(fake.seen[0]?.url, "/api/bridge/compliance/note");

    const unknownApproval = await callComplianceGenerateNote(options, input, "approved-unknown");
    assert.equal(unknownApproval.state, "DENY");

    const wrongActor: ComplianceMcpOptions = { ...options, approvalResolver: fixtureResolver("actor-other") };
    const forged = await callComplianceGenerateNote(wrongActor, input, "approved-abc123");
    assert.equal(forged.state, "DENY");

    assert.equal(fake.seen.length, 1, "denied writes must never reach the upstream");
    assert.deepEqual(sink.receipts.map(r => r.state), ["COMPLIANCE_RESPONSE", "DENY", "DENY"]);
  } finally { await fake.close(); }
});

test("upstream rejection and outage propagate honestly on analyze; no output is fabricated", async () => {
  const rejecting = new ComplianceBuddyClient({
    baseUrl: "https://buddy.example/", bridgeKey: BRIDGE_KEY,
    fetcher: async () => new Response(JSON.stringify({ error: "invalid bridge key" }),
      { status: 403, headers: { "content-type": "application/json" } }),
  });
  const options: ComplianceMcpOptions = { auth, resourceAudience: AUDIENCE, allowedTenantId: "tenant-1", compliance: rejecting };
  const rejected = await callComplianceAnalyzeReturn(options, input);
  assert.equal(rejected.accepted, false);
  assert.equal(rejected.state, "UPSTREAM_REJECTED");
  assert.equal(rejected.status, 403);
  assert.equal(rejected.reason, "Compliance Buddy rejected the request (HTTP 403)");

  const down = new ComplianceBuddyClient({
    baseUrl: "https://buddy.example/", bridgeKey: BRIDGE_KEY,
    fetcher: async () => { throw new TypeError("connect ECONNREFUSED"); },
  });
  const unavailable = await callComplianceAnalyzeReturn({ ...options, compliance: down }, input);
  assert.equal(unavailable.accepted, false);
  assert.equal(unavailable.state, "SOURCE_UNAVAILABLE");
  assert.equal("result" in unavailable, false);
});

test("configured-origin and key validation rejects public plain HTTP and empty key", () => {
  assert.throws(() => new ComplianceBuddyClient({ baseUrl: "http://example.com/", bridgeKey: BRIDGE_KEY }), /HTTPS/);
  assert.throws(() => new ComplianceBuddyClient({ baseUrl: "https://buddy.example/", bridgeKey: "" }), /bridge key/);
  assert.throws(() => new ComplianceBuddyClient({ baseUrl: "https://buddy.example/path", bridgeKey: BRIDGE_KEY }), /HTTPS origin/);
});

async function startMcpEndpoint(withCompliance: boolean, fake: Awaited<ReturnType<typeof startFakeBuddy>>) {
  const handler = createAuthorizedMgrMcpHttpHandler({
    verifier: { async verify(token) {
      if (token !== "executor") return null;
      return { subject: "apex-actor", tenantId: "tenant-1", audience: "http://127.0.0.1/mcp",
        scopes: ["tools:read", "tools:execute"], expiresAt: Date.now() + 60_000 };
    } },
    resourceAudience: "http://127.0.0.1/mcp",
    resourceMetadataUrl: "http://127.0.0.1/.well-known/oauth-protected-resource",
    requiredScopes: ["tools:read"],
    legacy: new LegacyEdgeClient({ baseUrl: "https://legacy.example/", fetcher: async () => new Response("{}") }),
    ...(withCompliance ? {
      compliance: new ComplianceBuddyClient({ baseUrl: fake.baseUrl, bridgeKey: BRIDGE_KEY }),
      complianceAllowedTenantId: "tenant-1",
      complianceReceiptSink: new InMemoryComplianceReceiptSink(),
    } : {}),
  });
  const http = createServer(async (req, res) => {
    try {
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) value.forEach(item => headers.append(key, item));
        else if (value !== undefined) headers.set(key, value);
      }
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const body = Buffer.concat(chunks);
      const request = new Request("http://127.0.0.1/mcp", {
        method: req.method ?? "GET", headers, ...(body.length ? { body } : {}),
      });
      const response = await handler.fetch(request);
      res.statusCode = response.status;
      response.headers.forEach((value, name) => res.setHeader(name, value));
      if (response.body) Readable.fromWeb(response.body as never).pipe(res);
      else res.end();
    } catch (error) { res.statusCode = 500; res.end(String(error)); }
  });
  await new Promise<void>(resolve => http.listen(0, "127.0.0.1", resolve));
  const address = http.address();
  if (!address || typeof address === "string") throw new Error("missing test endpoint");
  return {
    url: `http://127.0.0.1:${address.port}/mcp`,
    close: async () => {
      await handler.close();
      await new Promise<void>(resolve => http.close(() => resolve()));
    },
  };
}

async function connectClient(url: string) {
  const client = new Client({ name: "apex-compliance-acceptance", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    authProvider: { token: async () => "executor" },
  });
  await client.connect(transport);
  return client;
}

test("family registers only when configured; real MCP client analyzes and the write fails closed without a resolver", async () => {
  const fake = await startFakeBuddy();
  const without = await startMcpEndpoint(false, fake);
  const withFamily = await startMcpEndpoint(true, fake);
  try {
    const plain = await connectClient(without.url);
    try {
      const tools = await plain.listTools();
      assert.ok(!tools.tools.some(item => item.name.startsWith("compliance_")),
        "compliance family must be absent when not configured");
    } finally { await plain.close().catch(() => {}); }

    const client = await connectClient(withFamily.url);
    try {
      const tools = await client.listTools();
      for (const name of ["compliance_analyze_return", "compliance_generate_note", "compliance_get_return_record"]) {
        assert.ok(tools.tools.some(item => item.name === name), `${name} must be registered when configured`);
      }
      const analyzed = await client.callTool({ name: "compliance_analyze_return", arguments: { ...input } });
      assert.equal(analyzed.isError, false);
      const block = analyzed.content?.find(item => item.type === "text");
      if (!block || block.type !== "text") throw new Error("missing MCP tool result");
      assert.deepEqual(JSON.parse(block.text).result, analyzeResult);

      const note = await client.callTool({
        name: "compliance_generate_note", arguments: { ...input, approvalId: "approved-abc123" },
      });
      assert.equal(note.isError, true, "write must fail closed with no approval resolver connected");
      const noteBlock = note.content?.find(item => item.type === "text");
      if (!noteBlock || noteBlock.type !== "text") throw new Error("missing MCP tool result");
      assert.equal(JSON.parse(noteBlock.text).state, "APPROVAL_UNAVAILABLE");
      assert.equal(fake.seen.filter(r => r.url === "/api/bridge/compliance/note").length, 0);
    } finally { await client.close().catch(() => {}); }
  } finally {
    await without.close();
    await withFamily.close();
    await fake.close();
  }
});
