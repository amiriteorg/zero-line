import {validAreas} from './map.js';
import {isMotion} from './motion/data.js';
import {languages} from './language.js';
import {validate} from './data.js';

const string=v=>typeof v==='string';
function shape(table){
  const {rawRows,columns,rowNumbers,excluded}=table;
  if(!['da','en'].includes(table.locale)) return false;
  if(table.numbers!==undefined&&!['da','en','space'].includes(table.numbers)) return false;
  if(!Array.isArray(table.rows)||table.rows.length!==rawRows?.length) return false;
  return Array.isArray(columns)&&columns.length>=2&&
    columns.every((c,i)=>c&&string(c.name)&&
      (!c.formula||['change','share'].includes(c.formula.op)&&[c.formula.a,c.formula.b].every(k=>Number.isSafeInteger(k)&&k>=0&&k<i&&!columns[k].formula))&&['number','percent','text','date'].includes(c.type)&&
      (c.digits===undefined||Number.isSafeInteger(c.digits)&&c.digits>=0)&&
      (c.unit===undefined||['g','m','°C','°F'].includes(c.unit))&&
      (c.reading===undefined||['da','en'].includes(c.reading))&&
      (c.order===undefined||['day','month'].includes(c.order)))&&
    Array.isArray(rawRows)&&rawRows.length&&
    rawRows.every(row=>Array.isArray(row)&&row.length===columns.length&&row.every(string))&&
    Array.isArray(rowNumbers)&&rowNumbers.length===rawRows.length&&rowNumbers.every(Number.isSafeInteger)&&
    Array.isArray(excluded)&&excluded.every(item=>item&&['title','note'].includes(item.kind)&&
      Number.isSafeInteger(item.line)&&Array.isArray(item.cells)&&item.cells.every(string));
}

// Check metadata before replacing the current work. Recompute derived values
// from the editable cells, including any corrections made before the save.
export function readProject(raw){
  const p=checkChart(JSON.parse(raw));
  if(p.story!==undefined){
    const {index,steps}=p.story??{};
    if(!Array.isArray(steps)||steps.length<2||!Number.isSafeInteger(index)||steps[index]!==null){
      throw Error('Invalid story order.');
    }
    for(const [i,step] of steps.entries()){
      if(i===index) continue;
      if(step?.story!==undefined) throw Error('Nested story.');
      checkChart(step);
    }
  }
  return p;
}

function checkChart(p){
  if(p?.format!=='zero-line'||p.version!==1||!p.table||!shape(p.table)||
      p.footnote!==undefined&&!string(p.footnote)||!Array.isArray(p.corrections)||![p.original,p.title,p.subtitle,p.source].every(string)){
    throw Error('Choose a valid Zero Line project file.');
  }
  if(p.sentence!==undefined&&!string(p.sentence)||p.moment!==undefined&&
      (!Number.isInteger(p.moment?.year)||![0,1,2].includes(p.moment.mode))){
    throw Error('Invalid story step.');
  }
  p.options={kind:'lines',...p.options};
  const o=p.options;
  const options=['lines','area','small','bars','stacked','columns','clusters','vertical','grouped','dots','arrows','scatter','table','map'];
  const row=i=>Number.isSafeInteger(i)&&i>=0&&i<p.table.rows.length;
  const column=i=>Number.isSafeInteger(i)&&i>=0&&i<p.table.columns.length;
  const records=(entries,valid)=>!entries||typeof entries==='object'&&Object.entries(entries).every(([i,v])=>column(+i)&&valid(v));
  const style=s=>s&&(s.digits==null||Number.isInteger(s.digits)&&s.digits>=0&&s.digits<=7)&&
    (s.unit==null||string(s.unit)&&s.unit.length<=14)&&(s.round==null||Number.isFinite(s.round)&&s.round>0);
  if(!records(o.headers,string)||!records(o.formats,style)||
    o.addChanges&&(!Array.isArray(o.addChanges)||!o.addChanges.every(row))||
    o.hiddenSeries&&(!Array.isArray(o.hiddenSeries)||!o.hiddenSeries.every(string))||
    o.mapLabels&&(!Array.isArray(o.mapLabels)||!o.mapLabels.every(l=>l&&string(l.name)&&Number.isFinite(l.x)&&Number.isFinite(l.y)))||
    o.barOrder&&!['auto','ascending','descending','input'].includes(o.barOrder)||
    o.barGuide&&!['off','target','mean'].includes(o.barGuide)||
    o.remainder!=null&&!string(o.remainder)||['target','groupBelow'].some(k=>o[k]!=null&&!Number.isFinite(o[k]))){
    throw Error('Invalid field or comparison settings.');
  }
  if(['detailFields','keyWord','titleURL','introURL','noteURL','centre','omit','sunDate','labelNames','zone'].some(k=>o[k]!=null&&!string(o[k]))||
     o.geo!==undefined&&!validAreas(o.geo)||
     o.zoom!=null&&(!Number.isFinite(o.zoom)||o.zoom<1||o.zoom>36)||
     o.radiusKm!=null&&(!Number.isFinite(o.radiusKm)||o.radiusKm<0||o.radiusKm>10000)){
    throw Error('Invalid map settings.');
  }
  if(o.spark!=null&&!['line','bars','off'].includes(o.spark)||o.detailDigits!=null&&(!Number.isInteger(o.detailDigits)||o.detailDigits<0||o.detailDigits>4)) throw Error('Invalid mark details.');
  const flags=['logIncome','fitRoutes','thin','connect','equality','straight','shadeCountries','median','pairedCloud','pacific','mapNames','descending','manual','percent','shade','join','trend','transparent','night','live'];
  if(o.decimals!==undefined&&(!Number.isInteger(o.decimals)||o.decimals<0||o.decimals>7)||
     o.markYears!==undefined&&(!Array.isArray(o.markYears)||o.markYears.length>2||!o.markYears.every(Number.isSafeInteger))||
     o.binWidth!==undefined&&(!Number.isFinite(o.binWidth)||o.binWidth<=0)||
     o.highlightFrom!==undefined&&!Number.isFinite(o.highlightFrom)||
     o.topGap!==undefined&&(!Number.isSafeInteger(o.topGap)||o.topGap<2||o.topGap>5)||
     o.compareName!==undefined&&!string(o.compareName)||
     o.highlight!==undefined&&!string(o.highlight)) throw Error('Invalid display settings.');
  if(o.annual&&(!Number.isSafeInteger(o.annual.year)||!Number.isFinite(o.annual.mean))) throw Error('Invalid annual mean.');
  if(o.coalition&&(!Array.isArray(o.coalition)||!o.coalition.every(string))) throw Error('Invalid party list.');
  if(o.seatColors&&(typeof o.seatColors!=='object'||Object.values(o.seatColors).some(v=>!string(v)||!/^#[a-f0-9]{6}$/i.test(v)))) throw Error('Invalid party colour.');
  if(o.theme&&(typeof o.theme.serif!=='boolean'||!/^#[a-f0-9]{6}$/i.test(o.theme.accent))) throw Error('Invalid theme.');
  if([o.language,p.table.language].some(code=>code!==undefined&&!languages.some(([key])=>code===key))||
     o.measureType!==undefined&&!['number','percent'].includes(o.measureType)||
     o.notes&&(!Array.isArray(o.notes)||o.notes.some(n=>!n||!string(n.note)||!row(n.anchor)||!column(n.noteSeries)))||
     o.sortBy!==undefined&&o.sortBy!==-1&&!column(o.sortBy)||
     flags.some(key=>o[key]!==undefined&&typeof o[key]!=='boolean')||
     ['anchor','from','to'].some(key=>o[key]!==undefined&&!row(o[key]))||
     ['focus','stackFocus','metric','noteSeries','lower','upper','formatField','whiskerLow','whiskerHigh','heat','sparkFrom','sparkTo'].some(key=>o[key]!==undefined&&!column(o[key]))||
     o.numbers!==undefined&&!['en','da','space'].includes(o.numbers)||
     !options.includes(o.kind)&&!isMotion(o.kind)||o.region&&!['europe','world','custom'].includes(o.region)||
     o.region==='custom'&&!Array.isArray(o.geo)||
     o.colors&&Object.values(o.colors).some(c=>!string(c)||!/^#[\da-f]{6}$/i.test(c))||
     o.band&&(!Array.isArray(o.band)||o.band.length!==2||!o.band.every(row))){
    throw Error('Check the chart settings in this project.');
  }
  // Older saves used the first measurement in each year column and
  // marked conflicting cells as missing. Preserve their validated rows.
  const checked=validate(p.table,{legacy:!p.table.rowMeasures});
  if(JSON.stringify(checked.rows)!==JSON.stringify(p.table.rows)) throw Error('Inconsistent table values in this project.');
  p.table=checked;
  return p;
}
