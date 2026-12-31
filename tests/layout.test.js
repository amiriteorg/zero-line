import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTable} from '../src/data.js';
import {draw} from '../src/draw.js';
import {readerTable} from '../src/table.js';
import {launch} from '../scripts/lib/chrome.mjs';
import {boxes,collisions,tags} from '../scripts/proof/tools.mjs';

const party='Party;2021;2025\nSocialdemokratiet;28,4;23,2\nVenstre;21,2;17,9\nEnhedslisten – De Rød-Grønne;7,3;7,1\nDet Konservative Folkeparti;15,2;12,9\nLiberal Alliance;1,4;9,8\nSocialistisk Folkeparti;7,6;11,1\nDansk Folkeparti;4,1;5,9';
const words='Svar;2024;2025\nJeg cykler på arbejde, også når det regner;41,5 %;47,2 %\nJeg tager bussen eller toget;22,0 %;19,4 %\nJeg kører i bil, fordi der ikke er andet;28,3 %;25,1 %\nVed ikke;8,2 %;8,3 %';
const people='Country,Population\nIndia,1463865525\nChina,1416096094\nUnited States,347275807\nIndonesia,285721236\nDenmark,6002507\nIceland,398266';
const tiny='Samples,Readings\nGroup A,0.00231\nGroup B,0.00187\nGroup C,0.00042\nGroup D,0.00310';
const many=['Year,'+Array.from({length:25},(_,j)=>'Region '+(j+1)).join(','),...Array.from({length:10},(_,i)=>[2016+i,...Array.from({length:25},(_,k)=>20+k*2+i*((k*7)%5-2))].join(','))].join('\n');
const longHeaders='Opinion,First survey in a large district before the change,Second survey in a large district after the change\nAgree,80,81\nDisagree,20,19';
const money='Item;Cost\nTrain;kr. 9.500,00\nBus;kr. 3.250,50\nFerry;kr. 812,75';
const dates='Date,Visits\n1/2/2025,165\n2/2/2025,155\n13/2/2025,149\n28/2/2025,171';
const borders=JSON.parse(readFileSync('maps/countries-110m.geojson')).features;
const project=(data,kind)=>({title:'Measurements',source:'Report',table:parseTable(data),options:{kind}});

test('all category names survive a column request',()=>{
  for(const input of [words,party]) for(const width of [320,600,900]){
    const p=project(input,'vertical');
    const chart=draw(p,width);
    const text=tags(chart,'text').map(t=>t.text).join(' ');
    for(const [name] of p.table.rows) assert.ok(text.includes(name),name);
    if(tags(chart,'rect','bar')[0].height==='18') assert.match(text,/bars/i);
  }
});
test('stack labels are shares of the row',()=>{
  const svg=draw(project(party,'stacked'));
  assert.equal(tags(svg,'text','part')[0].text,'55,0 %');
});
test('room for category names outside the change scale',()=>{
  const chart=draw(project(party,'arrows'));
  assert.ok(+tags(chart,'line')[0].x1>205);
});

test('browser text bounds on difficult tables at three widths',async()=>{
  process.env.ZERO_LINE_SANDBOX='require';
  const browser=await launch();
  const issues=[];
  try{
    const p=await browser.newPage();
    const css=readFileSync('src/style.css','utf8');
    await p.eval(`document.head.innerHTML='<style>'+ ${JSON.stringify(css)} +'</style>'`);
    for(const [sample,input] of Object.entries({party,words,people,tiny,many,longHeaders,money,dates})){
      for(const type of ['lines','area','small','vertical','bars','stacked','columns','clusters','grouped','arrows','dots','scatter','map','table']){
        const data=project(input,type);
        for(const width of [320,600,900]){
          const id=sample+' '+type+' '+width;
          if(type==='table'){
            const html=readerTable(data,false);
            const ok=await p.eval(`(()=>{
              document.body.innerHTML='<div style="width:${width}px">'+${JSON.stringify(html)}+'</div>';
              return [...document.querySelectorAll('th,td')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1);
            })()`);
            if(!ok) issues.push(id);
            continue;
          }
          const svg=draw(data,width,false,{features:borders});
          const labels=await boxes(p,svg);
          const invalid=collisions(labels,width,+tags(svg,'svg')[0].height);
          if(invalid.length) issues.push(id+' '+invalid.slice(0,3).map(t=>t.label));
        }
      }
    }
    assert.equal(issues.length,0,issues.join('\n'));
  }finally{await browser.close()}
});
test('narrow lines reserve more than half the width for data and only show one number',()=>{
  const data=project(readFileSync('examples/wind-and-solar-by-year.csv','utf8'),'lines');
  Object.assign(data.options,{focus:1,percent:true});
  const svg=draw(data,320);
  const axis=tags(svg,'line','grid')[0];
  assert.ok(axis.x2-axis.x1>160);
  assert.equal(tags(svg,'text','name').length,8);
  assert.equal(tags(svg,'text').filter(t=>t.text.includes(' %')&&t.class!=='ytick').length,1);
});
test('bar names sit closer to their own bar, without a zero line through them',()=>{
  const svg=draw(project(party,'bars'),320);
  const bars=tags(svg,'rect','bar');
  const names=tags(svg,'text','category');
  const axes=tags(svg,'line','zero');
  assert.ok(names.every((n,i)=>!i||bars[i].y-n.y<n.y-bars[i-1].y-bars[i-1].height-10));
  assert.ok(names.every(n=>axes.every(a=>+a.y1>+n.y||+a.y2<n.y-12)));
  assert.equal(tags(svg,'rect','swatch').length,0);
});
test('the annotation leader stays near its target',()=>{
  const data=project(readFileSync('examples/wind-and-solar-by-year.csv','utf8'),'lines');
  Object.assign(data.options,{anchor:15,note:'More than half from wind and sun'});
  for(const w of [600,900]){
    const leader=tags(draw(data,w),'line','leader')[0];
    assert.ok(Math.abs(leader.x1-leader.x2)<12&&Math.abs(leader.y1-leader.y2)<150);
  }
});
test('scatter labels clear the fitted line and the horizontal axis spells out its unit',async()=>{
  process.env.ZERO_LINE_SANDBOX='require';
  const browser=await launch();
  try{
    const p=await browser.newPage();
    const data=project(readFileSync('examples/carbon.csv','utf8'),'scatter');
    data.options.trend=true;
    for(const w of [320,600,900]){
      const svg=draw(data,w);
      const trend=tags(svg,'line','trend')[0];
      const y=x=>+trend.y1+(x-trend.x1)*(trend.y2-trend.y1)/(trend.x2-trend.x1);
      const names=(await boxes(p,svg)).filter(t=>t.cls==='country');
      assert.ok(names.length>=5);
      assert.ok(names.every(n=>Math.max(y(n.x),y(n.right))<n.y||Math.min(y(n.x),y(n.right))>n.bottom));
      assert.match(svg,/Wind and solar.*percent/i);
    }
  }finally{await browser.close()}
});
