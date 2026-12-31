import {proof, csv, width, file, tags, points, near, boxes, collisions, scales} from './tools.mjs';
const rows=csv('wind-and-solar-by-year');
await proof(2,'Change over time',async({p,out,shot,gallery,check})=>{
  for(const w of [320,600,900]){
    await width(p,w);
    const svg=await file(p);
    out('lines.svg',svg);
    await shot('lines-'+w);
    const {x,y}=scales(svg);
    const lines=tags(svg,'polyline','series');
    const names=tags(svg,'text','name');
    const years=tags(svg,'text','xtick');
    check(lines.length===8&&years[0].text==='2000'&&near(x(25),+tags(svg,'line','grid')[0].x2)&&years.every((t,i)=>+t.text===2000+i*(years[1].text-2000)&&near(t.x,x(+t.text-2000)))&&[5,10].includes(years[1].text-2000)&&
      lines.every((l,j)=>points(l).length===26&&points(l).every(([px,py],i)=>near(px,x(i))&&near(py,y(+rows[i][j+1])))),w+' px, all 208 points on their scales, 2000–2025');
    check(names.length===8&&lines.every(l=>names.some(n=>n['data-series']===l['data-series']&&n.fill===l.stroke&&+n.x>x(25)))&&[names[0].text,...tags(svg,'text','value').slice(0,1).map(t=>t.text)].join(' ')==='Denmark 71.0 %',w+' px, matching end labels led by Denmark at 71.0 %');
    const meters=await p.eval(`[...document.querySelectorAll('#preview text')].map(e=>e.getScreenCTM().a*parseFloat(getComputedStyle(e).fontSize))`);
    check(Math.min(...meters)>=11.999&&meters[0]>=20&&meters[1]>=14&&await p.eval("document.querySelector('#preview svg').getBoundingClientRect().width")==w,'true size, at least 12 px type, 20 px title and 14 px subtitle');
    const issues=collisions(await boxes(p,svg),w,+tags(svg,'svg')[0].height);
    check(!issues.length,w+' px, no clipped or overlapping text',issues.map(t=>t.label).join(', '));
  }
  await gallery('lines');
  await p.choose('#focus','All lines');
  check(new Set(tags(await file(p),'polyline','series').map(l=>l.stroke)).size===8,'all eight colours available');
  await p.choose('#focus','Denmark');
  const strokes=tags(await file(p),'polyline','series').map(l=>l.stroke);
  check(strokes[0]!==strokes[1]&&strokes.slice(1).every(s=>/^#(..)\1\1$/.test(s)),'only Denmark remains in colour');
  await p.choose('#focus','All lines');
  await p.type('[data-cell="10:1"]','');
  const denmark=async()=>tags(await file(p),'polyline','series').filter(l=>l['data-series']==='1');
  check((await denmark()).map(l=>points(l).length).join()==='10,15','a missing year splits the line at 2010');
  await p.click('#join');
  check((await denmark()).map(l=>points(l).length).join()==='25','joining keeps the gap out of the data');
  await p.choose('#example','Wind and solar over time');
  await p.choose('#kind','Area');
  check(tags(await file(p),'polygon').length===8,'eight areas');
  await gallery('area');
  await p.choose('#kind','Small multiples');
  const small=await file(p);
  const ticks=tags(small,'text','ytick');
  check(tags(small,'polyline').length===8&&ticks.length===16&&ticks.every((v,i)=>v.text===ticks[i%2].text),'eight panels share a scale');
  await shot('small-multiples');
  await gallery('small');
});
