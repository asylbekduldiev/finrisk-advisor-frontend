# FinRisk Advisor v2.0 — Modular Frontend Application Architecture

> **Student:** Duldiyev Assylbek (`CSE-2603M`)  
> **Course:** AF — Advanced Frontend (7M06105 Computer Science & Engineering, Astana IT University)  
> **Assignment:** Assignment 1 — Design and Implementation of a Modular Frontend Application Architecture (LO1)  
> **Master's Thesis Alignment:** *«Модель прогнозирования финансовых рисков на основе нейросетевых ансамблей»*  
> **Stack:** React 19 · TypeScript 5.7 · Vite 6 · Redux Toolkit 2.6 · Split Context API · FastAPI + MongoDB · Azure Cloud

FinRisk Advisor v2.0 replaces a legacy 1,868-line monolithic vanilla HTML dashboard with a strict **Feature-Based Modular React Architecture** integrated directly with the FinRisk FastAPI + MongoDB + Neural Network Ensemble (`LSTM + FinBERT + XGBoost`) backend.

---

## System Architecture

![FinRisk Advisor System Architecture](./docs/diagrams/system-architecture.png)

### Architectural Guarantees

- **Strict Unidirectional Layers:** `src/app/` → `src/features/<name>/index.ts` → `src/shared/`.
- **Zero Cross-Feature Imports:** Independent vertical slices (`auth`, `recommendations`, `analytics`, `notifications`) never import each other directly.
- **Decoupled Event-Driven Reactivity:** Allocating capital or rating an asset in `features/recommendations` dispatches typed actions from `src/shared/events/domainEvents.ts` consumed by `features/analytics` and `features/notifications` via Redux `extraReducers`.
- **Automated Static Verification:** `npm run check:deps` verifies **0 circular dependencies, 0 layer violations, 0 cross-feature imports** across all 46 TypeScript modules.

![Unidirectional Async Risk Flow](./docs/diagrams/async-data-flow.png)

---

## Implemented Modules

| Feature Slice | Responsibility | FastAPI Endpoints |
| :--- | :--- | :--- |
| `src/features/auth` | JWT authentication, seeded investor personas, fiduciary risk-ceiling calibration | `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `PUT /auth/me/risk-profile` |
| `src/features/recommendations` | Hybrid / IBCF / UBCF recommendation switcher, 240 ms debounced search, XAI risk modal (`LSTM + FinBERT + XGBoost`), ratings & allocations | `GET /recommendations/{hybrid,collaborative/item-based,collaborative/user-based}`, `POST /interactions` |
| `src/features/analytics` | Weighted portfolio risk KPIs, SVG Holdings Risk vs. Ceiling chart, Sector Allocation donut, CF matrix stats & cache rebuild | `GET /interactions/my-portfolio`, `GET /recommendations/matrix-stats`, `POST /recommendations/rebuild-cache` |
| `src/features/notifications` | Cross-feature event audit feed, Light/Dark & Density settings (Split Context), runtime API Network Simulator | `GET /interactions/my-history` |

---

## Quick Start

### 1. Run Frontend Locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. If the FastAPI backend is not running locally, the client automatically falls back to deterministic FinRisk seed data (`KSPI`, `AAPL`, `NVDA`, `KZBOND_10Y`, `MSFT`, `KMGZ`, `GLD`, `BTC-ETF`).

### 2. Connect Live FastAPI + MongoDB Backend (Optional)

```bash
cd /Users/asylbekduldiev/Developer/finrisk_recommendation_platform
docker-compose up -d
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

Default seeded account: `duldiyev.assylbek@astanait.edu.kz` / `Password123!`.

### 3. Automated Verification Commands

```bash
npm run check:deps   # Zero circular deps, zero layer & feature-isolation violations
npm run lint         # ESLint 9 + barrel encapsulation rule (@features/*/* blocked)
npm run build        # Strict TypeScript (tsc -b) + Vite production bundle
```

---

## Azure Cloud Deployment (Live on Azure Container Apps · `germanywestcentral`)

- **Live Frontend (Vite React SPA):** `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`
- **Live Backend (FastAPI + CF Engine):** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`
- **Live OpenAPI Swagger Docs:** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io/docs`
- **CI Pipeline:** [.github/workflows/ci-cd.yml](./.github/workflows/ci-cd.yml) runs `check:deps`, `lint`, and `build` on every push/PR.
- **Containerization & Provisioning:** [Dockerfile](./Dockerfile), [deploy/nginx.conf](./deploy/nginx.conf), and [deploy/azure-deploy.sh](./deploy/azure-deploy.sh)

---

## Deliverables Included

- Technical Report (5–7 pages): [Markdown](./docs/Assignment_1_Technical_Report.md) · [Word (.docx)](./docs/Assignment_1_Technical_Report.docx) · [PDF](./docs/Assignment_1_Technical_Report.pdf)
- System Diagrams: [system-architecture.png](./docs/diagrams/system-architecture.png) · [async-data-flow.png](./docs/diagrams/async-data-flow.png)
- Oral Defense Script: [Oral_Defense_Guide.md](./docs/Oral_Defense_Guide.md)

---

## Generative AI Acknowledgment

In accordance with the Astana IT University *Advanced Frontend* syllabus policy, generative AI assistance was used for architectural brainstorming, React/TypeScript scaffolding, diagram rendering, and documentation formatting. All code, API integrations, boundary checks, and architectural evaluations were independently reviewed and mastered for individual oral defense.
