import {draw} from './draw.js';
import {readerTable,listenTable} from './table.js';
import {listenMap} from './map.js';
import {inspectLines} from './inspect.js';

const script=document.currentScript;
const figure=script.parentNode;
const root=figure.querySelector('.image');
const project=JSON.parse(script.previousElementSibling.textContent);
const {kind}=project.options;
const scheme=matchMedia('(prefers-color-scheme: dark)');
let width;
function render(){
  width=figure.clientWidth;
  if(!width) return;
  const dark=scheme.matches||getComputedStyle(figure).colorScheme==='dark';
  if(kind==='table'){
    root.innerHTML=readerTable(project,dark);
    listenTable(root);
  }else{
    root.innerHTML=draw(project,width,dark,{features:project.features});
    if(kind==='map') listenMap(root);
    if(['lines','area'].includes(kind)) inspectLines(root,project);
  }
  figure.dataset.ready='true';
}
new ResizeObserver(()=>{
  if(figure.clientWidth!==width) requestAnimationFrame(render);
}).observe(figure);
scheme.addEventListener('change',render);
render();
