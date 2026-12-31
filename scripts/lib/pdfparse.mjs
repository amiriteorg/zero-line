// Reads the PDFs this program writes (uncompressed content streams), to
// measure lines and read text in tests. Lengths come back in inches, with y
// measured down from the top of the page.

export function parsePDF(bytes) {
  const text = new TextDecoder('latin1').decode(bytes);
  if (!text.startsWith('%PDF-')) throw new Error('not a PDF');
  const objs = new Map();
  const re = /(\d+) 0 obj\n([\s\S]*?)\nendobj/g;
  let m;
  while ((m = re.exec(text))) objs.set(Number(m[1]), m[2]);
  const pagesRoot = [...objs.values()].find((o) => /\/Type \/Pages/.test(o));
  const kids = [...pagesRoot.match(/\/Kids \[([^\]]*)\]/)[1].matchAll(/(\d+) 0 R/g)].map((k) => Number(k[1]));
  return kids.map((k) => {
    const pg = objs.get(k);
    const box = pg.match(/\/MediaBox \[([^\]]*)\]/)[1].trim().split(/\s+/).map(Number);
    const contentId = Number(pg.match(/\/Contents (\d+) 0 R/)[1]);
    const c = objs.get(contentId);
    const stream = c.slice(c.indexOf('stream\n') + 7, c.lastIndexOf('endstream'));
    return parseContent(stream, box[2] / 72, box[3] / 72);
  });
}

function parseContent(stream, w, h) {
  const page = { width: w, height: h, comments: [], paths: [], texts: [], images: [] };
  let place = null, clip = null;
  let dash = [], width = 1 / 72, cur = [], lastComment = null, fill = null, stroke = null;
  const stack = [];
  for (const raw of stream.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('%')) { lastComment = line.slice(1).trim(); page.comments.push(lastComment); continue; }
    if (line.startsWith('BT')) {
      const t = line.match(/\((.*)\) Tj/);
      const pos = line.match(/([\d.-]+) ([\d.-]+) Td/);
      if (t) page.texts.push({ text: t[1].replace(/\\([()\\]|[0-7]{3})/g, (_, c) => (c.length === 3 ? String.fromCharCode(parseInt(c, 8)) : c)), x: Number(pos[1]) / 72, y: h - Number(pos[2]) / 72, tag: lastComment });
      continue;
    }
    const parts = line.split(/\s+/);
    const op = parts[parts.length - 1];
    const args = parts.slice(0, -1);
    if (op === 'q') stack.push({ dash, width, fill, stroke });
    else if (op === 'Q') ({ dash, width, fill, stroke } = stack.pop() || { dash: [], width: 1 / 72 });
    else if (op === 'w') width = Number(args[0]) / 72;
    else if (op === 'd') dash = line.match(/\[([^\]]*)\]/)[1].trim().split(/\s+/).filter(Boolean).map((v) => Number(v) / 72);
    else if (op === 'rg') fill = args.map(Number);
    else if (op === 'RG') stroke = args.map(Number);
    else if (op === 'm') cur = [[Number(args[0]) / 72, h - Number(args[1]) / 72]];
    else if (op === 'l') cur.push([Number(args[0]) / 72, h - Number(args[1]) / 72]);
    else if (op === 'h') cur.closed = true;
    else if (op === 'W') clip = cur;
    else if (op === 'cm') place = args.map((v) => Number(v) / 72);
    else if (op === 'Do') {
      const [a, b, c, d, e, f] = place, at = (u, v) => [a * u + c * v + e, h - (b * u + d * v + f)]; // the photo fills the square from 0 to 1, its foot at 0
      page.images.push({ name: args[0].slice(1), tl: at(0, 1), tr: at(1, 1), bl: at(0, 0), clip, tag: lastComment });
    }
    else if (op === 'S' || op === 'f' || op === 'B') {
      page.paths.push({ points: cur, closed: !!cur.closed, dash, width, fill: op !== 'S' ? fill : null, stroke: op !== 'f' ? stroke : null, tag: lastComment });
      cur = [];
    }
  }
  return page;
}

/** What somebody reads on the paper: the lines from top to bottom, each from left to right, and all of it in one string. */
export function printed(bytes) {
  const lines = parsePDF(bytes).flatMap((page) => {
    const rows = new Map();
    for (const x of page.texts) { const y = x.y.toFixed(2); rows.set(y, [...(rows.get(y) || []), x]); }
    return [...rows].sort(([a], [b]) => a - b).map(([, row]) => row.sort((a, b) => a.x - b.x).map((x) => x.text).join(' '));
  });
  return { lines, text: lines.join(' ').replace(/\s+/g, ' ') };
}

/** The photos in the file: { I0: { width, height, jpeg (bytes) } }. */
export function photosIn(bytes) {
  const text = new TextDecoder('latin1').decode(bytes), out = {};
  for (const [, name, id] of text.matchAll(/\/(I\d+) (\d+) 0 R/g)) {
    if (out[name]) continue;
    const from = text.indexOf(`\n${id} 0 obj\n`), obj = text.slice(from, text.indexOf('\nendobj', from)), [, width, height] = obj.match(/\/Width (\d+) \/Height (\d+)/);
    const code = obj.slice(obj.indexOf('stream\n') + 7, obj.lastIndexOf('~>')).replace(/\n/g, ''), jpeg = [];
    for (let i = 0; i < code.length;) {
      if (code[i] === 'z') { jpeg.push(0, 0, 0, 0); i++; continue; }
      const five = code.slice(i, i + 5), v = [...five.padEnd(5, 'u')].reduce((s, c) => s * 85 + c.charCodeAt(0) - 33, 0);
      jpeg.push(...[24, 16, 8, 0].map((k) => Math.floor(v / 2 ** k) % 256).slice(0, five.length - 1));
      i += 5;
    }
    out[name] = { width: +width, height: +height, jpeg: Uint8Array.from(jpeg) };
  }
  return out;
}

export function pathLengths(path) {
  const pts = path.points;
  const out = [];
  const n = path.closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    out.push(Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return out;
}
