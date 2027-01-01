// The page as a person uses it: a real Chrome (or, with ZERO_LINE_BROWSER, firefox or
// webkit) with an empty profile and the network off, clicks, drags, keys and
// typing, and the files it downloads.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as chrome from './chrome.mjs';
import * as firefox from './firefox.mjs';
import * as webkit from './webkit.mjs';

const { launch, find: findIt, fingers } = {
  chrome: { launch: chrome.launch, find: chrome.findChrome, fingers: 'scroll' },
  firefox: { launch: firefox.launch, find: firefox.findFirefox, fingers: 'draw' }, // a finger that it is told to move scrolls no page at all
  webkit: { launch: webkit.launch, find: webkit.findWebkit, fingers: null },
}[process.env.ZERO_LINE_BROWSER || 'chrome'];
export const findBrowser = findIt;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let built = false;
/** A browser that has never seen the page. The page is built from the source as it is now. */
export async function startBrowser(given = null) {
  const downloads = given || mkdtempSync(join(tmpdir(), 'zero-line-downloads-'));
  if (!built) execFileSync(process.execPath, ['scripts/build.mjs'], { stdio: 'ignore' });
  built = true;
  process.env.ZERO_LINE_SANDBOX = 'require';
  const b = await launch();
  b.fingers = fingers;
  mkdirSync(downloads, { recursive: true });
  b.downloads = resolve(downloads);
  await b.send('Browser.setDownloadBehavior', { behavior: 'allowAndName', downloadPath: b.downloads, eventsEnabled: true });
  if (!given) { const close = b.close; b.close = async () => { await close.call(b); rmSync(downloads, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }; } // nothing is left behind
  return b;
}

/** What to click: a CSS selector, or text=... for the button that says so. */
const find = (what) => (what.startsWith('text=')
  ? `[...document.querySelectorAll('button, summary')].find((x) => x.offsetParent && x.textContent.trim().startsWith(${JSON.stringify(what.slice(5))}))`
  : `document.querySelector(${JSON.stringify(what)})`);

export async function openPage(b, { width = 1400, height = 1000, url, panels, printWidth } = {}) {
  const p = await b.newPage();
  p.errors = [];
  b.on((m) => { if (m.sessionId === p.sessionId && m.method === 'Runtime.exceptionThrown') p.errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); });
  await p.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await p.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await p.goto(url||pathToFileURL(resolve('dist/index.html')).href);
  if(!url) await p.waitFor("document.body.classList.contains('ready')");
  await sleep(300);

  // BiDi and WKWebView have no native file drag command. Dispatch the same
  // events with a real File, backed by the bytes on disk.
  if(process.env.ZERO_LINE_BROWSER && process.env.ZERO_LINE_BROWSER!=='chrome'){
    const send=p.send.bind(p);
    p.send=async(method,args)=>{
      if(method!=='Input.dispatchDragEvent') return send(method,args);
      const data=readFileSync(args.data.files[0]).toString('base64');
      await p.eval(`(()=>{
        const dt=new DataTransfer();
        dt.items.add(new File([Uint8Array.from(atob('${data}'),c=>c.charCodeAt(0))],'sheet.csv'));
        document.elementFromPoint(${args.x},${args.y}).dispatchEvent(new DragEvent('${args.type.toLowerCase()}',{bubbles:true,cancelable:true,dataTransfer:dt}));
      })()`);
    };
  }
  const mouse = (type, [x, y]) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
  p.drag = async (from, to) => { await mouse('mouseMoved', from); await mouse('mousePressed', from); await mouse('mouseMoved', to); await mouse('mouseReleased', to); await sleep(150); };
  p.point = (at) => p.drag(at, at);
  /** Hold the button down along many points. */
  p.path = async (points) => { await mouse('mouseMoved', points[0]); await mouse('mousePressed', points[0]); for (const q of points.slice(1)) await mouse('mouseMoved', q); await mouse('mouseReleased', points.at(-1)); await sleep(150); };

  /** Where something is on the screen, scrolled to first. */
  p.rect = async (what) => {
    const r = await p.eval(`(() => { const e = ${find(what)}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height, border: [e.clientLeft, e.clientTop], size: [e.width || 0, e.height || 0] }; })()`);
    if (!r || !r.width) throw new Error(`nothing to click on the page matches ${what}`);
    return r;
  };
  /** This window in front of the others, as soon as it stands still. Behind another one it doesn't draw, so a
   *  panel that was sliding away goes on when the page comes back, and lies over the buttons until then. */
  p.front = async () => {
    await p.send('Page.bringToFront');
    await p.eval(`new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)))`);
    await p.waitFor(`document.getAnimations().every((a) => a.playState !== 'running')`);
  };
  p.click = async (what) => { const r = await p.rect(what); await p.point([r.left + r.width / 2, r.top + r.height / 2]); };
  p.key = async (key) => { for (const type of ['keyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode:({Backspace:8,Tab:9,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40})[key], ...(key === 'Enter' ? { text: '\r', windowsVirtualKeyCode: 13 } : {}) }); await sleep(80); };
  /** Type over what a field holds, and leave it. */
  p.type = async (what, text) => {
    await p.click(what);
    await p.eval(`${find(what)}.select()`);
    if(text==='') await p.key('Backspace');
    else await p.send('Input.insertText', { text });
    await p.eval('document.activeElement.blur()');
    await sleep(150);
  };
  /** Take the option with this text from a list. */
  p.choose = async (what, text) => {
    const done = await p.eval(`(() => { const s = ${find(what)}, o = [...s.options].find((x) => x.textContent === ${JSON.stringify(text)}); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    if (!done) throw new Error(`${what} has no "${text}"`);
    await sleep(150);
  };
  p.value = (what) => p.eval(`${find(what)}.value`);
  p.text = (what) => p.eval(`${find(what)}?.innerText ?? null`);
  p.texts = (selector) => p.eval(`[...document.querySelectorAll(${JSON.stringify(selector)})].map((e) => e.innerText.trim())`);
  p.tab = (name) => p.click(`nav [data-tab=${name}]`);
  /** Open a named editor panel. */
  p.panel = (name) => p.click(`[data-key=panel-${name}]`);
  /** With a finger: from the first point through the others, and up again. */
  p.touch = async (...points) => {
    const at = ([x, y]) => [{ x, y, id: 1 }];
    await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(points[0]) });
    for (const q of points.slice(1)) await p.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(q) });
    await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(150);
  };
  p.message = () => p.eval("document.querySelector('#message').hidden ? '' : document.querySelector('#message').textContent");
  p.waitMessage = (part) => p.waitFor(`document.querySelector('#message').textContent.includes(${JSON.stringify(part)})`);
  /** Click something that saves a file, and take that file. */
  p.download = (what) => new Promise((res, rej) => {
    let guid = null, name = null;
    // A cold browser can take longer than 15 s to deliver its first
    // file under load. Still require the completion event and actual bytes.
    const timer = setTimeout(async () => { off(); rej(new Error(`no file came from ${what}: ${await p.message()}`)); }, 90000);
    const off = b.on((m) => {
      if (m.method === 'Browser.downloadWillBegin' && !guid) { guid = m.params.guid; name = m.params.suggestedFilename; }
      if (m.method === 'Browser.downloadProgress' && m.params.guid === guid && m.params.state === 'completed') {
        clearTimeout(timer);
        off();
        const file = join(b.downloads, m.params.file || guid);
        res({ name, bytes: new Uint8Array(readFileSync(file)) });
        if (m.params.file) rmSync(file); // Firefox calls the next one with this name "(1)"
      }
    });
    p.click(what).catch(rej);
  });
  /** Requests that went to anywhere but the page's own file. */
  p.outside = () => p.requests.filter((r) => !/^(file|blob|data):/.test(r.url)).map((r) => r.url);
  if(panels){
    for(const id of ['show-data','show-settings']){
      if(await p.eval('document.getElementById("'+id+'").getAttribute("aria-expanded")==="false"')) await p.click('#'+id);
    }
  }
  if(printWidth){
    await p.click('#quick-export');
    await p.choose('#print-size',printWidth+' px');
    await p.key('Escape');
  }
  return p;
}

export const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** One job done in the page itself, by a person. The proof's checker gets the page's errors too. */
export async function inThePage(t, fn) {
  console.log('  -- the same in the page, with mouse and keyboard');
  const b = await startBrowser();
  try {
    const p = await openPage(b);
    try { await fn(p, b); } catch (e) { t.check(false, 'the job can be done in the page', e.message); }
    t.check(p.errors.length === 0 && p.outside().length === 0, 'the page had no errors and sent nothing anywhere', [...p.errors, ...p.outside()].join('; '));
  } finally {
    await b.close();
  }
}
