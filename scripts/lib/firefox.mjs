// Drives a real Firefox with an empty profile, over WebDriver BiDi, with the
// few commands that person.mjs uses in Chrome. So every proof can run in both:
//   ZERO_LINE_BROWSER=firefox node scripts/proof/job1.mjs
// Set FIREFOX_PATH when Firefox is somewhere unusual.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const CANDIDATES = [
  process.env.FIREFOX_PATH,
  '/Applications/Firefox.app/Contents/MacOS/firefox',
  '/usr/bin/firefox',
  'C:\\Program Files\\Mozilla Firefox\\firefox.exe',
].filter(Boolean);

export const findFirefox = () => CANDIDATES.find((p) => existsSync(p)) || null;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Every connection goes to a door on this computer that nobody opens, so the network is off.
const PREFS = {
  'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': 9, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': 9,
  'network.proxy.no_proxies_on': '', 'browser.shell.checkDefaultBrowser': false, 'browser.startup.page': 0, 'browser.aboutwelcome.enabled': false,
  'datareporting.policy.dataSubmissionEnabled': false, 'toolkit.telemetry.enabled': false, 'app.update.auto': false, 'app.update.enabled': false,
  'browser.download.folderList': 2, 'browser.download.useDownloadDir': true, 'browser.download.always_ask_before_handling_new_types': false,
  'browser.download.alwaysOpenPanel': false, 'remote.events.async.enabled': true, // clicks and fingers come through the window, as a person's do
  'pdfjs.disabled': true, 'browser.helperApps.neverAsk.saveToDisk': 'application/pdf,image/png,image/svg+xml,application/json,text/html,text/csv,application/octet-stream,application/zip',
};

export async function launch({ headless = true } = {}) {
  const exe = findFirefox();
  if (!exe) throw new Error('No Firefox found; set FIREFOX_PATH.');
  const profile = mkdtempSync(join(tmpdir(), 'zero-line-firefox-'));
  writeFileSync(join(profile, 'user.js'), Object.entries(PREFS).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});\n`).join(''));
  const proc = spawn(exe, [headless ? '--headless' : '', '--no-remote', '--profile', profile, '--remote-debugging-port', '0', '--width', '1400', '--height', '1000', 'about:blank'].filter(Boolean), { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((res, rej) => {
    let said = '';
    const timer = setTimeout(() => { proc.kill(); rej(new Error('Firefox did not open its port')); }, 30000);
    proc.stderr.on('data', (d) => {
      said += d;
      const m = said.match(/WebDriver BiDi listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(timer); res(m[1]); }
    });
    proc.on('exit', () => { clearTimeout(timer); rej(new Error('Firefox stopped right after starting')); });
  });
  const ws = new WebSocket(`${url}/session`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const waiting = new Map(), listeners = [];
  const tell = (msg) => { for (const l of [...listeners]) l(msg); };
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      const { resolve, reject } = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.type === 'error') reject(new Error(`${msg.error}: ${msg.message}`)); else resolve(msg.result);
      return;
    }
    // the same news as Chrome's, under Chrome's names
    const p = msg.params || {};
    if (msg.method === 'log.entryAdded' && p.type === 'javascript' && p.level === 'error') tell({ sessionId: p.source.context, method: 'Runtime.exceptionThrown', params: { exceptionDetails: { text: p.text } } });
    if (msg.method === 'network.beforeRequestSent') tell({ sessionId: p.context, method: 'Network.requestWillBeSent', params: { request: { url: p.request.url }, type: '' } });
    if (msg.method === 'browsingContext.downloadWillBegin') tell({ method: 'Browser.downloadWillBegin', params: { guid: p.navigation, suggestedFilename: p.suggestedFilename } });
    if (msg.method === 'browsingContext.downloadEnd') tell({ method: 'Browser.downloadProgress', params: { guid: p.navigation, file: p.filepath && basename(p.filepath), state: p.status === 'complete' ? 'completed' : p.status } });
  };
  const bidi = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id;
    waiting.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const { capabilities } = await bidi('session.new', { capabilities: {} });
  await bidi('session.subscribe', { events: ['log.entryAdded', 'network.beforeRequestSent', 'browsingContext.downloadWillBegin', 'browsingContext.downloadEnd'] });
  const browser = {
    profile,
    name: `Firefox ${capabilities.browserVersion}`,
    on(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    async send(method, params = {}) {
      if (method === 'Browser.setDownloadBehavior') return bidi('browser.setDownloadBehavior', { downloadBehavior: { type: 'allowed', destinationFolder: params.downloadPath } });
      throw new Error(`Firefox is not told how to ${method}`);
    },
    async newPage(to = 'about:blank') {
      const { context } = await bidi('browsingContext.create', { type: 'tab' });
      const page = makePage(browser, bidi, context);
      if (to !== 'about:blank') await page.goto(to);
      return page;
    },
    async close() {
      try { await Promise.race([bidi('browser.close'), sleep(3000)]); } catch { /* already closed */ }
      ws.close();
      await sleep(300);
      proc.kill();
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* left for the OS */ }
    },
  };
  return browser;
}

const KEYS = { Enter: '\uE007', Escape: '\uE00C', Tab: '\uE004', Backspace: '\uE003', Delete: '\uE017', ArrowLeft: '\uE012', ArrowUp: '\uE013', ArrowRight: '\uE014', ArrowDown: '\uE015', Home: '\uE011', End: '\uE010', ' ': ' ' };

function makePage(browser, bidi, context) {
  let touchscreen = false;
  const act = (type, id, actions, more = {}) => bidi('input.performActions', { context, actions: [{ type, id, ...more, actions }] });
  const spot = ({ x, y }) => ({ type: 'pointerMove', x, y, duration: 0 });
  const does = {
    'Emulation.setDeviceMetricsOverride': ({ width, height, deviceScaleFactor }) => bidi('browsingContext.setViewport', { context, viewport: { width, height }, devicePixelRatio: deviceScaleFactor || null }),
    'Emulation.setTouchEmulationEnabled': ({ enabled }) => { touchscreen = enabled; },
    'Network.emulateNetworkConditions': () => {}, // off from the start: see PREFS
    'Page.bringToFront': () => bidi('browsingContext.activate', { context }),
    'Input.dispatchMouseEvent': ({ type, x, y }) => act('pointer', 'mouse', [type === 'mouseMoved' ? spot({ x, y }) : { type: type === 'mousePressed' ? 'pointerDown' : 'pointerUp', button: 0 }], { parameters: { pointerType: 'mouse' } }),
    'Input.dispatchTouchEvent': ({ type, touchPoints: [at] }) => act('pointer', 'finger', type === 'touchStart' ? [spot(at), { type: 'pointerDown', button: 0 }] : type === 'touchMove' ? [spot(at)] : [{ type: 'pointerUp', button: 0 }], { parameters: { pointerType: 'touch' } }),
    'Input.dispatchKeyEvent': ({ type, key, modifiers }) => {
      if (modifiers) throw new Error('Firefox is not told how to hold a second key');
      return act('key', 'keyboard', [{ type: type === 'keyUp' ? 'keyUp' : 'keyDown', value: KEYS[key] ?? key }]);
    },
    'Input.insertText': ({ text }) => act('key', 'keyboard', [...text].flatMap((value) => [{ type: 'keyDown', value }, { type: 'keyUp', value }])),
  };
  const page = {
    targetId: context,
    sessionId: context,
    requests: [],
    touchscreen: () => touchscreen,
    async send(method, params = {}) {
      if (!does[method]) throw new Error(`Firefox is not told how to ${method}`);
      return does[method](params);
    },
    goto: (url) => bidi('browsingContext.navigate', { context, url, wait: 'complete' }),
    async eval(expr) {
      const r = await bidi('script.evaluate', { target: { context }, awaitPromise: true, expression: `(async () => JSON.stringify(await (0, eval)(${JSON.stringify(expr)})))()` });
      if (r.type === 'exception') throw new Error(`in page: ${r.exceptionDetails.text}`);
      return r.result.type === 'string' ? JSON.parse(r.result.value) : undefined;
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
      const { nodes } = await bidi('browsingContext.locateNodes', { context, locator: { type: 'css', value: selector } });
      if (!nodes.length) throw new Error(`no element ${selector}`);
      await bidi('input.setFiles', { context, element: { sharedId: nodes[0].sharedId }, files });
    },
    screenshot: async () => Buffer.from((await bidi('browsingContext.captureScreenshot', { context })).data, 'base64'),
    close: () => bidi('browsingContext.close', { context }),
  };
  browser.on((msg) => { if (msg.sessionId === context && msg.method === 'Network.requestWillBeSent') page.requests.push({ url: msg.params.request.url, type: '' }); });
  return page;
}
