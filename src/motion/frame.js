import {linkWords} from './inspect.js';
import {milestones} from './milestones.js';
import {clearRules} from './rules.js';
import {localEurope} from './special.js';
import {display} from '../display.js';
import {places,pyramid} from './population.js';
import {distribution,rank,waterfall} from './comparisons.js';
import {range} from '../intervals.js';
import {geographic,regions} from './regions.js';
import {table} from './table.js';
import {columns} from './columns.js';
import {scatter} from './scatter.js';
import {lines,small} from './lines.js';
import {ranks} from './ranks.js';
import {ordinary} from './series.js';
import {domain} from '../layout.js';
import {motionData,mix} from './data.js';
import {header,timeline} from './layout.js';
import {climb} from './climb.js';
import {zero} from './zero.js';
import {stream} from './stream.js';
import {lights,transfers} from './lights.js';
import {flow} from './flow.js';

import {atlas} from '../atlas/draw.js';
import {itinerary} from '../atlas/data.js';
import {parts,cycle} from './circles.js';
const charts={seats:parts,ring:parts,pie:parts,cycle,radial:cycle,globe:atlas,locator:atlas,distribution,rank,waterfall,pyramid,places,climb,zero,stream,lights,flow,lines,area:lines,small,bars:ranks,grouped:ranks,arrows:ranks,dots:ranks,
  columns,clusters:columns,vertical:columns,stacked:columns,scatter,table,map:regions};
const fuels=['Coal','Gas','Other fossil','Nuclear','Hydro','Other renewables','Bioenergy','Solar','Wind'];
export function prepare(project){
  const data=display(motionData(project)||ordinary(project),project);
  if(!data) return;
  const indices=data.series.map((_,i)=>i);
  const order=indices.slice().sort((i,j)=>(data.series[i].values?.at(-1)??0)-(data.series[j].values?.at(-1)??0));
  const energy=indices.slice();
  if(data.series.every(s=>fuels.includes(s.name))){
    const rank=i=>fuels.indexOf(data.series[i].name);
    energy.sort((i,j)=>rank(i)-rank(j));
  }
  const values=data.series.flatMap(s=>s.values||[]);
  for(const s of data.series) if(s.interval) values.push(...s.interval);
  if(Number.isFinite(data.benchmark)) values.push(data.benchmark);
  if(data.interval) values.push(...project.table.rows.flatMap(row=>range(row,project.options)));
  if(['lines','area'].includes(data.kind)) values.push(project.options.reference);
  const scale=domain(values,data.kind==='scatter');
  if(data.kind==='scatter'&&project.options.logIncome){
    const samples=data.series.flatMap(s=>s.points).filter(Boolean);
    const income=samples.map(p=>Math.log10(p[0]));
    data.logRange=[Math.min(...income)-.04,Math.max(...income)+.04];
    const years=samples.map(p=>p[1]);
    // Interpolate the lower bound along with the observations. A low
    // estimate expands the axis only while it is in view.
    data.floors=data.years.map((_,j)=>Math.min(25,...data.series.map(s=>(s.points[j]?.[1]??Infinity)-2)));
    scale.min=Math.min(...data.floors);
    scale.max=Math.max(...years)+2;
    scale.ticks=[10,20,25,30,40,50,60,70,80,90].filter(v=>v>=scale.min&&v<=scale.max);
  }
  const requested=project.options.highlight;
  const chosen=data.series.findIndex(s=>s.name===requested||!requested&&s.column!=null&&s.column===project.options.focus);
  const change=i=>data.series[i].values.at(-1)-data.series[i].values[0];
  const changes=['arrows','dots'].includes(data.kind);
  const delta=/change|difference|growth|gain|loss|net|ændring|forskel|udvikling|ændret|vækst|variation|delta|Δ/i.test(data.measure.name);
  const magnitude=i=>Math.abs(changes?change(i):data.series[i].values?.at(-1));
  const lead=changes||delta?indices.slice().sort((a,b)=>magnitude(b)-magnitude(a))[0]:order.at(-1);
  const focus=chosen>=0?chosen:data.kind==='rank'?order[0]:lead;
  const plan={project,data,energy,order,scale,focus,max:scale.max||1};
  if(['globe','locator'].includes(data.kind)) plan.atlas=itinerary(plan);
  if(data.kind==='places'){
    const region=localEurope(data.series)?'europe':'world';
    plan.land=geographic({...plan,project:{...project,options:{region,fit:true,pacific:project.options.pacific}}});
  }
  if(data.kind==='map') plan.map=geographic(plan);
  if(data.kind==='lights') plan.lights=transfers(data);
  return plan;
}

export function frame(plan,w,h,state={}){
  const f=header(plan,w,h,state);
  charts[plan.data.kind](f);
  milestones(f);
  timeline(f);
  linkWords(f);
  clearRules(f);
  // During a story transition, a partial bar cannot be read against
  // the finished scale. Fade the labels only while the marks are at rest.
  if(state.story){
    const opacity=f.grow<1?0:state.labelOpacity??1;
    if(opacity<1){
      for(const item of f.items){
        if(item.type==='text'||item.role==='grid') item.opacity=(item.opacity??1)*opacity;
      }
    }
  }
  // When the two country views meet, carry the selected point along
  // their common baseline before the new geometry rises from it.
  if(state.origin){
    const target=f.targets.find(t=>t.index===f.focus&&t.time==null);
    if(target) f.dot(mix(state.origin.x,target.x,state.origin.progress),f.bottom,4,f.c.blue);
  }
  return f;
}
