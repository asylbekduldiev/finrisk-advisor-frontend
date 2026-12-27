# Гайд по защите Assignment 3 (на русском языке) — FinRisk Advisor v3.0

> **Студент:** Дулдиев Асылбек (`CSE-2603M`)  
> **Курс:** AF — Advanced Frontend (**LO1, LO2 — 20 баллов**)  
> **Единый приватный репозиторий:** `https://github.com/asylbekduldiev/finrisk-advisor-frontend` (тег `v3-assignment-3`)  
> **Live Azure Frontend:** `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`  
> **Live Azure API / Swagger:** `https://finrisk-api.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io/docs`

---

## 1. Главная идея защиты

Сразу задай сильный контекст:
> *«Я продолжаю развивать свой единый продакшн-проект **FinRisk Advisor** для магистерской диссертации, задеплоенный в Azure (React + FastAPI + Azure Cosmos DB `finrisk_db`). В Assignment 3 я добавил реактивную обработку запросов через **Redux Toolkit `createAsyncThunk` + `AbortController`**, вложенную маршрутизацию **React Router v7** с динамическими параметрами и query-string фильтрами, а также **двухуровневый RBAC на 3 роли** (`Administrator`, `Risk Manager`, `Regular Investor`) с проверкой и на фронтенде, и на бэкенде FastAPI. При этом сохранены все гарантии LO1/LO3: **81 TS-модуль, 7 изолированных срезов, 0 циклов, 13 lazy-чанков**.»*

---

## 2. Сценарий выступления на 5–6 минут

### Шаг 1. Реактивная обработка данных (Task 1 — 1,5 мин)
- В `src/features/screener/model/screenerSlice.ts` вся работа с `2 500` инструментами из **Azure Cosmos DB** переведена на **`createAsyncThunk`** (`fetchScreenerByQuery` и `fetchInstrumentDetailAsync`).
- Фильтры связаны с URL (`?q=&sector=&maxRisk=&sort=&view=`) через `useSearchParams`.
- Ввод проходит через **`useDebounce(220ms)`** — это снижает количество лишних HTTP-запросов при наборе.
- В `useEffect` на cleanup вызывается **`promise.abort()`**, который отменяет устаревший летящий запрос через `AbortController` (прямой аналог **RxJS `switchMap()`** в Angular), а редьюсер дополнительно сверяет `activeRequestId`.
- В HUD скринера вживую видны статусы (`LOADING / SUCCEEDED / FAILED`) и счётчик **`Completed / Aborted`**.

### Шаг 2. Продвинутый роутинг (Task 2 — 1 мин)
- Покажи схему `docs/diagrams/routing-rbac-architecture.png`:
  - Публичный маршрут `/login` (`AuthGateContainer`).
  - Общий защищённый layout `/` (`AppShell` с `<Outlet />` и замочками `RBAC` в меню).
  - Вложенный под-layout `/admin` (`AdminLayoutContainer`) с дочерними `/admin/users` и `/admin/audit`.
  - Динамические параметры: **`/screener/:instrumentId`** и **`/projects/:projectId`**.
  - Сохранение состояния навигации: `<RequireAuth>` запоминает `location.state.from` (после логина возвращает по deep link), а переход в `/screener/KSPI` запоминает `fromSearch` (кнопка *Back to Screener (Filters Preserved)* возвращает точные фильтры).
  - Все вторичные маршруты — через `React.lazy()` + `<Suspense>` (**13 чанков**); в `deploy/nginx.conf` настроен `try_files` для прямых ссылок в Azure.

### Шаг 3. Ролевая модель RBAC (Task 3 — 1,5 мин)
3 роли в **Azure Cosmos DB** (пароль у всех демо-аккаунтов `Password123!`):
1. **Administrator (`admin`)** — `duldiyev.assylbek@astanait.edu.kz`: полный доступ, включая `/admin/users` (смена ролей прямо в Cosmos DB) и `/admin/audit` (живые счётчики коллекций).
2. **Risk Manager (`manager`)** — `ali.sadyk@finrisk.kz`: доступны `/projects`, `/projects/:projectId` и `/visualizations`, но **403** на `/admin/*`.
3. **Regular Investor (`user`)** — `timur.bagdat@gmail.com`: доступны `/dashboard`, `/screener`, `/recommendations`, `/alerts`, `/profile`, но **403** на `/projects/*`, `/visualizations` и `/admin/*`.

- **Два уровня защиты:**
  - Фронтенд: `<RequireRole>` перенаправляет на диагностическую страницу **403 `/unauthorized`**.
  - Бэкенд: `Depends(require_roles(...))` в FastAPI возвращает реальный **HTTP 403**, даже если кто-то обойдёт UI через `curl`/Postman.

### Шаг 4. Живая демонстрация в браузере (1–2 мин)
1. Открой `https://finrisk-web.jollyground-180e3e9f.germanywestcentral.azurecontainerapps.io`.
2. **Реактивность и URL:** зайди под **Admin** (`Duldiyev Assylbek`) → открой **Market Screener** → введи `KSPI` и выбери сектор `FinTech` → покажи, что URL стал `/screener?q=KSPI&sector=FinTech` → быстро попечатай и покажи счётчик **`Completed / Aborted`** в HUD.
3. **Динамический маршрут + сохранение фильтров:** нажми `/screener/KSPI` → нажми **Back to Screener (Filters Preserved)** → фильтры восстановились!
4. **Вложенный `/admin`:** открой **RBAC Admin Console** → переключись между `/admin/users` и `/admin/audit` (видны живые числа из Azure Cosmos DB: `2 500` инструментов).
5. **Проверка 403 (Manager и Regular User):** нажми **Sign Out** → зайди под **Timur Bagdat (Regular Investor)** → кликни на пункт меню `Projects & Tasks` (с красным бейджем `RBAC`) → покажи экран **403 — Access Restricted by RBAC** с матрицей прав.

---

## 3. Частые вопросы преподавателя и сильные ответы

1. **«Почему выбран React + Redux Toolkit, а не Angular с RxJS?»**
   > *«В Assignment 3 предусмотрены обе равнозначные ветки: Angular (RxJS) и React (Redux Toolkit). Я уже построил Assignments 1 и 2 в едином боевом React-проекте под магистерскую диссертацию. Вместо переписывания 7 модулей с нуля и дробления репозитория я реализовал полные эквиваленты RxJS: `useDebounce(220ms)` = `debounceTime`, `createAsyncThunk` + `promise.abort()` (`AbortController`) = `switchMap`, `rejectWithValue()` = `catchError`, `<RequireRole>` = `CanActivateFn`.»*

2. **«Что такое race condition в поиске и как ты от него защитился?»**
   > *«Если пользователь сначала ввёл `'a'` (тяжёлый запрос на 800 мс), а потом `'KSPI'` (быстрый запрос на 100 мс), без отмены старый ответ `'a'` может прийти позже и перезаписать свежие результаты `'KSPI'`. У меня двойная защита: `promise.abort()` физически отменяет старый HTTP-запрос через `AbortController`, а проверка `state.activeRequestId !== action.meta.requestId` в редьюсере отбрасывает любой устаревший ответ.»*

3. **«Разве клиентский `<RequireRole>` обеспечивает настоящую безопасность?»**
   > *«Нет! Фронтенд-guard — это защита UX и навигации. Пользователь всегда может открыть DevTools и сделать прямой запрос. Реальная безопасность обеспечена на бэкенде FastAPI через проверку JWT и зависимость `Depends(require_roles([...]))`, которая возвращает HTTP 403 Forbidden для несанкционированных ролей. Плюс в `PATCH /api/v1/admin/users/{id}/role` стоит защита от удаления последнего администратора.»*

4. **«Зачем хранить фильтры в URL (`?q=...&sector=...`), а не только в `useState`?»**
   > *«Чтобы ссылку с результатами фильтрации можно было скопировать, обновить страницу по `F5` или нажать «Назад/Вперёд» в браузере без потери состояния — это делает URL единым источником истины.»*

5. **«Как ты проверил, что обновление страницы по `/screener/KSPI` не вернёт 404 в продакшне?»**
   > *«В `deploy/nginx.conf` внутри Docker-образа `finrisk-web` прописано правило `try_files $uri $uri/ /index.html;`, поэтому Nginx отдаёт `index.html` с кодом 200 для любого клиентского маршрута, а `BrowserRouter` подхватывает путь и рендерит нужную страницу.»*

6. **«Есть ли автотесты на все 3 роли?»**
   > *«Да — скрипт `benchmarks/verify-a3-rbac.mjs` в реальном Headless Chrome (CDP) проверяет 10 сценариев (неавторизованный редирект на `/login`, все 3 роли, вложенные `/admin/*`, динамические `/screener/:id` и `/projects/:id`, URL-фильтры и 403 `/unauthorized`). Все 10/10 сценариев пройдены (`benchmarks/results-a3-rbac.json`).»*
