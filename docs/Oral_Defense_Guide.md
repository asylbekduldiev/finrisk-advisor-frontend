# Oral Defense & Live Demo Guide (5–7 Minutes) — FinRisk Advisor

**Student:** Duldiyev Assylbek (`CSE-2603M`) · **Course:** AF — Advanced Frontend (Assignment 1)

---

## 1. Suggested 6-Minute Walkthrough Script

### Minute 0:00 – 1:15 | Thesis Context & Architecture Evolution
- Open `docs/diagrams/system-architecture.png`.
- Explain the real engineering problem: in *Advanced NoSQL*, the FinRisk Advisor backend had a **single 1,868-line monolithic vanilla `index.html`** UI. For Assignment 1, you redesigned it into a **Three-Layer Feature-Based Modular React Architecture**:
  - `src/app/` — Composition root (`ReduxProvider → ThemeProvider → NetworkProvider → AuthProvider`, `store.ts`, `AppShell.tsx`) importing features exclusively via barrel `index.ts`.
  - `src/features/*` — 4 encapsulated slices (`auth`, `recommendations`, `analytics`, `notifications`) with **zero cross-feature imports**.
  - `src/shared/` — UI kit, reusable hooks (`useDebounce`, `useLocalStorage`, `useOnlineStatus`), split Contexts, JWT FastAPI HTTP client, and `domainEvents`.
- Run `npm run check:deps` live to show **46 TS modules scanned, 0 circular dependencies, 0 layer violations, 0 cross-feature imports**.

### Minute 1:15 – 2:45 | Container/Presenter & State Partitioning
- Show `RecommendationsContainer.tsx` vs `RecommendationFeedView.tsx` (zero Redux/fetch imports inside the presenter).
- Show `src/shared/context/ThemeContext.tsx` (splitting `ThemeStateContext` and `ThemeActionsContext` to prevent render fan-out).
- Explain why **Context API** manages low-frequency ambient state (`Theme`, `NetworkMode`, `AuthSession`) while **Redux Toolkit** manages high-frequency financial collections with `createSelector` memoization.

### Minute 2:45 – 4:45 | Live Demo: Risk Ceiling, XAI & Async Edge Cases
1. Start on **Risk Analytics**: point out Weighted Portfolio Risk `R_pred`, Fiduciary Risk Ceiling (`≤ 0.58` dashed red line on the SVG bar chart), Sector Allocation donut, and CF Matrix density.
2. Go to **Recommendations**:
   - Toggle **Hybrid (Neural Risk + CF)** → **Item-Based CF (IBCF)** → **User-Based CF (UBCF)**.
   - Click **Inspect XAI →** on `NVDA` or `KSPI` to show the `LSTM / FinBERT / XGBoost` bars and SVG price curve.
   - Click **+ $5k Portfolio** — watch the **Alerts & Settings** unread badge increment immediately, then switch back to **Risk Analytics** to show updated Allocated Capital, Liquidity, and Weighted Risk!
3. Go to **Investor Profile**: change Risk Tolerance to **Conservative (`≤ 0.28`)** and click Save → switch to **Recommendations** to show high-risk assets (`NVDA`, `BTC-ETF`) automatically gated out!
4. Toggle **API Sim** in the header to **Slow (1.35s)** (skeleton loaders + `AbortSignal`) and **Error (503)** (`ErrorBanner` + one-click Retry recovery).

### Minute 4:45 – 6:00 | Trade-offs, Scalability & Cloud Deployment
- Explain `shared/events/domainEvents.ts` + Redux `extraReducers` (how sibling features synchronize without circular dependencies).
- Contrast with the legacy monolithic `index.html` and Angular v17+ Standalone + Hierarchical DI.
- Mention the Azure cloud deployment (`Azure Container Apps` for FastAPI + MongoDB and `Azure Static Web Apps` for the Vite React bundle) and roadmap for Assignments 2–6 (`React.lazy`, RTK Query, `react-window`, Playwright E2E).
