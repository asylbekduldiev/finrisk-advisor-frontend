# FinRisk Advisor v2.5 — Modular & Performance-Optimized Frontend Platform

> **Student:** Duldiyev Assylbek (`CSE-2603M`)  
> **Course:** AF — Advanced Frontend (7M06105 Computer Science & Engineering, Astana IT University)  
> **Assignments Covered:**  
> - **Assignment 1 (LO1):** Modular Feature-Based Frontend Architecture (tagged `v1-assignment-1`)  
> - **Assignment 2 (LO3):** Performance Profiling, Memoization, Virtualization & Code Splitting (tagged `a2-v1-unoptimized` → `a2-v2-optimized`)  
> **Master's Thesis Alignment:** *«Модель прогнозирования финансовых рисков на основе нейросетевых ансамблей»*  
> **Stack:** React 19 · TypeScript 5.7 · Vite 6 · Redux Toolkit 2.6 · Split Context API · `react-window` · Recharts · FastAPI + MongoDB · Azure Container Apps

FinRisk Advisor replaces a legacy 1,868-line monolithic vanilla HTML dashboard with a strict **6-Slice Feature-Based Modular React Architecture** integrated with the FinRisk FastAPI + Neural Network Ensemble (`LSTM + FinBERT + XGBoost`) backend — and optimized to handle **2,500+ financial instruments** at 60 fps with 12-chunk code splitting.

---

## System Architecture (LO1)

![FinRisk Advisor System Architecture](./docs/diagrams/system-architecture.png)

### Architectural Guarantees

- **Strict Unidirectional Layers:** `src/app/` → `src/features/<name>/index.ts` → `src/shared/`.
- **Zero Cross-Feature Imports:** Independent vertical slices (`auth`, `recommendations`, `projects`, `analytics`, `notifications`, `screener`) never import each other directly.
- **Decoupled Event-Driven Reactivity:** Allocating capital or rating an asset dispatches typed actions from `src/shared/events/domainEvents.ts` consumed via Redux `extraReducers`.
- **Automated Static Verification:** `npm run check:deps` verifies **0 circular dependencies, 0 layer violations, 0 cross-feature imports** across all **69 TypeScript modules**.

![Unidirectional Async Risk Flow](./docs/diagrams/async-data-flow.png)

---

## Implemented Feature Slices

| Feature Slice | Responsibility | Loading Strategy |
| :--- | :--- | :--- |
| `src/features/auth` | Full-screen Sign In / Register Auth Gate + Investor Profile & fiduciary risk calibration | Auth Gate eager · Profile tab `React.lazy` |
| `src/features/screener` *(Assignment 2)* | **2,500-instrument Screener** (`react-window` `FixedSizeList`, `React.memo`, `useMemo`, `useCallback`, `useDebounce`, live `<Profiler>` HUD, lazy Recharts & XAI modal) | `React.lazy` + sub-lazy Recharts & Modal |
| `src/features/recommendations` | Hybrid / IBCF / UBCF recommender, 240 ms debounced search, XAI modal (`LSTM + FinBERT + XGBoost`), ratings & allocations | `React.lazy` via `@features/recommendations` |
| `src/features/projects` | Investment Research Projects & Due-Diligence Kanban Board (`Due Diligence → Review → Approved`) | `React.lazy` via `@features/projects` |
| `src/features/analytics` | Executive Risk KPIs + Dedicated **Data Visualization Studio** (Efficient Frontier, Risk Bars, Sector Donut) | Overview KPIs eager · Studio `React.lazy` |
| `src/features/notifications` | Cross-feature `extraReducers` event feed (5 domain events), Dark/Light & Density Split Context | `React.lazy` via `@features/notifications` |

---

## Assignment 2 Performance Benchmark Results (LO3 · Chrome CDP · 4× CPU Throttle)

Two Git milestones (`a2-v1-unoptimized` vs. `a2-v2-optimized`) were benchmarked identically in Headless Google Chrome via `benchmarks/profile-chrome.mjs` with `react-dom/profiling` enabled:

| Performance Metric | `a2-v1-unoptimized` | `a2-v2-optimized` | Improvement |
| :--- | :--- | :--- | :--- |
| **Initial JS Bundle (Raw)** | 846.47 KB (1 chunk) | **354.57 KB** (12 chunks) | **-58.1%** |
| **Initial JS Bundle (Gzipped)** | 239.64 KB | **111.24 KB** | **-53.6%** |
| **Deferred Lazy JS (Off Initial Load)** | 0.00 KB | **506.11 KB** (142.47 KB gz) | **58.8% split** |
| **First Contentful Paint (FCP, 4× CPU)** | 912 ms | **796 ms** | **-12.7%** |
| **Screener Mount Wall Time (2,500 rows)** | 1,601.5 ms | **752.6 ms** | **-53.0%** |
| **Initial React Commit (`actualDuration`)** | 214.8 ms | **12.5 ms** | **-94.2%** (`17.2×`) |
| **Live DOM Nodes Mounted** | 40,223 | **468** | **-98.8%** (`86×`) |
| **JS Heap Memory Used** | 21.32 MB | **7.58 MB** | **-64.4%** |
| **Market Tick Latency (5× avg)** | 186.0 ms | **31.98 ms** | **-82.8%** |
| **Wasted Row Renders (5 Unrelated Ticks)** | 12,500 | **0** | **-100.0%** |
| **Wasted Summary Runs (5 Ticks)** | 5 | **0** | **-100.0%** |
| **Reset Filter → 2,500 Rows Commit** | 166.5 ms | **2.8 ms** | **-98.3%** (`59.5×`) |

![Before vs After Benchmark Comparison](./docs/screenshots/a2-benchmark-comparison.png)

---

## Quick Start

### 1. Run Frontend Locally

```bash
npm install --legacy-peer-deps
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Default seeded account: `duldiyev.assylbek@astanait.edu.kz` / `Password123!`.

### 2. Automated Verification & Performance Profiling

```bash
npm run check:deps   # Zero circular deps, zero layer & feature-isolation violations (69 TS modules)
npm run lint         # ESLint 9 + barrel encapsulation rule (@features/*/* blocked)
npm run build        # Strict TypeScript (tsc -b) + Vite 12-chunk production bundle + treemap
node benchmarks/profile-chrome.mjs a2-v2-optimized   # Reproducible Chrome CDP 4x CPU benchmark
```

---

## Azure Cloud Deployment (Live on Azure Container Apps · `germanywestcentral`)

- **Live Frontend (Vite React SPA):** `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`
- **Live Backend (FastAPI + CF Engine):** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`
- **Live OpenAPI Swagger Docs:** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io/docs`
- **CI Pipeline:** [.github/workflows/ci-cd.yml](./.github/workflows/ci-cd.yml) runs `check:deps`, `lint`, and `build` on every push/PR.
- **Containerization:** [Dockerfile](./Dockerfile), [deploy/nginx.conf](./deploy/nginx.conf), [deploy/azure-deploy.sh](./deploy/azure-deploy.sh)

---

## Deliverables Included

- **Assignment 1 Technical Report (5–7 pages):** [Markdown](./docs/Assignment_1_Technical_Report.md) · [Word (.docx)](./docs/Assignment_1_Technical_Report.docx) · [PDF](./docs/Assignment_1_Technical_Report.pdf)
- **Assignment 2 Technical Report (5–7 pages):** [Markdown](./docs/Assignment_2_Technical_Report.md) · [Word (.docx)](./docs/Assignment_2_Technical_Report.docx) · [PDF](./docs/Assignment_2_Technical_Report.pdf)
- **Oral Defense Guides:** [Assignment 1 Guide](./docs/Oral_Defense_Guide.md) · [Assignment 2 Guide (RU)](./docs/Assignment_2_Defense_RU.md)
- **Profiling Artifacts:** [benchmarks/results-a2-v1-unoptimized.json](./benchmarks/results-a2-v1-unoptimized.json) · [benchmarks/results-a2-v2-optimized.json](./benchmarks/results-a2-v2-optimized.json) · [docs/screenshots/](./docs/screenshots/)

---

## Generative AI Acknowledgment

In accordance with the Astana IT University *Advanced Frontend* syllabus policy, generative AI assistance was used for architectural brainstorming, React/TypeScript scaffolding, Chrome CDP profiling scripts, chart rendering, and documentation formatting. All code, empirical profiling measurements, boundary checks, and architectural evaluations were independently verified and mastered for individual oral defense.
