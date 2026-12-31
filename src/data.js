import {baseUnit,convert,magnitude} from './units.js';
import {calculate} from './calculations.js';
import {guessLanguage} from './language.js';
import {dateValue,numeric,currency,amount,monthIndex} from './cells.js';
import {precision} from './numbers.js';
import {across} from './suggest.js';
import {categoryAxis} from './motion/data.js';
export {numeric};
export function splitTable(text, delimiter) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && (quoted || cell === "")) {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === delimiter) {
      row.push(cell);
      cell = "";
    } else if (!quoted && (c === "\n" || c === "\r")) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw new Error("This table has a quotation mark that is not closed.");
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
function firstObservation(rows,start,end){
  const first=rows[start];
  const kind=s=>dateValue(s)?'date':numeric(magnitude(s))!==null||numeric(magnitude(s),'da')!==null?'number':'';
  const rest=rows.slice(start+1,end+1);
  // A row of years after a label is a wide header, even above numeric cells.
  if(!kind(first[0])&&first.slice(1).every(s=>!kind(s)||/^\d{4}$/.test(s))) return false;
  return first.some((s,i)=>{
    const type=kind(s);
    return type&&rest.some(row=>row[i]&&kind(row[i])===type);
  });
}

export function parseTable(original, { restore = false, locale: givenLocale, headings } = {}) {
  if (typeof original !== "string" || original.length > 5e6) throw new Error("Choose a text table smaller than 5 MB.");
  const text = original.replace(/^\uFEFF/, "");
  if (/[\x00-\x08]/.test(text) || /^\s*[<{\[]/.test(text)) throw new Error("This is not a text table. Use a CSV or tab-separated file with headings.");
  let best = null;
  for (const delimiter of ["	", ";", ","]) {
    const rows2 = splitTable(text, delimiter);
    const counts = {};
    for (const r of rows2) if (r.filter((c) => c.trim()).length > 1) counts[r.length] = (counts[r.length] || 0) + 1;
    const mode = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const score = mode ? mode[1] * Number(mode[0]) : 0;
    if (!best || score > best.score) best = { rows: rows2, delimiter, width: mode ? +mode[0] : 0, score };
  }
  if(best.width>=2&&best.rows.length>1&&best.rows.slice(1).every(row=>row.slice(1).every(v=>!v.trim()))){
    throw Error('All the values after the first column are empty. Add a measurement to draw a chart.');
  }
  if (best.score < 4 || best.width < 2) throw new Error("This is not a table with headings and data. Separate at least two columns with commas, semicolons or tabs.");
  const rows = best.rows.map((r) => r.map((c) => c.trim()));
  const start = rows.findIndex((r) => r.filter(Boolean).length > 1);
  let end = rows.length - 1;
  while (end > start) {
    const cells = rows[end].filter(Boolean);
    if (!cells.length) {
      end--;
      continue;
    }
    if (cells.length === 1 && (/^(note|source|kilde|quelle|fuente)\s*:/i.test(cells[0]) || !rows[end - 1]?.some(Boolean))) {
      end--;
      continue;
    }
    break;
  }
  if (end <= start) throw new Error("The table has headings but no data rows.");
  const hasHeadings=headings??!firstObservation(rows,start,end);
  const begin=hasHeadings?start+1:start;
  const width = best.width, excluded = [];
  rows.forEach((r, i) => {
    if ((i < start || i > end) && r.some(Boolean)) excluded.push({ line: i + 1, cells: r, kind: i < start ? "title" : "note" });
  });
  const candidates = rows.slice(begin, end + 1).flat().map(magnitude);
  const da = candidates.some((s) => /\d\.\d{3},\d|\d,\d+\s*%$/.test(s)) || best.delimiter !== "," && candidates.filter((s) => /^[-+]?\d+,\d+$/.test(s)).length > candidates.filter((s) => /^[-+]?\d+\.\d+$/.test(s)).length;
  const dotted=best.delimiter===';'&&!da;
  const locale=givenLocale||(da?'da':'en');
  const indices = rows.map((r, i) => i).filter((i) => (!hasHeadings||i!==start) && rows[i].some(Boolean) && (restore || i >= begin && i <= end));
  if (indices.some((i) => rows[i].length > width)) throw new Error("Some rows have more cells than the headings. Check the separators or quote cells containing commas.");
  const rawRows = indices.map((i) => Array.from({ length: width }, (_, c) => rows[i][c] ?? ""));
  const columns = Array.from({ length: width }, (_, c) => {
    const values = rows.slice(begin, end + 1).map((r) => r[c] ?? "").filter(Boolean);
    const slashes=values.map(s=>s.match(/^(\d{1,2})\/(\d{1,2})\/\d{4}$/)).filter(Boolean);
    const order=slashes.some(m=>+m[2]>12)?'month':'day';
    const askOrder=slashes.some(m=>m[1]!==m[2])&&slashes.every(m=>+m[1]<=12&&+m[2]<=12);
    const dates=values.filter(s=>dateValue(s,order)).length;
    const units=[...new Set(values.map(currency).filter(Boolean))];
    const money=units[0];
    const amounts=values.filter(s=>!currency(s)||currency(s)===money).map(magnitude);
    const dots=amounts.filter(s=>s.includes('.'));
    const ambiguous=dotted&&dots.length>0&&dots.every(s=>/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s));
    const reading=ambiguous?'da':locale;
    const nums=amounts.filter(s=>numeric(s,reading)!==null).length;
    const type = dates > 0 && dates >= values.length / 2 ? "date" : nums > 0 && (c > 0 || nums >= values.length / 2) ? values.some((s) => /%$/.test(s)) ? "percent" : "number" : "text";
    const identifier=c===0&&(values.some(s=>/^0\d+$/.test(s))||
      hasHeadings&&/\b(id|identifier|zip( code)?|post\s*(code|al code|nummer)|phone|mobile|telephone|tel|telefon|plz|code postal|téléphone|código postal|teléfono)\b/i.test(rows[start][0]));
    const col={name:hasHeadings&&rows[start][c]||'Column '+(c+1),type:identifier?'text':type};
    if(ambiguous) Object.assign(col,{ambiguous,reading});
    if(money&&type==='number') col.currency=money;
    const unit=values.map(baseUnit).find(Boolean);
    if(unit&&!money&&col.type==='number') col.unit=unit;
    if(type==='date'){
      if(slashes.length) Object.assign(col,{order,askOrder});
      if(values.every(s=>/Q[1-4]/i.test(s))) col.period='quarter';
      if(values.every(s=>/^(?:\d{4}-\d\d|[\p{L}.]+\s+\d{4})$/u.test(s))) col.period='month';
      if(values.every(s=>/^\d{4}-W\d\d$/i.test(s))) col.period='week';
    }
    if(values.length&&values.every(v=>monthIndex(v)>=0)) col.period='monthName';
    return col;
  });
  const numbers=candidates.some(s=>/\d[ \u00a0\u202f]\d{3},/.test(s))?'space':columns.some(c=>c.ambiguous)?'da':locale;
  return validate({ columns, hasHeadings, headingLine:start+1, language:guessLanguage(rawRows,numbers), numbers, rawRows, rowNumbers: indices.map((i) => i + 1), locale, delimiter: best.delimiter, excluded, restored: restore });
}
// A year column can contain several different measurements. Read each
// row separately in that case, using the same conversions as a column.
function observationUnit(s){
  return currency(s)||baseUnit(s)||(s.endsWith('%')?'%':'');
}

function explicitRows(table){
  if(!across(table)||categoryAxis(table.columns[0],table.rawRows)||table.columns[0].type==='date') return;
  if(table.rawRows.every(row=>/^\d{4}$/.test(row[0]))) return;
  const symbols=table.rawRows.map(row=>row.slice(1).map(observationUnit).find(Boolean)||'');
  if(table.rowMeasures||new Set(symbols).size>1) return symbols;
}

export function validate(table,{legacy=false}={}) {
  const errors = [];
  const rowMeasures=legacy?undefined:explicitRows(table);
  const rows = table.rawRows.map((r, ri) => table.columns.map((col, ci) => {
    if(col.formula) return null;
    const s = String(r[ci] ?? "").trim();
    if (!s) return null;
    let v=s;
    if(col.type==='date') v=dateValue(s,col.order);
    else if(col.type!=='text'){
      const locale=col.reading||table.locale;
      if(rowMeasures&&ci){
        const symbol=observationUnit(s);
        if(symbol&&symbol!==rowMeasures[ri]) v=null;
        else v=baseUnit(s)?convert(s,symbol,locale):numeric(amount(s),locale);
      }else{
        const other=currency(s)&&currency(s)!==col.currency;
        v=col.unit?convert(s,col.unit,locale):other?null:numeric(col.currency?amount(s):s,locale);
      }
    }
    if (v === null) errors.push({ row: ri, column: ci, line: table.rowNumbers[ri], value: s });
    return v;
  }));
  table.columns.forEach((column,i)=>{
    if(!column.formula) return;
    for(const [j,row] of rows.entries()){
      const result=row[i]=calculate(column.formula,row);
      const raw=String(result??'');
      table.rawRows[j][i]=table.locale==='da'?raw.replace('.',','):raw;
    }
  });
  const columns=table.columns.map((col,i)=>{
    const places=rows.reduce((max,row)=>Math.max(max,precision(row[i])),0);
    if(rowMeasures&&i){
      const {currency,unit,...field}=col;
      return {...field,type:'number',digits:places};
    }
    const cents=col.currency&&table.rawRows.some(row=>/[.,]\d{1,2}$/.test(amount(row[i])));
    return {...col,digits:col.currency&&(cents||places)?Math.max(2,places):places};
  });
  return {...table,columns,rows,errors,rowMeasures};
}
export function correctCell(project, row, column, value) {
  const before = project.table.rawRows[row][column];
  if (before === value) return project;
  project.corrections.push({ row, column, sourceRow: project.table.rowNumbers[row], before, after: value });
  project.table.rawRows[row][column] = value;
  project.table = validate(project.table);
  return project;
}
export function transpose(table) {
  const grid = [table.columns.map((c) => c.name), ...table.rawRows];
  const flipped = grid[0].map((_, c) => grid.map((r) => r[c] ?? ""));
  const encoded = flipped.map((r) => r.map((s) => '"' + s.replaceAll('"', '""') + '"').join("	")).join("\n");
  return parseTable(encoded, { locale: table.locale, headings:true });
}
export const escapeHTML = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
