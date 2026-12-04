# Existing compliance bridge: saved-return custody v2

Contract status: frozen proposed transport/source boundary for coordinated implementation. Interfaces are in src/compliance-return-contract.ts. This definition is not an implemented or qualified route. Existing compliance_* family, OAuth/JWKS authorizer, configured Buddy service connection, privacy firewall, ComplianceApprovalResolver and receipt owner are retained. No second MCP server, approval engine, tax calculator, fee change or automatic enrollment.

Source pins: API origin/main57bee632 (real bridge already merged), Buddy origin/mainbbbc559 (real facts/note/store routes already merged), Hub truth repairad0f2c27. Earlier local APIa917/Buddy3ea2 inspection missed newer fetched source; those missing-bridge claims are superseded. Generic Buddy /api/generate-notes still has unrelated unsafe boilerplate/swallowed writes; the new bridge uses a separate structured note owner with thrown persistence failures. Do not confuse these paths.

## Ownership and source binding

1. MCP principal actor/tenant/audience comes from its existing verified token. No tool argument may override it.
2. Hub owns explicit protected enrollment from that principal to Hub actor+organization. No email, EFIN, name, UUID equality or automatic user creation establishes enrollment. Revocation/current staff authority is checked during resolution and again at dispatch/publication. Absence denies.
3. Hub's original NativeAuthorizationReturnSource/readNativePreparationScope resolves the actual saved return, client, year, revision and complete SHA. The Hub independently builds the original allowlisted compliance projection and its SHA; it cannot return the caller's SHA as proof. API compares expected revision/snapshot and projection checksum. Missing/mismatched source refuses, not a zero-filled return.
4. Binding fields contain no names/TINs/secrets. API source resolver returns only this binding. Root owns the actual Hub resolver/auth/durable approval implementation. API/Buddy lane owns receiving, validation and native persistence.
5. Only the existing first-party Buddy destination receives the screened projection. Existing privacy firewall applies; do not redact actor/tenant/binding into a different identity. Preserve original source projection SHA and post-firewall SHA separately. No external model destination, training, raw SSN, bank account, credentials or arbitrary document download.
6. Existing facts schema is the initial projection allowlist (tax-year/status, explicit income/credit applicability, dependent relationship/residency/presence, ScheduleC source observations, interview provenance and hash references). Omitted/unknown stays omitted/unknown. No full return JSON, attachment bytes or inferred zero. Taxpayer display name may be a return-specific pseudonym; it is not verification evidence. Names/PTIN are not provider status. Final exact allowed keys are validated by the native source projection/receiver, not generic Record acceptance.

## Approval, persistence, errors and retry

- Keep genuine ComplianceApprovalResolver exact-action grant. Digest must cover operation, requestId, principal, full source binding, original/screened projection hashes and concrete arguments. A resolver lookup is not an arbitrary approved bool. Missing/expired/revoked/mismatched grant refuses before write.
- Buddy must validate the service principal enrollment and exact versioned body, source year and projection hash. A parsed JSON object or HTTP200 is not acceptance. API validates full response identity/binding/hash/operation, not verbatim upstream authority.
- A request ID is stable for one exact operation+principal+binding+input. Changed reuse is REQUEST_CONFLICT. Writes are immutable per saved revision; never overwrite the only prior source record. Reads request the exact binding; latest notes from another year/revision are not a substitute.
- A completed note requires durable native transaction/write and independent readback of the exact record SHA and binding. Schema/storage unavailable is failure; no automatic silent Prisma→file production fallback. Explicit file mode remains labeled file, not PostgreSQL proof.
- Unknown post-dispatch outcome is UNKNOWN_EXTERNAL_STATE, reconciliationRequired=true. Do not generate a new request ID, blindly retry a write or convert timeout to success. Reconcile exact original request/binding through native receipt state. Read-only retries retain identity and current authorization.
- Other error codes are enumerated in the TS contract. Public diagnostics are fixed/bounded; upstream error bodies, private paths, keys and taxpayer facts are not returned/logged. Authorization and source mismatch are not automatic retry candidates.
- filingClearance is preparation-compliance scope only. cleared requires complete qualified native policy coverage, no unknown/blocked findings, exact current saved source, valid authority and persisted bound note. Until that is actually implemented/proven, it remains not_evaluated/review_required/blocked. It never replaces taxpayer authorization, real IRS transport, PTIN/state verification or acknowledgment.

## Complete repair map and verification gates

| Owner | Confirmed gap in fetched source | Repair/proof |
|---|---|---|
| API | arbitrary Record responses forwarded as accepted; no snapshot/year/actor binding | Existing client/tool schema+post-await checks, exact v2 response/hash; wrong/foreign/stale/malformed receipts denied |
| API | generic catch leaks upstream error; body timeout/chunk/UTF8 limits incomplete | Fixed diagnostics, total read deadline, fatal UTF8, cancellation cleanup |
| API | note timeout called source unavailable, no exact native request replay contract | stable request+unknown-outcome reconciliation, no blind retry |
| Buddy | source year defaults2025; omitted facts become zeros/false; unsupported determinations | preserve missing evidence, required actual year, source-qualified unknowns; no guessed tax-rule repair |
| Buddy | file names sanitize IDs into collisions; no read identity/hash validation | collision-free original identity custody, corrupt/foreign/mismatched file refusal, legitimate old record recovery |
| Buddy | Prisma/file overwrite latest tenant+return; no exact revision history | immutable revision/request records, unique exact replay/conflict, current original saved source readback |
| Buddy | service key lacks scoped actor/source enrollment | existing service auth plus protected external principal enrollment, deny missing/foreign/revoked |
| Hub | no original saved-source bridge resolver or durable approval port | root-owned original source+staff/office auth, exact projection/hash, durable grants and notes linkage |
| Hub | no genuine server transmit verdict consumer | root-owned real filing reservation hook, same stored ZIP/source, fail closed/stale invalidation |

Tests: malformed/missing/foreign principal and source, year/revision/projection drift, removed authority during await, unknown fields, oversized/fatalUTF8/deadline, HTTP200denial, missing storage, collision IDs, corrupt/mismatched bytes, write failure, exact replay/changed replay/concurrent/restart, actual database restore/readback and actual shared MCP→Buddy→Hub-bound receipt. Synthetic local accounts are explicitly labeled. No provider or production claim from local checks.

Reading status: complete Hub service/dashboard/direct consumer closure; complete current API compliance client/tools/receipts, exact registration hunks, authz/privacy/security; complete Buddy bridge auth/facts/noteRecord/store/routes/bridge-contract test and original notes/risk engines, full315-line research and WORK-STATE. Old main/history source was compared with fetched branches before outside edits. Full underlying returnAnalyzer/PDF parser/policy-source test group and remaining security transport closure are still being read before tax-analysis repairs; existing law/threshold claims are not adopted merely because they are in source.


## Frozen v2 canonical JSON algorithm and shared vectors

Implementation: src/compliance-return-integrity.ts. Vectors: docs/contracts/compliance-canonical-v2-vectors.json. Only own plain objects (Object.prototype or null) and standard dense arrays are allowed. Recursively sort own object keys with JavaScript default UTF-16 code-unit ordering, never localeCompare; preserve array order, original Unicode spelling and opaque identity. Encode primitives with JSON.stringify (negative zero is JSON0). Reject undefined/functions/symbols/bigint/nonfinite numbers, custom prototypes/toJSON, accessors without invoking them, hidden/symbol/extra-array properties, sparse arrays and cycles. Shared noncyclic object references are valid. Maximum262144 canonical UTF-8 bytes,10000 visited values and depth64. Nothing is omitted or coerced. SHA256 hashes exact canonical UTF-8 bytes.

These rules apply to v2 projection/record identity only. Existing Hub snapshot/authorization SHA retains its original server algorithm and bytes; never recompute it with this helper. Exact principal/binding validators reject changed/missing/extra fields and malformed identity/year/hashes but do not establish enrollment or authorization. A returned matching hash alone does not prove a policy check, saved note or authority.

Actual25/25 pure/helper tests,0 failed/skipped, plus focused strict TypeScript0; five independently generated canonical-text/SHA vectors include nested objects, UTF-16 supplementary-vs-BMP ordering, arrays and null. Existing whole-tool/receiver integration remains active work. No provider, deployment, entitlement or tax calculation changes.


## Immutable legacy-note custody wrapper (storage stage; not cleared)

ComplianceBoundLegacyNoteRecord is the exact v2storage wrapper for existing nativev1note output. Fields: version2, requestId, operationgenerate_note, principal, fullsource binding, transmittedProjectionSha256, legacyRecordJson, contentQualificationliteral legacy_unverified. The original note is validated under its existing owner then serializedexactly once into legacyRecordJson; preserving this string prevents JSONB reordering from changing the old checksum's meaning. The outer recordHash/receipt SHA uses the agreed v2canonical algorithm. Originalyear/return/tenant must match trustedsource; no identityinference.

This wrapper intentionally cannot claim policyclearance. Any response containing legacy_unverified content must remain review_required/not_evaluated/blocked; storingit is custody, not repair of the old analyzer's assertions. No silent promotion to qualified just because a write/readback succeeded. Whole sourcegroup read identified source/default/annual-policy defects; officialannualsourcegroup reconciliation remains required.

A stable requestID is scoped to exactprincipal+source+operation+input digest. First publication is immutable; exact replayreturns the originalrecord/storedAt andchanged reuse conflicts. Different revisions remain distinct. Existing original Buddy store selects explicit file orPrisma, with no fallback. NativePrisma+wire proof is separate from localPGliteSQL semantics/diskreopen.


Existing requestedChecks selection is preserved as an optional bounded unique string array on analyze/note (at most1000IDs,1–256characters each), prohibited on exactrecord reads. It is part of the canonical request/action digest, not part of the original sourceprojection checksum. Omission delegates to the native receiver's registered policy default, never emptycoverage=>clear. Responsecoverage must accountfor everyrequested ID including unknown/notchecked; no arbitraryID can confer authority.
