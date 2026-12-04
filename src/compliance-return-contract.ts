/**
 * Versioned source-custody contract for the EXISTING compliance_* MCP family.
 * Definition only: this file does not enroll a principal, approve an action,
 * dispatch a call, assess tax law or authorize filing.
 */
export const COMPLIANCE_RETURN_PROTOCOL = 'mgr.compliance.return.v2' as const;
export type CompliancePurpose = 'analyze' | 'generate_note' | 'get_record';
export interface ComplianceExternalPrincipal {
  actorId: string;
  tenantId: string;
  audience: string;
}
/** Produced by the original Hub server after protected principal enrollment,
 * current staff/office/return authorization and exact persisted-source lookup.
 * Contains no names, TINs, passwords, tokens or raw tax facts. */
export interface ComplianceReturnBinding {
  sourceSystem: 'mgr-elite-hub';
  enrollmentId: string;
  hubActorId: string;
  hubOrganizationId: string;
  returnId: string;
  clientId: string;
  taxYear: number;
  revision: string;
  snapshotSha256: string;
  /** Canonical original projection: taxpayer/facts/interviewRecord/preparer.
   * The Hub independently derives it from its saved source; never echo an
   * arbitrary caller-supplied hash as verification. */
  projectionSha256: string;
}
export interface ComplianceProjection {
  taxpayer: { name: string; filingStatus?: string };
  facts: Record<string, unknown>;
  interviewRecord?: Record<string, unknown>;
  preparer?: { name: string; ptin?: string };
}
/** Existing MCP arguments gain expectation values, never actor/tenant/binding.
 * Expectation values are compared with the original server source, not trusted. */
export interface ComplianceReturnExpectation {
  returnId: string;
  expectedRevision: string;
  expectedSnapshotSha256: string;
}
export interface ComplianceReturnSourceResolver {
  resolve(input: ComplianceReturnExpectation & {
    principal: Readonly<ComplianceExternalPrincipal>;
    purpose: CompliancePurpose;
    projectionSha256?: string;
  }): Promise<ComplianceReturnBinding>;
}
/** Internal API→Buddy body. Principal comes from the verified MCP token;
 * source comes only from the trusted resolver. Browser/tool arguments cannot
 * supply either. The existing configured service-authenticated route remains. */
export interface BoundComplianceRequest {
  protocol: typeof COMPLIANCE_RETURN_PROTOCOL;
  requestId: string;
  operation: CompliancePurpose;
  principal: ComplianceExternalPrincipal;
  source: ComplianceReturnBinding;
  /** Present for analyze/note; omitted for a record read. */
  projection?: ComplianceProjection;
  /** Existing requested check selection; omitted means native policy default. */
  requestedChecks?: string[];
  /** Hash of exact post-firewall projection received by Buddy. A redaction
   * must not rewrite protected identity/source metadata. */
  transmittedProjectionSha256?: string;
}
export interface ComplianceEvidenceFinding {
  checkId: string;
  outcome: 'not_checked' | 'reported' | 'checked' | 'not_applicable';
  severity: 'info' | 'warning' | 'block';
  message: string;
  evidenceReferences: string[];
  policyReferences: string[];
}
export interface CompliancePersistedNoteReceipt {
  recordId: string;
  recordSha256: string;
  storedAt: string;
  backend: 'prisma' | 'file';
}
/** A prepared-return compliance result is NOT an IRS acceptance, PTIN or state
 * provider verification. Any positive clearance requires qualified native
 * policy coverage plus exact current source and independently saved notes. */
export interface BoundComplianceResponse {
  protocol: typeof COMPLIANCE_RETURN_PROTOCOL;
  requestId: string;
  operation: CompliancePurpose;
  principal: ComplianceExternalPrincipal;
  source: ComplianceReturnBinding;
  transmittedProjectionSha256?: string;
  state: 'completed' | 'review_required' | 'not_found';
  findings: ComplianceEvidenceFinding[];
  coverage: { policyRevision: string; requestedChecks: string[]; checkedChecks: string[]; notCheckedChecks: string[] };
  filingClearance: 'not_evaluated' | 'blocked' | 'review_required' | 'cleared';
  /** Required for generate_note completed; never true before durable readback. */
  note?: { receipt: CompliancePersistedNoteReceipt; record: Record<string, unknown> };
}
export type ComplianceReturnErrorCode =
  | 'INVALID_REQUEST' | 'ENROLLMENT_REQUIRED' | 'FORBIDDEN' | 'SOURCE_UNAVAILABLE'
  | 'SOURCE_MISMATCH' | 'APPROVAL_UNAVAILABLE' | 'APPROVAL_DENIED'
  | 'REQUEST_CONFLICT' | 'UPSTREAM_REJECTED' | 'PERSISTENCE_FAILED'
  | 'UNKNOWN_EXTERNAL_STATE' | 'INTEGRITY_ERROR';
export interface ComplianceReturnFailure {
  protocol: typeof COMPLIANCE_RETURN_PROTOCOL;
  requestId: string;
  accepted: false;
  code: ComplianceReturnErrorCode;
  /** Fixed, bounded public diagnostic. Never raw upstream error/request data. */
  message: string;
  reconciliationRequired: boolean;
}

/** Native immutable custody wrapper. Preserves original v1 serialization and
 * checksum without claiming that legacy analyzer text is qualified evidence.
 * The qualified v2 policy renderer must replace legacy_unverified explicitly;
 * persistence or a matching checksum alone cannot promote this classification. */
export interface ComplianceBoundLegacyNoteRecord {
  version: 2;
  requestId: string;
  operation: 'generate_note';
  principal: ComplianceExternalPrincipal;
  source: ComplianceReturnBinding;
  transmittedProjectionSha256: string;
  /** Exact original JSON bytes encoded as a JSON string; property order of the
   * legacy checksum owner survives canonical envelope storage / JSONB reads. */
  legacyRecordJson: string;
  contentQualification: 'legacy_unverified';
}
