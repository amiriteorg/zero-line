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
const resize=document.createElement('button');
resize.textContent='Larger text';
resize.className='resize';
resize.setAttribute('aria-pressed','false');
let large=false;
if(['lines','area'].includes(kind)) figure.append(resize);
resize.onclick=()=>{
  large=!large;
  resize.setAttribute('aria-pressed',String(large));
  resize.textContent=large?'Standard text':'Larger text';
  render();
};
let width;
function render(){
  width=figure.clientWidth;
  if(!width) return;
  const dark=scheme.matches||getComputedStyle(figure).colorScheme==='dark';
  if(kind==='table'){
    root.innerHTML=readerTable(project,dark);
    listenTable(root);
  }else{
    const factor=large?2:1;
    root.innerHTML=draw(project,width/factor,dark,{features:project.features});
    const svg=root.querySelector('svg');
    svg.setAttribute('width',width);
    svg.setAttribute('height',svg.viewBox.baseVal.height*factor);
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
