import {seatColours} from './motion/seat-colours.js';
import {deskOptions,formats} from './desk-options.js';
import {titles} from './motion/special.js';
import {kinds,choices,isMotion,moving,seriesTable,year} from './motion/data.js';
import {tableOptions} from './table-options.js';
import {range} from './intervals.js';
import {additionalNotes} from './annotations.js';
import {languages,language} from './language.js';
import {numericField,scalePolicy,unit} from './suggest.js';
import {percentage} from './unit-names.js';
import {escapeHTML as esc} from './data.js';

import {horizontal} from './time.js';
import {convention,measures} from './numbers.js';
import {towns} from './motion/towns.js';
import {mapControls,areasFile} from './geography.js';
export function controls(project,update){
  const {options:o,table}=project;
  let panel=document.querySelector('#chart-options');
  panel.replaceChildren();
  function choice(key,label,items){
    const wrapper=document.createElement('label');
    wrapper.innerHTML=esc(label)+'<select id="'+key+'">'+items.map(([v,s])=>`<option value="${esc(v)}">${esc(s)}</option>`).join('')+'</select>';
    const el=wrapper.lastChild;
    el.value=key==='language'?language(project):key==='numbers'?convention(project):o[key]??items[0][0];
    if(el.selectedIndex<0) el.selectedIndex=0;
    el.onchange=()=>update(key,items[el.selectedIndex][0]);
    panel.append(wrapper);
  }
  function toggle(key,label){
    const wrapper=document.createElement('label');
    wrapper.innerHTML=`<input type="checkbox" id="${key}"> ${esc(label)}`;
    const el=wrapper.firstChild;
    el.checked=!!o[key];
    el.onchange=()=>update(key,el.checked);
    panel.append(wrapper);
  }
  function field(key,label,numeric=false){
    const wrapper=document.createElement('label');
    wrapper.innerHTML=label+'<input id="'+key+'">';
    const el=wrapper.lastChild;
    el.value=o[key]??'';
    el.onchange=()=>update(key,numeric?(el.value.trim()===''?null:Number(el.value)):el.value);
    panel.append(wrapper);
  }
  const group=document.querySelector('#motion-types');
  const compatible=choices(table);
  group.replaceChildren();
  for(const name of compatible){
    group.append(new Option(titles[name]||name[0].toUpperCase()+name.slice(1),name));
  }
  if(table.columns.length===2&&!compatible.includes('pie')&&
      (table.columns[1].type==='percent'||/share|part|percent/i.test(table.columns[1].name))){
    const note=document.createElement('p');
    note.textContent='Pie and ring need two to six nonnegative parts adding up to 100%. ';
    const bars=document.createElement('button');
    bars.textContent='Use bars';
    bars.onclick=()=>update('kind','bars');
    note.append(bars);
    panel.append(note);
  }
  group.hidden=!compatible.length&&!isMotion(o.kind);
  document.querySelector('#publication-theme').hidden=isMotion(o.kind);
  if(isMotion(o.kind)){
    if(!compatible.includes(o.kind)) group.append(new Option(o.kind,o.kind));
    const note=document.createElement('p');
    note.textContent=kinds[o.kind];
    panel.append(note);
  }
  if(moving(o)){
    choice('night','Background',[[true,'Night'],[false,'Paper']]);
    choice('decimals','Decimal places',[[undefined,'From data'],...[0,1,2,3,4,5,6,7].map(n=>[n,String(n)])]);
  }
  const kindsMenu=document.querySelector('#kind');
  kindsMenu.value=o.kind;
  const {mixed,lines,available,interval}=measures(project);
  const policy=scalePolicy(table);
  const animatedSeries=moving(o)&&seriesTable(table)?.years.length>1;
  const allowed=new Set(['small','table','scatter']);
  if(!animatedSeries){
    allowed.add('bars');
    allowed.add('vertical');
    allowed.add('map');
  }
  // Lines can also show just one group through the Numbers/Percentages
  // switch, provided the numeric group itself has a single unit.
  const numbers=policy.fields.filter(c=>!percentage(c));
  if(!policy.wide&&mixed&&new Set(numbers.map(unit)).size===1){
    allowed.add('lines');
    allowed.add('area');
  }
  for(const option of kindsMenu.options){
    option.disabled=policy.time&&policy.units&&!allowed.has(option.value);
  }
  const series=lines.map(c=>[c.i,c.name]);
  const lineChart=['lines','area','small'].includes(o.kind);
  const wideTable=o.kind==='table'&&lines.length>9&&horizontal(table).time;
  if(lineChart||wideTable){
    if(mixed&&lineChart&&o.kind!=='small'){
      const reason=document.createElement('p');
      reason.textContent='Numbers and percentages need separate scales. Choose one group for this chart.';
      panel.append(reason);
      choice('measureType','Show',[['number','Numbers'],['percent','Percentages']]);
    }
    if(lines.length>9&&!o.focus&&o.kind!=='small'){
      const note=document.createElement('p');
      note.textContent='Too many lines to distinguish by colour. ';
      const focus=document.createElement('button');
      focus.id='single-focus';
      focus.textContent='Highlight '+lines[0].name;
      focus.onclick=()=>update('focus',lines[0].i);
      note.append(focus);
      panel.append(note);
    }
    if(!moving(o)) choice('focus','Highlight',[[0,wideTable?'All columns':'All lines'],...series]);
  }
  if(lineChart){
    toggle('join','Join gaps');
    if(o.kind==='lines'&&available.length>=3){
      const fields=[[0,'None'],...available.map(c=>[c.i,c.name])];
      choice('lower','Confidence band · lower bound',fields);
      choice('upper','Upper bound',fields);
      if(o.lower||o.upper){
        const message=document.createElement('p');
        const invalid=table.rows.filter(row=>!range(row,o).length).length;
        message.textContent=interval?'Shaded range. Missing or reversed bounds leave a gap ('+invalid+' rows).':'Choose two different bounds to shade the range.';
        panel.append(message);
      }
    }
  }
  if(['bars','vertical'].includes(o.kind)&&!animatedSeries){
    const metrics=table.columns.map((c,i)=>[i,c.name]).filter(([i])=>i&&numericField(table.columns[i]));
    if(metrics.length) choice('metric','Values',metrics.reverse());
  }
  if(o.kind==='bars'&&!animatedSeries&&table.rows.length>20){
    const summary=document.createElement('p');
    summary.textContent=table.rows.length+' bars. ';
    const limit=document.createElement('button');
    limit.id='first20';
    limit.textContent=o.first20?'Show all bars':'Show first 20';
    limit.onclick=()=>update('first20',!o.first20);
    const reader=document.createElement('button');
    reader.id='use-table';
    reader.textContent='Use a table';
    reader.onclick=()=>update('kind','table');
    summary.append(limit,' ',reader);
    panel.append(summary);
  }
  const wide=animatedSeries&&table.columns.some(c=>year(c.name));
  if(!wide&&(['columns','stacked'].includes(o.kind)||o.kind==='clusters'&&moving(o))){
    choice('stackFocus','Highlight part',[[0,'All parts'],...series]);
  }
  if(o.kind==='stacked'){
    const note=document.createElement('p');
    note.textContent='Each row is scaled to 100 % to account for rounding. Missing entries get no width.';
    panel.append(note);
  }
  if(o.kind==='table'){
    const settings=tableOptions(project);
    choice('sortBy','Start order',[[-1,'As entered'],...settings.fields.map(i=>[i,table.columns[i].name])]);
    if(o.sortBy>=0) toggle('descending','Descending');
    const fields=[[0,'None'],...settings.numeric.map(i=>[i,table.columns[i].name])];
    for(const [key,label] of [['heat','Shade cells in'],['sparkFrom','Trend from'],['sparkTo','Trend to']]){
      choice(key,label,fields);
      document.getElementById(key).value=settings[key];
    }
    if((settings.sparkFrom||settings.sparkTo)&&settings.trend.length<2){
      const help=document.createElement('p');
      help.textContent='Choose a start and a later end column for the trend.';
      panel.append(help);
    }
  }
  if(o.kind==='seats'){
    const colours=seatColours(table.rows.map(([name,,color])=>({name,color})),o);
    const group=document.createElement('fieldset');
    group.className='party-colours';
    group.innerHTML='<legend>Group colours</legend>';
    table.rows.forEach(([name],i)=>{
      const label=document.createElement('label');
      const picker=document.createElement('input');
      picker.type='color';
      picker.value=colours[i];
      picker.onchange=()=>update('seatColors',{...o.seatColors,[name]:picker.value});
      label.append(picker,String(name));
      group.append(label);
    });
    panel.append(group);
  }
  if(o.kind==='scatter'){
    field('labelNames','Always label · names separated by commas');
    toggle('trend','Show fitted line');
    toggle('equality','Show x = y');
    field('zone','Target zone · x min, x max, y min, y max');
    toggle('connect','Join the years in order');
  }
  if(o.kind==='map') field('omit','Hide regions, separated by commas');
  if(['globe','locator'].includes(o.kind)){
    field('centre','Centre · town or longitude, latitude');
    const list=document.createElement('datalist');
    list.id='town-list';
    for(const name of towns.keys()) list.append(new Option(name));
    panel.append(list);
    document.querySelector('#centre').setAttribute('list',list.id);
    if(o.kind==='globe'){
      field('sunDate','Night side · UTC date and time');
      document.querySelector('#sunDate').type='datetime-local';
    }else choice('zoom','Zoom',[[null,'Fit data'],[1,'World'],[2,'2×'],[5,'5×'],[12,'12×'],[24,'24×'],[36,'36× · coastline limit']]);
    field('radiusKm','Radius in km · up to 10,000',true);
    field('omit','Hide places, separated by commas');
    toggle('straight','Keep routes on the great circle');
    toggle('shadeCountries','Shade by Country or first column');
    toggle('mapNames','Show names where they fit');
    document.querySelector('#mapNames').checked=o.mapNames!==false;
    areasFile(panel,update);
  }
  if(o.kind==='map'){
    mapControls(panel,project,update,choice,field);
    toggle('mapNames','Show names where they fit');
    if(moving(o)&&o.mapNames==null) document.querySelector('#mapNames').checked=true;
  }
  deskOptions(panel,project,update,choice,field,lines,animatedSeries);
  panel=document.querySelector('#mark-details');
  panel.replaceChildren();
  field('detailFields','Fields in order · comma-separated headings');
  document.querySelector('#detailFields').placeholder=table.columns.slice(0,3).map(c=>c.name).join(', ');
  choice('detailDigits','Decimal places in details',[[undefined,'From data'],...[0,1,2,3,4].map(v=>[v,String(v)])]);
  choice('spark','History',[['off','None'],['line','Line'],['bars','Bars']]);
  panel=document.querySelector('#text-links');
  panel.replaceChildren();
  field('titleURL','Title link');
  field('introURL','Subtitle link');
  field('noteURL','Notes link');
  field('keyWord','Colour a series name in the title');
  panel=document.querySelector('#localisation');
  panel.replaceChildren();
  choice('language','Language',languages);
  panel=document.querySelector('#formatting');
  panel.replaceChildren();
  formats(panel,project,update);
  choice('numbers','Numbers written as',[['en','1,234.5'],['da','1.234,5'],['space','1 234,5']]);
  if(!['table','stacked'].includes(o.kind)&&!mixed&&table.columns.some((c,i)=>i&&numericField(c)&&!c.currency&&!c.unit)) toggle('percent','Show percentages');
  panel=document.querySelector('#annotation-fields');
  panel.replaceChildren();
  panel.parentNode.hidden=!['lines','area'].includes(o.kind);
  if(panel.parentNode.hidden) return;
  const axis=horizontal(table,o.language);
  const terms=table.rows.map((_,i)=>[i,axis.label(i)]);
  if(series.length) choice('noteSeries','Line',series);
  choice('anchor','At',terms);
  field('note','Note');
  additionalNotes(panel,o,series,terms,update);
  field('reference','Comparison value',true);
  toggle('shade','Mark a stretch');
  if(o.shade){
    choice('from','From',terms);
    choice('to','To',terms);
  }
}
