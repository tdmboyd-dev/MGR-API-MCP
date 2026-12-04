/**
 * Receipts for the compliance write path (register requirement R-B3):
 * EVERY compliance_generate_note call — allowed or refused — leaves a
 * receipt naming the caller, tenant, return, timestamp and a hash of the
 * result. Receipts are append-only; the file sink is the deployment default
 * wired by http-server.ts.
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

export interface ComplianceReceipt {
  receiptId: string;
  tool: "compliance_generate_note";
  actorId: string;
  tenantId: string;
  returnId: string;
  timestamp: string;
  state: string;
  resultHash: string;
}

export interface ComplianceReceiptSink {
  record(receipt: ComplianceReceipt): Promise<void>;
}

/** Append-only JSONL receipt log on local disk (one JSON object per line). */
export class FileComplianceReceiptSink implements ComplianceReceiptSink {
  constructor(private readonly path: string) {}

  async record(receipt: ComplianceReceipt): Promise<void> {
    mkdirSync(dirname(this.path), { recursive: true });
    appendFileSync(this.path, `${JSON.stringify(receipt)}\n`, "utf8");
  }
}

/** In-memory sink for tests and protocol proofs; not a deployment store. */
export class InMemoryComplianceReceiptSink implements ComplianceReceiptSink {
  readonly receipts: ComplianceReceipt[] = [];

  async record(receipt: ComplianceReceipt): Promise<void> {
    this.receipts.push({ ...receipt });
  }
}
