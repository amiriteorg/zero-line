import assert from 'node:assert/strict';
import test from 'node:test';
import {collection} from '../scripts/collection.mjs';
import {galleryProject} from '../src/gallery/project.js';
import {prepare,frame} from '../src/motion/frame.js';
import {parseTable} from '../src/data.js';
import {width} from '../src/motion/scene.js';

const sizes=[[320,430],[330,430],[390,506],[768,614],[830,600],[934,675],[1440,800]];
function picture(id,step,check){
  const example=collection.find(e=>e.id===id);
  const plan=prepare(galleryProject(example,false,step));
  for(const [w,h] of sizes){
    const f=frame(plan,w,h,{story:true,dense:true,still:true,night:false});
    const text=f.items.filter(t=>t.type==='text').map(t=>t.label).join('|');
    check(f,text);
  }
}
function clear(f){
  const labels=f.items.filter(t=>t.type==='text');
  for(const path of f.items.filter(t=>['guide','grid','reference','median-line'].includes(t.role))){
    const [[x,y],[u,v]]=path.points;
    for(const t of labels){
      const size=width(t.label,t.size,t.mono);
      const left=t.x-size*(t.align==='end'?1:t.align==='middle'?.5:0);
      if(Math.min(x,u)>left+size+1||Math.max(x,u)<left-1) continue;
      assert.ok(Math.min(y,v)>t.y+t.size*.55||Math.max(y,v)<t.y-t.size*.55,
        f.data.kind+' '+f.w+' '+path.role+' crosses '+t.label);
    }
  }
}

test('mean and target rules stop clear of labels in ordinary bars and columns',()=>{
  for(const w of [320,390,600,900]){
    for(const kind of ['bars','vertical']){
      for(const barGuide of ['target','mean']){
        const table=parseTable('Group,Score\nNorth,76.45\nWest,79.70\nEast,83.95\nSouth,84.41');
        const f=frame(prepare({table,options:{kind,barGuide,target:81.25}}),w,600,{still:true});
        if(kind==='bars') assert.ok(f.items.some(t=>t.role==='guide'));
        clear(f);
      }
    }
  }
});
test('both life expectancy ranks are attached to the named country',()=>{
  picture('life',0,(f,text)=>{
    assert.match(text,/South Korea/);
    assert.match(text,/36th/);
    assert.match(text,/6th/);
  });
});
test('the life expectancy comparison shows the three leaders, their gap and the two-decimal mean',()=>{
  picture('life',1,(f,text)=>{
    clear(f);
    const labels=text.split('|');
    for(const value of ['Average  81.24','Switzerland','Sweden','Japan','84.41','84.06','84.04']) assert.ok(labels.includes(value),value);
    assert.ok(labels.includes('Top 3  ·  Gap 0.37'));
  });
});
for(const [id,year,amount] of [['heat',2024,'1.28'],['trains',2019,'82.6'],['cities',2007,'50.4%']]){
  test(id+' highlights the cited observation in '+year,()=>{
    picture(id,0,(f,text)=>{
      assert.ok(text.includes(String(year))&&text.includes(amount),text);
      const dot=f.items.find(t=>t.role==='milestone');
      const target=f.targets.find(t=>t.index===f.plan.focus&&t.time===f.data.years.indexOf(year));
      assert.ok(dot&&target&&dot.x===target.x);
      assert.equal(dot.y,id==='cities'?target.y-target.half:target.y);
      if(id==='trains') assert.ok(text.includes('37.2')&&text.includes('UK'));
    });
  });
}
test('the five magnitude-nine events are beyond the labelled boundary, and Chile has a leader',()=>{
  picture('quakes',1,(f,text)=>{
    const dots=f.items.filter(t=>t.role==='sample');
    const nine=f.items.find(t=>t.role==='tick'&&Number(t.label)===9);
    assert.ok(nine);
    const lit=dots.filter(t=>t.fill===f.c.blue);
    assert.equal(lit.length,5);
    assert.equal(dots.length,100);
    for(const d of dots){
      const value=f.plan.project.table.rows[d.record[0]][1];
      assert.equal(d.x>nine.x,value>=9);
      assert.equal(d.fill===f.c.blue,value>=9);
    }
    const chile=dots.find(d=>f.plan.project.table.rows[d.record[0]][1]===9.5);
    const leader=f.items.find(t=>t.role==='event-leader');
    assert.deepEqual(leader.points.at(-1),[chile.x,chile.y]);
    assert.match(text,/Chile.*9\.5/);
    clear(f);
  });
});
test('the two named countries stand out with their figures and ratio',()=>{
  picture('carbon',0,(f,text)=>{
    const lit=f.items.filter(t=>t.role==='bubble'&&t.fill===f.c.blue);
    assert.deepEqual(lit.map(t=>f.data.series[t.record[0]].name).sort(),['Poland','Sweden']);
    for(const value of ['591','36','16.4']) assert.ok(text.includes(value),value);
    for(const t of f.items.filter(t=>t.role==='name'||t.role==='value')){
      const end=t.x+width(t.label,t.size,t.mono);
      for(const dot of f.items.filter(t=>t.role==='bubble')){
        const dx=Math.max(0,t.x-dot.x,dot.x-end);
        const dy=Math.max(0,Math.abs(dot.y-t.y)-t.size*.5);
        assert.ok(Math.hypot(dx,dy)>dot.r,f.w+' '+t.label+' covers a dot');
      }
    }
  });
  picture('carbon',1,(f,text)=>{
    assert.match(text,/Median  +236/);
    clear(f);
  });
});
test('the remaining headlines have their evidence at rest',()=>{
  picture('age',0,(f,text)=>{
    for(const label of ['80+','Women','13.0%']) assert.ok(text.includes(label));
    assert.ok(f.items.some(t=>t.role==='female'&&t.opacity===1&&t.width>0));
  });
  picture('births',0,(f,text)=>{
    assert.match(text,/South Korea.*5\.99.*South Korea.*0\.75/);
    assert.equal(f.items.filter(t=>t.role==='observation'&&t.fill===f.c.blue).length,2);
  });
  picture('power',0,(f,text)=>{
    assert.match(text,/Wind\|14\.81.*Coal\|-15\.85/);
    assert.equal(f.items.filter(t=>t.role==='bridge').length,8);
  });
  picture('quakes',0,(f,text)=>{
    assert.equal(f.items.filter(t=>t.role==='place-dot').length,100);
    assert.match(text,/Chile.*9\.5/);
  });
});
