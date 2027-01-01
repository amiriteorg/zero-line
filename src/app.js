import {readGPX} from './atlas/gpx.js';
import {moreProject,expand} from './gallery/more.js';
import {galleryProject} from './gallery/project.js';
import {filmEditor} from './film/editor.js';
import {storyEditor} from './story/editor.js';
import {studio} from './studio.js';
import {moving as live,kinds} from './motion/data.js';
import {player} from './motion/player.js';
import {prepare} from './motion/frame.js';
import {vector} from './motion/svg.js';
import {themes} from './themes.js';
import {previewFit} from './fit.js';
import {notation} from './language.js';
import {across,suggestion,scalePolicy} from './suggest.js';
import { parseTable, transpose, escapeHTML as esc } from "./data.js";
import {dragNotes} from './notes.js';
import {searchable,readerTable,listenTable} from './table.js';
import {listenMap,match} from './map.js';
import {borders} from './geography.js';
import {publication} from './publish.js';
import {inspectLines} from './inspect.js';
import {audit} from './audit.js';
import {png,pdf} from './pictures.js';
import {readProject} from './project.js';
import {recover,keep} from './recovery.js';
import {grid} from './grid.js';
import {restoreExcluded} from './removal.js';
import {controls} from './controls.js';
import {draw} from './draw.js';
const $ = (s) => document.querySelector(s);
const examples = EXAMPLES;
for(const group of document.querySelectorAll('#settings-panel > details')){
  const key='zero-line/group/'+group.id;
  try{
    const open=localStorage.getItem(key);
    if(open!==null) group.open=open==='true';
    group.ontoggle=()=>{
      try{ localStorage.setItem(key,String(group.open)); }
      catch{ /* Groups still work in private sessions. */ }
    };
  }catch{ /* Keep the default layout when storage is disabled. */ }
}
const main=$('main');
const fit=previewFit($('#preview'),$('#fit'));
$('#menu').onclick=()=>{
  const visible=$('#actions').classList.toggle('visible');
  $('#menu').setAttribute('aria-expanded',String(visible));
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('#actions').classList.contains('visible')){
    $('#menu').click();
    $('#menu').focus();
  }
});
const titles = { "wind-and-solar-by-year.csv": "Wind and solar over time", "ten-years.csv": "A decade of change", "mix-2025.csv": "Europe’s electricity mix", "denmark-by-source.csv": "Denmark by source", "carbon.csv": "Electricity and carbon", "all-countries.csv": "All countries", "map-of-europe.csv": "Europe on a map", "from-a-danish-spreadsheet.csv": "A Danish spreadsheet" };
const future=[];
let full=true;
let project, history = [], width = innerWidth<600?320:600;
function snapshot(){
  return {...project,view:full?{width,dark,studio:true}:{width,dark}};
}
let browsing=false;
function remember() {
  browsing=false;
  future.length=0;
  $("#undo").disabled=false;
  history.push(JSON.stringify(project));
  if (history.length > 100) history.shift();
}
function message(text) {
  $("#message").textContent = text;
  $("#message").hidden = false;
}
function newProject(text, name = "Your data",reset=false) {
  const table = parseTable(text);
  const chosen=project?.options.manual?project.options.kind:null;
  if (project) remember();
  const retain=!reset&&project?.story?{story:project.story,sentence:project.sentence}:{};
  project = { ...retain,format: "zero-line", version: 1, original: text, corrections: [], table, title: name, subtitle: "", source: "", options: {kind:"lines",percent:table.columns.some(c=>c.type==="percent")} };
  if(full) Object.assign(project.options,{live:true,night:dark});
  if(name==='Your data'){
    const title=table.excluded.find(e=>e.kind==='title')?.cells.find(Boolean);
    const source=table.excluded.find(e=>e.kind==='note'&&e.cells.some(c=>/^(source|kilde|quelle|fuente)\s*:/i.test(c)))?.cells.find(Boolean);
    if(title) project.title=title;
    if(source) project.source=source.replace(/^[^:]+:\s*/,'');
    if(title||source) project.captions={title:!!title,source:!!source};
    const [kind,why]=suggestion(table);
    project.options.kind=kind;
    const kept=keepChoice(chosen,kind);
    message(kept?'Kept your choice of chart.':why);
  }
  return project;
}
function keepChoice(kind,recommended){
  if(!kind) return false;
  if(recommended==='small') return false;
  if(recommended==='lines'&&scalePolicy(project.table).apart) return false;
  if(['scatter','table'].includes(recommended)&&!['scatter','table'].includes(kind)) return false;
  if(recommended==='lines'&&project.table.rows.length>60&&['bars','vertical','columns'].includes(kind)) return false;
  const options={...project.options,kind};
  const plan=prepare({...project,options,features:borders(options,project.table)});
  if(!plan||plan.map&&!plan.map.shapes.some(s=>s.index>=0)) return false;
  Object.assign(project.options,{kind,manual:true});
  return true;
}
function refused(reason){
  desk.close();
  $('#import-report').replaceChildren();
  $('#restore-excluded').hidden=true;
  desk.warn(reason);
  message(reason+' The previous chart is still here.');
}
function importData(text) {
  try {
    const normal=s=>s.trim().replaceAll('\r\n','\n');
    const sample=Object.keys(examples).find(name=>normal(examples[name])===normal(text));
    if(sample){
      const chosen=project?.options.manual&&project.options.kind;
      example(sample,text,chosen);
    }
    else{
      newProject(text);
      $('#example').selectedIndex=-1;
      render();
    }
    if(sample) message('Loaded the example with its units and source.');
    if(!$('#data-panel').classList.contains('open')) desk.suggest(project);
  } catch (e) {
    refused(e.message);
  }
}
function save(name, bytes, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2e3);
}
let dark=!matchMedia('(prefers-color-scheme: light)').matches;
function theme(){
  document.documentElement.classList.toggle('dark',dark);
}
theme();
let active;
function setSize(value){
  full=!value;
  if(value) width=value;
  $('#print-size').value=String(value);
  main.classList.toggle('sized',!full);
  document.querySelectorAll('[data-width]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.width===value)));
  $('#preview').toggleAttribute('data-full',full);
  $('#preview').style.width=full?'100%':width+'px';
  fit();
}
const desk=studio({
  update,importData,
  removeCaptions(){
    remember();
    if(project.captions.title) project.title='Your data';
    if(project.captions.source) project.source='';
    delete project.captions;
    render();
  },
  scene:()=>active?.current,
  plan:()=>active?.plan,
  project:()=>project,
  addNote(entry){
    remember();
    const o=project.options;
    if(!o.note) Object.assign(o,entry);
    else (o.notes??=[]).push(entry);
    renderChart();
  }
});
filmEditor({project:()=>project,save,desk});
const story=storyEditor({
  desk,save,
  project:()=>project,
  plan:()=>active?.plan??prepare({...project,features:borders(project.options,project.table)}),
  commit(change){
    remember();
    const next=change(project);
    if(next.table!==project.table||next.moment!==project.moment){
      active?.destroy();
      active=null;
    }
    project=next;
    render();
  }
});
function picture(transparent=false){
  if(active) return vector(active.still(),MOTION_FONTS,transparent);
  return draw(project,width,dark,{features:borders(project.options,project.table),transparent});
}
function renderPreview(){
  audit(project,update);
  const previous=active?.current;
  active?.destroy();
  active=null;
  const moving=live(project.options);
  const plan=moving&&prepare({...project,features:borders(project.options,project.table)});
  $('#scatter-gaps')?.remove();
  if(plan&&plan.data.kind==='scatter'&&plan.data.years.length>1){
    const note=document.createElement('span');
    note.id='scatter-gaps';
    note.textContent=' Dots disappear in missing years. Trails stop at the gap.';
    $('#import-report').append(note);
  }
  const map=project.options.kind==='map';
  const empty=moving&&!plan||map&&(moving?!plan?.map?.shapes.some(s=>s.index>=0):!match(borders(project.options,project.table),project.table.rows,project.options).values.size);
  for(const id of ['svg','png','pdf','html']) $('#'+id).disabled=empty;
  $('#embed').hidden=empty;
  const table=!moving&&project.options.kind==='table';
  $('#svg').hidden=table;
  $('#pictures').hidden=table;
  $('#resolution').value=project.options.resolution||1;
  $('#transparent').checked=!!project.options.transparent;
  $('#pdf').hidden=false;
  if(plan) active=player($('#preview'),plan,project.options.night!==false,previous);
  else if(moving) $('#preview').textContent=kinds[project.options.kind]||'Choose a type that fits this table.';
  else $('#preview').innerHTML=table?readerTable(project,dark):picture();
  if(empty&&map) $('#preview').textContent='No names matched. Choose the correct names under Map before exporting.';
  else if(map&&!moving) listenMap($('#preview'),project);
  if(!moving&&['lines','area'].includes(project.options.kind)) inspectLines($('#preview'),project);
  if($('#embed').open) snippet();
  if(table) listenTable($('#preview'));
  if(plan&&plan.data.kind==='table') searchable($('#preview'),project,dark);
  $('#redo').disabled=!future.length;
  desk.refresh(project,empty);
  story.refresh();
  if(!browsing) keep(snapshot());
}
function update(key,value){
  remember();
  const o=project.options;
  if(['target','groupBelow'].includes(key)&&!Number.isFinite(value)) delete o[key];
  else o[key]=value;
  if(key==='radiusKm') o.radiusKm=Math.max(0,Math.min(10000,value));
  if(key==='language') o.numbers=notation(value);
  if(key==='kind') o.manual=true;
  if(key==='focus') delete o.highlight;
  if(key==='highlight') delete o.focus;
  if(key==='night'){
    dark=value;
    theme();
  }
  if(key==='measureType'){
    delete o.lower;
    delete o.upper;
    delete o.focus;
    delete o.noteSeries;
    delete o.note;
    delete o.notes;
    delete o.reference;
  }
  if(key==="geo") o.region="custom";
  if(key==='band'){
    o.shade=true;
    [o.from,o.to]=value;
  }
  if(o.shade){
    o.from??=0;
    o.to??=project.table.rows.length-1;
    o.band=[Math.min(o.from,o.to),Math.max(o.from,o.to)];
  }else delete o.band;
  renderChart();
}
dragNotes($('#preview'),()=>project,update);
function renderChart(){
  if(full){
    project.options.live=true;
    dark=project.options.night??dark;
    theme();
  }else delete project.options.live;
  $('#kind').value=project.options.kind||'lines';
  controls(project,update);
  themes(project,update);
  renderPreview();
}
$('#kind').onchange=e=>update('kind',e.target.value);
$('#svg').onclick=()=>save('chart.svg',picture(),'image/svg+xml');
function publish(){
  return publication(project,borders(project.options,project.table));
}
function snippet(){
  $('#snippet').value=$('#embed').hidden?'':publish().embed;
}
$('#resolution').onchange=e=>update('resolution',+e.target.value);
$('#transparent').onchange=e=>update('transparent',e.target.checked);
$('#png').onclick=async()=>{
  try{
    const clear=$('#transparent').checked;
    const image=await png(picture(clear),+$('#resolution').value,clear,dark,active?.current.c.page);
    save('chart.png',image,'image/png');
  }catch(error){
    message('Could not save this image. '+error.message);
  }
};
$('#pdf').onclick=()=>{
  try{
    save('chart.pdf',pdf(picture()),'application/pdf');
  }catch(error){
    desk.warn('Could not save this PDF. '+error.message);
    message('Could not save this PDF. '+error.message);
  }
};
$('#html').onclick=()=>{
  if(project.story) return story.download();
  save('chart.html',publish().html,'text/html');
  desk.warn('Download started.');
};
$('#embed').ontoggle=()=>{
  if($('#embed').open) snippet();
};
$('#snippet').onfocus=e=>e.target.select();
function render() {
  $('#paste-start').textContent=project.example?'Paste a table.':'Replace data';
  $('#example').value=project.example||'';
  grid(project,remember,render);
  $('#as-lines').hidden=!across(project.table)||scalePolicy(project.table).units;
  renderChart();
  $("#chart-title").value = project.title;
  $("#chart-subtitle").value = project.subtitle;
  $("#footnote").value = project.footnote||"";
  $("#source").value = project.source;
  $("#undo").disabled = !history.length;
}
$("#example").innerHTML = Object.keys(examples).map((k) => '<option value="' + k + '">' + esc(titles[k] || k) + "</option>").join("");
function example(name,text=examples[name],chosen,{reset=false}={}) {
  newProject(text,titles[name],reset);
  project.source = "Ember, CC BY 4.0";
  project.subtitle = name === "wind-and-solar-by-year.csv" ? "Share of electricity from wind and solar, 2000–2025" : "";
  if(name==='wind-and-solar-by-year.csv'){
    project.options.focus=1;
    project.title='Denmark leads Europe in wind and solar';
  }
  project.options.percent=name==='wind-and-solar-by-year.csv'||project.options.percent;
  if(name==='ten-years.csv') Object.assign(project.options,{kind:'bars',percent:true});
  if(name==='mix-2025.csv') Object.assign(project.options,{kind:'stacked',percent:true});
  if(name==='denmark-by-source.csv') project.options.kind='columns';
  if(name==='ten-years.csv') project.title='Wind and solar as a share of electricity';
  if(name==='mix-2025.csv') project.subtitle='Share of generation by source, 2025';
  if(name==='denmark-by-source.csv') project.subtitle='Electricity generated, TWh';
  if(name==='carbon.csv'){
    project.options.kind='scatter';
    project.subtitle='Each circle shows electricity generated in TWh, 2025';
  }
  if(name==='all-countries.csv'){
    project.title='Wind, sun and carbon in 40 countries';
    project.subtitle='Electricity in 2025 and how the share of wind and solar has changed';
    project.options.kind='table';
  }
  if(name==='map-of-europe.csv'){
    project.title='Wind and solar in Europe';
    project.subtitle='Share of electricity generated in 2025, %';
    Object.assign(project.options,{kind:'map',percent:true});
  }
  const recommended=suggestion(project.table)[0];
  if(recommended==='small') project.options.kind='small';
  keepChoice(chosen,recommended);
  project.example = name;
  $("#example").value = name;
  $("#paste-data").value = "";
  render();
}
$("#example").onchange = (e) => example(e.target.value);
$("#import-data").onclick = () => importData($("#paste-data").value);
async function readFile(file) {
  if (!file) return;
  if (file.size > 5e6) {
    refused("Choose a text table smaller than 5 MB.");
    return;
  }
  if(/\.gpx$/i.test(file.name)){
    try{
      newProject(readGPX(await file.text()),file.name);
      project.options.kind='locator';
      project.subtitle='Time is seconds from the first point, or point order if times were missing.';
      render();
    }catch(error){refused(error.message)}
    return;
  }
  importData(await file.text());
}
$("#data-file").onchange = (e) => readFile(e.target.files[0]);
document.addEventListener("dragover", (e) => {
  e.preventDefault();
});
document.addEventListener("drop", (e) => {
  e.preventDefault();
  readFile(e.dataTransfer.files[0]);
});
$("#restore-excluded").onclick = () => {
  remember();
  restoreExcluded(project);
  render();
};
$('#headings').onclick=()=>{
  const headings=project.table.hasHeadings===false;
  const next=parseTable(project.original,{headings});
  remember();
  project.table=next;
  project.options.percent=next.columns.some(c=>c.type==='percent');
  if(!project.options.manual) project.options.kind=suggestion(next)[0];
  message(headings?'The first row contains headings.':'The first row is part of the data.');
  render();
};
$('#as-lines').onclick=()=>swap(true);
$('#transpose').onclick=()=>swap(false);
function swap(asLines){
  if(asLines){
    message('Years now run down the table.');
  }
  remember();
  project.table = transpose(project.table);
  if(asLines) project.options.kind="lines";
  const dependent=['formats','headers','formatField','groupBelow','whiskerLow','whiskerHigh','barGuide','barOrder','mapLabels','hiddenSeries','focus','stackFocus','metric','lower','upper','sortBy','heat','sparkFrom','sparkTo','colors','matches','anchor','note','notes','noteSeries','from','to','band','shade'];
  const hadNote=project.options.note||project.options.band;
  for(const key of dependent) delete project.options[key];
  if(hadNote) message('Rows and columns swapped. Notes and marked dates were removed. Undo restores them.');
  project.corrections.push({ operation: "transpose" });
  render();
};
$("#undo").onclick = () => {
  if (history.length) {
    future.push(JSON.stringify(project));
    project = JSON.parse(history.pop());
    render();
  }
};
$('#redo').onclick=()=>{
  if(!future.length) return;
  history.push(JSON.stringify(project));
  project=JSON.parse(future.pop());
  render();
};
$('#start-again').onclick=()=>{
  example('wind-and-solar-by-year.csv',undefined,undefined,{reset:true});
  message('Started again. Undo restores the previous chart.');
};
$("#save-project").onclick = () => save("zero-line.json", JSON.stringify(snapshot(), null, 2), "application/json");
$("#open-project").onclick = () => $("#project-file").click();
$("#project-file").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 1e7) throw new Error("That project is too large.");
    const p=readProject(await file.text());
    if(p.options.kind!=='table'&&!live(p.options)) draw(p,width,dark,{features:borders(p.options)});
    remember();
    openProject(p);
    message("Project opened.");
  } catch (e2) {
    message("Could not open this project. " + e2.message);
  }
};
for (const [id, key] of [["chart-title", "title"], ["chart-subtitle", "subtitle"], ["source", "source"], ["footnote","footnote"]]) $("#" + id).onchange = (e) => {
  remember();
  project[key] = e.target.value;
  renderPreview();
};
function resizePlot(n){
  setSize(n);
  renderChart();
}
$('#print-size').onchange=e=>resizePlot(+e.target.value);
document.querySelectorAll('[data-width]').forEach(btn=>btn.onclick=()=>resizePlot(+btn.dataset.width));
function openProject(p,restoring=false){
  desk.close();
  if([320,600,900].includes(p.view?.width)){
    width=restoring&&innerWidth<600?320:p.view.width;
    dark=!!p.view.dark;
    theme();
  }
  setSize(p.view?.studio||p.options.live||!p.view?0:width);
  project=p;
  render();
}
document.body.classList.add('studio');
const saved=recover();
const [,slug,step,mode,focus]=location.hash.match(/^#example=([a-z]+),([01]),(night|paper)(?:&focus=(\d+))?$/)||[];
const entry=GALLERY.find(item=>item.id===slug);
const exhibit=location.hash.match(/^#more=([a-z0-9]+),(paper|night),([a-zA-Z0-9+/=]+)$/);
if(exhibit){
  const [,key,mode,encoded]=exhibit;
  window.history.replaceState(null,'',location.pathname+location.search);
  expand(encoded,key==='storms').then(text=>{
    const incoming=moreProject(key,text,mode==='night');
    if(saved) history.push(JSON.stringify(saved));
    browsing=true;
    dark=incoming.options.night;
    theme();
    openProject(incoming);
    $('#storage-status').textContent='Gallery example. Your first edit saves it in this browser.';
  }).catch(error=>{
    if(saved) openProject(saved,true);
    else example('wind-and-solar-by-year.csv');
    message(error.message);
  }).finally(()=>document.body.classList.add('ready'));
}else if(entry?.steps[step]){
  if(saved){
    history.push(JSON.stringify(saved));
    $('#undo').disabled=false;
  }
  browsing=true;
  dark=mode==='night';
  const exampleProject=galleryProject(entry,dark,+step);
  if(slug==='life'&&exampleProject.table.rows[focus]){
    const name=exampleProject.table.rows[focus][0];
    exampleProject.options.highlight=name;
    for(const other of exampleProject.story.steps) if(other) other.options.highlight=name;
  }
  openProject(exampleProject);
  $('#storage-status').textContent='Gallery example. Your first edit saves it in this browser.';
  window.history.replaceState(null,'',location.pathname+location.search);
}else if(saved) openProject(saved,true);
else{
  setSize(0);
  example('wind-and-solar-by-year.csv');
}
if(!exhibit) document.body.classList.add("ready");
