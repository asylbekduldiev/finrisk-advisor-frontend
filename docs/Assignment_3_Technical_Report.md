# Assignment 3: Reactive Data Processing, Advanced Client-Side Routing & Role-Based Access Control

> **Student:** Duldiyev Assylbek (`CSE-2603M`)  
> **Program:** 7M06105 — Computer Science and Engineering, Astana IT University  
> **Course:** AF — Advanced Frontend (2026–2027) | **Learning Outcomes:** LO1, LO2 (**20 points**)  
> **Application:** FinRisk Advisor v3.0 — Unified Modular SPA + FastAPI + Azure Cosmos DB (`finrisk_db`)  
> **GitHub Repository (Private):** `https://github.com/asylbekduldiev/finrisk-advisor-frontend` (`v3-assignment-3`)  
> **Live Azure Frontend:** `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`  
> **Live Azure Backend Docs:** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io/docs`

---

## 1. Executive Summary & Unified Architecture Evolution

Assignment 3 upgrades the live **FinRisk Advisor** platform (developed across Assignments 1 and 2 for the Master's thesis *«Модель прогнозирования финансовых рисков на основе нейросетевых ансамблей»*) to **v3.0**. All LO1 modular boundaries and LO3 virtualization/memoization optimizations remain preserved: `npm run check:deps` passes across **81 TypeScript modules** and **7 isolated vertical slices** (`auth`, `analytics`, `recommendations`, `projects`, `notifications`, `screener`, `admin`) with **0 circular dependencies, 0 layer violations, and 0 cross-feature imports**.

---

## 2. Reactive Data Processing with Redux Toolkit (Task 1)

`src/features/screener/model/screenerSlice.ts` manages reactive asynchronous communication against `GET /api/v1/screener/instruments` (2,500 records persisted in **Azure Cosmos DB for MongoDB**) and `GET /api/v1/screener/instruments/:id` using Redux Toolkit `createAsyncThunk`:
- **URL-Synced Filters:** `useSearchParams` maps `?q=&sector=&maxRisk=&sort=&view=` directly into the browser URL.
- **Debouncing:** `useDebounce(searchInput, 220ms)` prevents firing HTTP requests on every keystroke.
- **Race-Condition Cancellation (`switchMap` equivalent):** Effect cleanup calls `promise.abort()`, cancelling superseded in-flight HTTP calls via `AbortController`, backed by an `activeRequestId` reducer guard and live `completedRequests / cancelledRequests` HUD telemetry.
- **Lifecycle & Errors:** Manages `idle | loading | succeeded | failed`; aborted requests never show error banners; real failures route through `rejectWithValue()` to an `ErrorBanner` with retry; offline mode preserves identical query filtering.

### React (RTK + React Router v7) vs. Angular (RxJS + Router) Equivalence

| Architectural Concern | FinRisk React Implementation | Angular Equivalent |
| :--- | :--- | :--- |
| Reactive State Source | Redux Toolkit slice + `useSearchParams` | `BehaviorSubject<FilterState>` / Signal |
| Input Throttling | `useDebounce(searchInput, 220ms)` | `debounceTime(220)` + `distinctUntilChanged()` |
| Async API Execution | `createAsyncThunk('screener/fetchByQuery')` | `HttpClient` observable inside `pipe()` |
| Race-Condition Cancel | `promise.abort()` (`AbortController`) + `activeRequestId` | `switchMap()` cancelling inner observable |
| Error & Retry Handling | `rejectWithValue()` + `!meta.aborted` + `ErrorBanner` | `catchError()` + fallback stream / retry |
| Loading/Success/Error | `slice.status` (`idle`/`loading`/`succeeded`/`failed`) | `loading$` / `error$` / `async` pipe |
| Route & Guard System | `react-router-dom` v7 (`<RequireAuth>`, `<RequireRole>`) | Angular Router (`CanActivateFn` / `CanMatchFn`) |

![Reactive Market Screener URL Filtering](./screenshots/a3-screener-url-filter.png)

---

## 3. Advanced Nested Routing & Lazy Loading (Task 2)

`src/app/App.tsx` defines nested routing with `BrowserRouter` (paired with Nginx `try_files $uri $uri/ /index.html` fallback for direct deep-link reloads on Azure Container Apps):
- **Shared Parent Layout (`/`):** `AppShell` renders role-aware navigation with RBAC lock badges and `<Suspense><Outlet /></Suspense>`.
- **Nested Admin Sub-Layout (`/admin`):** `AdminLayoutContainer` wraps `/admin/users` and `/admin/audit`.
- **Dynamic URL Parameters:** `/screener/:instrumentId` (`ScreenerDetailContainer`) and `/projects/:projectId` (`ProjectDetailContainer`).
- **Navigation State Preservation:** `<RequireAuth>` stores `location.state.from` to resume deep links post-login; navigating to `/screener/:instrumentId` passes `location.state.fromSearch` so the Back link restores exact filter queries.
- **Code Splitting (13 Vite Chunks):** All secondary routes and nested admin pages load lazily via `React.lazy()` strictly through public feature barrels (`@features/<name>`).

![Nested Routing and RBAC Architecture Diagram](./diagrams/routing-rbac-architecture.png)

![Dynamic Route /screener/KSPI](./screenshots/a3-screener-dynamic-detail.png)

### Production Chunk Breakdown (13 Split JS Chunks)

| Generated Chunk | Load Phase | Raw Size | Gzip | Responsibility |
| :--- | :--- | ---: | ---: | :--- |
| `index-DRLD953R.js` | Initial Entry | 425.53 KB | 132.54 KB | React 19, Router v7, RTK Store, AppShell, Auth Gate |
| `AreaChart-Bg6zCowp.js` | Deferred (Lazy) | 409.65 KB | 112.16 KB | Recharts & D3 charting primitives |
| `ScreenerChartsView-CKTL7-eO.js` | Deferred (Lazy) | 26.99 KB | 7.72 KB | Screener sector VaR & scatter analytics |
| `virtualization-vendor-D_7DIh5N.js` | Deferred (Lazy) | 17.83 KB | 6.34 KB | `react-window` `FixedSizeList` core |
| `PolarAngleAxis-CxDC8cyc.js` | Deferred (Lazy) | 14.57 KB | 4.04 KB | Radar / polar chart primitives |
| `ScreenerXaiModal-C2bBC7Bx.js` | Deferred (Lazy) | 13.95 KB | 4.63 KB | Per-instrument XAI modal inspector |
| `projects-DhThamid.js` | Deferred (Lazy) | 11.40 KB | 3.75 KB | Kanban board & `/projects/:projectId` detail |
| `recommendations-AbNvxVb7.js` | Deferred (Lazy) | 9.46 KB | 3.40 KB | Hybrid / IBCF / UBCF recommender slice |
| `admin-DAeAUP5y.js` | Deferred (Lazy) | 8.19 KB | 2.52 KB | Nested `/admin/users` & `/admin/audit` console |
| `auth-B3RZ3Rsr.js` | Deferred (Lazy) | 7.54 KB | 2.60 KB | Investor profile & risk calibration view |
| `screener-y6CND2fz.js` | Deferred (Lazy) | 7.50 KB | 2.70 KB | Screener grid & `/screener/:instrumentId` route |
| `notifications-BXqgKSqK.js` | Deferred (Lazy) | 5.49 KB | 2.01 KB | Event feed & API simulator |
| `analytics-ClLIE3H2.js` | Deferred (Lazy) | 4.96 KB | 2.02 KB | Data Visualization Studio chunk |

---

## 4. Three-Role RBAC & Verification (Task 3)

Seeded accounts in **Azure Cosmos DB (`finrisk_db.users`)**, all using `Password123!`:
- **Administrator (`admin`):** `duldiyev.assylbek@astanait.edu.kz` — Full access including `/admin/users` & `/admin/audit`.
- **Risk Manager (`manager`):** `ali.sadyk@finrisk.kz` — Access to `/projects`, `/projects/:projectId`, `/visualizations`; blocked (`403`) on `/admin/*`.
- **Regular Investor (`user`):** `timur.bagdat@gmail.com` — Standard investor modules; blocked (`403`) on `/projects/*`, `/visualizations`, and `/admin/*`.

### Role & Permission Specification

| Route Pattern | Module | Allowed Roles | API / Guard Behavior |
| :--- | :--- | :--- | :--- |
| `/login` | Public Auth Gate | Public | Preserves `location.state.from` |
| `/dashboard` | Executive Overview | Admin, Manager, User | Weighted portfolio risk KPIs |
| `/screener` & `?q=&sector=&maxRisk=` | Reactive Screener (2,500) | Admin, Manager, User | `GET /api/v1/screener/instruments` |
| `/screener/:instrumentId` | Instrument XAI Detail | Admin, Manager, User | `GET /api/v1/screener/instruments/:id` |
| `/recommendations` | Hybrid Recommender | Admin, Manager, User | `GET /api/v1/recommendations/*` |
| `/alerts` | Notifications & Sim | Admin, Manager, User | Cross-feature domain event feed |
| `/profile` | Investor Profile | Admin, Manager, User | `PUT /api/v1/auth/me/risk-profile` |
| `/projects` & `/projects/:projectId` | Projects Kanban & Brief | Admin, Manager | Blocked for Regular User → `/unauthorized` |
| `/visualizations` | DataViz Studio | Admin, Manager | Blocked for Regular User → `/unauthorized` |
| `/admin/users` & `/admin/audit` | RBAC Governance Console | Admin only | `GET/PATCH /api/v1/admin/*` (`403` for others) |
| `/unauthorized` | 403 RBAC Denial Screen | Authenticated | Shows active vs. required role & matrix |

### Automated Chrome CDP E2E Results (`benchmarks/verify-a3-rbac.mjs` — 10/10 Passed)

| Scenario | Expected | Actual | Result |
| :--- | :--- | :--- | :---: |
| Unauthenticated → `/admin/users` redirects to `/login` | `/login` | `/login` | **PASS** |
| Admin → `/admin/users` allowed | `/admin/users` | `/admin/users` | **PASS** |
| Admin → `/admin/audit` nested route allowed | `/admin/audit` | `/admin/audit` | **PASS** |
| Reactive Screener URL query filtering (`?q=KSPI&sector=FinTech&maxRisk=0.50`) | `/screener?q=KSPI&sector=FinTech&maxRisk=0.50` | `/screener?q=KSPI&sector=FinTech&maxRisk=0.50` | **PASS** |
| Dynamic route `/screener/:instrumentId` preserves previous query state | `/screener/KSPI (Filters Preserved)` | `/screener/KSPI (preserved=true)` | **PASS** |
| Manager → `/projects` allowed | `/projects` | `/projects` | **PASS** |
| Manager → `/projects/:projectId` dynamic route allowed | `/projects/<id>` | `/projects/prj-rebal` | **PASS** |
| Manager → `/admin/users` blocked (403 `/unauthorized`) | `/unauthorized` | `/unauthorized` | **PASS** |
| Regular User → `/projects` blocked (403 `/unauthorized`) | `/unauthorized` | `/unauthorized` | **PASS** |
| Regular User → `/admin/users` blocked (403 `/unauthorized`) | `/unauthorized` | `/unauthorized` | **PASS** |

![Administrator Users RBAC Console](./screenshots/a3-role-admin-users.png)

![Regular Investor 403 Unauthorized Screen](./screenshots/a3-role-user-403-unauthorized.png)

---

## 5. Technical Analysis & AI Acknowledgment (Task 4)

- **Race Conditions & Redundant Calls:** Uncancelled `fetch()` calls can resolve out of order during fast typing. Combining `useDebounce(220ms)`, RTK `promise.abort()` (`AbortController`), and `activeRequestId` prevents both redundant API calls and stale UI overwrites.
- **Dual-Layer Security:** Frontend `<RequireRole>` guards protect navigation UX only; true authorization is enforced on FastAPI via JWT validation and `Depends(require_roles(...))`, including last-administrator lockout protection in `PATCH /api/v1/admin/users/{id}/role`.
- **React vs. Angular Trade-off:** Angular 19 ships RxJS and `CanActivateFn` out of the box, but rewriting all 7 slices would fragment the unified thesis repository. Keeping React 19 + RTK + React Router v7 achieves equivalent guarantees in one live Azure-deployed codebase.

### Generative AI Acknowledgment (Course Policy)

In accordance with the Astana IT University *Advanced Frontend* syllabus policy, generative AI tools assisted with routing/RBAC scaffolding, diagram rendering, Chrome CDP E2E scripting, and report formatting. All architecture checks, RBAC API tests, E2E validations, and Azure Cosmos DB deployments were independently verified and mastered for individual oral defense.
