# Technical Report: Design and Implementation of a Modular Frontend Application Architecture

**Student:** Duldiyev Assylbek (`CSE-2603M`)  
**Course:** AF — Advanced Frontend (7M06105 — Computer Science and Engineering)  
**Institution:** Astana IT University, School of Software Engineering  
**Assignment:** Assignment 1 (Weight: 20 points, Related Learning Outcome: LO1)  
**Application:** **FinRisk Advisor** — Modular Risk-Aware Investment Analytics Frontend  
**Master's Thesis Alignment:** *«Модель прогнозирования финансовых рисков на основе нейросетевых ансамблей»*  
**Framework Track:** React 19 + TypeScript 5.7 + Vite 6 + Redux Toolkit 2.6 + Split Context API  
**Date:** December 2026

---

## 1. Executive Summary & Requirements Analysis

Financial advisory and risk analytics dashboards routinely degrade in maintainability when UI presentation, investment state orchestration, and backend API access collapse into monolithic scripts. Prior to this assignment, the operational frontend for the author's Master's thesis platform (**FinRisk Advisor**) consisted of a single 1,868-line vanilla HTML/JavaScript file (`backend/app/static/index.html`) directly coupled to DOM manipulation and inline `fetch()` calls.

This report documents the architectural redesign, modular React implementation, and comparative evaluation of **FinRisk Advisor Frontend v2.0**, engineered to satisfy **Learning Outcome 1 (LO1)** of *Advanced Frontend* while serving as the production presentation tier for the existing FastAPI + MongoDB + Neural Network Ensemble (`LSTM + FinBERT + XGBoost`) recommendation backend.

### 1.1 Functional Decomposition (Four Independent Modules)

1. **Investor Authentication & Fiduciary Risk Profile (`features/auth`):** Integrates with FastAPI JWT endpoints (`/api/v1/auth/login`, `/register`, `/me`, `/me/risk-profile`), persists sessions via `useLocalStorage`, supports seeded risk personas (`Conservative ≤ 0.28`, `Moderate ≤ 0.58`, `Aggressive ≤ 1.00`), and emits `domainEvents.riskProfileUpdated`.
2. **Risk-Aware Recommendation Engine & XAI Catalog (`features/recommendations`):** Connects to `/api/v1/recommendations/hybrid`, `/collaborative/item-based`, `/collaborative/user-based`, and `/api/v1/interactions`; provides 240 ms debounced search, sector/risk filtering, an Explainable AI (XAI) risk breakdown modal (`LSTM` / `FinBERT` / `XGBoost` + SVG historical price curve), 5-star ratings, and `$5,000` portfolio allocations.
3. **Portfolio Risk Analytics & CF Matrix Telemetry (`features/analytics`):** Hydrates `/api/v1/interactions/my-portfolio` and `/api/v1/recommendations/matrix-stats` in parallel, triggers `/recommendations/rebuild-cache`, and renders SVG Risk-vs-Ceiling and Sector Allocation visualizations synchronized live via Redux `extraReducers`.
4. **Risk Alerts, Interaction Audit Feed & Settings (`features/notifications`):** Hydrates `/api/v1/interactions/my-history`, subscribes to all cross-feature domain events, and manages Light/Dark theme, Comfortable/Compact density, and the runtime API Network Simulator (`Normal`, `Slow 1.35 s`, `Error 503`).

### 1.2 Architectural Quality Invariants

- **Strict Horizontal Isolation:** Zero feature-to-feature imports across all vertical slices.
- **Zero Circular Dependencies:** Acyclic module graph verified statically across all 46 TypeScript modules (`npm run check:deps`).
- **Predictable Async Lifecycles:** Every API call handles `idle | loading | succeeded | failed`, `AbortSignal` cleanup, `currentRequestId` stale-response guards, and graceful offline demo fallback.
- **Minimal Render Fan-Out:** Split `ThemeStateContext` / `ThemeActionsContext` and memoized `createSelector` projections prevent avoidable re-renders.

---

## 2. System Architecture & Modularity (Task 1)

### 2.1 Three-Layer Feature-Based Architecture

1. **Layer 1 — Application Composition Root (`src/app/`):** Mounts global providers (`ReduxProvider → ThemeProvider → NetworkProvider → AuthProvider`), combines feature reducers inside `store.ts`, and coordinates `AppShell` navigation. Imports features **only** via public barrel files (`@features/<name>`).
2. **Layer 2 — Vertical Feature Modules (`src/features/*`):** Co-locates `api/`, `components/`, `hooks/`, and `model/` behind a single `index.ts` barrel export. Features depend strictly on `@shared` and private internal files—never on sibling features or `src/app/`.
3. **Layer 3 — Shared Kernel & Infrastructure (`src/shared/`):** Houses domain-agnostic UI primitives, custom hooks, split contexts, the JWT-aware FastAPI HTTP client, and typed `domainEvents`. Contains **zero imports** from `features/` or `app/`.

![FinRisk Advisor System Architecture](./diagrams/system-architecture.png)

### 2.2 Component Responsibilities & Container/Presenter Separation

| Feature Module | Smart Container | Presentational Views | State Mechanism | FastAPI Endpoints |
| :--- | :--- | :--- | :--- | :--- |
| `features/auth` | `AuthContainer` | `InvestorProfileView` | Scoped `AuthContext` + `useLocalStorage` | `/auth/login`, `/register`, `/me/risk-profile` |
| `features/recommendations` | `RecommendationsContainer` | `RecommendationFeedView`, `AssetXaiModal` | RTK `recommendationsSlice` + `useRecommendationFilters` | `/recommendations/{hybrid,item-based,user-based}`, `/interactions` |
| `features/analytics` | `AnalyticsDashboardContainer` | `RiskKpiGridView`, `HoldingsRiskChartView`, `SectorAllocationView` | RTK `analyticsSlice` + `createSelector` | `/interactions/my-portfolio`, `/recommendations/matrix-stats`, `/rebuild-cache` |
| `features/notifications` | `NotificationsContainer` | `NotificationFeedView`, `SettingsPanelView` | RTK `notificationsSlice` + Split `ThemeContext` | `/interactions/my-history` |

### 2.3 Automated Boundary Enforcement

Architectural encapsulation is enforced mechanically through two gates: (1) ESLint `no-restricted-imports` blocks deep imports matching `@features/*/*`, and (2) `scripts/check-architecture.mjs` (`npm run check:deps`) constructs the complete module import graph across all 46 TypeScript files, runs DFS cycle detection, and fails CI on any circular import, upward layer dependency, or horizontal cross-feature import.

---

## 3. Project Structure & Implementation Details (Task 2)

```text
assignment-1/
├── .github/workflows/ci-cd.yml        # GitHub Actions CI/CD (check:deps, lint, build)
├── deploy/azure-deploy.sh             # Azure Container Apps + Azure Static Web Apps script
├── eslint.config.js                   # Lint rules + barrel encapsulation guard
├── scripts/check-architecture.mjs     # Zero-cycle & boundary verifier (46 TS modules)
├── public/staticwebapp.config.json    # Azure Static Web Apps SPA routing rules
├── docs/                              # Architecture diagrams, 6-page report & defense guide
└── src/
    ├── main.tsx                       # Entry bootstrap & semantic token CSS
    ├── styles/{tokens.css,global.css} # Light/dark/density CSS custom properties
    ├── app/{App,AppShell,store/}      # Provider hierarchy, navigation shell, RTK store
    ├── shared/                        # UI kit, custom hooks, split contexts, HTTP client, domainEvents
    └── features/
        ├── auth/                      # Investor JWT auth & fiduciary risk calibration
        ├── recommendations/           # Hybrid/IBCF/UBCF engine, XAI modal, interactions
        ├── analytics/                 # Weighted portfolio risk, SVG charts, CF matrix stats
        └── notifications/             # Cross-feature event feed, settings, API simulator
```

### 3.1 Reusable Custom Hooks & Split Context Design

- **`useDebounce<T>(value, delayMs)`:** Debounces ticker/sector/tag search inside `useRecommendationFilters` (240 ms) to avoid redundant filtering on every keystroke.
- **`useLocalStorage<T>(key, initialValue)`:** Typed persistence with JSON recovery and cross-tab `StorageEvent` synchronization for theme, density, and investor profiles.
- **`useOnlineStatus()`:** Monitors browser `online`/`offline` events inside `AppShell`.
- **Split Context (`ThemeStateContext` vs `ThemeActionsContext`):** Separates read state from memoized dispatch callbacks so action-only theme toggle buttons never re-render when theme state mutates. High-frequency financial collections reside in Redux Toolkit slices with Immer immutability and memoized `createSelector` projections.

---

## 4. Asynchronous State Management & Cross-Feature Reactivity (Task 3)

### 4.1 FastAPI Transport, Graceful Offline Fallback & Network Simulator

All API traffic flows through `src/shared/api/httpClient.ts`, configured via `VITE_API_BASE_URL` (pointing to local FastAPI or the deployed Azure Container Apps URL). The client injects JWT Bearer headers automatically, enforces 5-second request timeouts, propagates `AbortSignal`, and falls back deterministically to curated FinRisk seed data (`KSPI`, `AAPL`, `NVDA`, `KZBOND_10Y`, `MSFT`, `KMGZ`, `GLD`, `BTC-ETF`) when offline—while still throwing simulated 503 outages so error-recovery UI (`ErrorBanner` + Retry) can be demonstrated on demand.

### 4.2 Race-Condition Protection & Decoupled Domain Events

When an investor rapidly switches recommendation algorithms (`Hybrid → IBCF → UBCF`) or updates risk tolerance, Smart Containers abort superseded thunks via `promise.abort()` in `useEffect` cleanups, and Redux slices validate `state.currentRequestId === action.meta.requestId` before committing `.fulfilled`/`.rejected` payloads.

Cross-feature reactivity is coordinated exclusively through `src/shared/events/domainEvents.ts` (`interactionRecorded`, `riskProfileUpdated`, `cacheRebuilt`). Allocating `$5,000` into an asset inside `features/recommendations` immediately recalculates weighted `portfolioRiskScore` and liquidity in `features/analytics` and prepends an unread audit alert in `features/notifications` via `extraReducers`—with **zero** horizontal feature imports.

![Unidirectional Async Risk Reactivity](./diagrams/async-data-flow.png)

---

## 5. Architectural Evaluation & Comparative Analysis (Task 4)

| Dimension | Selected: Feature-Based React + RTK + Split Context | Alternative 1: Legacy Monolithic `index.html` (Previous Course) | Alternative 2: Angular v17+ Standalone + Hierarchical DI |
| :--- | :--- | :--- | :--- |
| **Modularity** | 46 typed modules in 4 isolated vertical slices + shared core. | 1 monolithic 1,868-line HTML/JS file; global DOM globals. | High — standalone feature routes + Core/Shared layers. |
| **Boundary Control** | Automated via barrel `index.ts`, ESLint, and `check:deps`. | None — all functions share a single global `window` scope. | Built-in via hierarchical DI (`InjectionToken`, `@Self`, `@Host`). |
| **Async & Race Safety** | `createAsyncThunk` + `AbortSignal` + `currentRequestId`. | Uncancelled `fetch()` calls prone to stale DOM overwrites. | Declarative RxJS `switchMap`, `debounceTime`, `catchError`. |
| **Cross-Feature Sync** | Decoupled `domainEvents` + Redux `extraReducers` (0 cycles). | Imperative DOM re-querying across tightly coupled handlers. | Injectable facade services exposing Signals / BehaviorSubjects. |
| **Cloud & CI Readiness** | Vite production bundle (102.24 KB gzipped) + Azure Static Web Apps. | Tightly coupled to FastAPI static folder; no TS type safety. | Strong enterprise CI tooling; heavier initial bundle/ceremony. |

### 5.1 Scalability & Maintainability Risks and Mitigation Plan

1. **Shared Kernel Growth:** Enforce a "Rule of Three" before promoting utilities into `src/shared/`, keeping financial domain schemas inside their owning features.
2. **Eager Feature Loading:** All four slices mount statically today (102.24 KB gzipped). Scaling to 15+ institutional analytics modules will introduce `React.lazy` + `Suspense` route splitting and RTK v2 `combineSlices` lazy injection (Assignment 2 / LO3).
3. **Server-Cache Boilerplate:** Migrating pure read endpoints (`/assets`, `/recommendations`) to **RTK Query** will eliminate repetitive `status`/`currentRequestId` thunk code while retaining Redux slices for client-side portfolio orchestration.
4. **High-Density Asset Tables:** Profiling 2,000+ tickers with React DevTools Profiler + `React.memo` + `react-window` virtualization will prevent render bottlenecks (Assignment 2).

---

## 6. Verification, Cloud Deployment, References & AI Acknowledgment

| Verification Gate | Command | Result |
| :--- | :--- | :--- |
| Architecture & Cycle Audit | `npm run check:deps` | **PASSED** — 46 TS modules; 0 circular deps, 0 layer violations, 0 cross-feature imports |
| ESLint & Barrel Guard | `npm run lint` | **PASSED** — 0 errors, 0 warnings |
| Strict TypeScript & Vite Build | `npm run build` | **PASSED** — `tsc -b && vite build` clean in 1.11 s (102.24 KB gzipped JS) |

### 6.1 Cloud Deployment Architecture (Azure for Students + Vite)

- **Backend + Database:** FinRisk FastAPI Docker image deployed to **Azure Container Apps** (with MongoDB container / Azure Cosmos DB for MongoDB via `MONGO_URI` and built-in async fallback).
- **Frontend (Vite SPA):** Production `dist/` deployed to **Azure Static Web Apps** with `public/staticwebapp.config.json` SPA routing and `VITE_API_BASE_URL` pointing to the live FastAPI HTTPS endpoint, automated via `.github/workflows/ci-cd.yml` and `deploy/azure-deploy.sh`.

### 6.2 References

1. Martin, R. C. (2017). *Clean Architecture: A Craftsman's Guide to Software Structure and Design*. Prentice Hall.
2. Wieruch, R. (2023/2024). *The Road to React: Your Journey to Master Plain yet Pragmatic React.js*.
3. Osmani, A. (2023). *Learning JavaScript Design Patterns* (2nd ed.). O'Reilly Media.
4. React Official Documentation (`https://react.dev`) & Redux Toolkit Documentation (`https://redux-toolkit.js.org`).
5. Duldiyev, A. (2026). *FinRisk Advisor: Risk-Aware Investment Recommendation Platform* (AITU Master's Thesis Operational Backend).

### 6.3 Generative AI Usage Acknowledgment

In accordance with the Astana IT University *Advanced Frontend* syllabus policy, generative AI tools were used as engineering assistants for architectural brainstorming, React/TypeScript scaffolding, diagram generation, and report formatting. All code, API integrations, boundary checks, and architectural evaluations were independently reviewed, verified, and mastered for individual oral defense.
