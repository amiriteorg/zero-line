import {summary} from './display.js';
import {numericField} from './suggest.js';
import {seriesTable} from './motion/data.js';

function control(panel,id,label,options,value,change){
  const holder=document.createElement('label');
  holder.textContent=label;
  const input=document.createElement(Array.isArray(options)?'select':'input');
  if(Array.isArray(options)){
    for(const [key,text] of options) input.add(new Option(text,key));
    input.value=value??options[0][0];
  }else{
    input.type=options;
    if(options==='checkbox') input.checked=value;
    else input.value=value??'';
  }
  input.id=id;
  input.onchange=()=>change(input.type==='checkbox'?input.checked:input.value);
  holder.append(input);
  panel.append(holder);
  return input;
}

export function distributionReview(table){
  const panel=document.querySelector('#summary-fields');
  panel.replaceChildren();
  for(const [i,c] of table.columns.entries()){
    if(!i||!numericField(c)) continue;
    const s=summary(table.rows.map(r=>r[i]));
    if(!s) continue;
    const detail=document.createElement('p');
    detail.textContent=c.name+' · '+s.n+' values · '+s.missing+' missing. Min '+s.min+
      ' · median '+Number(s.median.toPrecision(10))+' · mean '+Number(s.mean.toPrecision(6))+' · max '+s.max;
    panel.append(detail);
  }
  panel.parentNode.hidden=!panel.children.length;
}

export function deskOptions(panel,{table,options:o},update,choice,field,lines,annual){
  const fields=table.columns.map((c,i)=>[i,c.name]).filter(([i])=>i&&numericField(table.columns[i]));
  const numeric=[[0,'None'],...fields];
  if(['lines','area','small','rank'].includes(o.kind)){
    const wide=seriesTable(table);
    const names=wide&&table.columns.some(c=>/^\d{4}$/.test(c.name))?wide.series.map(s=>s.name):lines.map(c=>c.name);
    const visible=names.filter(name=>!o.hiddenSeries?.includes(name));
    if(names.length>1){
      const list=document.createElement('details');
      list.innerHTML='<summary>Choose series</summary>';
      list.open=!!o.hiddenSeries?.length;
      panel.append(list);
      for(const [i,name] of names.entries()){
        const shown=visible.includes(name);
        const box=control(list,'show-series-'+i,name,'checkbox',shown,checked=>{
          const hidden=new Set(o.hiddenSeries);
          if(checked) hidden.delete(name);
          else hidden.add(name);
          update('hiddenSeries',[...hidden]);
        });
        box.disabled=shown&&visible.length===1;
      }
    }
  }
  if(['bars','vertical'].includes(o.kind)){
    choice('barOrder','Order',[['auto','Automatic'],['input','As entered'],['ascending','Smallest first'],['descending','Largest first']]);
    if(!annual){
      field('groupBelow','Group amounts smaller than',true);
      if(o.groupBelow>0) field('remainder','Group name');
      if(fields.length>=3){
        choice('whiskerLow','Whiskers · lower bound',numeric);
        choice('whiskerHigh','Upper bound',numeric);
      }
    }
    if(o.kind==='bars'){
      choice('barGuide','Comparison line',[['off','None'],['mean','Average'],['target','Target']]);
      if(o.barGuide==='target') field('target','Target value',true);
    }
  }
  if(o.kind==='map'){
    const labels=o.mapLabels||[];
    const names=table.rows.map(r=>String(r[0]));
    control(panel,'pin-place','Label with value',[['','Choose a region'],...names.map(n=>[n,n])],'',name=>{
      if(name&&!labels.some(l=>l.name===name)) update('mapLabels',[...labels,{name,x:0,y:0}]);
    });
    for(const [i,item] of labels.entries()){
      const line=document.createElement('div');
      line.textContent=item.name+' ';
      panel.append(line);
      for(const [text,x,y] of [['Left',-3,0],['Right',3,0],['Up',0,-3],['Down',0,3],['Remove',0,0]]){
        const button=document.createElement('button');
        button.id='pin-'+i+'-'+text;
        button.textContent=text;
        button.onclick=()=>update('mapLabels',x||y?labels.map(l=>l===item?{...l,x:l.x+x,y:l.y+y}:l):labels.filter(l=>l!==item));
        line.append(button);
      }
    }
  }
  if(o.kind==='table'){
    const list=document.createElement('details');
    list.innerHTML='<summary>Group column headings</summary>';
    list.open=!!o.headers;
    panel.append(list);
    table.columns.forEach((c,i)=>{
      if(i) control(list,'header-'+i,c.name,'text',o.headers?.[i],v=>update('headers',{...o.headers,[i]:v.trim()}));
    });
  }
}

export function formats(panel,{table,options:o},update){
  const list=document.createElement('details');
  list.innerHTML='<summary>Format each field</summary>';
  panel.append(list);
  const fields=table.columns.map((c,i)=>[i,c.name]).filter(([i])=>i&&numericField(table.columns[i]));
  list.hidden=!fields.length;
  if(!fields.length) return;
  list.open=!!o.formats||!!o.formatField;
  const selected=o.formatField||fields[0]?.[0];
  control(list,'formatField','Field',fields,selected,v=>update('formatField',Number(v)));
  const style=o.formats?.[selected]||{};
  function change(key,value){
    update('formats',{...o.formats,[selected]:{...style,[key]:value}});
  }
  control(list,'display-unit','Unit','text',style.unit,v=>change('unit',v.trim())).maxLength=14;
  const digits=Array.from({length:8},(_,i)=>[i,String(i)]);
  control(list,'display-digits','Decimal places',[['','From data'],...digits],style.digits,v=>change('digits',v===''?undefined:+v));
  const step=control(list,'round-to','Round to nearest multiple','number',style.round,v=>change('round',+v>0?+v:undefined));
  step.min=0;
  step.step='any';
}
