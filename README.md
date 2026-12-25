# OneHub

OneHub is a responsive React + TypeScript + Vite + Tailwind + Cloudflare Workers platform connecting Education, Finance, Healthcare, Agriculture, **AION** (Multi-Domain Agentic RAG System), and public OneSafe emergency assistance.

> **Branch status:** Active Phase 1 development is on `feat/onehub-v2-ecosystem` (branched from `onehub-v2`). Production GitHub Pages deploys from `onehub-v2`; do not merge or deploy until reviewed.

## Quick start (local)

Requirements: Node.js 22+ (Node 24.12+ recommended to match Firebase SDK engines & CI), npm.

```bash
npm install
npm --prefix worker install
npm run verify   # Worker syntax check + Vitest unit/integration tests + TypeScript & Vite build
npm run dev
```

## Architecture (Phase 1)

```text
onehub/
├── src/
│   ├── components/         Reusable UI primitives (ServiceCard, ServiceDialog, StatusBadge, ...)
│   ├── config/             Navigation routes/icons and search aliases
│   ├── contexts/           ThemeContext (light & black/purple dark) and AuthContext (Firebase + custom claims)
│   ├── data/               catalog.ts (sample + official links) and emergency.ts (India 112 directory)
│   ├── domains/            education/, healthcare/, finance/, agriculture/
│   ├── features/           aion/, onesafe/, notifications/
│   ├── hooks/              useLocalState
│   ├── layouts/            AppLayout shell (collapsible mobile nav, ⌘K search, theme toggle)
│   ├── pages/              Route-level pages including public OneSafe and Admin diagnostics
│   ├── services/           apiClient.ts (centralized Worker client with diagnostic error parsing)
│   ├── types/              Shared TypeScript domain/API types
│   └── utils/              Formatting & JSON export helpers
├── worker/
│   ├── package.json        Hono + Zod + Wrangler
│   ├── wrangler.toml       Configurable GEMINI_MODEL & GEMINI_API_VERSION
│   └── src/
│       ├── index.js        Hono entry point (backward-compat POST / + versioned /api/* routes)
│       ├── middleware/     cors.js, auth.js (RS256 + 60s skew + RBAC), rateLimit.js
│       ├── routes/         health.js, ai.js, profile.js
│       ├── services/       aiService.js, geminiDiagnostics.js
│       ├── integrations/   geminiClient.js
│       └── validators/     aiSchemas.js (Zod)
├── scripts/
│   └── check-gemini-models.mjs  Safe local CLI to verify models available to your API project
├── tests/                  Vitest + React Testing Library + Worker integration tests
├── docs/                   Phase review & API documentation
├── firestore.rules         Locked down by default until Phase 5 rules review
└── supabase/               LEGACY / UNUSED (retained temporarily per review decision)
```

## Diagnosing Gemini HTTP 404 safely

Never paste your API key into chat or commit it to Git. Run locally in your own terminal:

```bash
GEMINI_API_KEY="your-key" node scripts/check-gemini-models.mjs
GEMINI_API_KEY="your-key" GEMINI_MODEL="<model-id-from-list>" node scripts/check-gemini-models.mjs --probe
```

Once you confirm a working model ID from your API project, update `GEMINI_MODEL` in Cloudflare Worker settings (or `worker/wrangler.toml`) and redeploy the Worker with explicit approval:

```bash
cd worker
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

## Worker API endpoints (Phase 1)

| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /health` | Public (allows non-browser probes) | Non-sensitive health and configuration flags |
| `GET /api/v1/health` | Public | Versioned alias of `/health` |
| `GET /api/me` | Firebase Bearer token | Returns verified `uid`, `email`, `emailVerified`, and custom-claim `role` |
| `POST /` | Firebase Bearer token + rate limit | Backward-compatible legacy AI chat endpoint |
| `POST /api/ai/chat` | Firebase Bearer token + rate limit | Validated AI chat endpoint returning sanitized errors & metadata |
| `GET /api/ai/status` | Firebase Bearer token | Returns configured model/API version & auth verification status |
| `GET /api/ai/models` | Firebase Bearer token + **admin** role | Queries Gemini `models.list` to verify eligible models |
| `GET /api/admin/overview` | Firebase Bearer token + **admin** role | Backend RBAC verification route |
| `GET /api/provider/overview` | Firebase Bearer token + **provider/admin** role | Backend RBAC verification route |

## Key safety & privacy boundaries

- **Public OneSafe (`/#/emergency`)** is accessible without sign-in or AI interaction, displays verified India national emergency numbers (`112`, `108`, `100`, `101`, `1078`, `1098`, `181`, `1930`), uses consent-only one-shot geolocation, and **does not claim to contact or dispatch emergency services**.
- **Private AI conversations:** Nothing is saved to a shared Firestore collection.
- **No frontend secrets:** `GEMINI_API_KEY` stays strictly in Cloudflare Worker Secrets.
- **Local demo storage:** Profile details, drafts, bookings, budgets, and local sample documents stay in browser `localStorage` until Phase 4/5 backend sync is approved.
- **Legacy Supabase:** `supabase/` is marked legacy/unused (`supabase/LEGACY_UNUSED.md`) and is not imported or deployed by OneHub.
