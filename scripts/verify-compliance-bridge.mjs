/**
 * Half-proof for the Compliance Buddy bridge FAMILY (THIS repo's half only):
 * official MCP client -> OAuth fixture verifier -> authorized MGR API/MCP
 * HTTP handler -> compliance_* tools -> real HTTP -> upstream.
 *
 * The upstream here is a THROWAWAY loopback listener standing in for MGR
 * Compliance Buddy; it checks the bridge contract shape
 * (POST /api/bridge/compliance/analyze, POST /api/bridge/compliance/note,
 * GET /api/bridge/compliance/record/:returnId, header x-bridge-key) and
 * answers contract-shaped results. This does NOT prove the real Compliance
 * Buddy service — the joined proof against the real Buddy is separate.
 *
 * Approval: this is a DEPLOYMENT-HARNESS pattern, not a production approval
 * authority. A separate step below (standing in for the owner's out-of-band
 * approval) writes an approval record file; the resolver connected through
 * the ComplianceApprovalResolver port reads ONLY that file. The shipped
 * http-server connects NO resolver, so production note generation fails
 * closed until a durable owner-approval authority is connected in
 * deployment. The second endpoint in this script wires no resolver and
 * proves that fail-closed path (APPROVAL_UNAVAILABLE + receipt) end to end.
 *
 *   node --import tsx scripts/verify-compliance-bridge.mjs
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { createAuthorizedMgrMcpHttpHandler } from "../src/mcp-http.js";
import { ComplianceBuddyClient } from "../src/compliance-client.js";
import { screenCompliancePayload } from "../src/compliance-mcp-tools.js";
import { FileComplianceReceiptSink } from "../src/compliance-receipts.js";
import { actionDigest } from "../src/security.js";
import { LegacyEdgeClient } from "../src/legacy-client.js";

const BRIDGE_KEY = "proof-bridge-key-not-a-real-secret";
const ACTOR = "apex-actor";
const TENANT = "tenant-1";
const APPROVAL_ID = "approved-abc123";
const input = {
  returnId: "ret-2026-0001",
  taxpayer: { name: "Test Taxpayer", filingStatus: "single" },
  facts: { hasEitcClaim: true, dependents: 2 },
  requestedChecks: ["eitc-due-diligence"],
};
const analyzeResult = {
  analysisId: "ana-standin-1", returnId: "ret-2026-0001",
  issues: [{ check: "eitc-due-diligence", severity: "review", citation: "Reg. 1.6695-2" }],
};
const noteResult = { noteId: "note-standin-1", returnId: "ret-2026-0001", note: "Stand-in upstream compliance note." };
const recordResult = { returnId: "ret-2026-0001", status: "analyzed", noteId: "note-standin-1" };

// --- Throwaway stand-in for Compliance Buddy -------------------------------
const seen = [];
const buddy = createServer(async (req, res) => {
  let raw = Buffer.alloc(0);
  for await (const chunk of req) raw = Buffer.concat([raw, Buffer.from(chunk)]);
  seen.push({
    method: req.method, url: req.url,
    bridgeKey: req.headers["x-bridge-key"] ?? null,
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
    // Real Buddy contract: tenant-scoped record route, ?tenantId= required.
    const tenantId = new URL(req.url, "http://standin").searchParams.get("tenantId");
    if (tenantId !== TENANT) { res.statusCode = 400; res.end(JSON.stringify({ error: "tenantId query parameter is required" })); }
    else res.end(JSON.stringify(recordResult));
  }
  else { res.statusCode = 404; res.end(JSON.stringify({ error: "not found" })); }
});
await new Promise((resolve) => buddy.listen(0, "127.0.0.1", resolve));
const buddyAddress = buddy.address();
assert(buddyAddress && typeof buddyAddress !== "string", "stand-in upstream unavailable");

// --- Out-of-band approval step (harness stand-in for the owner) ------------
// A separate step from the tool call: it screens the exact payload the tool
// will send, digests that exact action, and writes the approval record to a
// file the resolver port reads. In production this record must come from an
// independent durable owner-approval authority; this file is NOT one.
const workDir = mkdtempSync(join(tmpdir(), "compliance-half-proof-"));
const approvalRecordPath = join(workDir, "approval-record.json");
const receiptPath = join(workDir, "compliance-receipts.jsonl");
{
  const screened = screenCompliancePayload({ tenantId: TENANT, ...input });
  assert(screened.ok, "harness payload must pass the privacy firewall");
  const record = {
    approvalId: APPROVAL_ID, actorId: ACTOR, tenantId: TENANT, state: "approved",
    actionDigest: actionDigest({ method: "note.generate", actorId: ACTOR, tenantId: TENANT, args: screened.payload }),
    expiresAt: Date.now() + 60_000,
  };
  writeFileSync(approvalRecordPath, JSON.stringify(record), "utf8");
}
const harnessApprovalResolver = {
  async resolve({ approvalId }) {
    try {
      const record = JSON.parse(readFileSync(approvalRecordPath, "utf8"));
      return record.approvalId === approvalId ? record : null;
    } catch { return null; }
  },
};

// --- Authorized MCP HTTP endpoints -----------------------------------------
function startEndpoint(withResolver) {
  const handler = createAuthorizedMgrMcpHttpHandler({
    verifier: {
      async verify(token) {
        if (token !== "executor") return null;
        return {
          subject: ACTOR, tenantId: TENANT, audience: "http://127.0.0.1/mcp",
          scopes: ["tools:read", "tools:execute"], expiresAt: Date.now() + 60_000,
        };
      },
    },
    resourceAudience: "http://127.0.0.1/mcp",
    resourceMetadataUrl: "http://127.0.0.1/.well-known/oauth-protected-resource",
    requiredScopes: ["tools:read"],
    legacy: new LegacyEdgeClient({ baseUrl: "https://legacy.example/", fetcher: async () => new Response("{}") }),
    compliance: new ComplianceBuddyClient({ baseUrl: `http://127.0.0.1:${buddyAddress.port}/`, bridgeKey: BRIDGE_KEY }),
    complianceAllowedTenantId: TENANT,
    complianceReceiptSink: new FileComplianceReceiptSink(receiptPath),
    ...(withResolver ? { complianceApprovalResolver: harnessApprovalResolver } : {}),
  });
  const http = createServer(async (req, res) => {
    try {
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
        else if (value !== undefined) headers.set(key, value);
      }
      const chunks = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const body = Buffer.concat(chunks);
      const request = new Request("http://127.0.0.1/mcp", {
        method: req.method ?? "GET", headers, ...(body.length ? { body } : {}),
      });
      const response = await handler.fetch(request);
      res.statusCode = response.status;
      response.headers.forEach((value, name) => res.setHeader(name, value));
      if (response.body) Readable.fromWeb(response.body).pipe(res);
      else res.end();
    } catch (error) { res.statusCode = 500; res.end(String(error)); }
  });
  return new Promise((resolve) => http.listen(0, "127.0.0.1", () => {
    const address = http.address();
    assert(address && typeof address !== "string", "MCP HTTP endpoint unavailable");
    resolve({
      url: `http://127.0.0.1:${address.port}/mcp`,
      close: async () => {
        await handler.close();
        await new Promise((done) => http.close(() => done()));
      },
    });
  }));
}

async function connectClient(url) {
  const client = new Client({ name: "compliance-bridge-half-proof", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    authProvider: { token: async () => "executor" },
  });
  await client.connect(transport);
  return client;
}

function textOf(result) {
  const block = result.content?.find((item) => item.type === "text");
  assert(block && block.type === "text", "missing MCP tool result text");
  return JSON.parse(block.text);
}

// --- Round trips -------------------------------------------------------------
const withResolver = await startEndpoint(true);
const withoutResolver = await startEndpoint(false);
try {
  const client = await connectClient(withResolver.url);
  try {
    const tools = await client.listTools();
    for (const name of ["compliance_analyze_return", "compliance_generate_note", "compliance_get_return_record"]) {
      assert(tools.tools.some((item) => item.name === name), `${name} not registered`);
    }
    const analyzed = await client.callTool({ name: "compliance_analyze_return", arguments: { ...input } });
    assert.equal(analyzed.isError, false, "analyze returned an error");
    assert.deepEqual(textOf(analyzed).result, analyzeResult);

    const noted = await client.callTool({
      name: "compliance_generate_note", arguments: { ...input, approvalId: APPROVAL_ID },
    });
    assert.equal(noted.isError, false, "approved note generation returned an error");
    const notedBody = textOf(noted);
    assert.deepEqual(notedBody.result, noteResult);
    assert.equal(typeof notedBody.receiptId, "string", "approved note call must carry a receiptId");

    const record = await client.callTool({
      name: "compliance_get_return_record", arguments: { returnId: "ret-2026-0001" },
    });
    assert.equal(record.isError, false, "record read returned an error");
    assert.deepEqual(textOf(record).result, recordResult);
  } finally { await client.close().catch(() => {}); }

  assert.deepEqual(seen.map((r) => `${r.method} ${r.url}`), [
    "POST /api/bridge/compliance/analyze",
    "POST /api/bridge/compliance/note",
    "GET /api/bridge/compliance/record/ret-2026-0001?tenantId=tenant-1",
  ]);
  assert(seen.every((r) => r.bridgeKey === BRIDGE_KEY), "every upstream call must carry the bridge key");
  assert.deepEqual(seen[0].body, { tenantId: TENANT, ...input }, "analyze payload must bind tenant from the token");

  // Fail-closed: same call, endpoint with NO approval resolver connected.
  const bare = await connectClient(withoutResolver.url);
  try {
    const refused = await bare.callTool({
      name: "compliance_generate_note", arguments: { ...input, approvalId: APPROVAL_ID },
    });
    assert.equal(refused.isError, true, "write without a resolver must fail closed");
    const refusedBody = textOf(refused);
    assert.equal(refusedBody.state, "APPROVAL_UNAVAILABLE");
    assert.equal(typeof refusedBody.receiptId, "string", "refused write must still carry a receiptId");
    assert.equal(seen.filter((r) => r.url === "/api/bridge/compliance/note").length, 1,
      "refused write must never reach the upstream");
  } finally { await bare.close().catch(() => {}); }

  const receipts = readFileSync(receiptPath, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(receipts.map((r) => r.state), ["COMPLIANCE_RESPONSE", "APPROVAL_UNAVAILABLE"],
    "receipt log must record the approved write and the refused write, in order");

  console.log(JSON.stringify({
    ok: true,
    proofScope: "bridge half only — upstream is a throwaway stand-in listener, NOT real Compliance Buddy; approval resolver is a deployment-harness file reader, NOT a production approval authority",
    toolsListed: ["compliance_analyze_return", "compliance_generate_note", "compliance_get_return_record"],
    upstreamReceived: seen.map((r) => `${r.method} ${r.url}`),
    analyzeResultReturned: analyzeResult,
    noteResultReturned: noteResult,
    recordResultReturned: recordResult,
    failClosedWithoutResolver: "APPROVAL_UNAVAILABLE, no upstream dispatch, receipt still written",
    receipts,
  }, null, 2));
} finally {
  await withResolver.close();
  await withoutResolver.close();
  await new Promise((resolve) => buddy.close(() => resolve()));
}
