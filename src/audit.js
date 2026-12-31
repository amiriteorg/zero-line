import {horizontal} from './time.js';
import {formatter,measures} from './numbers.js';
import {seriesColors} from './layout.js';

const rgb=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255);
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
function luminance(hex){
  const [r,g,b]=rgb(hex).map(linear);
  return .2126*r+.7152*g+.0722*b;
}
export function contrast(a,b){
  const x=luminance(a)+.05,y=luminance(b)+.05;
  return Math.max(x/y,y/x);
}

// Full protanopia and deuteranopia approximations in linear RGB.
export function simulate(hex,green){
  const [r,g,b]=rgb(hex).map(linear);
  const values=green?
    [.367*r+.861*g-.228*b,.28*r+.673*g+.047*b,-.012*r+.043*g+.969*b]:
    [.152*r+1.053*g-.205*b,.115*r+.786*g+.099*b,-.004*r-.048*g+1.052*b];
  return values.map(c=>255*Math.min(1,Math.max(0,c))**(1/2.2));
}

function risks(a,b,custom){
  const [r,g]=rgb(a),[s,t]=rgb(b);
  if(custom&&(r-g)*(s-t)<-.03&&contrast(a,b)<1.2) return true;
  return [false,true].some(green=>{
    const x=simulate(a,green),y=simulate(b,green);
    return Math.hypot(...x.map((v,i)=>v-y[i]))<35;
  });
}

function draft(project){
  const {rows}=project.table;
  const last=rows.at(-1);
  const ranked=measures(project).lines.map(c=>[last[c.i],c.name,c.i]).filter(([v])=>Number.isFinite(v)).sort((a,b)=>b[0]-a[0]);
  if(!ranked.length||!['lines','area','small'].includes(project.options.kind)) return project.title+' — '+rows.length+' rows.';
  const [value,name,index]=ranked[0];
  return name+' has the most in '+horizontal(project.table,project.options.language).label(rows.length-1)+', '+formatter(project).value(value,index);
}

export function audit(project,update){
  const o=project.options;
  const description=document.querySelector('#description');
  description.value=o.description||'';
  description.onchange=()=>update('description',description.value);
  const use=document.querySelector('#draft');
  use.hidden=!!o.description;
  use.onclick=()=>update('description',draft(project));
  const panel=document.querySelector('#colours');
  panel.replaceChildren();
  const issues=[];
  const names=project.table.columns.slice(1).map(c=>c.name);
  panel.parentNode.hidden=!['lines','area','small','columns','clusters','stacked','grouped','bars','vertical'].includes(o.kind);
  if(!panel.parentNode.hidden){
    const defaults=seriesColors(project.table.columns,false,o.theme);
    const night=seriesColors(project.table.columns,true,o.theme).map((c,i)=>o.colors?.[i+1]||c);
    const chosen=names.map((_,i)=>o.colors?.[i+1]||defaults[i%defaults.length]);
    names.forEach((name,i)=>{
      const label=document.createElement('label');
      label.textContent=name;
      const field=document.createElement('input');
      field.id='color-'+(i+1);
      const c=chosen[i];
      field.value=c;
      field.onchange=()=>{
        if(/^#[a-f0-9]{6}$/i.test(field.value)) update('colors',{...o.colors,[i+1]:field.value});
        else field.setCustomValidity('Use six digits after #.');
      };
      field.oninput=()=>field.setCustomValidity('');
      label.append(field);
      panel.append(label);
      if(!/^#[a-f0-9]{6}$/i.test(c)) return;
      if(contrast(c,'#ffffff')<4.5||contrast(night[i],'#171b21')<4.5) issues.push('Low contrast for '+name+'.');
      for(let j=0;j<i;j++){
        const custom=o.colors?.[i+1]||o.colors?.[j+1];
        if(!custom&&o.focus&&[i+1,j+1].every(k=>k!==o.focus)) continue;
        if(risks(c,chosen[j],custom)||risks(night[i],night[j],custom)) issues.push(names[j]+' and '+name+' may look alike to red-blind and green-blind readers.');
      }
    });
  }
  const fix=document.querySelector('#fix');
  fix.hidden=!issues.length;
  fix.onclick=()=>update('colors',{});
  if(!o.description) issues.push('Missing description. Suggested text: '+draft(project));
  document.querySelector('#review').textContent=issues.join(' ')||'No issues found in these checks.';
}
