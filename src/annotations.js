import {wrap,round} from './layout.js';

// Multiple notes get a separate row of targets above the plotting rectangle.
// Pack targets from left to right, reserving room for those still to come.
export function annotations(ctx,axis,series){
  const {w,pad,o,rows}=ctx;
  const notes=[o,...o.notes||[]].filter(n=>n.note&&Number.isFinite(rows[n.anchor||0]?.[n.noteSeries||series[0]?.i]));
  if(o.kind==='small'||!notes.length||notes.length===1&&notes[0]===o) return null;
  const items=notes.map(({note,anchor=0,noteSeries},i)=>{
    const column=noteSeries||series[0].i;
    const caption=(i+1)+'. '+note+' ('+axis.label(anchor)+', '+ctx.columns[column].name+')';
    return {i,anchor,column,lines:wrap(caption,w-pad*2,13)};
  });
  const list=items.flatMap(item=>item.lines);
  const perRow=Math.max(1,Math.floor((w-pad*2)/30));
  const rail=32*Math.ceil(items.length/perRow)+8;
  const extra=list.length*19+12;
  const compact=w<500;
  const above=rail+(compact?0:extra);
  function paint(x,y,top,bottom){
    const {add,text,ink,bg,line,muted}=ctx;
    const sorted=items.slice().sort((a,b)=>x(a.anchor)-x(b.anchor));
    let end=0;
    sorted.forEach(({i,column,anchor},index)=>{
      const slot=index%perRow;
      const left=slot?end+30:pad+14;
      const right=w-pad-14-30*Math.min(perRow-slot-1,items.length-index-1);
      const cx=end=Math.max(left,Math.min(x(anchor),right));
      const cy=top-25-Math.floor(index/perRow)*32;
      line(cx,cy+10,x(anchor),top-6,muted);
      line(x(anchor),top-6,x(anchor),y(rows[anchor][column]),muted,'class="leader" stroke-dasharray="2 3"');
      add(`<circle cx="${round(cx)}" cy="${cy}" r="11" fill="${ink}"/>`);
      text(cx,cy+4,i+1,bg,'middle',12,'class="note"');
    });
    const first=compact?bottom+49:ctx.top;
    list.forEach((s,i)=>text(pad,first+19*i,s,ink,'start',13,'class="annotation"'));
  }
  return {above,total:rail+extra,paint};
}

export function additionalNotes(panel,o,series,terms,update){
  const notes=o.notes||[];
  notes.forEach((entry,index)=>{
    const block=document.createElement('fieldset');
    const legend=document.createElement('legend');
    legend.textContent='Note '+(index+2);
    block.append(legend);
    for(const [key,label,choices] of [['noteSeries','Line',series],['anchor','At',terms],['note','Note']]){
      const wrapper=document.createElement('label');
      wrapper.textContent=label;
      const control=document.createElement(choices?'select':'input');
      control.id=key+'-'+(index+2);
      for(const [value,name] of choices||[]) control.add(new Option(name,value));
      control.value=entry[key];
      control.onchange=()=>{
        const copy=notes.slice();
        copy[index]={...entry,[key]:choices?+control.value:control.value};
        update('notes',copy);
      };
      wrapper.append(control);
      block.append(wrapper);
    }
    const remove=document.createElement('button');
    remove.textContent='Remove note';
    remove.onclick=()=>update('notes',notes.filter(n=>n!==entry));
    block.append(remove);
    panel.append(block);
  });
  const add=document.createElement('button');
  add.id='add-note';
  add.textContent='Add another note';
  add.onclick=()=>{
    update('notes',[...notes,{anchor:o.anchor||0,noteSeries:o.noteSeries||series[0][0],note:''}]);
    document.getElementById('note-'+(notes.length+2)).focus();
  };
  if(series.length) panel.append(add);
}
