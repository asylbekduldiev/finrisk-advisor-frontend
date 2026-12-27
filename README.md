# FinRisk Advisor v3.0 — Modular, Performance-Optimized & RBAC-Secured Platform

> **Stack:** React 19 · TypeScript 5.7 · Vite 6 · React Router v7 · Redux Toolkit 2.6 · Split Context API · `react-window` · Recharts · FastAPI + Azure Cosmos DB (MongoDB API) · Azure Container Apps

FinRisk Advisor unifies **Assignments 1, 2, and 3** for *Advanced Frontend* (and the Master's thesis *«Модель прогнозирования финансовых рисков на основе нейросетевых ансамблей»*) inside one live Azure-deployed codebase featuring **7 isolated vertical feature slices (81 TypeScript modules)**, **13 lazy-loaded Vite chunks**, **2,500 Cosmos DB financial instruments**, reactive RTK async cancellation, nested dynamic routing, and **dual-layer 3-role RBAC**.

---

## System, Routing & RBAC Architecture (LO1, LO2)

![FinRisk Advisor Nested Routing and RBAC Architecture](./docs/diagrams/routing-rbac-architecture.png)

### Architectural Guarantees

- **Strict Unidirectional Layers:** `src/app/` → `src/features/<name>/index.ts` → `src/shared/`.
- **Zero Cross-Feature Imports:** Independent vertical slices (`auth`, `recommendations`, `projects`, `analytics`, `notifications`, `screener`, `admin`) never import each other directly.
- **Automated Static Verification:** `npm run check:deps` verifies **0 circular dependencies, 0 layer violations, 0 cross-feature imports** across all **81 TypeScript modules**.
- **Dual-Layer 3-Role RBAC:** Enforced in React Router (`<RequireAuth>`, `<RequireRole>`) **and** FastAPI (`Depends(require_roles(...))`) returning real HTTP 403 errors.

![FinRisk Advisor System Architecture](./docs/diagrams/system-architecture.png)

---

## Implemented Feature Slices & Route Access Matrix

| Route Pattern | Feature Slice | Responsibility | Allowed Roles |
| :--- | :--- | :--- | :--- |
| `/login` | `src/features/auth` | Split-screen Sign In / Register Gate (preserves `location.state.from`) | Public |
| `/dashboard` | `src/features/analytics` | Executive Risk KPIs & portfolio overview (eager) | All 3 roles |
| `/screener` & `/screener/:instrumentId` *(A2 + A3)* | `src/features/screener` | **2,500 Cosmos DB instruments**, RTK `createAsyncThunk` + `AbortController`, URL query sync (`?q=&sector=&maxRisk=`), `react-window`, live `<Profiler>` HUD, lazy Recharts & XAI detail route | All 3 roles |
| `/recommendations` | `src/features/recommendations` | Hybrid / IBCF / UBCF recommender, ratings & allocations (`React.lazy`) | All 3 roles |
| `/alerts` | `src/features/notifications` | Cross-feature `extraReducers` event feed, Dark/Light Split Context, API Sim (`React.lazy`) | All 3 roles |
| `/profile` | `src/features/auth` | Investor profile & fiduciary risk ceiling calibration (`React.lazy`) | All 3 roles |
| `/projects` & `/projects/:projectId` | `src/features/projects` | Investment Research Kanban & dynamic project brief (`React.lazy`) | **Admin, Manager** |
| `/visualizations` | `src/features/analytics` | Dedicated Data Visualization Studio (`React.lazy`) | **Admin, Manager** |
| `/admin/users` & `/admin/audit` *(A3)* | `src/features/admin` | Nested RBAC governance console, persistent Cosmos DB role assignment & collection audit (`React.lazy`) | **Admin only** |
| `/unauthorized` | `src/app/router` | Diagnostic 403 RBAC denial screen with role matrix | Authenticated |

### Seeded Demo Accounts (Azure Cosmos DB · Password: `Password123!`)

- **Administrator (`admin`):** `duldiyev.assylbek@astanait.edu.kz` — Full access + `/admin/*`
- **Risk Manager (`manager`):** `ali.sadyk@finrisk.kz` — `/projects/*` & `/visualizations` (403 on `/admin/*`)
- **Regular Investor (`user`):** `timur.bagdat@gmail.com` — Standard investor modules (403 on `/projects/*`, `/visualizations`, `/admin/*`)

---

## Assignment 2 Performance Benchmark Results (LO3 · Chrome CDP · 4× CPU Throttle)

| Performance Metric | `a2-v1-unoptimized` | `a2-v2-optimized` | Improvement |
| :--- | :--- | :--- | :--- |
| **Initial JS Bundle (Raw)** | 846.47 KB (1 chunk) | **354.57 KB** (12 chunks) | **-58.1%** |
| **Initial JS Bundle (Gzipped)** | 239.64 KB | **111.24 KB** | **-53.6%** |
| **Live DOM Nodes Mounted** | 40,223 | **468** | **-98.8%** (`86×`) |
| **Initial React Commit (`actualDuration`)** | 214.8 ms | **12.5 ms** | **-94.2%** (`17.2×`) |
| **JS Heap Memory Used** | 21.32 MB | **7.58 MB** | **-64.4%** |
| **Wasted Row Renders (5 Unrelated Ticks)** | 12,500 | **0** | **-100.0%** |
| **Reset Filter → 2,500 Rows Commit** | 166.5 ms | **2.8 ms** | **-98.3%** (`59.5×`) |

![Before vs After Benchmark Comparison](./docs/screenshots/a2-benchmark-comparison.png)

---

## Quick Start & Automated Verification

```bash
npm install --legacy-peer-deps
cp .env.example .env
npm run dev
```

```bash
npm run check:deps                    # 81 TS modules: 0 cycles, 0 layer/cross-feature violations
npm run lint                          # ESLint 9 + barrel encapsulation rule (@features/*/* blocked)
npm run build                         # Strict TypeScript (tsc -b) + Vite 13-chunk production build
node benchmarks/verify-a3-rbac.mjs    # Chrome CDP E2E: 10/10 RBAC, URL query & dynamic route tests
node benchmarks/profile-chrome.mjs a2-v2-optimized   # Assignment 2 4x CPU profiling harness
```

---

## Azure Cloud Deployment (Live on Azure Container Apps · `germanywestcentral`)

- **Live Frontend (Vite React SPA):** `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`
- **Live Backend (FastAPI + CF Engine):** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`
- **Live OpenAPI Swagger Docs:** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io/docs`
- **Persistent Database:** **Azure Cosmos DB for MongoDB** (`cosmos-finrisk-advisor` → `finrisk_db`)
- **CI Pipeline:** [.github/workflows/ci-cd.yml](./.github/workflows/ci-cd.yml) · **Nginx SPA Fallback:** [deploy/nginx.conf](./deploy/nginx.conf)

---

## Deliverables Included

- **Assignment 1 (LO1 — `v1-assignment-1`):** [Markdown](./docs/Assignment_1_Technical_Report.md) · [Word](./docs/Assignment_1_Technical_Report.docx) · [PDF](./docs/Assignment_1_Technical_Report.pdf) · [Defense Guide](./docs/Oral_Defense_Guide.md)
- **Assignment 2 (LO3 — `a2-v1-unoptimized` → `a2-v2-optimized`):** [Markdown](./docs/Assignment_2_Technical_Report.md) · [Word](./docs/Assignment_2_Technical_Report.docx) · [PDF](./docs/Assignment_2_Technical_Report.pdf) · [Defense Guide (RU)](./docs/Assignment_2_Defense_RU.md)
- **Assignment 3 (LO1, LO2 — `v3-assignment-3`):** [Markdown](./docs/Assignment_3_Technical_Report.md) · [Word](./docs/Assignment_3_Technical_Report.docx) · [PDF](./docs/Assignment_3_Technical_Report.pdf) · [Routing & RBAC Diagram](./docs/diagrams/routing-rbac-architecture.png) · [Defense Guide (RU)](./docs/Assignment_3_Defense_RU.md)
- **Verification Artifacts:** [benchmarks/results-a3-rbac.json](./benchmarks/results-a3-rbac.json) · [benchmarks/verify-a3-rbac.mjs](./benchmarks/verify-a3-rbac.mjs) · [docs/screenshots/](./docs/screenshots/)

---

## Generative AI Acknowledgment

In accordance with the Astana IT University *Advanced Frontend* syllabus policy, generative AI assistance was used for architectural brainstorming, React/TypeScript/FastAPI scaffolding, Chrome CDP profiling and E2E scripts, diagram rendering, and documentation formatting. All code, empirical profiling measurements, RBAC security tests, boundary checks, and Azure deployments were independently verified and mastered for individual oral defense.
