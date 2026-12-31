import {proof,csv,width,file,tags,near,boxes,collisions} from './tools.mjs';
function scale(svg,axis){
  const ticks=tags(svg,'text',axis+'tick');
  const [a,b]=[ticks[0],ticks.at(-1)];
  const [min,max]=[a,b].map(t=>Number(t.text.replaceAll(',','')));
  return v=>+a[axis]+(v-min)*(b[axis]-a[axis])/(max-min)-(axis==='y'?4:0);
}
await proof(4,'Changes and correlation',async({p,shot,gallery,check})=>{
  await p.choose('#example','A decade of change');
  await p.choose('#kind','Arrows');
  const svg=await file(p);
  const arr=tags(svg,'line','change');
  const labels=tags(svg,'text','category');
  const years=csv('ten-years').sort((a,b)=>b[2]-b[1]-(a[2]-a[1]));
  const x=scale(svg,'x');
  check(arr.length===27&&labels[0].text==='Luxembourg'&&near(arr[0].x1,x(15.2))&&near(arr[0].x2,x(64.5))&&svg.includes('2015 → 2025'),'27 arrows led by Luxembourg from 15.2 to 64.5');
  check(tags(svg,'polygon').length===27&&years.every(([name,a,b],i)=>labels[i].text===name&&near(arr[i].x1,x(a))&&near(arr[i].x2,x(b))),'each endpoint follows the scale in change order');
  await shot('arrows');
  await gallery('arrows');
  await p.choose('#kind','Connected dots');
  const dots=await file(p);
  check(tags(dots,'circle').length===54&&tags(dots,'line','change').length===27,'27 connected pairs of dots');
  await gallery('dots');
  await p.choose('#example','Electricity and carbon');
  await p.click('#trend');
  const data=csv('carbon').sort((a,b)=>b[3]-a[3]);
  for(const w of [320,600,900]){
    await width(p,w);
    const scatter=await file(p);
    const circles=tags(scatter,'circle','bubble');
    const sx=scale(scatter,'x'),sy=scale(scatter,'y');
    check(circles.length===40&&data.every(([,a,b,z],i)=>near(circles[i].cx,sx(a))&&near(circles[i].cy,sy(b))&&near((circles[i].r/circles[0].r)**2*data[0][3]/z,1,.01)),w+' px, all 40 countries positioned and sized by area');
    const radius=name=>circles[data.findIndex(r=>r[0]===name)].r;
    check(near((radius('Germany')/radius('Denmark'))**2/(497/33.2),1,.01),'Germany to Denmark area ratio within 1 %');
    const names=(await boxes(p,scatter)).filter(b=>b.cls==='country');
    check(names.length>=5&&names[0].label==='Russia'&&!collisions(names,w,600).length&&names.every(b=>circles.every(c=>c.cx- +c.r>b.right||+c.cx+ +c.r<b.x||c.cy- +c.r>b.bottom||+c.cy+ +c.r<b.y)),w+' px, largest first, no name covers a circle or name',names.length+' labels');
    const sum=f=>data.reduce((s,[,a,b])=>s+f(+a,+b),0);
    const slope=(40*sum((x,y)=>x*y)-sum(x=>x)*sum((x,y)=>y))/(40*sum(x=>x*x)-sum(x=>x)**2);
    const t=tags(scatter,'line','trend')[0];
    check(near((t.y2-t.y1)/(t.x2-t.x1)*(sx(1)-sx(0))/(sy(1)-sy(0)),slope,.001),'least squares slope matches independently fitted line');
    await shot(w===320?'scatter-320':'scatter');
  }
  await gallery('scatter');

  // Measure both directions in the responsive editor, including the
  // actual glyph boxes of the numbers relative to their starting dots.
  await p.click('#start-again');
  await p.click('#quick-export');
  await p.choose('#print-size','Fit the screen');
  await p.key('Escape');
  await p.type('#paste-data','Party,2021,2025\nEast,10.2,32.8\nWest,36.5,12.4');
  await p.click('#import-data');
  const responsive=await file(p);
  const glyphs=await boxes(p,responsive);
  const pairs=tags(responsive,'path','arrows');
  const starts=tags(responsive,'circle').filter(t=>+t.r===3.8);
  for(const [a,b] of [[10.2,32.8],[36.5,12.4]]){
    const words=glyphs.find(t=>t.cls==='start-value'&&+t.label===a);
    const y=words&&(words.y+words.bottom)/2;
    const points=pairs.map(t=>t.d.match(/-?[\d.]+/g).map(Number)).find(q=>near(q[1],y,4));
    const gap=points&&(a<b?points[0]-words.right:words.x-points[0]);
    check(points&&starts.some(t=>near(t.cx,points[0])&&near(t.cy,points[1]))&&
      Math.sign(points[2]-points[0])===Math.sign(b-a)&&gap>4&&gap<14,
      'starting value '+a+' sits outside the dot, away from '+b,'gap '+gap+' px');
  }
  await p.type('#paste-data','Place;2021;2025\nPortland, Oregon;600;630\nPortland, Maine;68;69\nRed (Smith);20;22');
  await p.click('#import-data');
  const named=await file(p);
  const amounts=tags(named,'text','value');
  const arrows=tags(named,'path','arrows').length;
  const labelsByRow=['630','69','22'].every((value,i)=>
    amounts.some(t=>t['data-record']===JSON.stringify([i])&&t.text===value));
  check(arrows===3&&amounts.length===3&&labelsByRow&&
    ['Portland, Oregon','Portland, Maine','Red (Smith)'].every(name=>named.includes(name)),
    'places and leaders stay in the names, with plain numbers on three arrows',
    arrows+' arrows, '+amounts.map(t=>t.text).join(', '));
});
