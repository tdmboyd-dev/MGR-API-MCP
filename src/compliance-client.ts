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
    public readonly state: "SOURCE_UNAVAILABLE" | "UPSTREAM_REJECTED" | "UNKNOWN_EXTERNAL_STATE",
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

    // A write may have reached Buddy before a network/body failure. Never
    // label that outcome safe to replay or echo an upstream exception/body.
    const controller = new AbortController();
    let timedOut = false;
    let response: Response | undefined;
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    let deadlineReject!: (reason: Error) => void;
    const deadline = new Promise<never>((_, reject) => { deadlineReject = reject; });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
      deadlineReject(new Error("Compliance Buddy deadline exceeded"));
    }, this.timeoutMs);
    const bounded = <T>(operation: Promise<T>): Promise<T> => Promise.race([operation, deadline]);
    const failure = (message: string): ComplianceBuddyError => new ComplianceBuddyError(
      method === "POST" && path === "/api/bridge/compliance/note"
        ? "UNKNOWN_EXTERNAL_STATE" : "SOURCE_UNAVAILABLE",
      response?.status ?? 0, message,
    );
    try {
      const received: Response = await bounded(this.fetcher(endpoint, {
        method,
        redirect: "error",
        signal: controller.signal,
        headers: {
          "content-type": "application/json",
          "x-bridge-key": this.bridgeKey,
        },
        ...(body ? { body } : {}),
      }).then(lateResponse => {
        if (controller.signal.aborted) {
          void lateResponse.body?.cancel().catch(() => {});
          throw new Error("Compliance Buddy deadline exceeded");
        }
        return lateResponse;
      }));
      response = received;
      const length = received.headers.get("content-length");
      if (length !== null && (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length)) || Number(length) > MAX_RESPONSE)) {
        throw failure("Compliance Buddy response length is invalid or exceeds the limit");
      }
      if (!/^application\/json(?:\s*;|$)/i.test(received.headers.get("content-type") ?? "")) {
        throw failure("Compliance Buddy response is not JSON");
      }
      const chunks: Uint8Array[] = [];
      let size = 0;
      if (received.body) {
        reader = received.body.getReader();
        while (true) {
          const part = await bounded(reader.read());
          if (part.done) break;
          size += part.value.byteLength;
          if (size > MAX_RESPONSE) throw failure("Compliance Buddy response exceeds the limit");
          chunks.push(part.value);
        }
      }
      let data: unknown;
      try { data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))); }
      catch { throw failure("Compliance Buddy response is invalid JSON or UTF-8"); }
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw failure("Compliance Buddy response is not an object");
      }
      if (!received.ok) {
        throw new ComplianceBuddyError("UPSTREAM_REJECTED", received.status,
          `Compliance Buddy rejected the request (HTTP ${received.status})`);
      }
      return data as Record<string, unknown>;
    } catch (error) {
      if (error instanceof ComplianceBuddyError) throw error;
      throw failure(timedOut ? "Compliance Buddy response deadline exceeded"
        : "Compliance Buddy request or response could not be completed");
    } finally {
      clearTimeout(timer);
      controller.abort();
      // Cancellation is best effort and must not extend the request deadline.
      if (reader) { void reader.cancel().catch(() => {}); reader.releaseLock(); }
      else if (response?.body) { void response.body.cancel().catch(() => {}); }
    }
  }
}
