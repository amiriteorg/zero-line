import {pathToFileURL} from 'node:url';
import {proof,csv,width,file,near,size,points,tags} from './tools.mjs';
await proof(6,'Reader table',async({p,b,out,check,shot,gallery})=>{
  const data=csv('all-countries');
  await p.choose('#example','All countries');
  const read=()=>p.eval(`[...document.querySelectorAll('.reader tbody tr')].map(r=>[r.cells[0].textContent,r.cells[1].textContent,r.cells[2].textContent,r.cells[3].innerHTML,r.querySelector('.meter')?.style.width,r.cells[2].style.background])`);
  check((await read()).length===15,'15 rows initially');
  await p.click('.next');
  check((await read())[0][0]===data[15][0],'next 15 rows');
  await p.click('.prev');
  await width(p,900);
  await shot('table-900');
  await gallery('table');
  await width(p,600);
  await p.type('.reader input[type=search]','den');
  check((await read()).map(r=>r[0]).join()==='Denmark','prefix den finds only Denmark');
  await p.type('.reader input[type=search]','');
  await p.click('.all');
  const rows=await read();
  check(rows.length===40&&rows.every((r,i)=>near(parseFloat(r[4]),+data[i][2],.01)&&r[1].endsWith('%'))&&new Set(rows.map(r=>r[5])).size>20,'40 bars proportional to wind and solar, percentages and carbon shading');
  const shades=await p.eval(`[...document.querySelectorAll('.reader tbody [data-col="3"]')].map(e=>{
    const rgb=getComputedStyle(e).backgroundColor.match(/\\d+/g).map(Number);
    const amount=e.textContent.replace(/ g$/,'').replace(/,/g,'');
    return [Number(amount),rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722,e.textContent];
  })`);
  check(shades.length===40&&shades.every(([value,,text],i)=>value===Number(data[i][3])&&text===data[i][3]+' g'),
    'all 40 carbon values and their gram labels match the spreadsheet');
  shades.sort((a,b)=>a[0]-b[0]);
  check(shades.length===40&&shades[0][1]>shades.at(-1)[1]&&shades.every((r,i)=>!i||r[1]<=shades[i-1][1]),'CO2 cells darken from the smallest to the largest shown number');
  check(rows.length===40&&rows.every((r,i)=>{
    const history=data[i].slice(4);
    const marks=tags(r[3],'polyline').flatMap(points);
    const empty=tags(r[3],'line');
    return marks.length+empty.length===26&&history.every((v,j)=>v===''?empty.some(m=>near(m.x1,2+116*j/25)):marks.some(([x,y])=>near(x,2+116*j/25)&&near(y,28-v*.26,.01)))&&near(marks.at(-1)[1],28-data[i].at(-1)*.26,.01);
  }),'all 26 years and 2025 endpoints, missing years marked separately');
  check(JSON.parse(await file(p,'save-project')).table.rows.length===40,'40 rows saved');
  await p.type('[data-cell="0:2"]','');
  await p.click('.all');
  await p.click('[data-sort="2"]');
  for(const order of ['ascending','descending']){
    if(order==='descending') await p.key('Enter');
    const list=await read();
    const values=list.slice(0,-1).map(r=>parseFloat(r[1]));
    check(list.at(-1)[0]==='Albania'&&values.every((v,i)=>!i||(order==='ascending'?v>=values[i-1]:v<=values[i-1]))&&
      (await p.text('.reader [role=status]')).includes(order)&&await p.eval(`document.querySelector('[data-sort="2"]').parentNode.getAttribute('aria-sort')==='${order}'`),order+' sort announced with empty cell last');
  }
  await width(p,320);
  await size(p,320,800);
  await shot('table-320');
  check(await p.eval(`(()=>{
    const box=document.querySelector('.reader .scroll'),cell=box.querySelector('tbody th');
    const left=cell.getBoundingClientRect().left;
    box.scrollLeft=140;
    return box.scrollLeft>0&&cell.getBoundingClientRect().left===left&&document.documentElement.scrollWidth===320;
  })()`),'names stay fixed while the table alone scrolls');
  await size(p,1280,800);
  await p.type('#paste-data','District,Winter,Spring,Summer\nNorth,4,0,8\nEast,2,4,6\nSouth,6,8,2\nWest,8,,0');
  await p.click('#import-data');
  await p.choose('#kind','Reader table');
  await p.choose('#heat','Spring');
  await p.choose('#sparkFrom','Winter');
  await p.choose('#sparkTo','Summer');
  const downloaded=await file(p,'html');
  // Count rendered fallback nodes, excluding the reader's script templates.
  const html=downloaded.slice(0,downloaded.indexOf('<script'));
  const shade=tags(html,'td').filter(t=>t['data-col']==='2'&&t.style?.includes('background:rgb'));
  const spark=tags(html,'polyline').map(points);
  check(shade.length===3&&new Set(shade.map(t=>t.style)).size===3&&spark.length===5&&tags(html,'circle').length===2&&
    spark[0].every(([x,y],i)=>near(x,2+i*58)&&near(y,[15,28,2][i]))&&tags(html,'line').some(t=>+t.x1===60),
    'chosen numeric column shaded and chosen trend spans the exported table, with a gap at the missing value');
  await p.choose('#sortBy','Spring');
  await p.click('#descending');
  const sorted=await file(p,'html');
  const source=JSON.parse(await file(p,'save-project'));
  await gallery('custom-table');
  const article=await b.newPage(pathToFileURL(out('ordered.html',sorted)).href);
  await article.waitFor("document.querySelector('[data-ready]')");
  const names=await article.eval("[...document.querySelectorAll('.reader tbody th')].map(e=>e.textContent)");
  check(names.join()==='South,East,North,West'&&await article.eval("document.querySelector('.reader [role=status]').textContent.includes('Spring descending')")&&
    source.table.rows[0][0]==='North','published start order is descending with the missing value last and source order unchanged');
  await article.close();
});
