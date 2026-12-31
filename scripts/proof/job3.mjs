import {proof,csv,width,file,tags,near,boxes,collisions} from './tools.mjs';
await proof(3,'Bars and columns',async({p,shot,gallery,check})=>{
  const years=csv('ten-years').sort((a,b)=>b[2]-a[2]);
  const bars=svg=>tags(svg,'rect','bar');
  await p.choose('#example','A decade of change');
  const svg=await file(p);
  const marks=bars(svg);
  const labels=tags(svg,'text','category');
  const amounts=tags(svg,'text','amount');
  const zero=tags(svg,'line','zero')[0];
  const scale=+marks[0].width/71;
  check(marks.length===27&&labels[0].text==='Denmark'&&labels.at(-1).text==='Slovakia'&&amounts[0].text==='71.0 %'&&amounts.at(-1).text==='2.5 %','27 bars from Denmark 71.0 to Slovakia 2.5');
  check(scale>0&&years.every(([name,,v],i)=>labels[i].text===name&&parseFloat(amounts[i].text)===+v&&near(marks[i].x,zero.x1)&&near(marks[i].width,scale*v)),'all lengths within half a pixel of the 2025 scale from zero');
  await shot('bars');
  await width(p,320);
  await shot('bars-320');
  const narrow=await file(p);
  check(tags(narrow,'text','category').every((t,i)=>+t.y<+bars(narrow)[i].y)&&!collisions(await boxes(p,narrow),320,+tags(narrow,'svg')[0].height).length,'names above bars at 320 without clipping');
  await gallery('bars');
  await p.choose('#kind','Paired bars');
  const pairs=bars(await file(p));
  const factor=pairs[0].width/9.4;
  check(pairs.length===54&&csv('ten-years').every((r,i)=>[0,1].every(j=>near(pairs[i*2+j].width,r[j+1]*factor)&&near(pairs[i*2+j].x,pairs[0].x))),'54 bars in pairs for both years');
  await gallery('pairs');
  await p.choose('#example','Europe’s electricity mix');
  const mixed=await file(p);
  const stacks=bars(mixed);
  const total=+tags(mixed,'text').find(t=>t.text==='100 %').x-stacks[0].x;
  let pos=0;
  check(tags(mixed,'text','key').length===9&&csv('mix-2025').length===8&&csv('mix-2025').every(row=>{
    const values=row.slice(1).filter(Boolean).map(Number);
    const sum=values.reduce((a,b)=>a+b);
    let at=+stacks[0].x;
    return values.every(v=>{
      const mark=stacks[pos++];
      const ok=near(at,mark.x)&&near(mark.width,total*v/sum);
      at+=+mark.width;
      return ok;
    })&&near(at-stacks[0].x,total);
  })&&pos===stacks.length,'eight 100 % stacks of nine sources, excluding missing cells');
  check(tags(mixed,'text','part').length>10&&tags(mixed,'rect','swatch').length<9&&stacks.every(r=>r.stroke),'numbers inside wide parts, direct labels and separators');
  const luminance=hex=>.05+hex.slice(1).match(/../g).reduce((sum,c,i)=>{
    const v=parseInt(c,16)/255;
    return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  },0);
  const ratios=tags(mixed,'text','part').map(t=>{
    const bar=stacks.find(r=>+r.x<=+t.x&&+r.x+ +r.width>=+t.x&&+r.y<=+t.y&&+r.y+ +r.height>=+t.y);
    if(!bar) return 0;
    const ratio=luminance(t.fill)/luminance(bar.fill);
    return Math.max(ratio,1/ratio);
  });
  check(ratios.length>10&&Math.min(...ratios)>=4.5,'every number contrasts with its own stack by at least 4.5',Math.min(...ratios).toFixed(2));
  check((await p.text('#chart-options')).includes('rounding'),'rounding explained');
  await shot('stacked');
  await gallery('stacked');
  await p.choose('#example','Denmark by source');
  const columns=bars(await file(p));
  const ratio=columns[0].height/4.24;
  check(columns.length===26*8&&new Set(columns.map(m=>m.x)).size===26&&csv('denmark-by-source').every((r,i)=>r.slice(1).every((v,j)=>near(columns[i*8+j].height,v*ratio))),'26 stacked columns of eight sources');
  await shot('columns');
  await gallery('columns');
  await p.choose('#kind','Columns');
  await gallery('vertical');
  await p.type('#paste-data','Country,Amount\nLong country name,-15\nB,30');
  await p.click('#import-data');
  await p.choose('#kind','Bars');
  const negative=await file(p);
  const [a,b]=bars(negative);
  check(+b.x<+a.x&&near(+b.x+ +b.width,a.x)&&near(+a.width,2*b.width)&&!collisions(await boxes(p,negative),900,+tags(negative,'svg')[0].height).length,'negative values extend left of zero with space for labels');
  await p.type('#paste-data','Region,2023,2024,2025\nEast,24,12,30\nWest,-10,5,20\nSouth,15,,25');
  await p.click('#import-data');
  await p.choose('#kind','Grouped columns');
  for(const w of [320,600,900]){
    await width(p,w);
    const svg=await file(p);
    const grid=tags(svg,'line','grid');
    const ticks=tags(svg,'text','ytick');
    const zero=+grid[ticks.findIndex(t=>t.text==='0')].y1;
    const px=(zero-grid.at(-1).y1)/+ticks.at(-1).text;
    const marks=bars(svg);
    const expected=[24,12,30,-10,5,20,15,25];
    check(px>0&&marks.length===8&&marks.every((r,i)=>near(r.height,Math.abs(expected[i])*px)&&
      near(+r.y+Math.max(0,expected[i])*px,zero)&&(!i||+r.x>+marks[i-1].x+ +marks[i-1].width)),
      w+' px, grouped columns start at zero on one scale, with a missing observation and a negative');
    check(tags(svg,'text','key').map(t=>t.text).join()==='2023,2024,2025'&&
      tags(svg,'text','category').map(t=>t.text).join()==='East,West,South'&&
      !collisions(await boxes(p,svg),w,+tags(svg,'svg')[0].height).length&&
      marks[7].x-marks[6].x>1.9*(marks[1].x-marks[0].x),
      w+' px, headings, legends and an empty slot for the missing value');
  }
  await gallery('grouped-columns');
});
