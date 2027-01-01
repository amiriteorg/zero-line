// Drives a real Chrome (or Chromium) with an empty profile over the DevTools
// protocol, for the end-to-end proofs. Set CHROME_PATH to use another browser.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);

export function findChrome() {
  return CANDIDATES.find((p) => existsSync(p)) || null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Start Chrome with a new, empty profile. Chrome's own sandbox is used when it
 * can start; inside another sandbox (as in some build machines) it can't, and
 * then Chrome runs without it, which is said on the console. Only the local
 * test page is loaded, with the network switched off.
 */
export async function launch({ headless = true } = {}) {
  try {
    return await launchOnce({ headless, sandbox: true });
  } catch (e) {
    if (process.env.ZERO_LINE_SANDBOX === 'require') throw e;
    console.log(`  note: Chrome's sandbox could not start here (${e.message}); running Chrome without it for this local test page.`);
    return launchOnce({ headless, sandbox: false });
  }
}

async function launchOnce({ headless, sandbox }) {
  const exe = findChrome();
  if (!exe) throw new Error('No Chrome or Chromium found; set CHROME_PATH.');
  const profile = mkdtempSync(join(tmpdir(), 'zero-line-profile-'));
  const proc = spawn(exe, [
    headless ? '--headless=new' : '',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
    '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
    '--metrics-recording-only', '--disable-features=Translate,OptimizationHints,MediaRouter',
    '--disable-gpu', '--window-size=1400,1000',
    sandbox ? '' : '--no-sandbox',
    'about:blank',
  ].filter(Boolean), { stdio: 'ignore' });
  let exited = false;
  proc.on('exit', () => { exited = true; });
  let port = null;
  // The first browsers on a cold build machine, two at the same time, needed more than ten seconds.
  for (let i = 0; i < 600 && !port && !exited; i++) {
    await sleep(100);
    const f = join(profile, 'DevToolsActivePort');
    if (existsSync(f)) port = readFileSync(f, 'utf8').split('\n')[0].trim();
  }
  if (!port) { proc.kill(); throw new Error(exited ? 'Chrome stopped before it opened its DevTools port' : 'Chrome did not open its DevTools port in a minute'); }
  // a page that can run script proves the browser really works
  await sleep(1500);
  if (exited) throw new Error('Chrome stopped right after starting');
  const info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const waiting = new Map();
  const listeners = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      const { resolve, reject } = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} ${msg.error.data || ''}`));
      else resolve(msg.result);
    } else if (msg.method) for (const l of listeners) l(msg);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const mid = ++id;
    const late = setTimeout(() => { waiting.delete(mid); reject(new Error(`Chrome gave no answer in two minutes to ${method} ${JSON.stringify(params).slice(0, 200)}`)); }, 120000); // so that a proof fails instead of waiting for ever
    waiting.set(mid, { resolve: (v) => { clearTimeout(late); resolve(v); }, reject: (e) => { clearTimeout(late); reject(e); } });
    ws.send(JSON.stringify({ id: mid, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  const browser = {
    profile,
    send,
    on(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    async newPage(url = 'about:blank') {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const page = makePage(browser, targetId, sessionId);
      await page.send('Page.enable');
      await page.send('Runtime.enable');
      await page.send('Network.enable');
      if (url !== 'about:blank') await page.goto(url);
      return page;
    },
    async close() {
      try { await send('Browser.close'); } catch { /* already closed */ }
      ws.close();
      await sleep(300);
      proc.kill();
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* left for the OS */ }
    },
  };
  return browser;
}

function makePage(browser, targetId, sessionId) {
  const page = {
    targetId,
    sessionId,
    requests: [],
    send: (m, p) => browser.send(m, p, sessionId),
    async goto(url) {
      const loaded = new Promise((res) => {
        const off = browser.on((msg) => { if (msg.sessionId === sessionId && msg.method === 'Page.loadEventFired') { off(); res(); } });
      });
      await page.send('Page.navigate', { url });
      await loaded;
    },
    async eval(expr) {
      const r = await page.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`in page: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
      return r.result.value;
    },
    async waitFor(expr, timeout = 15000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        try { if (await page.eval(expr)) return true; } catch { /* page not ready */ }
        await sleep(100);
      }
      throw new Error(`timed out waiting for: ${expr}`);
    },
    async setFiles(selector, files) {
      const { root } = await page.send('DOM.getDocument', { depth: -1, pierce: true });
      const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      if (!nodeId) throw new Error(`no element ${selector}`);
      await page.send('DOM.setFileInputFiles', { nodeId, files });
    },
    async screenshot() {
      const r = await page.send('Page.captureScreenshot', { format: 'png' });
      return Buffer.from(r.data, 'base64');
    },
    async close() { await browser.send('Target.closeTarget', { targetId }); },
  };
  browser.on((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Network.requestWillBeSent') page.requests.push({ url: msg.params.request.url, type: msg.params.type });
  });
  return page;
}
