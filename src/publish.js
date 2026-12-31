import {language} from './language.js';
import {formatter,convention} from './numbers.js';
import {draw} from './draw.js';
import {readerTable} from './table.js';
import {escapeHTML as esc} from './data.js';

function alternative(data){
  const {title,options,table}=data;
  const format=formatter(data);
  const header=table.columns.map(c=>'<th scope="col">'+esc(c.name)+'</th>').join('');
  const body=table.rows.map(row=>'<tr>'+row.map((v,j)=>{
    if(!j) return '<th scope="row">'+esc(v)+'</th>';
    const value=typeof v==='number'?format.value(v,j):v??'—';
    return '<td>'+esc(value)+'</td>';
  }).join('')+'</tr>').join('');
  return `<div class="alternative"><p>${esc(options.description)}</p><table><caption>${esc(title)}</caption><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export function publication(project,features){
  // Publish only the displayed table. Discard originals, omitted rows and undo history.
  const {title,subtitle,source,options,table}=project;
  const {geo,...settings}=options;
  const data={title,subtitle,source,footnote:project.footnote,options:{...settings,language:language(project)},table:{columns:table.columns,rows:table.rows,numbers:convention(project)},features};
  const json=JSON.stringify(data).replaceAll('<','\\u003c');
  const fallback=options.kind==='table'?readerTable(project,false):draw(project,600,false,{features});
  const embed=`<figure class="zero-line"><style>${READER_CSS}</style><div class="image">${fallback}</div>${alternative(data)}<script type="application/json">${json}</script><script>${READER}</script></figure>`;
  const html=`<!doctype html><html lang="${language(project)}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(title)}</title><body style="margin:0">${embed}</body></html>`;
  return {embed,html};
}
