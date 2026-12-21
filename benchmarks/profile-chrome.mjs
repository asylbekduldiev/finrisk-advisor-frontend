import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';

const VERSION = process.argv[2] || 'a2-v1-unoptimized';
const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');
const OUT_DIR = path.join(ROOT, 'benchmarks');
const SCREENSHOT_DIR = path.join(ROOT, 'docs', 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 4174;
const CDP_PORT = 9230;

function measureBundles() {
  const files = fs.readdirSync(ASSETS_DIR).filter((f) => f.endsWith('.js'));
  const chunks = files.map((file) => {
    const buf = fs.readFileSync(path.join(ASSETS_DIR, file));
    const gz = zlib.gzipSync(buf);
    return {
      file,
      rawKb: Number((buf.length / 1024).toFixed(2)),
      gzipKb: Number((gz.length / 1024).toFixed(2)),
    };
  });

  const html = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  const initialChunks = chunks.filter((c) => html.includes(c.file));
  const initialRawKb = Number(initialChunks.reduce((s, c) => s + c.rawKb, 0).toFixed(2));
  const initialGzipKb = Number(initialChunks.reduce((s, c) => s + c.gzipKb, 0).toFixed(2));
  const totalRawKb = Number(chunks.reduce((s, c) => s + c.rawKb, 0).toFixed(2));
  const totalGzipKb = Number(chunks.reduce((s, c) => s + c.gzipKb, 0).toFixed(2));

  return {
    chunkCount: chunks.length,
    initialChunkCount: initialChunks.length,
    initialRawKb,
    initialGzipKb,
    totalRawKb,
    totalGzipKb,
    deferredRawKb: Number((totalRawKb - initialRawKb).toFixed(2)),
    deferredGzipKb: Number((totalGzipKb - initialGzipKb).toFixed(2)),
    chunks: chunks.sort((a, b) => b.rawKb - a.rawKb),
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(200);
  }
  throw new Error(`Timeout waiting for ${url}`);
}

function startStaticServer(rootDir, port) {
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.json': 'application/json',
  };
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    let filePath = path.join(rootDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(rootDir, 'index.html');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Evaluation error');
    }
    return res.result?.value;
  }
}

async function main() {
  const bundles = measureBundles();
  console.log(`[${VERSION}] Bundle stats:`, JSON.stringify(bundles, null, 2));

  const server = await startStaticServer(DIST_DIR, PORT);
  const userDataDir = `/tmp/chrome-finrisk-${VERSION}-${Date.now()}`;
  const chrome = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1440,920',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  try {
    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    const cdp = new CdpClient(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 920,
      deviceScaleFactor: 2,
      mobile: false,
    });

    // Inject authenticated demo session before document scripts execute so reload enters AppShell cleanly
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        window.localStorage.setItem('finrisk.auth.session_v2', JSON.stringify({
          id: 'demo-usr-assylbek',
          email: 'duldiyev.assylbek@astanait.edu.kz',
          fullName: 'Duldiyev Assylbek',
          riskTolerance: 'moderate',
          investmentBudget: 50000,
          preferredSectors: ['FinTech', 'Technology', 'Energy'],
          createdAt: new Date().toISOString()
        }));
        window.localStorage.setItem('finrisk.access_token', 'demo-jwt-assylbek');
      `,
    });

    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    const navStart = Date.now();
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });

    // Wait for AppShell sidebar to render
    for (let i = 0; i < 60; i++) {
      const hasNav = await cdp.eval(`Boolean(document.querySelector('aside.app-sidebar'))`);
      if (hasNav) break;
      await sleep(150);
    }
    await sleep(350);

    const appFcpMs = await cdp.eval(
      `performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null`,
    );
    const appShellLoadWallMs = Date.now() - navStart;

    // Click "Market Screener" in sidebar to mount the 2,500-row Screener
    const screenerClickStart = await cdp.eval('performance.now()');
    await cdp.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('aside.app-sidebar button'))
        .find((b) => b.textContent && b.textContent.includes('Market Screener'));
      if (!btn) throw new Error('Market Screener tab not found');
      btn.click();
    })()`);

    for (let i = 0; i < 80; i++) {
      const ready = await cdp.eval('Boolean(window.__FINRISK_PERF__)');
      if (ready) break;
      await sleep(100);
    }
    await sleep(400);
    const screenerMountWallMs = Number(
      ((await cdp.eval('performance.now()')) - screenerClickStart).toFixed(1),
    );

    const afterMount = await cdp.eval(`({
      perf: window.__FINRISK_PERF__,
      domNodes: document.getElementsByTagName('*').length,
      jsHeapMb: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null
    })`);

    // Benchmark 1: 5 Unrelated Market Pulse Ticks
    const tickDurations = [];
    const beforeTicks = await cdp.eval('window.__FINRISK_PERF__');
    for (let i = 0; i < 5; i++) {
      const t0 = await cdp.eval('performance.now()');
      await cdp.eval(`document.getElementById('btn-market-tick').click()`);
      await cdp.eval(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
      const t1 = await cdp.eval('performance.now()');
      tickDurations.push(Number((t1 - t0).toFixed(2)));
    }
    const afterTicks = await cdp.eval('window.__FINRISK_PERF__');

    // Screenshot live FinRisk Screener with populated HUD
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      path.join(SCREENSHOT_DIR, `${VERSION}-profiler.png`),
      Buffer.from(shot.data, 'base64'),
    );

    // Benchmark 2: Search filtering cycles
    const searchQueries = ['Tech', 'KSPI', 'FinTech', ''];
    const beforeFilter = await cdp.eval('window.__FINRISK_PERF__');
    for (const q of searchQueries) {
      await cdp.eval(`(() => {
        const el = document.getElementById('screener-search');
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, ${JSON.stringify(q)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
      await sleep(320);
      await cdp.eval(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    }
    const afterFilter = await cdp.eval('window.__FINRISK_PERF__');

    // Bundle treemap screenshot
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await cdp.send('Page.navigate', {
      url: `file://${path.join(DIST_DIR, 'bundle-stats.html')}`,
    });
    await sleep(900);
    const treeShot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      path.join(SCREENSHOT_DIR, `${VERSION}-bundle-treemap.png`),
      Buffer.from(treeShot.data, 'base64'),
    );

    ws.close();

    const avg = (arr) =>
      Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2));

    const report = {
      version: VERSION,
      timestamp: new Date().toISOString(),
      cpuThrottleRate: 4,
      bundles,
      initialLoad: {
        appShellLoadWallMs,
        fcpMs: appFcpMs ? Number(appFcpMs.toFixed(2)) : null,
        screenerMountWallMs,
        initialCommitActualMs: afterMount.perf.lastActualMs,
        domNodes: afterMount.domNodes,
        jsHeapMb: afterMount.jsHeapMb,
        initialRowRenders: afterMount.perf.rowRenders,
      },
      unrelatedMarketTicks: {
        iterations: 5,
        avgInteractionMs: avg(tickDurations),
        maxInteractionMs: Math.max(...tickDurations),
        lastCommitMs: afterTicks.lastActualMs,
        deltaRowRenders: afterTicks.rowRenders - beforeTicks.rowRenders,
        deltaSummaryRuns:
          afterTicks.summaryComputations - beforeTicks.summaryComputations,
      },
      searchFiltering: {
        queries: searchQueries,
        avgCommitMs: afterFilter.avgActualMs,
        lastCommitMs: afterFilter.lastActualMs,
        deltaRowRenders: afterFilter.rowRenders - beforeFilter.rowRenders,
        deltaSummaryRuns:
          afterFilter.summaryComputations - beforeFilter.summaryComputations,
      },
    };

    const outPath = path.join(OUT_DIR, `results-${VERSION}.json`);
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
    console.log(`\nSaved benchmark report to ${outPath}`);
    console.log(JSON.stringify(report, null, 2));
  } finally {
    chrome.kill('SIGTERM');
    server.close();
    await sleep(400);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
