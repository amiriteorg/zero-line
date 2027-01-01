import {sharePrecision} from './motion/parts.js';
import {draft} from './descriptions.js';
import {interpolation} from './motion/format.js';
import {moving as live} from './motion/data.js';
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
    const value=typeof v==='number'?format.cell(row,j):v??'—';
    return '<td>'+esc(value)+'</td>';
  }).join('')+'</tr>').join('');
  return `<div class="alternative"><p>${esc(options.description)}</p><table><caption>${esc(title)}${live(options)?' '+interpolation:''}</caption><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export function publicChart(project,features){
  // Publish only the displayed table. Discard originals, omitted rows and undo history.
  const {title,subtitle,source,options,table}=project;
  const {geo,...settings}=options;
  if(['cycle','radial','globe','locator'].includes(options.kind)||options.kind==='scatter'&&options.trend){
    const note=draft(project);
    if(!settings.description?.includes(note)) settings.description=[settings.description,note].filter(Boolean).join(' ');
  }
  if(['locator','globe'].includes(options.kind)&&geo) settings.geo=geo;
  return {title,subtitle,source,footnote:project.footnote,options:{...settings,language:language(project)},table:{columns:table.columns,rows:table.rows,rowMeasures:table.rowMeasures,numbers:convention(project),
    precision:['pie','ring'].includes(options.kind)?sharePrecision(table):undefined,
    rawRows:table.columns[0].type==='date'?table.rawRows.map(row=>[row[0]]):undefined},features};
}

export function publication(project,features){
  const data=publicChart(project,features);
  const {title,options}=data;
  const json=JSON.stringify(data).replaceAll('<','\\u003c');
  const moving=live(options);
  const css=moving?MOTION_CSS+MOTION_FONTS+(options.kind==='table'?READER_CSS:''):READER_CSS;
  const script=moving?MOTION_READER:READER;
  const inert=moving&&['lines','area'].includes(options.kind)?draw(project,600,false):'';
  const fallback=moving?'<noscript>'+inert+'<style>.zero-line .alternative{position:static;width:auto;height:auto;clip-path:none;overflow:auto}</style></noscript>':
    options.kind==='table'?readerTable(project,false):draw(project,600,false,{features});
  const embed=`<figure class="zero-line"><style>${css}</style><div class="image">${fallback}</div>${alternative(data)}<script type="application/json">${json}</script><script>${script}</script></figure>`;
  const html=`<!doctype html><html lang="${language(project)}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'"><title>${esc(title)}</title>${moving?'<meta name="description" content="'+esc([options.description||title,interpolation].join(' '))+'">':''}<body style="margin:0">${embed}</body></html>`;
  return {embed,html};
}
