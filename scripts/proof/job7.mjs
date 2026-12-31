import {resolve} from 'node:path';
import {proof,csv,width,file,tags,near,boxes,collisions} from './tools.mjs';
function area(d){
  return d.split('M').slice(1).reduce((sum,path)=>{
    const pts=path.slice(0,-1).split('L').map(s=>s.split(',').map(Number));
    return sum+Math.abs(pts.slice(1).reduce((a,[x,y],i)=>a+pts[i][0]*y-pts[i][1]*x,0))/2;
  },0);
}
await proof(7,'Maps',async({p,out,shot,gallery,check})=>{
  const data=csv('map-of-europe');
  const regions=svg=>tags(svg,'path').filter(m=>m['data-region']);
  const colors=svg=>tags(svg,'rect','swatch').map(m=>m.fill);
  await p.choose('#example','Europe on a map');
  const svg=await file(p);
  const shapes=regions(svg);
  const shape=name=>shapes.find(m=>m['data-region']===name);
  check(data.length===40&&data.every(([name])=>shape(name)&&area(shape(name).d)>0),'all 40 names, including UK, Czech Republic and Macedonia, have borders');
  const ratio=area(shape('Sweden').d)/area(shape('Denmark').d);
  check(near(ratio/(450295/42943),1,.02),'Sweden to Denmark area ratio within 2 % of geographic ratio',ratio.toFixed(3));
  const verify=(source,limits)=>{
    const palette=colors(source);
    const paths=regions(source);
    const labels=tags(source,'text','key');
    return new Set(palette.slice(0,5)).size===5&&limits.every((n,i)=>labels[i].text.includes(String(n)))&&data.every(([name,v])=>paths.find(m=>m['data-region']===name)?.fill===palette[limits.filter(n=>+v>=n).length]);
  };
  check(verify(svg,[15,30,45,60]),'all 40 numbers match the five round colour bands and key');
  check(shape('Ukraine').fill.startsWith('url(')&&shape('Ukraine')['aria-label'].includes('no data')&&svg.includes('<pattern'),'stripes and no data label for Ukraine');
  await shot('europe');
  await width(p,320);
  await shot('europe-320');
  await gallery('europe');
  await width(p,600);
  const r=await p.rect('[data-region="Denmark"]');
  await p.point([r.left+r.width*.26,r.top+r.height*.48]);
  check((await p.text('.map-readout')).includes('Denmark, 71.0'),'pointing reports Denmark and its number',await p.text('.map-readout'));
  await p.eval(`document.querySelector('[data-region="Denmark"]').focus()`);
  await p.key('ArrowRight');
  const next=shapes[shapes.indexOf(shape('Denmark'))+1];
  check(await p.text('.map-readout')===next['aria-label'],'arrow to adjacent country announces its name and number');
  await p.choose('#method','Equal groups');
  const equal=await file(p);
  const sorted=data.map(r=>+r[1]).sort((a,b)=>a-b);
  check(verify(equal,[8,16,24,32].map(i=>sorted[i])),'groups follow every eighth value');
  await p.choose('#method','My limits');
  await p.type('#limits','5,10,20,50');
  check(verify(await file(p),[5,10,20,50]),'custom limits set all 40 fills');
  await p.type('[data-cell="9:0"]','Danmarck');
  check((await p.text('#chart-options')).includes('No match for Danmarck'),'unmatched name is listed');
  await p.click('text=Denmark');
  check(regions(await file(p)).find(m=>m['data-region']==='Danmarck')?.fill===colors(svg)[4],'nearest name fixes the match');
  await p.choose('#region','World');
  const world=await file(p);
  check(regions(world).length>160,'world borders');
  await shot('world');
  await gallery('world');
  await p.choose('#example','Europe on a map');
  await p.click('#mapNames');
  for(const w of [320,600,900]){
    await width(p,w);
    const labelled=await file(p);
    const names=tags(labelled,'text','place');
    const issues=collisions(await boxes(p,labelled),w,+tags(labelled,'svg')[0].height);
    check(names.length>=3&&names.some(t=>t.text==='France')&&names.every(t=>data.some(([name])=>name===t.text))&&!issues.length,
      w+' px, direct map names come from the table and clear each other and the key',names.length+' names');
  }
  await gallery('map-names');
  const geo=out('example.geojson',JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Austria'},geometry:{type:'Polygon',coordinates:[[[1,2],[4,2],[4,4],[1,2]]]}}]}));
  await p.setFiles('#geo',[resolve(geo)]);
  await p.waitFor("document.querySelector('#region').value==='custom'");
  const custom=regions(await file(p));
  check(custom.length===1&&custom[0]['data-region']==='Austria'&&area(custom[0].d)>1000,'a supplied GeoJSON polygon replaces the map');
});
