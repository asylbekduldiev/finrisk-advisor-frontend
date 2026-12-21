# Assignment 2: Performance Profiling and Optimization of a Data-Intensive Frontend Application

> **Student:** Duldiyev Assylbek (`CSE-2603M`)  
> **Program:** 7M06105 — Computer Science and Engineering, Astana IT University  
> **Course:** AF — Advanced Frontend (2026–2027) | **Learning Outcome:** LO3 (20 points)  
> **Application:** FinRisk Advisor — Continuous Evolution of the Live Azure-Deployed Modular SPA  
> **GitHub Repository (Private):** `https://github.com/asylbekduldiev/finrisk-advisor-frontend`  
> **Git Milestones:** `v1-assignment-1` → `a2-v1-unoptimized` → `a2-v2-optimized` (`main`)  
> **Live Deployment:** `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`

---

## 1. Executive Summary & Continuous Architecture Evolution

Rather than creating a separate throwaway demo, Assignment 2 directly extends our live, Azure-deployed **FinRisk Advisor** modular SPA (built in Assignment 1 for our Master's thesis *«Модель прогнозирования финансовых рисков на основе нейросетевых ансамблей»*) by adding a data-intensive 6th vertical feature slice — `src/features/screener/`. The Screener renders and analyzes **2,500 financial instruments** with deterministic LSTM + FinBERT + XGBoost risk metrics, 24-step Monte Carlo stress aggregation, and interactive Recharts visualizations.

All LO1 modular architecture invariants remain strictly preserved: `npm run check:deps` verifies **69 TypeScript modules with 0 circular dependencies, 0 unidirectional layer violations, and 0 cross-feature imports**.

### 1.1 Reproducible Profiling Methodology

Both Git milestones (`a2-v1-unoptimized` and `a2-v2-optimized`) were compiled in production mode with `'react-dom/client': 'react-dom/profiling'` aliased in `vite.config.ts` so React `<Profiler>` captures authentic commit timings without dev-mode overhead. An automated Chrome DevTools Protocol (CDP) harness (`benchmarks/profile-chrome.mjs`) ran four scripted scenarios in Headless Google Chrome under **4× CPU throttling**:
1. Cold boot & First Contentful Paint (FCP).
2. Navigating to the 2,500-instrument Screener tab.
3. Triggering 5 consecutive unrelated **Market Pulse** state ticks.
4. Executing a 4-query search sequence (`"Tech"`, `"KSPI"`, `"FinTech"`, `""`) including full 2,500-row restoration.

---

## 2. Initial Performance Analysis & Bottlenecks (Task 1)

Profiling `a2-v1-unoptimized` revealed three severe bottlenecks:

1. **Excessive DOM Tree (`40,223` Live DOM Nodes):** Mapping all 2,500 `ScreenerRowView` components directly into JSX created `40,223` DOM nodes (`26.8×` above Lighthouse's 1,500-node threshold), causing a `214.8 ms` initial React commit, `1,601.5 ms` Screener mount wall time, and `21.32 MB` JS heap footprint.
2. **Wasted Re-Render Cascade (`12,500` Wasted Row Renders on 5 Ticks):** Clicking *Market Pulse* updated unrelated state in `ScreenerPage`. Because rows were unmemoized and received newly allocated inline arrow callbacks on every render, React reconciled all 2,500 rows per click (`186.0 ms` average latency, `198.2 ms` max — nearly `12×` the 16.6 ms 60 fps budget) and re-ran the 24-step Monte Carlo `computeScreenerSummary` 5 times unnecessarily.
3. **Monolithic Critical Bundle (`846.47 KB` Raw / `239.64 KB` Gzip):** Eagerly importing all 6 feature slices plus Recharts-powered `ScreenerChartsView` and `ScreenerXaiModal` produced a single `846.47 KB` bundle exceeding Vite's 500 KB warning threshold and delaying FCP to `912 ms`.

![a2-v1-unoptimized Live Profiler HUD](./screenshots/a2-v1-unoptimized-profiler.png)

---

## 3. Rendering & Loading Optimization Implementation (Tasks 2 & 3)

### 3.1 Rendering Optimizations (Virtualization & Memoization)

- **List Virtualization (`react-window` `FixedSizeList`):** Replaced raw `.map()` rendering with `VirtualizedScreenerGrid` (`height={520}`, `itemSize={48}`, `overscanCount={4}`), mounting only ~15 visible viewport rows and cutting live DOM nodes from `40,223` to `468` (**`-98.8%`**) and JS heap from `21.32 MB` to `7.58 MB` (**`-64.4%`**).
- **Memoization & Reference Stability:** Wrapped `ScreenerRowView`, `VirtualizedRowRenderer`, `VirtualizedScreenerGrid`, and `ScreenerKpiBar` in `React.memo`; memoized the 2,500-row filter/sort pipeline, 24-step `computeScreenerSummary`, and `itemData` via `useMemo`; stabilized all row callbacks via `useCallback`; reused the shared `useDebounce(180ms)` hook from `@shared`.

![a2-v2-optimized Live Profiler HUD](./screenshots/a2-v2-optimized-profiler.png)

### 3.2 App-Wide Route & Modal Code Splitting (`React.lazy` + `Suspense`)

Every secondary tab in `src/app/AppShell.tsx` (`Screener`, `Recommender`, `Projects`, `Visualizations`, `Alerts`, `Auth Profile` — strictly via public feature barrels `@features/<name>`) plus Recharts-heavy `ScreenerChartsView` and `ScreenerXaiModal` were converted to `React.lazy()` + `<Suspense>`.

**Rollup `manualChunks` Insight:** Initially forcing `recharts` into a manual `charts-vendor` chunk caused Rollup to hoist shared runtime helpers into that chunk and emit `<link rel="modulepreload">` in `index.html`, defeating lazy loading. Leaving Recharts to natural `React.lazy()` dynamic imports isolated `414.16 KB` cleanly off the initial load path, deferring **`506.11 KB` (`142.47 KB` gzipped)** across 10 lazy chunks.

### 3.3 Production Chunk Breakdown (12 Split Chunks)

| Generated Chunk File | Load Phase | Raw Size | Gzip Size | Architectural Responsibility |
| :--- | :--- | ---: | ---: | :--- |
| `index-hQkMMimU.js` | Initial Entry | 337.16 KB | 105.05 KB | React 19, Redux Toolkit, AppShell, Overview, Shared UI |
| `virtualization-vendor-D_7DIh5N.js` | Initial / Shared | 17.41 KB | 6.19 KB | `react-window` `FixedSizeList` core |
| `AreaChart-BHERYk30.js` | Deferred (Lazy) | 414.16 KB | 111.90 KB | Recharts & D3 charting primitives (off initial path) |
| `ScreenerChartsView-qOV0dypJ.js` | Deferred (Lazy) | 26.32 KB | 7.52 KB | Screener Sector VaR & Risk Scatter charts |
| `screener-D3kXvNSK.js` | Deferred (Lazy) | 17.04 KB | 5.68 KB | 2,500-instrument Screener slice & virtualized grid |
| `ScreenerXaiModal-Bti5VHkM.js` | Deferred (Lazy) | 13.58 KB | 4.51 KB | LSTM + FinBERT + XGBoost XAI breakdown modal |
| `recommendations-yPfXBM7y.js` | Deferred (Lazy) | 9.28 KB | 3.34 KB | Hybrid / IBCF / UBCF Recommender slice |
| `projects-CrlkT9Dy.js` | Deferred (Lazy) | 7.94 KB | 2.87 KB | Investment Due-Diligence Kanban slice |
| `auth-D2IMC8A_.js` | Deferred (Lazy) | 7.36 KB | 2.54 KB | Investor Profile & risk calibration slice |
| `notifications-UcoISCJi.js` | Deferred (Lazy) | 5.36 KB | 1.96 KB | Cross-feature domain event feed |
| `analytics-Cvp7T4Vl.js` | Deferred (Lazy) | 4.85 KB | 1.97 KB | Executive Risk KPIs & DataViz Studio |
| `useDebounce-B5D9HVSx.js` | Deferred (Shared) | 0.22 KB | 0.18 KB | Shared 180 ms debounced input hook |

![Rollup Visualizer Bundle Treemap](./screenshots/a2-v2-optimized-bundle-treemap.png)

---

## 4. Experimental Evaluation & Before/After Results (Task 4)

| Performance Metric (Chrome CDP · 4× CPU Throttle) | `a2-v1-unoptimized` | `a2-v2-optimized` | Improvement |
| :--- | :--- | :--- | :--- |
| **Initial JS Bundle (Raw)** | 846.47 KB (1 chunk) | **354.57 KB** (12 chunks) | **-58.1%** |
| **Initial JS Bundle (Gzipped)** | 239.64 KB | **111.24 KB** | **-53.6%** |
| **Deferred Lazy JS (Off Initial Path)** | 0.00 KB | **506.11 KB** (142.47 KB gz) | **58.8% split** |
| **First Contentful Paint (FCP, 4× CPU)** | 912 ms | **796 ms** | **-12.7%** |
| **App Shell Load Wall Time (4× CPU)** | 1,290 ms | **1,127 ms** | **-12.6%** |
| **Screener Mount Wall Time (2,500 rows)** | 1,601.5 ms | **752.6 ms** | **-53.0%** |
| **Initial React Commit (`actualDuration`)** | 214.8 ms | **12.5 ms** | **-94.2%** (`17.2×`) |
| **Live DOM Nodes Mounted** | 40,223 | **468** | **-98.8%** (`86×`) |
| **JS Heap Memory Used** | 21.32 MB | **7.58 MB** | **-64.4%** |
| **Initial Row Component Renders** | 2,500 | **15** | **-99.4%** |
| **Market Tick Latency (5× avg / max)** | 186.0 ms (max 198.2) | **31.98 ms** (max 33.8) | **-82.8%** |
| **Wasted Row Renders (5 Unrelated Ticks)** | 12,500 | **0** | **-100.0%** |
| **Wasted Stress-Summary Runs (5 Ticks)** | 5 | **0** | **-100.0%** |
| **Search Filtering Avg Commit** | 69.99 ms | **1.63 ms** | **-97.7%** |
| **Filter Row Renders (4 Queries)** | 3,403 | **46** | **-98.6%** |
| **Reset Filter → 2,500 Rows Commit** | 166.5 ms | **2.8 ms** | **-98.3%** (`59.5×`) |

![Before vs After Benchmark Comparison](./screenshots/a2-benchmark-comparison.png)

---

## 5. Impact Analysis, Trade-offs & AI Acknowledgment

- **Greatest Runtime & Memory Impact — `react-window` Virtualization:** Reduced DOM cardinality from `O(N)` (`40,223` nodes) to `O(viewport)` (`468` nodes, `-98.8%`), speeding up initial commit by `17.2×` (`214.8 ms → 12.5 ms`), filter reset by `59.5×` (`166.5 ms → 2.8 ms`), and cutting JS heap by `64.4%`.
- **Greatest Update-Isolation Impact — `React.memo` + `useCallback` + `useMemo`:** Eliminated `100%` of wasted row renders (`12,500 → 0`) and `100%` of wasted Monte Carlo stress computations (`5 → 0`) on unrelated ticks (`-82.8%` interaction latency).
- **Greatest Initial Load Impact — App-Wide `React.lazy` + `Suspense`:** Split 1 monolith into 12 chunks, deferring `506.11 KB` off startup (`-58.1%` initial raw JS, `-53.6%` gzipped) and speeding up Screener mount by `53.0%`.
- **Trade-offs:** Fixed row height (`itemSize=48`) and unmounted off-screen DOM rows disable native browser `Ctrl+F` (mitigated by built-in debounced search); memoization adds small shallow-comparison overhead and was applied strictly to Profiler-verified hot paths; lazy routes add a one-time ~50–100 ms `Suspense` fetch on first tab visit.

### Generative AI Acknowledgment (Course Policy)

In accordance with the Astana IT University *Advanced Frontend* syllabus policy, generative AI tools assisted with dataset scaffolding, Chrome CDP benchmark scripting, chart generation, and document formatting. All empirical profiling metrics were collected locally in Google Chrome, and all optimizations and architectural boundaries were independently verified and mastered for individual oral defense.
