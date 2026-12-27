import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const ROOT = '/Users/asylbekduldiev/Uny/Thesis/finrisk';
const DIST_DIR = path.join(ROOT, 'dist');
const SHOT_DIR = path.join(ROOT, 'docs/screenshots');
const OUT_JSON = path.join(ROOT, 'benchmarks/results-a3-rbac.json');
const PORT = 4176;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
};

function startSpaServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      let filePath = path.join(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }
  async screenshot(outPath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
}

async function launchChrome() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'finrisk-a3-'));
  const debugPort = 9335;
  const proc = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let wsUrl = null;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) {
        wsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch {
      // waiting for chrome
    }
    await sleep(200);
  }
  if (!wsUrl) throw new Error('Chrome CDP did not start');
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  const cdp = new CdpClient(ws);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 2,
    mobile: false,
  });
  return { proc, cdp, userDataDir };
}

async function navigateAndWait(cdp, urlPath, waitMs = 1500) {
  await cdp.send('Page.navigate', { url: `${BASE_URL}${urlPath}` });
  await sleep(waitMs);
}

async function seedRoleSession(cdp, profile) {
  await cdp.eval(`
    localStorage.setItem('finrisk.access_token', 'demo-jwt-${profile.id}');
    localStorage.setItem('finrisk.auth.session_v2', JSON.stringify(${JSON.stringify(profile)}));
    true;
  `);
}

async function clearSession(cdp) {
  await cdp.eval(`
    localStorage.removeItem('finrisk.access_token');
    localStorage.removeItem('finrisk.auth.session_v2');
    true;
  `);
}

async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const server = await startSpaServer();
  const { proc, cdp, userDataDir } = await launchChrome();
  const results = { timestamp: new Date().toISOString(), scenarios: [] };

  try {
    // 1. Unauthenticated access to /admin/users -> redirects to /login
    await navigateAndWait(cdp, '/login', 1000);
    await clearSession(cdp);
    await navigateAndWait(cdp, '/admin/users', 1400);
    const unauthPath = await cdp.eval('location.pathname');
    results.scenarios.push({
      name: 'Unauthenticated -> /admin/users redirects to /login',
      expected: '/login',
      actual: unauthPath,
      passed: unauthPath === '/login',
    });
    await cdp.screenshot(path.join(SHOT_DIR, 'a3-login-3roles.png'));

    // 2. Administrator role (Duldiyev Assylbek)
    const adminProfile = {
      id: 'demo-usr-assylbek',
      email: 'duldiyev.assylbek@astanait.edu.kz',
      fullName: 'Duldiyev Assylbek',
      role: 'admin',
      riskTolerance: 'moderate',
      investmentBudget: 50000,
      preferredSectors: ['FinTech', 'Technology', 'Energy'],
      createdAt: new Date().toISOString(),
    };
    await seedRoleSession(cdp, adminProfile);
    await navigateAndWait(cdp, '/admin/users', 1800);
    const adminUsersPath = await cdp.eval('location.pathname');
    const adminUsersTitle = await cdp.eval('document.body.innerText.includes("User Directory")');
    results.scenarios.push({
      name: 'Admin -> /admin/users allowed',
      expected: '/admin/users',
      actual: adminUsersPath,
      passed: adminUsersPath === '/admin/users' && adminUsersTitle,
    });
    await cdp.screenshot(path.join(SHOT_DIR, 'a3-role-admin-users.png'));

    // Nested /admin/audit
    await navigateAndWait(cdp, '/admin/audit', 1600);
    const adminAuditPath = await cdp.eval('location.pathname');
    const hasMatrix = await cdp.eval('document.body.innerText.includes("RBAC Route & Permission Specification")');
    results.scenarios.push({
      name: 'Admin -> /admin/audit nested route allowed',
      expected: '/admin/audit',
      actual: adminAuditPath,
      passed: adminAuditPath === '/admin/audit' && hasMatrix,
    });
    await cdp.screenshot(path.join(SHOT_DIR, 'a3-role-admin-audit.png'));

    // Reactive Screener with URL Query Strings -> Dynamic Route /screener/KSPI -> Back preserves filters!
    await navigateAndWait(cdp, '/screener?q=KSPI&sector=FinTech&maxRisk=0.50', 2200);
    const screenerQuery = await cdp.eval('location.pathname + location.search');
    const screenerHasKspi = await cdp.eval('document.body.innerText.includes("KSPI")');
    results.scenarios.push({
      name: 'Reactive Screener URL query filtering (?q=KSPI&sector=FinTech&maxRisk=0.50)',
      expected: '/screener?q=KSPI&sector=FinTech&maxRisk=0.50',
      actual: screenerQuery,
      passed: screenerQuery.includes('q=KSPI') && screenerQuery.includes('sector=FinTech') && screenerHasKspi,
    });
    await cdp.screenshot(path.join(SHOT_DIR, 'a3-screener-url-filter.png'));

    // Click into dynamic /screener/KSPI via button so navigation state is preserved
    await cdp.eval(`
      const btn = [...document.querySelectorAll('button')].find(b => b.innerText.includes('/screener/KSPI'));
      if (btn) btn.click();
      Boolean(btn);
    `);
    await sleep(1800);
    const detailPath = await cdp.eval('location.pathname');
    const hasBackPreserved = await cdp.eval('document.body.innerText.includes("Filters Preserved")');
    results.scenarios.push({
      name: 'Dynamic route /screener/:instrumentId preserves previous query state',
      expected: '/screener/KSPI (Filters Preserved)',
      actual: `${detailPath} (preserved=${hasBackPreserved})`,
      passed: detailPath === '/screener/KSPI' && hasBackPreserved,
    });
    await cdp.screenshot(path.join(SHOT_DIR, 'a3-screener-dynamic-detail.png'));

    // 3. Manager role (Ali Sadykov) -> allowed /projects & /projects/prj-rebal, BLOCKED /admin/users
    const managerProfile = {
      id: 'demo-usr-ali',
      email: 'ali.sadyk@finrisk.kz',
      fullName: 'Ali Sadykov',
      role: 'manager',
      riskTolerance: 'conservative',
      investmentBudget: 30000,
      preferredSectors: ['Sovereign Debt', 'Banking', 'Precious Metals'],
      createdAt: new Date().toISOString(),
    };
    await seedRoleSession(cdp, managerProfile);
    await navigateAndWait(cdp, '/projects', 1800);
    const mgrProjectsPath = await cdp.eval('location.pathname');
    results.scenarios.push({
      name: 'Manager -> /projects allowed',
      expected: '/projects',
      actual: mgrProjectsPath,
      passed: mgrProjectsPath === '/projects',
    });
    // Navigate to first dynamic project brief link
    await cdp.eval(`
      const link = document.querySelector('a[href^="/projects/"]');
      if (link) link.click();
      link?.getAttribute('href') || null;
    `);
    await sleep(1400);
    const mgrDetailPath = await cdp.eval('location.pathname');
    results.scenarios.push({
      name: 'Manager -> /projects/:projectId dynamic route allowed',
      expected: '/projects/<id>',
      actual: mgrDetailPath,
      passed: mgrDetailPath.startsWith('/projects/') && mgrDetailPath.length > '/projects/'.length,
    });
    await cdp.screenshot(path.join(SHOT_DIR, 'a3-role-manager-project-detail.png'));

    // Manager -> /admin/users -> BLOCKED (/unauthorized)
    await navigateAndWait(cdp, '/admin/users', 1400);
    const mgrBlockedPath = await cdp.eval('location.pathname');
    results.scenarios.push({
      name: 'Manager -> /admin/users blocked (403 /unauthorized)',
      expected: '/unauthorized',
      actual: mgrBlockedPath,
      passed: mgrBlockedPath === '/unauthorized',
    });

    // 4. Regular User role (Timur Bagdat) -> allowed /screener, BLOCKED /projects & /admin/users
    const userProfile = {
      id: 'demo-usr-timur',
      email: 'timur.bagdat@gmail.com',
      fullName: 'Timur Bagdat',
      role: 'user',
      riskTolerance: 'aggressive',
      investmentBudget: 75000,
      preferredSectors: ['Technology', 'Digital Assets', 'FinTech'],
      createdAt: new Date().toISOString(),
    };
    await seedRoleSession(cdp, userProfile);
    await navigateAndWait(cdp, '/projects', 1500);
    const userBlockedProjects = await cdp.eval('location.pathname');
    const has403Text = await cdp.eval('document.body.innerText.includes("403 — Access Restricted by RBAC")');
    results.scenarios.push({
      name: 'Regular User -> /projects blocked (403 /unauthorized)',
      expected: '/unauthorized',
      actual: userBlockedProjects,
      passed: userBlockedProjects === '/unauthorized' && has403Text,
    });
    await cdp.screenshot(path.join(SHOT_DIR, 'a3-role-user-403-unauthorized.png'));

    await navigateAndWait(cdp, '/admin/users', 1400);
    const userBlockedAdmin = await cdp.eval('location.pathname');
    results.scenarios.push({
      name: 'Regular User -> /admin/users blocked (403 /unauthorized)',
      expected: '/unauthorized',
      actual: userBlockedAdmin,
      passed: userBlockedAdmin === '/unauthorized',
    });

    const allPassed = results.scenarios.every((s) => s.passed);
    results.allPassed = allPassed;
    fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
    if (!allPassed) process.exitCode = 1;
  } finally {
    proc.kill('SIGTERM');
    await sleep(400);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
