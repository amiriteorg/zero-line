import {prepare,frame} from './motion/frame.js';
import {paint} from './motion/canvas.js';
import {selectPoint,width} from './motion/scene.js';
import {choices,seriesTable} from './motion/data.js';
import {suggestion,numericField} from './suggest.js';

const $=s=>document.querySelector(s);
const editor=()=>document.body.classList.contains('studio');
const label=kind=>[...$('#kind').options].find(o=>o.value===kind)?.textContent||kind;

function suggestions(project){
  const {table,options}=project;
  const time=seriesTable(table);
  const fields=table.columns.slice(1).filter(numericField).length;
  const suitable=choices(table);
  const first=suggestion(table)[0];
  const ideas=time?['lines',time.series.length>1?'bars':'area','small','vertical']:
    fields===2?['grouped','dots','arrows','scatter']:fields>2?['clusters','stacked','scatter']:['bars','vertical','table'];
  if(table.rows.length>60&&!time) ideas.unshift('table');
  if(time?.series.length>10) ideas.unshift('climb','zero','bars');
  if(time?.series.length===1) ideas.splice(2,0,'columns');
  if(project.example==='denmark-by-source.csv') ideas.unshift('stream','columns','lights');
  const kinds=new Set([options.kind,first,...ideas,...suitable,'bars','vertical','table']);
  const plans=[];
  for(const kind of kinds){
    if(kind==='map') continue;
    const plan=prepare({...project,options:{...options,kind}});
    if(!plan) continue;
    plans.push(plan);
    if(plans.length===3) break;
  }
  return plans;
}

// Crop the picture to the plot itself. Each suggestion is made with the
// current table and the same scales and marks as the published chart.
function miniature(plan){
  const canvas=document.createElement('canvas');
  canvas.width=680;
  canvas.height=340;
  const f=frame(plan,680,500,{night:plan.project.options.night});
  const ctx=canvas.getContext('2d');
  const original=document.createElement('canvas');
  original.width=f.w;
  original.height=Math.min(1200,f.h);
  f.items=f.items.filter(item=>!['title','year'].includes(item.role)&&
    (item.type!=='text'||item.y>=f.top-12&&item.y<f.rail-8));
  paint(original.getContext('2d'),f);
  const top=Math.max(0,f.top-15);
  ctx.drawImage(original,0,top,680,Math.min(original.height,f.bottom+26)-top,0,0,680,340);
  return canvas;
}

function textAt(f,x,y){
  return f.items.findLast(item=>{
    if(item.type!=='text'||Math.abs(item.y-y)>item.size*.7+2) return false;
    const w=width(item.label,item.size,item.mono);
    const left=item.x-(item.align==='end'?w:item.align==='middle'?w/2:0);
    return x>=left-4&&x<=left+w+4;
  });
}

function button(text,action){
  const el=document.createElement('button');
  el.textContent=text;
  el.onclick=action;
  return el;
}

export function studio({scene,plan,project,update,importData,switchLayout,removeCaptions}){
  let panel,trigger,timer;
  const edit=$('#edit-mark');
  const preview=$('#preview');
  const cards=$('#previews');
  function close(focus=false){
    if(!panel) return;
    if(panel===cards) document.body.style.removeProperty('--tray');
    if(panel.classList.contains('tool')) panel.hidden=true;
    else panel.classList.remove('open');
    trigger?.setAttribute('aria-expanded','false');
    if(focus) trigger?.focus();
    panel=trigger=null;
  }
  function show(el,source){
    const same=panel===el&&trigger===source;
    close();
    if(same) return false;
    $('#notice').textContent='';
    panel=el;
    trigger=source;
    trigger?.setAttribute('aria-expanded','true');
    if(panel.classList.contains('tool')) panel.hidden=false;
    else panel.classList.add('open');
    return true;
  }
  function warn(text){
    clearTimeout(timer);
    $('#notice').textContent=text;
    timer=setTimeout(()=>$('#notice').textContent='',5000);
  }
  document.addEventListener('keydown',e=>{
    if(!editor()||!panel) return;
    if(e.key==='Escape'){
      e.preventDefault();
      close(true);
    }
    if(e.key==='Tab'){
      const fields=[...panel.querySelectorAll('button,textarea,select,input,summary,[tabindex="0"]')].filter(e=>e.offsetWidth&&!e.disabled);
      const first=fields[0],last=fields.at(-1);
      if(e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last){
        e.preventDefault();
        (e.shiftKey?last:first)?.focus();
      }
    }
  });
  document.addEventListener('pointerdown',e=>{
    if(!panel||panel.contains(e.target)||trigger?.contains(e.target)) return;
    close();
  });
  for(const el of document.querySelectorAll('[data-dismiss]')) el.onclick=()=>close(true);
  for(const el of document.querySelectorAll('[data-run]')){
    el.onclick=()=>{
      const id=el.dataset.run;
      if(panel?.classList.contains('tool')||id==='start-again') close();
      $('#'+id).click();
      if(['html','svg','png','save-project'].includes(id)) warn('Download started.');
    };
  }
  function refresh(p,empty){
    $('#switch-paper').textContent=p.options.night===false?'Night':'Paper';
    $('#show-types').textContent=label(p.options.kind);
    for(const el of document.querySelectorAll('[data-run]')) el.disabled=$('#'+el.dataset.run).disabled;
    $('#quick-export').disabled=empty;
    if(empty) warn(preview.textContent);
    if(panel===cards) suggest(p);
    $('#choose-highlight')?.remove();
    const plot=plan();
    if(plot&&(plot.data.fieldsFromRows||!['columns','clusters','stacked','lights','stream','flow'].includes(p.options.kind))){
      const wrapper=document.createElement('label');
      wrapper.id='choose-highlight';
      wrapper.textContent='Highlight';
      const select=document.createElement('select');
      select.id='highlight';
      select.append(new Option('Automatic',''));
      const names=plot.data.fieldsFromRows?plot.data.fields:plot.data.series;
      for(const row of names) select.append(new Option(row.name,row.name));
      select.value=p.options.highlight||plot.data.series.find(row=>row.column===p.options.focus&&row.column!=null)?.name||'';
      select.onchange=()=>update('highlight',select.value);
      wrapper.append(select);
      $('#chart-options').append(wrapper);
    }
    const menu=$('#kind');
    if(empty&&panel!==$('#settings-panel')) menu.closest('details').open=true;
  }
  function toggle(e){
    close();
    switchLayout(e.target.id==='studio-layout');
  }
  $('#fixed-layout').onclick=toggle;
  $('#studio-layout').onclick=toggle;
  $('#switch-paper').onclick=()=>update('night',project().options.night===false);
  for(const [id,target] of [['show-data','data-panel'],['show-settings','settings-panel'],['quick-export','exports']]){
    const source=$('#'+id);
    const el=$('#'+target);
    source.onclick=()=>{
      if(show(el,source)){
        el.scrollTop=0;
        const focus=()=>{
          if(panel===el&&!el.contains(document.activeElement)) el.querySelector('button').focus({preventScroll:true});
        };
        focus();
        requestAnimationFrame(focus);
      }
    };
  }
  $('#example').addEventListener('change',()=>close());
  $('#paste-start').onclick=e=>{
    if(show($('#quick-paste'),e.currentTarget)) $('#clipboard').focus();
  };
  $('#use-clipboard').onclick=()=>importData($('#clipboard').value);
  $('#clipboard').onkeydown=e=>{
    if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)) $('#use-clipboard').click();
  };
  document.addEventListener('paste',e=>{
    if(!editor()||e.target!==$('#clipboard')&&e.target.closest('input,textarea,select,[contenteditable]')) return;
    const text=e.clipboardData?.getData('text/plain');
    if(!text) return;
    e.preventDefault();
    $('#clipboard').value=text;
    importData(text);
  });
  function pin(x,y){
    const box=edit.getBoundingClientRect();
    const left=Math.max(10,Math.min(x,innerWidth-box.width-10));
    const top=Math.max(8,Math.min(y+12,innerHeight-box.height-12));
    Object.assign(edit.style,{left:left+'px',top:top+'px'});
  }
  function headline(x,y){
    edit.replaceChildren();
    const field=document.createElement('input');
    const caption=document.createElement('label');
    field.id='headline';
    field.value=project().title;
    caption.textContent='Headline';
    caption.append(field);
    function save(){
      const input=$('#chart-title');
      input.value=field.value.trim();
      close();
      input.dispatchEvent(new Event('change'));
      preview.querySelector('canvas')?.focus({preventScroll:true});
    }
    field.onkeydown=e=>{
      if(e.key==='Enter') save();
    };
    edit.append(caption,button('Apply',save));
    show(edit);
    pin(x,y);
    field.focus();
    field.select();
  }
  $('#write-title').onclick=()=>headline(Math.max(16,innerWidth*.04),70);
  function choose(kind){
    close();
    update('kind',kind);
    if(project().title==='Your data') headline(innerWidth*.04,70);
  }
  function reserve(){
    if(panel===cards) document.body.style.setProperty('--tray',Math.ceil(cards.getBoundingClientRect().height+8)+'px');
  }
  new ResizeObserver(reserve).observe(cards);
  function importReview(p){
    const line=document.createElement('div');
    line.id='import-review';
    line.setAttribute('role','status');
    const t=p.table;
    const gaps=[];
    for(const [j,row] of t.rows.entries()){
      for(const [i,value] of row.entries()){
        if(i&&value==null&&numericField(t.columns[i])) gaps.push(t.columns[i].name+' ('+row[0]+')');
      }
    }
    if(gaps.length){
      line.append(gaps.length+(gaps.length===1?' cell':' cells')+' left out. '+gaps.slice(0,4).join(', ')+(gaps.length>4?' and '+(gaps.length-4)+' more':'')+'. ');
    }
    if(p.captions){
      const what=['title','source'].filter(key=>p.captions[key]).join(' and ');
      line.append('Used the '+what+' from your table. ');
      const undo=button('Remove '+what,removeCaptions);
      undo.id='remove-captions';
      line.append(undo);
    }
    const report=$('#import-report');
    for(const item of report.childNodes){
      if(item.nodeName==='BUTTON'){
        line.append(button(item.textContent,()=>item.click()));
      }else if(/converted to | uses |No headings detected/.test(item.textContent)){
        line.append(item.textContent);
      }
    }
    if(t.hasHeadings===false) line.append(button($('#headings').textContent,()=>$('#headings').click()));
    if(t.rows.length>60&&!seriesTable(t)) line.append('For a long list, try a searchable table. ');
    return line;
  }
  function suggest(p){
    close();
    $('#clipboard').value='';
    const choices=document.createElement('div');
    choices.id='choices';
    cards.replaceChildren(importReview(p),choices);
    for(const plan of suggestions(p)){
      const kind=plan.data.kind;
      const option=button(label(kind),()=>choose(kind));
      option.dataset.chart=kind;
      option.prepend(miniature(plan));
      choices.append(option);
    }
    if(!choices.children.length){
      $('#show-data').click();
      warn('Choose a numeric column for the chart.');
      return;
    }
    show(cards);
    reserve();
    choices.firstChild.focus({preventScroll:true});
  }
  $('#show-types').onclick=e=>{
    if(!show(edit,e.currentTarget)) return;
    edit.replaceChildren();
    const select=$('#kind').cloneNode(true);
    select.id='quick-kind';
    select.querySelector('optgroup')?.removeAttribute('id');
    select.value=project().options.kind;
    select.setAttribute('aria-label','Chart type');
    select.onchange=()=>choose(select.value);
    edit.append(select,button('Compare three charts',()=>suggest(project())));
    pin(e.currentTarget.getBoundingClientRect().left,innerHeight);
    select.focus();
  };
  preview.addEventListener('click',event=>{
    if(!editor()||event.target.tagName!=='CANVAS') return;
    const f=scene();
    const box=preview.querySelector('canvas').getBoundingClientRect();
    const x=event.clientX-box.left,y=event.clientY-box.top;
    const text=textAt(f,x,y);
    if(text?.role==='title'){
      headline(event.clientX,event.clientY);
      return;
    }
    const axis=['tick','axis','year'].includes(text?.role)||Math.abs(y-f.bottom)<10;
    const hit=selectPoint(f.targets,x,y);
    const index=text?.record?.[0]??hit?.index;
    const series=f.data.series[index]||f.data.series.find(s=>s.name===text?.label);
    if(!axis&&!series&&!hit) return;
    edit.replaceChildren();
    if(axis){
      for(const id of ['decimals','numbers','percent']){
        const field=$('#'+id);
        if(!field) continue;
        const copy=field.parentElement.cloneNode(true);
        const input=copy.querySelector('input,select');
        input.id='quick-'+id;
        input.value=field.value;
        input.onchange=()=>{
          field.value=input.value;
          field.checked=input.checked;
          close();
          field.dispatchEvent(new Event('change'));
        };
        edit.append(copy);
      }
    }else{
      const parts=['columns','stacked','clusters'].includes(f.data.kind);
      const name=parts?f.data.fields[index]?.name:series?.name||hit?.name;
      const caption=document.createElement('strong');
      caption.textContent=name;
      edit.append(caption,button('Highlight',()=>{
        close();
        if(parts&&!f.data.fieldsFromRows) update('stackFocus',f.data.fields[index].i);
        else update('highlight',name);
      }),button('Clear highlight',()=>{
        close();
        if(parts&&!f.data.fieldsFromRows) update('stackFocus',0);
        else update('highlight','');
      }));
    }
    show(edit);
    pin(event.clientX,event.clientY);
    edit.querySelector('button,select')?.focus({preventScroll:true});
  });
  return {close,warn,refresh,suggest};
}
