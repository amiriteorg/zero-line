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
// A rem-sized probe also catches text-only zoom and browser preferences.
const probe=document.createElement('span');
probe.style.cssText='position:absolute;width:1rem;height:0;visibility:hidden';
figure.append(probe);
let width,scale;
function render(){
  width=figure.clientWidth;
  scale=Math.max(1,probe.getBoundingClientRect().width/16);
  if(!width) return;
  const dark=scheme.matches||getComputedStyle(figure).colorScheme==='dark';
  if(kind==='table'){
    root.innerHTML=readerTable(project,dark);
    listenTable(root);
  }else{
    const factor=scale;
    root.innerHTML=draw(project,width/factor,dark,{features:project.features});
    const svg=root.querySelector('svg');
    svg.setAttribute('width',width);
    svg.setAttribute('height',svg.viewBox.baseVal.height*factor);
    if(kind==='map') listenMap(root,project);
    if(['lines','area'].includes(kind)) inspectLines(root,project);
  }
  figure.dataset.ready='true';
}
const watcher=new ResizeObserver(()=>{
  if(figure.clientWidth!==width||Math.max(1,probe.getBoundingClientRect().width/16)!==scale) requestAnimationFrame(render);
});
watcher.observe(figure);
watcher.observe(probe);
scheme.addEventListener('change',render);
render();
