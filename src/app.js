import { parseTable, correctCell, transpose, validate, escapeHTML as esc } from './data.js';
const $=s=>document.querySelector(s);
const examples=EXAMPLES;
const titles={'wind-and-solar-by-year.csv':'Wind and solar over time','ten-years.csv':'A decade of change','mix-2025.csv':'Europe’s electricity mix','denmark-by-source.csv':'Denmark by source','carbon.csv':'Electricity and carbon','all-countries.csv':'All countries','map-of-europe.csv':'Europe on a map','from-a-danish-spreadsheet.csv':'A Danish spreadsheet'};
let project, history=[],width=600;
function remember(){history.push(JSON.stringify(project));if(history.length>100)history.shift();}
function message(text){$('#message').textContent=text;$('#message').hidden=false;}
function newProject(text,name='Your data'){
 const table=parseTable(text);
 if(project)remember();
 project={format:'zero-line',version:1,original:text,corrections:[],table,title:name,subtitle:'',source:'',options:{}};
 return project;
}
function importData(text){try{newProject(text);render();message('Your table is ready.');}catch(e){message(e.message);}}
function save(name,bytes,type){const url=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function renderGrid(){
 const t=project.table;
 $('#row-count').textContent=t.rows.length+' rows · '+t.columns.length+' columns';
 $('#data-grid').innerHTML='<thead><tr><th scope="col">Row</th>'+t.columns.map(c=>'<th scope="col">'+esc(c.name)+'<span class="type-tag">'+esc(c.type)+'</span></th>').join('')+'</tr></thead><tbody>'+t.rawRows.map((r,ri)=>'<tr><td>'+t.rowNumbers[ri]+'</td>'+r.map((v,ci)=>'<td><input data-cell="'+ri+':'+ci+'" aria-label="'+esc(t.columns[ci].name)+', row '+t.rowNumbers[ri]+'" aria-invalid="'+t.errors.some(e=>e.row===ri&&e.column===ci)+'" value="'+esc(v)+'"></td>').join('')+'</tr>').join('')+'</tbody>';
 const kinds=[...new Set(t.excluded.map(e=>e.kind))];
 const omitted=t.excluded.length&&!t.restored?'Left out a '+kinds.join(' and a ')+'. ':'';
 $('#import-report').textContent=omitted+(t.errors.length?t.errors.map(e=>'Check row '+e.line+', '+t.columns[e.column].name+': “'+e.value+'” is not a '+t.columns[e.column].type+'. It stays out of the chart.').join(' '):'All values read. Empty cells stay missing.');
 $('#restore-excluded').hidden=!t.excluded.length||t.restored;
 $('#data-grid').querySelectorAll('input').forEach(el=>el.addEventListener('change',()=>{remember();const [r,c]=el.dataset.cell.split(':').map(Number);correctCell(project,r,c,el.value);renderGrid();renderPreview();}));
}
function renderPreview(){
 $('#preview').innerHTML='<h3>'+esc(project.title)+'</h3><p class="subtitle">'+esc(project.subtitle)+'</p><div class="preview-table"><table><thead><tr>'+project.table.columns.map(c=>'<th>'+esc(c.name)+'</th>').join('')+'</tr></thead><tbody>'+project.table.rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v===null?'—':v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="source">'+esc(project.source)+'</p>';
}
function render(){renderGrid();renderPreview();$('#chart-title').value=project.title;$('#chart-subtitle').value=project.subtitle;$('#source').value=project.source;$('#undo').disabled=!history.length;}
$('#example').innerHTML=Object.keys(examples).map(k=>'<option value="'+k+'">'+esc(titles[k]||k)+'</option>').join('');
function example(name){newProject(examples[name],name==='wind-and-solar-by-year.csv'?'Wind and sun are changing Europe’s power':titles[name]);project.source='Ember, CC BY 4.0';project.subtitle=name==='wind-and-solar-by-year.csv'?'Share of electricity from wind and solar, 2000–2025':'';project.example=name;$('#example').value=name;$('#paste-data').value='';render();}
$('#example').onchange=e=>example(e.target.value);
$('#import-data').onclick=()=>importData($('#paste-data').value);
async function readFile(file){if(!file)return;if(file.size>5_000_000){message('Choose a text table smaller than 5 MB.');return;}importData(await file.text());}
$('#data-file').onchange=e=>readFile(e.target.files[0]);
document.addEventListener('dragover',e=>{e.preventDefault();});
document.addEventListener('drop',e=>{e.preventDefault();readFile(e.dataTransfer.files[0]);});
$('#restore-excluded').onclick=()=>{remember();const corrected=project.corrections;const restored=parseTable(project.original,{restore:true});for(const c of corrected){const ri=restored.rowNumbers.indexOf(c.sourceRow);if(ri>=0)restored.rawRows[ri][c.column]=c.after;}project.table=validate(restored);render();};
$('#transpose').onclick=()=>{remember();project.table=transpose(project.table);project.corrections.push({operation:'transpose'});render();};
$('#undo').onclick=()=>{if(history.length){project=JSON.parse(history.pop());render();}};
$('#save-project').onclick=()=>save('zero-line.json',JSON.stringify(project,null,2),'application/json');
$('#open-project').onclick=()=>$('#project-file').click();
$('#project-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>10_000_000)throw new Error('That project is too large.');const p=JSON.parse(await file.text());if(p.format!=='zero-line'||p.version!==1||!Array.isArray(p.table?.rawRows)||!Array.isArray(p.table?.columns)||!Array.isArray(p.corrections)||typeof p.original!=='string')throw new Error('Choose a Zero Line project file.');remember();project=p;render();message('Project opened.');}catch(e){message('Could not open this project. '+e.message);}};
for(const [id,key] of [['chart-title','title'],['chart-subtitle','subtitle'],['source','source']])$('#'+id).onchange=e=>{remember();project[key]=e.target.value;renderPreview();};
document.querySelectorAll('[data-width]').forEach(btn=>btn.onclick=()=>{width=+btn.dataset.width;$('#preview').style.width=width+'px';$('#preview-width').textContent=width+' pixels';document.querySelectorAll('[data-width]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));renderPreview();});
example('wind-and-solar-by-year.csv');history=[];$('#undo').disabled=true;document.body.classList.add('ready');
