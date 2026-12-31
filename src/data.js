/** Spreadsheet parsing and project data. No browser APIs. Values in percent columns use percentage points. */
export function splitTable(text, delimiter) {
  const rows=[]; let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"' && (quoted || cell==='')){if(quoted && text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
    else if(!quoted && c===delimiter){row.push(cell);cell='';}
    else if(!quoted && (c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}
    else cell+=c;
  }
  if(quoted)throw new Error('This table has a quotation mark that is not closed.');
  if(cell!==''||row.length){row.push(cell);rows.push(row);}
  return rows;
}
function dateValue(s){
  const m=s.match(/^(?:(\d{4})-(\d{2})-(\d{2})|(\d{2})-(\d{2})-(\d{4}))$/);
  if(!m)return null;
  const [y,mo,d]=m[1]?[+m[1],+m[2],+m[3]]:[+m[6],+m[5],+m[4]];
  const v=new Date(Date.UTC(y,mo-1,d));
  return v.getUTCFullYear()===y&&v.getUTCMonth()===mo-1&&v.getUTCDate()===d?v.toISOString().slice(0,10):null;
}
export function numeric(s,locale='en'){
  s=String(s).trim().replace(/[\u00a0\u202f ]/g,'').replace(/%$/,'').replace(/^−/,'-');
  if(!s)return null;
  const re=locale==='da'?/^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(?:e[+-]?\d+)?$/i:/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:e[+-]?\d+)?$/i;
  if(!re.test(s))return null;
  const n=Number(locale==='da'?s.replaceAll('.','').replace(',','.'):s.replaceAll(',',''));
  return Number.isFinite(n)?n:null;
}
export function parseTable(original,{restore=false,locale:givenLocale}={}){
  if(typeof original!=='string'||original.length>5_000_000)throw new Error('Choose a text table smaller than 5 MB.');
  const text=original.replace(/^\uFEFF/,'');
  if(/[\x00-\x08]/.test(text)||/^\s*[<{\[]/.test(text))throw new Error('This is not a text table. Use a CSV or tab-separated file with headings.');
  let best=null;
  for(const delimiter of ['\t',';',',']){
    const rows=splitTable(text,delimiter);const counts={};
    for(const r of rows)if(r.filter(c=>c.trim()).length>1)counts[r.length]=(counts[r.length]||0)+1;
    const mode=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
    const score=mode?mode[1]*Number(mode[0]):0;
    if(!best||score>best.score)best={rows,delimiter,width:mode?+mode[0]:0,score};
  }
  if(best.score<4||best.width<2)throw new Error('This is not a table with headings and data. Separate at least two columns with commas, semicolons or tabs.');
  const rows=best.rows.map(r=>r.map(c=>c.trim()));
  const start=rows.findIndex(r=>r.filter(Boolean).length>1);
  let end=rows.length-1;
  while(end>start){const cells=rows[end].filter(Boolean);if(!cells.length){end--;continue;}if(cells.length===1&&(/^(note|source|kilde)\s*:/i.test(cells[0])||!rows[end-1]?.some(Boolean))){end--;continue;}break;}
  if(end<=start)throw new Error('The table has headings but no data rows.');
  const width=best.width, excluded=[];
  rows.forEach((r,i)=>{if((i<start||i>end)&&r.some(Boolean))excluded.push({line:i+1,cells:r,kind:i<start?'title':'note'});});
  const candidates=rows.slice(start+1,end+1).flat();
  const da=candidates.some(s=>/\d\.\d{3},\d|\d,\d+\s*%$/.test(s)) || (best.delimiter!==','&&candidates.filter(s=>/^[-+]?\d+,\d+$/.test(s)).length>candidates.filter(s=>/^[-+]?\d+\.\d+$/.test(s)).length);
  const locale=givenLocale||(da?'da':'en');
  const indices=rows.map((r,i)=>i).filter(i=>i!==start&&rows[i].some(Boolean)&&(restore||i>start&&i<=end));
  if(indices.some(i=>rows[i].length>width))throw new Error('Some rows have more cells than the headings. Check the separators or quote cells containing commas.');
  const rawRows=indices.map(i=>Array.from({length:width},(_,c)=>rows[i][c]??''));
  const columns=Array.from({length:width},(_,c)=>{
    const values=rows.slice(start+1,end+1).map(r=>r[c]??'').filter(Boolean);
    const dates=values.filter(s=>dateValue(s)).length;
    const nums=values.filter(s=>numeric(s,locale)!==null).length;
    const type=dates>0&&dates>=values.length/2?'date':nums>0&&(c>0||nums>=values.length/2)?(values.some(s=>/%$/.test(s))?'percent':'number'):'text';
    return {name:rows[start][c]||'Column '+(c+1),type};
  });
  return validate({columns,rawRows,rowNumbers:indices.map(i=>i+1),locale,delimiter:best.delimiter,excluded,restored:restore});
}
export function validate(table){
  const errors=[];
  const rows=table.rawRows.map((r,ri)=>table.columns.map((col,ci)=>{
    const s=String(r[ci]??'').trim();
    if(!s)return null;
    const v=col.type==='text'?s:col.type==='date'?dateValue(s):numeric(s,table.locale);
    if(v===null)errors.push({row:ri,column:ci,line:table.rowNumbers[ri],value:s});
    return v;
  }));
  return {...table,rows,errors};
}
export function correctCell(project,row,column,value){
  const before=project.table.rawRows[row][column];
  if(before===value)return project;
  project.corrections.push({row,column,sourceRow:project.table.rowNumbers[row],before,after:value});
  project.table.rawRows[row][column]=value;
  project.table=validate(project.table);return project;
}
export function transpose(table){
  const grid=[table.columns.map(c=>c.name),...table.rawRows];
  const flipped=grid[0].map((_,c)=>grid.map(r=>r[c]??''));
  const encoded=flipped.map(r=>r.map(s=>'"'+s.replaceAll('"','""')+'"').join('\t')).join('\n');
  return parseTable(encoded,{locale:table.locale});
}
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
