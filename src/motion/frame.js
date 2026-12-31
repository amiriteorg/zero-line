import {domain} from '../layout.js';
import {motionData,mix} from './data.js';
import {header,timeline} from './layout.js';
import {climb} from './climb.js';
import {zero} from './zero.js';
import {stream} from './stream.js';
import {lights,transfers} from './lights.js';
import {flow} from './flow.js';

const charts={climb,zero,stream,lights,flow};
const fuels=['Coal','Gas','Other fossil','Nuclear','Hydro','Other renewables','Bioenergy','Solar','Wind'];
export function prepare(project){
  const data=motionData(project);
  if(!data) return;
  const indices=data.series.map((_,i)=>i);
  const order=indices.slice().sort((i,j)=>(data.series[i].values?.at(-1)??0)-(data.series[j].values?.at(-1)??0));
  const energy=indices.slice();
  if(data.series.every(s=>fuels.includes(s.name))){
    const rank=i=>fuels.indexOf(data.series[i].name);
    energy.sort((i,j)=>rank(i)-rank(j));
  }
  const scale=domain(data.series.flatMap(s=>s.values||[]));
  const focus=order.at(-1);
  const plan={project,data,energy,order,scale,focus,max:scale.max||1};
  if(data.kind==='lights') plan.lights=transfers(data);
  return plan;
}

export function frame(plan,w,h,state={}){
  const f=header(plan,w,h,state);
  charts[plan.data.kind](f);
  timeline(f);
  // When the two country views meet, carry the selected point along
  // their common baseline before the new geometry rises from it.
  if(state.origin){
    const target=f.targets.find(t=>t.index===f.focus&&t.time==null);
    if(target) f.dot(mix(state.origin.x,target.x,state.origin.progress),f.bottom,4,f.c.blue);
  }
  return f;
}
