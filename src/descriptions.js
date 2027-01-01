import {records} from './atlas/data.js';
import {radialNote} from './motion/parts.js';
import {regression} from './motion/scatter-guides.js';
import {ordinary} from './motion/series.js';
import {language} from './language.js';
import {horizontal} from './time.js';
import {scalePolicy} from './suggest.js';
import {formatter,measures} from './numbers.js';

const phrases={
  en:['Highest','Lowest','went from','to','row','rows','leads'],
  da:['Højest','Lavest','gik fra','til','række','rækker','ligger øverst'],
  de:['Höchstwert','Tiefstwert','veränderte sich von','auf','Zeile','Zeilen','liegt vorn'],
  fr:['Maximum','Minimum','est passé de','à','ligne','lignes','arrive en tête'],
  es:['Máximo','Mínimo','pasó de','a','fila','filas','encabeza la lista']
};

export function draft(project){
  const {table,options:o}=project;
  const {rows,columns}=table;
  const code=language(project);
  const [high,low,from,to,singular,plural,lead]=phrases[code];
  const {value,cell}=formatter(project);
  const axis=horizontal(table,code);
  const line=['lines','area','small'].includes(o.kind);
  const bar=['bars','vertical','stacked','columns','clusters','grouped'].includes(o.kind);
  const series=measures(project).lines;
  const fallback=()=>project.title+' — '+rows.length+' '+(rows.length===1?singular:plural)+'.';
  const policy=scalePolicy(table);
  if(['cycle','radial'].includes(o.kind)) return radialNote;
  if(o.kind==='scatter'&&o.trend){
    const data=ordinary(project);
    if(data){
      const fit=regression(data.series.map(s=>s.points.at(-1)).filter(Boolean));
      if(fit) return fallback()+' Fitted line '+(data.years.at(-1)||'')+' '+fit.equation+'.';
    }
  }
  if(o.kind==='globe'||o.kind==='locator'){
    const data=records(table,o);
    if(data?.links){
      const routes=data.series.map(s=>s.name+' to '+s.end+' ('+s.values[0]+')');
      return routes.join('. ')+'. Country names mark an interior point in the largest part of each country.';
    }
  }
  if(policy.wide){
    const fields=columns.map((_,i)=>i).slice(1).sort((a,b)=>columns[a].name-columns[b].name);
    const summaries=rows.slice(0,3).map(row=>{
      const at=i=>cell(row,i)+' ('+columns[i].name+')';
      return row[0]+' '+from+' '+at(fields[0])+' '+to+' '+at(fields.at(-1))+'.';
    });
    return summaries.join(' ')||fallback();
  }
  if(line&&policy.units&&series.length>1){
    const last=rows.at(-1);
    return axis.label(rows.length-1)+' — '+series.slice(0,3).map(c=>c.name+' '+cell(last,c.i)).join(', ')+'.';
  }
  if(!line&&!bar) return fallback();
  if(line&&series.length>1){
    const j=rows.findLastIndex(r=>series.some(c=>Number.isFinite(r[c.i])));
    if(j<0) return fallback();
    const ranked=series.filter(c=>Number.isFinite(rows[j][c.i])).sort((a,b)=>rows[j][b.i]-rows[j][a.i]);
    const first=ranked[0];
    const names=ranked.filter(c=>rows[j][c.i]===rows[j][first.i]).map(c=>c.name).join(', ');
    const when=axis.label(j);
    const amount=value(rows[j][first.i],first.i);
    if(code==='en'&&axis.years&&!names.includes(',')) return names+' has the most in '+when+', '+amount;
    return names+' '+lead+' ('+when+', '+amount+').';
  }
  const metric=o.metric||columns.findLastIndex((c,i)=>i&&['number','percent'].includes(c.type));
  const fields=line?series.map(c=>c.i):['bars','vertical'].includes(o.kind)?[metric]:
    columns.map((_,i)=>i).slice(1,o.kind==='grouped'?3:undefined);
  const points=[];
  rows.forEach((row,j)=>{
    for(const i of fields){
      if(!Number.isFinite(row[i])) continue;
      const label=axis.label(j)+(fields.length>1?', '+columns[i].name:'');
      points.push({v:row[i],text:value(row[i],i)+' ('+label+')'});
    }
  });
  if(!points.length) return fallback();
  const first=points[0],last=points.at(-1);
  const name=fields.length===1?columns[fields[0]].name:project.title;
  if(points.length===1) return name+' — '+first.text+'.';
  const max=points.reduce((a,b)=>a.v>=b.v?a:b);
  const min=points.reduce((a,b)=>a.v<=b.v?a:b);
  const start=line?name+' '+from+' '+first.text+' '+to+' '+last.text+'. ':'';
  return start+high+' — '+max.text+'. '+low+' — '+min.text+'.';
}
