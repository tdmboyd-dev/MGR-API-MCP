# Persistent evidence scorecard

## November 9, 2026 — Code Monster route scoped scorecard

| Evidence gate | Result | Proof / limit |
|---|---|---|
| Source registration and strict auth path | PASS LOCAL | Existing MCP server + new optional Code Monster tools, JWT-bound actor and tenant |
| Signed internal HMAC communication | PASS LOCAL | Native Code Monster real HTTP service + bounded requests / replay-deny tests |
| Candidate Git write through official MCP | PASS LOCAL FIXTURE | Exact owner-approval fixture, fenced branch, valid Code Monster ledger; main unchanged |
| Differential independent regression | PASS LOCAL FIXTURE | Baseline `node --test` fails, candidate worktree `node --test` passes; **synthetic** bug |
| Complete local API regression | **95/95** | `npm run verify`, TS typecheck and plugin/artifact checks all PASS |
| Code Monster advanced regression | **222/222** | Native service added with original v2 signed receipt/campaign rules intact |
| Real Rare account/mobile hosted OAuth + private Code Monster runner | **OPEN** | No external account/hosting live acceptance performed |
| Durable approval authority and signed v2 independent promotion | **OPEN** | In test a fixture resolver; hosted repair tool fails closed without genuine resolver |
| MGR app production audits/release certifications | **0/14** | Inventory only; must test each real repo separately |

These are scoped acceptance counts, **not** a fabricated overall platform readiness percentage. Details: `docs/CODE-MONSTER-ROUTE-ACCEPTANCE.md`.

## October 30, 2026 — Forge read-only discovery through the shared MCP edge

| Acceptance gate | State | Evidence |
|---|---|---|
| Actual local Forge Studio HTTP boot and read | PASS | `scripts/verify-forge-studio.py` starts the sibling Studio in a subprocess and invokes the Node client |
| Bound MCP actor/tenant/scope and tool dispatch | PASS | `test/forge-catalog.test.ts`, `src/forge-mcp-tools.ts`; wrong-tenant/scope/audience denied |
| Cross-process read adapter only; no duplicate execution | PASS | `src/forge-catalog-client.ts`, shared `src/mcp-server.ts`, `src/mcp-http.ts`, `src/http-server.ts` |
| All current API regression, typing, package/plugin tests | PASS | `npm run verify`: 55 passing tests, no failures; TS typecheck PASS |
| Real hosted Tevin → MCP → Creation OS → Forge artifact accepted in Blender/engine | **OPEN** | No published Tevin client/hosted worker or accepted-art receipt; queue items 47–48 |

**4/5 of this bounded read-discovery integration wave passed (80%). This is not overall product completion.** No GPU/model spend or cloud provisioning claimed. Historic scorecard entries below retain their original denominators and scope. The living resume checkpoint is `HANDOFF.md`.

## September 28 — repository home and continued research

Before: empty public remote; research only in the prior workspace. After: curated project home, local original-source checkpoint, recovery tooling and additional source review. Historical scope and evidence are retained under docs/history and evidence/history.

| Acceptance gate for this wave | State | Evidence |
|---|---|---|
| Inspect designated remote and preserve existing history | PASS | Public empty repository confirmed before clone; no prior commits replaced |
| Preserve every original checkpoint file | PASS | 204 entries in research/manifests/checkpoint-inventory.json; local hash verification |
| Carry working method and actual instruction precedence | PASS | AGENTS.md, BEAST-UNIVERSAL.md, skills/beast-universal |
| Publish findings/inventories without private source originals | PASS | .gitignore, source policy, curated tree verification |
| Make source restoration reproducible | PASS | Fresh TypeSafe checkout restored at pinned commit |
| Reproduce existing SDK observations from new home | PASS | evidence/typesafe-sdk-probes-2026-09-28.json: 7/7 synthetic observations |
| Resume authenticated community collection | PASS | New 24-page pack; community-additions-2026-09-28 manifest |
| Read new acquired pack completely and record corrections | PASS | research/2026-09-28-REVIEW.md; 24 pages extracted and read |
| Expand source/test and standards review with exact scope | PASS | Seven SDK test/config files; full MCP security and SQLite WAL extracted texts |
| Correct stale access and implementation-home records | PASS | SOURCE-UNIVERSE.md, BUILD-QUEUE.md, HANDOFF.md |
| Validate repository integrity and failure detection | PASS | 309 checks passed in recorded run; five verifier tests passed |
| Commit, push and verify the published remote tree | PASS | evidence/remote-publication.json; fresh remote clone passed |

Coverage is 12/12 passed acceptance gates (100%) for this migration/research wave after initial publication and fresh-clone verification. This denominator is not assistant-build completeness or total research completeness.

## Product states

| Scope | Current state | Remaining |
|---|---|---|
| Community PDFs | 13 acquired; 139 extracted-text pages fully read | Visual inspection, linked videos, other attachments and restricted packages |
| Community workflows | Two fully read, not executed | Remaining workflow collection and provider/runtime tests |
| TypeSafe docs | 111 captured pages; six fully read in original checkpoint | 105 pages unread; unchanged index URL set does not prove unchanged content |
| SDK | 12 source modules previously read; seven more test/config files now read; synthetic probes reproduced | Remaining tests/scripts/docs; upstream suite and live provider not run |
| Public repositories | 20 pinned snapshots | Most internals, dependencies and assets unreviewed |
| Unified assistant | Research and design constraints only | Contracts, application, persistence, interface and integration unbuilt |
| ChatGPT/MCP and providers | Official source research | No live host/account/provider verification |

Overall product completion: **Unassessed**. No invented percentage. Next batch follows BUILD-QUEUE.md; optional features must use the shared engine and evidence contracts.

Dated transition: initial 10/12; local verification 11/12; remote clone verification 12/12. The portable full-build and time-voice skill copies are also preserved. Full-product work remains open.


## September 29 — executable shared-edge foundation

This wave changes the repo from research-only to first executable primitives. It does NOT make the assistant production-ready.

| Acceptance gate | State | Evidence |
|---|---|---|
| Typed Task/Job/Decision/Approval/Receipt contracts exist | PASS | src/contracts.ts |
| Task/job transitions reject invalid terminal resurrection | PASS | src/state.ts + tests |
| Idempotent job creation rejects conflicting key reuse | PASS | src/engine.ts + test/engine.test.ts |
| Approval binds to exact action digest | PASS | src/security.ts + tests |
| DecisionEngine cannot return out-of-allowlist choice | PASS | src/decision.ts + tests |
| Brain controller is model-independent | PASS | src/brain-controller.ts |
| Token audience/scopes enforced before tool access | PASS | src/authz.ts + tests |
| Independent Action Sentinel evaluates side effects | PASS | src/action-sentinel.ts + tests |
| Privacy Firewall redacts/blocks sensitive text by policy | PASS | src/privacy-firewall.ts + tests |
| Creation OS client blocks underspecified capability requests | PASS | src/creation-client.ts + tests |
| Governed MCP v2 stdio server boots with read-only validation tools | PASS | src/mcp-server.ts; consolidated CI success |
| Hosted/HTTP OAuth MCP, durable DB, live providers and production deployment | OPEN | build queue |

The executable shared-edge foundation passed the consolidated GitHub CI batch after CI was changed to explicit batch triggering to preserve Actions budget.


## September 29 — continuity documentation recovery

Added the current resume record and boot pointer; preserved the existing queue and research manifests. Corrected the stale research-only HANDOFF statement using the inspected source and the existing September 29 implementation record.

Local documentation integrity: 130 checks, zero failures before this scorecard/receipt append; see evidence/continuity-integrity-2026-09-29.json for exact scope. No assistant runtime, upstream SDK suite, private-original hash restoration, hosted MCP, live provider or production deployment was verified by this batch. Product completion remains unassessed. The original windows' evidence-transfer packets remain pending.


## December 4 - compliance transport custody correction

Existing client now applies one deadline to fetch and the full streamed body; rejects invalid content length, non-JSON, malformed/fatal UTF-8 and oversized streamed bodies; cancels readers and late fetch responses. No raw upstream body or network exception becomes a public diagnostic. A note request interrupted after dispatch reports UNKNOWN_EXTERNAL_STATE and is never automatically retried. Non-2xx valid JSON is a fixed UPSTREAM_REJECTED diagnostic. Existing MCP authority/approval ports and source protocol remain unchanged.

Local evidence:12/12 actual client tests,0 skips/failures (controlled fetch/stream inputs; no real Buddy). Focused strict TypeScript check passes after correcting the TS6 invocation with explicit --ignoreConfig/--types node; first invocation errors are retained as check setup failure, not ignored source qualification. Research integrity179/179 after restoring the sparse-checkout research directory; initial6 missing-link errors were sparse omissions, not deleted source.

This is a bounded transport repair. Installed SDK2.4.0 differs from manifest2.1.0; no install or claim of full lock-matched MCP regression. Versioned request/response exact binding, immutable note persistence, genuine protected Hub enrollment and actual joined SQL/runtime proof remain the active next work; the v1 arbitrary-object success boundary has not been relabeled verified. No real credentials, hosted configuration or provider calls.


December4 v2 canonical custody helper freeze:25/25 bounded local tests plus strict compile pass; exact source protocol rules and independent shared vectors are in docs/contracts/COMPLIANCE-RETURN-V2.md. This is the agreed shared projection fingerprint algorithm; it leaves existing Hub source snapshot SHA unchanged. Original identity is exact across object-key reordering; unknown/invalid values are rejected, not silently dropped. No active joined-route/SQL/policy clearance claim. Next: source resolver consumer and Buddy versioned immutable persistence/actual route integration.
