import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {checker,save} from '../lib/node-io.mjs';
import {openPage,startBrowser} from '../lib/person.mjs';
import {writeSteps} from './write-story.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const base='out/film-'+engine+'/greenland';
const {check,done}=checker('Greenland and Brazil · '+engine);
const features=JSON.parse(readFileSync('maps/countries-110m.geojson')).features;

// Integrate the height of each polygon strip over longitude. With sin(latitude)
// this gives area on a sphere. On Mercator it gives area on the printed map.
// The radius cancels when we take the ratio. Neither outline crosses 180°.
function area(country,project){
  const shape=features.find(f=>f.properties.NAME===country).geometry;
  const polygons=shape.type==='Polygon'?[shape.coordinates]:shape.coordinates;
  const rad=Math.PI/180;
  let total=0;
  for(const polygon of polygons) for(const ring of polygon){
    for(let i=1;i<ring.length;i++){
      const [x,y]=ring[i-1];
      const [u,v]=ring[i];
      total+=(u-x)*rad*(project(y*rad)+project(v*rad))/2;
    }
  }
  return Math.abs(total);
}
const relative=project=>Math.round(100*area('Greenland',project)/area('Brazil',project));
const map=relative(y=>Math.asinh(Math.tan(y)));
const globe=relative(Math.sin);
const source='Natural Earth · 1:110m borders · public domain';
function step(value,title,sentence){
  return {title,sentence,kind:'Bars',highlight:'Greenland',
    data:'Place,Relative area\nGreenland,'+value+'%\nBrazil,100%',
    subtitle:'Approximate area as a share of Brazil’s area',
    description:'Greenland is shown at '+value+'% of the area of Brazil.'};
}
const steps=[
  step(map,'Greenland looks four times as big','On a Mercator map, the closer you get to a pole, the more the map stretches.'),
  step(globe,'Brazil is nearly four times as big','On a globe, Greenland covers only about a quarter of the area of Brazil.')
];
const browser=await startBrowser();
try{
  const p=await openPage(browser,{width:1280,height:800,panels:true});
  await writeSteps(p,{night:false,steps},source);
  const download=async(selector,suffix)=>save(base+suffix,(await p.download(selector)).bytes);
  const project=JSON.parse(readFileSync(await download('#save-project','.json')));
  check(project.story.steps[0].original===steps[0].data&&project.original===steps[1].data,'saved project contains both tables');
  await p.click('#story-start');
  const html=readFileSync(await download('#save-story','.html'),'utf8');
  const charts=JSON.parse(html.split('<script type="application/json">')[1].split('</script>')[0]);
  for(const [i,n] of [401,26].entries()){
    const chart=charts[i];
    check(chart.title===steps[i].title&&chart.source===source&&
      chart.table.rows[0][1]===n&&chart.table.rows[1][1]===100,'story step '+(i+1)+' · Greenland at '+n+'% of Brazil',JSON.stringify(chart.table.rows));
  }
  await p.click('#story-done');
  await p.click('#quick-export');
  await p.click('[data-run=save-film]');
  await p.choose('#film-size','1080 × 1920');
  await p.waitFor('!document.querySelector("#film-make").hidden');
  for(const [i,key] of ['Home','End'].entries()){
    await p.eval('document.querySelector("#film-frame").focus()');
    await p.key(key);
    const svg=readFileSync(await download('#film-svg','-'+i+'.svg'),'utf8');
    check(svg.includes([401,26][i]+'%')&&svg.includes('100%')&&svg.includes('Natural Earth'),'film frame '+(i+1)+' shows both percentages and source');
  }
  await p.click('#film-make');
  await p.waitFor('!document.querySelector("#film-make").disabled',240000);
  const movie=await download('#film-file','.mp4');
  const metadata=execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',movie]);
  const [video]=JSON.parse(metadata).streams;
  check(video.width===1080&&video.height===1920&&video.avg_frame_rate==='30/1'&&+video.nb_read_frames===480,
    'decoded 16 seconds at 30 fps including a one-second fade',video.nb_read_frames+' frames');
  check(!p.errors.length&&!p.outside().length,'editor stayed offline and error free');
}finally{
  await browser.close();
}
done();
