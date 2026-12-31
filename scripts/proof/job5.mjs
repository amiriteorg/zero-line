import {proof, csv, width, file, tags, near, boxes, collisions, scales} from './tools.mjs';
await proof(5,'Notes and guides',async({p,shot,gallery,check})=>{
  const note='More than half from wind and sun';
  await p.click('#annotations summary');
  await p.choose('#anchor','2015');
  await p.type('#note',note);
  await p.type('#reference','50');
  await p.click('#shade');
  await p.choose('#from','2020');
  await p.choose('#to','2022');
  const denmark=+csv('wind-and-solar-by-year')[15][1];
  for(const w of [900,600,320]){
    await width(p,w);
    const svg=await file(p);
    const {x,y}=scales(svg);
    const band=tags(svg,'rect','band')[0];
    const ref=tags(svg,'line','reference')[0];
    const labels=await boxes(p,svg);
    check(near(band.x,x(20))&&near(+band.x+ +band.width,x(22))&&near(ref.y1,y(50))&&near(ref.y2,y(50)),w+' px, stretch spans 2020–2022, comparison at 50 %');
    if(w>320){
      const leader=tags(svg,'line','leader')[0];
      check(near(leader.x2,x(15),2)&&near(leader.y2,y(denmark),2)&&labels.find(b=>b.label===note).bottom<y(80)&&!collisions(labels,w,+tags(svg,'svg')[0].height).length,w+' px, note above plot, leader within two pixels and no overlaps');
    }else{
      const marker=tags(svg,'text','note')[0];
      check(marker.text==='1'&&near(marker.x,x(15))&&near(marker.y-4,y(denmark))&&labels.find(b=>b.label.includes(note)).y>y(0),'320 px, number at the data point and words below');
    }
    await shot('notes-'+w);
  }
  await gallery('notes');
  await width(p,600);
  await p.type('[data-cell="15:1"]','99');
  const changed=await file(p);
  const {x,y}=scales(changed);
  const band=tags(changed,'rect','band')[0];
  check(near(tags(changed,'line','leader')[0].y2,y(99))&&near(band.x,x(20))&&near(band.y,y(100))&&near(+band.y+ +band.height,y(0))&&near(tags(changed,'line','reference')[0].y1,y(50)),'all guides track the rescaled data');
  await p.click('#undo');
  const get=async id=>{
    const svg=await file(p);
    if(id==='band') return tags(svg,'rect',id)[0].x;
    if(id==='reference') return tags(svg,'line',id)[0].y1;
    return tags(svg,'line','leader')[0].x2;
  };
  for(const id of ['note','band','reference']){
    const before=await get(id);
    const selector='[data-move="'+id+'"]';
    for(const mode of ['drag','keyboard']){
      const r=await p.rect(selector);
      const at=[r.left+r.width*.5,r.top+r.height*(id==='band'?.15:.5)];
      if(mode==='drag') await p.drag(at,[at[0]+22,at[1]-22]);
      else{
        await p.point(at);
        await p.key('ArrowRight');
      }
      check(await get(id)!==before,id+' moves by '+mode);
      await p.click('#undo');
      check(await get(id)===before,id+' undo after '+mode);
    }
  }
  await p.click('#add-note');
  await p.choose('#anchor-2','2016');
  await p.choose('#noteSeries-2','Germany');
  await p.type('#note-2','Second event');
  await p.click('#add-note');
  await p.choose('#anchor-3','2016');
  await p.type('#note-3','Same year');
  for(const w of [320,600,900]){
    await width(p,w);
    const svg=await file(p);
    const labels=await boxes(p,svg);
    const grid=tags(svg,'line','grid');
    const top=+grid.at(-1).y1,bottom=+grid[0].y1;
    const words=labels.filter(t=>t.cls==='annotation');
    const ids=labels.filter(t=>t.cls==='note');
    const captions=words.map(t=>t.label).join(' ');
    const {x,y}=scales(svg);
    const leaders=tags(svg,'line','leader');
    const data=csv('wind-and-solar-by-year');
    const expected=[[15,1],[16,2],[16,1]];
    check(captions.includes(note+' (2015, Denmark)')&&captions.includes('Second event (2016, Germany)')&&captions.includes('Same year (2016, Denmark)'),w+' px, each caption gives its own year and country',captions);
    check(leaders.length===3&&expected.every(([j,k],i)=>near(leaders[i].x2,x(j))&&near(leaders[i].y2,y(+data[j][k]))),w+' px, all three leaders reach the named series, including two at the same year');
    check(ids.length===3&&ids.every(t=>t.bottom<top)&&ids.map(t=>t.label).sort().join()==='1,2,3'&&
      words.some(t=>t.label.includes('Second event'))&&words.some(t=>t.label.includes('Same year'))&&
      words.every(t=>w===320?t.y>bottom:t.bottom<top)&&!collisions(labels,w,+tags(svg,'svg')[0].height).length,
      w+' px, three distinct notes clear the data and each other, even at a shared date');
  }
  await gallery('several');
});
