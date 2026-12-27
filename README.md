# FinRisk Advisor — Institutional Risk & Portfolio Intelligence Platform

> **Stack:** React 19 · TypeScript 5.7 · Vite 6 · React Router v7 · Redux Toolkit · `react-window` · Recharts · FastAPI · Azure Cosmos DB (MongoDB API) · Azure Container Apps

FinRisk Advisor is an institutional portfolio risk analytics and recommendation platform combining neural ensemble risk forecasting (**LSTM, FinBERT, XGBoost**), collaborative filtering, a virtualized 2,500+ instrument market screener, due-diligence research workflows, and dual-layer role-based access control.

---

## Architecture

![FinRisk Advisor Routing and Access Control Architecture](./docs/diagrams/routing-rbac-architecture.png)

- **Feature-Based Modular Layers:** `src/app/` → `src/features/<slice>/index.ts` → `src/shared/`
- **Isolated Feature Slices (7):** `auth`, `analytics`, `recommendations`, `screener`, `projects`, `notifications`, `admin`
- **Performance & Code Splitting:** `react-window` virtualized grids, targeted memoization, and route-level `React.lazy` chunks served via Nginx with immutable asset caching
- **Security:** JWT authentication and dual-layer RBAC (`Administrator`, `Risk Manager`, `Investor`) enforced in both client routes and FastAPI dependencies

---

## Modules & Access Matrix

| Route | Module | Access |
| :--- | :--- | :--- |
| `/login` | Authentication Gate | Public |
| `/dashboard` | Portfolio Overview | Administrator, Risk Manager, Investor |
| `/screener` & `/screener/:instrumentId` | Market & Risk Screener (2,500+ instruments) | Administrator, Risk Manager, Investor |
| `/recommendations` | Risk-Aware Recommendations | Administrator, Risk Manager, Investor |
| `/alerts` | Notifications & Preferences | Administrator, Risk Manager, Investor |
| `/profile` | Account & Risk Profile | Administrator, Risk Manager, Investor |
| `/projects` & `/projects/:projectId` | Research & Tasks | Administrator, Risk Manager |
| `/visualizations` | Analytics Studio | Administrator, Risk Manager |
| `/admin/users` & `/admin/audit` | Workspace Administration | Administrator |

---

## Local Development & Verification

```bash
npm install --legacy-peer-deps
cp .env.example .env
npm run dev
```

```bash
npm run check:deps      # Verify unidirectional architecture & zero cycles
npm run lint            # ESLint 9 & barrel encapsulation checks
npm run build           # TypeScript strict check + production Vite build
ANALYZE=true npm run build  # Optional Rollup bundle treemap
```

---

## Cloud Deployment (Azure Container Apps · `germanywestcentral`)

- **Web Application:** `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`
- **REST API & OpenAPI Docs:** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io/docs`
- **Database:** Azure Cosmos DB for MongoDB (`finrisk_db`)
- **CI Pipeline:** [.github/workflows/ci-cd.yml](./.github/workflows/ci-cd.yml) · **Nginx Config:** [deploy/nginx.conf](./deploy/nginx.conf)
