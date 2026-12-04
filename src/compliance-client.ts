/**
 * The single MGR API/MCP -> MGR Compliance Buddy service-to-service connection.
 *
 * Contract (bridge): service-authenticated Buddy endpoints under
 * {COMPLIANCE_BUDDY_URL}/api/bridge/compliance/ with header
 * `x-bridge-key: {BRIDGE_KEY}`:
 *   POST /api/bridge/compliance/analyze        -> compliance_analyze_return
 *   POST /api/bridge/compliance/note           -> compliance_generate_note
 *   GET  /api/bridge/compliance/record/:returnId -> compliance_get_return_record
 *
 * The URL and key come only from server configuration (env), never from tool
 * arguments. Buddy's JSON response is returned to the caller verbatim.
 * Failures are propagated honestly: a down or rejecting Buddy produces an
 * error, never fabricated compliance output.
 */
export interface ComplianceReturnPayload {
  tenantId: string;
  returnId: string;
  taxpayer: { name: string; filingStatus?: string };
  facts: Record<string, unknown>;
  interviewRecord?: Record<string, unknown>;
  requestedChecks?: string[];
  /** Preparer identity for the note record (register §3.2). Buddy's
   * note route accepts it; without forwarding, Buddy's record read
   * "Preparer: not recorded" even when the caller supplied it —
   * found by the R-E1 joined proof, 2026-12-04. */
  preparer?: { name: string; ptin?: string };
}

export interface ComplianceClientOptions {
  baseUrl: string;
  bridgeKey: string;
  timeoutMs?: number;
  fetcher?: typeof fetch;
}

const MAX_BODY = 262_144;
const MAX_RESPONSE = 262_144;

export class ComplianceBuddyError extends Error {
  constructor(
    public readonly state: "SOURCE_UNAVAILABLE" | "UPSTREAM_REJECTED",
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ComplianceBuddyError";
  }
}

/** The constructor only accepts configured URLs, never a caller-supplied URL. */
export class ComplianceBuddyClient {
  private readonly base: URL;
  private readonly bridgeKey: string;
  private readonly fetcher: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: ComplianceClientOptions) {
    const base = new URL(options.baseUrl);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
    if ((base.protocol !== "https:" && !(base.protocol === "http:" && loopback)) ||
        base.username || base.password || base.search || base.hash || base.pathname !== "/") {
      throw new Error("Compliance Buddy service requires a configured HTTPS origin (or local loopback)");
    }
    if (typeof options.bridgeKey !== "string" || options.bridgeKey.length === 0 ||
        /[\s\u0000-\u001f\u007f]/.test(options.bridgeKey)) {
      throw new Error("Compliance Buddy bridge key must be a non-empty value without whitespace or control characters");
    }
    const timeout = options.timeoutMs ?? 15_000;
    if (!Number.isSafeInteger(timeout) || timeout < 100 || timeout > 60_000) {
      throw new Error("invalid Compliance Buddy bridge timeout");
    }
    this.base = base;
    this.bridgeKey = options.bridgeKey;
    this.timeoutMs = timeout;
    this.fetcher = options.fetcher ?? fetch;
  }

  async analyze(input: ComplianceReturnPayload): Promise<Record<string, unknown>> {
    return this.request("POST", "/api/bridge/compliance/analyze", input);
  }

  async generateNote(input: ComplianceReturnPayload): Promise<Record<string, unknown>> {
    return this.request("POST", "/api/bridge/compliance/note", input);
  }

  async getReturnRecord(returnId: string, tenantId: string): Promise<Record<string, unknown>> {
    // Buddy's record route is tenant-scoped: it requires the tenant as
    // ?tenantId= (the token-bound tenant, never a caller-supplied value)
    // and 400s without it. Found by the R-E1 joined proof, 2026-12-04.
    return this.request(
      "GET",
      `/api/bridge/compliance/record/${encodeURIComponent(returnId)}?tenantId=${encodeURIComponent(tenantId)}`,
    );
  }

  private async request(
    method: "GET" | "POST",
    path: string,
    payload?: ComplianceReturnPayload,
  ): Promise<Record<string, unknown>> {
    const endpoint = new URL(path, this.base);
    let body: string | undefined;
    if (payload !== undefined) {
      const serialized: Record<string, unknown> = {
        tenantId: payload.tenantId,
        returnId: payload.returnId,
        taxpayer: payload.taxpayer,
        facts: payload.facts,
      };
      if (payload.interviewRecord !== undefined) serialized.interviewRecord = payload.interviewRecord;
      if (payload.requestedChecks !== undefined) serialized.requestedChecks = payload.requestedChecks;
      if (payload.preparer !== undefined) serialized.preparer = payload.preparer;
      body = JSON.stringify(serialized);
      if (Buffer.byteLength(body, "utf8") > MAX_BODY) throw new Error("Compliance Buddy request exceeds payload limit");
    }

    let response: Response;
    try {
      response = await this.fetcher(endpoint, {
        method,
        redirect: "error",
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: {
          "content-type": "application/json",
          "x-bridge-key": this.bridgeKey,
        },
        ...(body ? { body } : {}),
      });
    } catch (error) {
      throw new ComplianceBuddyError("SOURCE_UNAVAILABLE", 0,
        `Compliance Buddy unreachable: ${error instanceof Error ? error.message : String(error)}`.slice(0, 300));
    }

    const contentLength = Number(response.headers.get("content-length") ?? "0");
    if (contentLength > MAX_RESPONSE) {
      throw new ComplianceBuddyError("SOURCE_UNAVAILABLE", response.status, "oversized downstream response");
    }
    const chunks: Buffer[] = [];
    let size = 0;
    if (response.body) {
      for await (const chunk of response.body) {
        const bytes = Buffer.from(chunk);
        size += bytes.length;
        if (size > MAX_RESPONSE) {
          throw new ComplianceBuddyError("SOURCE_UNAVAILABLE", response.status, "oversized downstream response");
        }
        chunks.push(bytes);
      }
    }
    let data: unknown;
    try { data = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch {
      throw new ComplianceBuddyError(response.ok ? "SOURCE_UNAVAILABLE" : "UPSTREAM_REJECTED",
        response.status, "invalid downstream response");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new ComplianceBuddyError(response.ok ? "SOURCE_UNAVAILABLE" : "UPSTREAM_REJECTED",
        response.status, "invalid downstream message");
    }
    if (!response.ok) {
      const upstreamError = (data as Record<string, unknown>).error;
      throw new ComplianceBuddyError("UPSTREAM_REJECTED", response.status,
        typeof upstreamError === "string" ? upstreamError.slice(0, 300) : `Compliance Buddy request denied (HTTP ${response.status})`);
    }
    return data as Record<string, unknown>;
  }
}
