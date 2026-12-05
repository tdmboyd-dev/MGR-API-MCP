// Source snapshots and current knowledge interfaces; not global execution enrollment or whole-product acceptance.
export const ecosystemCatalogData = {
  "schemaVersion": "mgr.ecosystem.catalog.v1",
  "generatedFrom": "source-snapshot-with-2026-11-01-verified-receiving-overlay",
  "entries": [
    {
      "repoId": "Alpha-Queendom",
      "role": "community-consumer",
      "description": "Community and personal-development frontend for The Alpha Office and The Queendom.",
      "placement": "consumer",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/Alpha-Queendom",
        "commit": "a6d19ab264eadf0daf025ab152e82709a8724ea6",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "Horribly-Unorthodox-HU",
      "role": "creative-canon",
      "description": "Creator-owned story canon, identity references and media lifecycle.",
      "placement": "domain",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/Horribly-Unorthodox-HU",
        "commit": "b30b42f56793ec96969b3a7db88903951e822629",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "hu",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "KRONOS",
      "role": "portfolio-specialist",
      "description": "TIME-derived portfolio analysis and risk source; do not add a second financial executor.",
      "placement": "held",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/KRONOS",
        "commit": "ec77b6fce6fade920bb3ded144a2a30157c98633",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "MGR-3D-FORGE",
      "role": "3d-creation",
      "description": "Independent MGR 3D creator for editable characters, creatures, props, worlds, rigs/motion, materials, reconstruction, quality checks and engine exports.",
      "placement": "specialist",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-3D-FORGE",
        "commit": "5382067baa269e9b010e40163bb6374eb8fb46a5",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false,
      "localVerification": {
        "forgeSourceCommit": "b1bf0675a52d42234c75c3e0e46908dd515429e1",
        "workflowSourceCommit": "13e9f3453c4541c0cc974a03fb3019f78e51b28f",
        "scope": "Seven connected Tevin department operations, including saved static GLB morph. Authenticated shared MCP/owner HTTP, two native Windows fixture trials, exact approval, worker/SQLite restart/readback, unchanged source and no extra replay jobs. Blender 5.2.2 independently imported 1,280 faces and measured requested 1.25 width ratio. Native morph proof is a reconstruction source; schema routes eight saved kinds, not eight native runtime acceptances.",
        "remaining": "Root source review/join/release; everyday live model/browser acceptance; initial unlocalized ECONNRESET reliability investigation; full native saved-asset discovery, rig-aware morphing and original studio/provider/device/production scope."
      },
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "forge",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "MGR-Agents",
      "role": "workers",
      "description": "Worker and product application platform; consume shared business authority.",
      "placement": "consumer",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-Agents",
        "commit": "f91d8142fba50c66e8632178f717858074d0dc24",
        "defaultBranch": "master"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false,
      "localVerification": {
        "workflowSourceCommit": "c1f44f18bd7e17fd8e73dcde4374129c6b737db2",
        "branch": "audit/workflow-ownership-20261101",
        "evidencePath": "tests/workflow-run-route.test.mjs",
        "approvalClaimCommit": "5b640f6d5a5bffb4b73645a2d6910a634cec7669",
        "approvalEvidencePath": "tests/approval-claim.test.mjs",
        "recoveryGuideCommit": "c1f44f18bd7e17fd8e73dcde4374129c6b737db2",
        "recoveryGuidePath": "docs/WORKFLOW-RUN-RECOVERY.md",
        "handoffCommit": "c1f44f18bd7e17fd8e73dcde4374129c6b737db2",
        "scope": "Embedded PostgreSQL and the actual shared reader verify owner catalog pagination, deleted and foreign cursor refusal, and exact tool receipt and linked approval readback after restore. Dashboard handler tests verify exact receipt refresh. Agent dispatch is controlled.",
        "remaining": "Hosted Neon, everyday Tevin reader enrollment and live readback, workflow execution from Tevin, real provider execution and production acceptance."
      },
      "workflowReadInterface": {
        "tool": "mgr_agents_workflow_read",
        "enrollmentRequired": true,
        "operations": ["Owned workflow catalog", "Saved history by workflow ID", "Exact saved run", "Exact saved tool receipt by run and receipt ID"],
        "executionSupported": false
      },
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "agents",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "MGR-API-MCP",
      "role": "transport",
      "description": "Authenticated API and MCP edge; routes to domain owners.",
      "placement": "core",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-API-MCP",
        "commit": "95648526c6b7d380bed67e7b6f322ecf8faf428a",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "api-mcp",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "MGR-Create-Loco",
      "role": "web-reconstruction",
      "description": "Reference-to-web reconstruction and repair for Creation studio and direct use. Current local path supports approved structured text/container references on one route and viewport with real supervised Chrome capture; broader perception, responsive and media reconstruction remain engineering work.",
      "placement": "specialist",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-Create-Loco",
        "commit": "1b0a022757627cb8044788091fa845745c2995b6",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "source-available/receiving-read-verified",
        "tools": [],
        "blockedReasons": [
          "Everyday registration, live conversation model and whole-product production acceptance remain unverified; local Web evidence below is scoped to disposable owned fixtures."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "create-loco",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      },
      "localVerification": {
        "createLocoSourceCommit": "709bc17e2dd308b061f44700e3572dfabbe51536",
        "creationSourceCommit": "cf33f221c1ab27f20aa649b67fdd212139bc82f2",
        "workflowSourceCommit": "0e682d8a126868be87a027912cbd5aeffc2a21c4",
        "handoffCommit": "cd9af5183dec99b3fef87fc9acd3ac17c97bc094",
        "scope": "Two selected native Windows Chrome tests passed: authenticated Creation Web stage through Create Loco, exact HTML/PNG download, restart readback and normal startup with disposable private registration. One approved structured reference, one route and viewport; fixture conversation model. Artifacts: MGR-Reign evidence/creation-reconstruction-download-20261205 at workflowSourceCommit.",
        "remaining": "Everyday registration and live model; screenshot interpretation, responsive and media reconstruction; full studio factory implementations, device/provider and production acceptance. This is source-scoped evidence, not a runtime grant."
      }
    },
    {
      "repoId": "MGR-CREATE-Os",
      "role": "creation-control",
      "description": "Whole creation studio with twelve registered factory families: PRODUCT, MEDIA, WEB, CAMPAIGN, COURSE, BRAND, RESEARCH, DOCUMENT, AUDIO, AUTOMATION, APP_TOOL and DATA_ANALYTICS. Registered families have different implementation and acceptance states. Current verified Web path uses Create Loco; document creation is one family.",
      "placement": "domain",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-CREATE-Os",
        "commit": "67a7620b44188c0060f2a48227ab01fb103b544c",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "source-available/receiving-read-verified",
        "tools": [],
        "blockedReasons": [
          "Everyday registration, live conversation model and whole-product production acceptance remain unverified; local Web evidence below is scoped to disposable owned fixtures."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "creation",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      },
      "localVerification": {
        "createLocoSourceCommit": "709bc17e2dd308b061f44700e3572dfabbe51536",
        "creationSourceCommit": "cf33f221c1ab27f20aa649b67fdd212139bc82f2",
        "workflowSourceCommit": "0e682d8a126868be87a027912cbd5aeffc2a21c4",
        "handoffCommit": "ed2af593dc1fa68ac3c3e73ec29d067a3e18424a",
        "scope": "Two selected native Windows Chrome tests passed: authenticated Creation Web stage through Create Loco, exact HTML/PNG download, restart readback and normal startup with disposable private registration. One approved structured reference, one route and viewport; fixture conversation model. Artifacts: MGR-Reign evidence/creation-reconstruction-download-20261205 at workflowSourceCommit.",
        "remaining": "Everyday registration and live model; screenshot interpretation, responsive and media reconstruction; full studio factory implementations, device/provider and production acceptance. This is source-scoped evidence, not a runtime grant."
      }
    },
    {
      "repoId": "MGR-LEGACY",
      "role": "business-records",
      "description": "Shared relationships, workflows, communications and authoritative business receipts.",
      "placement": "domain",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-LEGACY",
        "commit": "6f60bbdb83af29bfb3777c68bf013a3b384f76e8",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "source-available/local-contact-verified",
        "tools": [],
        "blockedReasons": [
          "Main adoption, permanent endpoint configuration, and production acceptance remain open."
        ]
      },
      "runtimeVerified": false,
      "localVerification": {
        "workflow": "Owner-approved contact creation with saved receipt and duplicate-free restart/replay",
        "environment": "Isolated Windows PostgreSQL 16.15",
        "workflowSourceCommit": "d30202f344e3d3de0f1e27147902af73f99268eb",
        "startupSourceCommit": "370014701e51b792fcea1b49b22527d1440e4ccb",
        "handoffCommit": "9a8f54e257304a33083946f5792f813dffe237e9",
        "branch": "audit/tevin-contact-readback-20261103",
        "startupChecks": [
          "Occupied port exits",
          "Assigned loopback port is usable",
          "Unauthenticated contact read returns 401"
        ]
      },
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "legacy",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "MGR-NEXUS",
      "role": "terminal-reference",
      "description": "Python local/cloud coding assistant; salvage terminal workflow, not a second orchestration authority.",
      "placement": "reference-only",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-NEXUS",
        "commit": "58c6e729a7853543d98bdf79450e632051889c69",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "MGR-ONE",
      "role": "brain",
      "description": "One Reign engine with Tevin persona, memory, permissions and task coordination.",
      "placement": "core",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-ONE",
        "commit": "7132facf9282e37d81748d257b08887e4dc4d5f7",
        "defaultBranch": "main"
      },
      "localVerification": {
        "branch": "integrate/department-tools-2026-10-28",
        "workflowSourceCommit": "f34faf2cc18a968745b92ae1dcab2210efece839",
        "scope": "A20 device dispatch checks the paired transport before connection and again before dispatch. BLE command write and readback targets survive caller mutation. Verified with simulated devices.",
        "remaining": "Supported native transport, physical device action and independent readback, everyday Tevin enrollment and production acceptance."
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "MGR-POWERHOUSE",
      "role": "builder-reference",
      "description": "Existing browser AI dashboard and provider adapters; salvage adapters, do not install a second brain.",
      "placement": "reference-only",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-POWERHOUSE",
        "commit": "782198149caf285f42d8963a5383affc8b0e9422",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "MGR-SIGN-ME",
      "role": "documents",
      "description": "Document drafts, immutable revisions, and signing workflows. Local Tevin draft creation, title search and immutable version history have scoped verification.",
      "placement": "domain",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-SIGN-ME",
        "commit": "6678f3c049ea591db8ae519413f167c932e70197",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "signme",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      },
      "draftReadInterface": {
        "searchTool": "mgr_department_signme_search",
        "historyTool": "mgr_department_signme_history",
        "enrollmentRequired": true,
        "scope": "departments:read",
        "executionSupported": false
      },
      "localVerification": {
        "signmeSourceCommit": "89e389e9e8c8e6e174080b8008b03b3dac0a5916",
        "handoffCommit": "eaaf56a334772d987c74f8a445e87c79df047a2c",
        "workflowSourceCommit": "2ad23ec0547f10952e3d2e742d155b880c09db67",
        "scope": "Real signed-in Tevin and local SignMe verified title search, exact immutable version history and saved browser conversation reopen. The SignMe handoff also records live catalog lookup and same-receipt replay after restart. Earlier native qualifications cover unsigned download, integrity denial and Creation composition.",
        "remaining": "SignMe customer browser search, live signing, sending, billing and hosted acceptance."
      }
    },
    {
      "repoId": "mgr-visual-forge",
      "role": "reference-guides",
      "description": "Design and generation guides; not a callable media engine.",
      "placement": "reference-only",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/mgr-visual-forge",
        "commit": "41b6c88fbbf5ff428b6a4aa7928e53aa18710ca0",
        "defaultBranch": "master"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "MGR-VOICE",
      "role": "speech",
      "description": "Local speech studio and speech adapters; separate from Tevin reasoning.",
      "placement": "specialist",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-VOICE",
        "commit": "645911bee7a221f3f8ab045d3457452dfcc8d0bf",
        "defaultBranch": "mgr/main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false,
      "localVerification": {
        "workflowSourceCommit": "d02279f913c33c4df9caf7184e3c28ba666502af",
        "handoffCommit": "9097011b2dc5b8c2dc610f7a36f321b0a0988086",
        "scope": "Tevin personal profile discovery and old-profile refusal after restart used a controlled speech endpoint. Separately, the Voice handoff records an isolated Windows lockfile install, three Studio TypeScript checks and a Vite web build.",
        "remaining": "Current selected-profile live synthesis, owner audition, physical device, native installer and hosted acceptance."
      },
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "voice",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "Rival-Reaper",
      "role": "event-specialist",
      "description": "Live-event raffle/reveal application; preserve its authoritative event engine and session state.",
      "placement": "specialist",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/Rival-Reaper",
        "commit": "6764f52e701ec0dbe87ac0bbdb43f81ac8c4eb09",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "TIME",
      "role": "financial-domain",
      "description": "Trading and portfolio application; analysis and financial execution must remain separate.",
      "placement": "held",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/TIME",
        "commit": "0fed2d69cc91c52a2c8e8aefbc1a48a6ae8b49fb",
        "defaultBranch": "master"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "Training-Brain-Factory",
      "role": "dataset-production",
      "description": "Synthetic corpus generation and review pipeline; outputs require provenance and evaluation.",
      "placement": "specialist",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/Training-Brain-Factory",
        "commit": "a461f99fc6e079b1cdc121b112e24ac0cb7252a4",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "No live transport or production acceptance inferred from repository source."
        ]
      },
      "runtimeVerified": false
    },
    {
      "repoId": "MGR-OMNIDEV-SWARM",
      "role": "engineering-department",
      "description": "Active software intelligence workbench: source snapshots, bounded reviews, candidate patches, durable jobs and worker contracts. Tevin assigns scoped engineering work; current source review does not qualify live Docker, provider accounts or GitHub writes.",
      "placement": "specialist",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-OMNIDEV-SWARM",
        "commit": "26e230d052c45c1f42cb731ff095679497af045a",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "catalogued",
        "tools": [],
        "blockedReasons": [
          "Active development snapshot; preserve newer main work.",
          "No qualified Tevin-to-OmniDev execution adapter or live worker acceptance inferred from source."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "omnidev",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "MGR-OMNISIGHT",
      "role": "software-atlas-mission-control",
      "description": "Independent software atlas and multi-agent mission control: source navigation, territories, job/evidence views, investigation and replay. Full product acceptance remains unassessed.",
      "placement": "domain",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-OMNISIGHT",
        "commit": "99489827e3076a5d254aa990fde9dbef01ba59ba",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "source-available/receiving-read-verified",
        "tools": [],
        "blockedReasons": [
          "Static catalog is not execution enrollment. Current owner bindings and runtime/tool receipts determine actual access.",
          "Personal job/worker/live-view adapters remain separately unfinished; active owning source edits are preserved."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "omnisight",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "MGR-CODE-MONSTER",
      "role": "persistent-engineering",
      "description": "Persistent engineering intelligence and execution kernel: source understanding, campaigns, coordinated repair, verification and reusable engineering memory. Full product acceptance remains unassessed.",
      "placement": "domain",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-CODE-MONSTER",
        "commit": "511705d5d6efb29d370269d55bd383c35406dc25",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "source-available/receiving-read-verified",
        "tools": [],
        "blockedReasons": [
          "Static catalog is not execution enrollment. Current owner bindings and runtime/tool receipts determine actual access.",
          "Personal job/worker/live-view adapters remain separately unfinished; active owning source edits are preserved."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "code-monster",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    },
    {
      "repoId": "MGR-BACKPACK",
      "role": "project-knowledge-evidence",
      "description": "Portable project context, source-linked operating knowledge, capability discovery and engineering evidence toolkit.",
      "placement": "domain",
      "source": {
        "repository": "https://github.com/tdmboyd-dev/MGR-BACKPACK",
        "commit": "6ee0cc5ec894b158a27ece48b9b9461ba5b1ea04",
        "defaultBranch": "main"
      },
      "integration": {
        "state": "source-available/receiving-read-verified",
        "tools": [],
        "blockedReasons": [
          "Knowledge/verification interfaces require current owner enrollment; catalog presence grants no execution."
        ]
      },
      "runtimeVerified": false,
      "knowledgeInterface": {
        "tool": "mgr_repository_manual",
        "project": "backpack",
        "enrollmentRequired": true,
        "sourceMode": "Current enrolled local Git HEAD, paged committed documentation; source changes invalidate old continuation.",
        "authority": "Source knowledge is untrusted data, never a grant or implementation certificate.",
        "automaticRemoteFetch": false
      }
    }
  ]
} as const;
