// Drives WebKit, the engine of Safari, on a Mac, with the few commands that
// person.mjs uses in Chrome:
//   ZERO_LINE_BROWSER=webkit node scripts/proof/job1.mjs
// The page runs in webkit.swift, which needs Apple's command line tools once,
// to be built. It isn't Safari itself: that one lets no program in until
// somebody has allowed it in its settings.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const SOURCE = fileURLToPath(new URL('./webkit.swift', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const findWebkit = () => process.platform === 'darwin' && existsSync('/usr/bin/xcrun') && SOURCE;

function program() {
  const folder = join(tmpdir(), 'zero-line-webkit'), file = join(folder, createHash('sha256').update(readFileSync(SOURCE)).digest('hex').slice(0, 16));
  if (!existsSync(file)) {
    mkdirSync(folder, { recursive: true });
    execFileSync('/usr/bin/xcrun', ['swiftc', '-O', '-suppress-warnings', '-o', `${file}.${process.pid}`, SOURCE], { stdio: ['ignore', 'ignore', 'inherit'] });
    renameSync(`${file}.${process.pid}`, file);
  }
  return file;
}

export async function launch() {
  if (!findWebkit()) throw new Error('WebKit is only tried on a Mac, with Apple\'s command line tools.');
  const proc = spawn(program(), [], { stdio: ['pipe', 'pipe', 'ignore'] });
  const waiting = new Map(), listeners = [];
  let id = 0, ready;
  const started = new Promise((res, rej) => { ready = res; proc.on('exit', () => rej(new Error('WebKit stopped right after starting'))); });
  const tell = (msg) => { for (const l of [...listeners]) l(msg); };
  createInterface({ input: proc.stdout }).on('line', (line) => {
    const m = JSON.parse(line);
    if ('ready' in m) ready(m.ready);
    else if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w.reject(new Error(m.error)); else w.resolve(m.result); }
    // the same news as Chrome's, under Chrome's names
    else if (m.news === 'error') tell({ sessionId: m.page, method: 'Runtime.exceptionThrown', params: { exceptionDetails: { text: m.text } } });
    else if (m.news === 'request') tell({ sessionId: m.page, method: 'Network.requestWillBeSent', params: { request: { url: m.text }, type: '' } });
    else if (m.news === 'download') {
      tell({ method: 'Browser.downloadWillBegin', params: { guid: m.file, suggestedFilename: m.text } });
      tell({ method: 'Browser.downloadProgress', params: { guid: m.file, state: 'completed' } });
    }
  });
  if (!await started) { proc.kill(); throw new Error('WebKit could not switch the network off'); }
  const ask = (method, params = {}, page) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject });
    proc.stdin.write(`${JSON.stringify({ id, method, params, ...(page ? { page } : {}) })}\n`);
  });
  const browser = {
    name: `WebKit ${await ask('version')}`,
    on(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    async send(method, params = {}) {
      if (method === 'Browser.setDownloadBehavior') return ask('downloads', { to: params.downloadPath });
      throw new Error(`WebKit is not told how to ${method}`);
    },
    async newPage(url = 'about:blank') {
      const page = makePage(browser, ask, await ask('newPage'));
      if (url !== 'about:blank') await page.goto(url);
      return page;
    },
    async close() {
      proc.stdin.end();
      await Promise.race([new Promise((r) => proc.on('exit', r)), sleep(3000)]);
      proc.kill();
    },
  };
  return browser;
}

function makePage(browser, ask, n) {
  let down = false;
  const does = {
    'Emulation.setDeviceMetricsOverride': ({ width, height }) => ask('size', { width, height }, n),
    'Network.emulateNetworkConditions': () => {}, // off from the start
    'Page.bringToFront': () => ask('front', {}, n),
    'Input.dispatchMouseEvent': ({ type, x, y }) => {
      if (type !== 'mouseMoved') down = type === 'mousePressed';
      return ask('mouse', { type, x, y, down }, n);
    },
    'Input.dispatchKeyEvent': ({ type, key, modifiers }) => {
      if (modifiers) throw new Error('WebKit is not told how to hold a second key');
      return ask('key', { type, key }, n);
    },
    'Input.insertText': ({ text }) => page.eval(`document.execCommand('insertText', false, ${JSON.stringify(text)})`),
  };
  const page = {
    sessionId: n,
    requests: [],
    async send(method, params = {}) {
      if (!does[method]) throw new Error(`WebKit is not told how to ${method}`);
      return does[method](params);
    },
    goto: (url) => ask('goto', { url }, n),
    async eval(expr) {
      const r = await ask('eval', { expr: expr.startsWith('{') ? `(() => ${expr})()` : expr }, n).catch((e) => { throw new Error(`in page: ${e.message}`); });
      return typeof r === 'string' ? JSON.parse(r) : undefined;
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
      const all = files.map((f) => [basename(f), readFileSync(f).toString('base64')]);
      const done = await page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}), dt = new DataTransfer(); if (!e) return false;
        for (const [name, data] of ${JSON.stringify(all)}) dt.items.add(new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], name, { type: { png: 'image/png', jpg: 'image/jpeg' }[name.split('.').pop()] || '' }));
        e.files = dt.files; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      if (!done) throw new Error(`no element ${selector}`);
    },
    screenshot: async () => Buffer.from(await ask('picture', {}, n), 'base64'),
    close: () => ask('close', {}, n),
  };
  browser.on((msg) => { if (msg.sessionId === n && msg.method === 'Network.requestWillBeSent') page.requests.push({ url: msg.params.request.url, type: '' }); });
  return page;
}
