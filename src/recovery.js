import {readProject} from './project.js';

const key='zero-line/current/v1';
const status=document.querySelector('#storage-status');
let atRisk=false;
function warn(){
  status.textContent='This browser cannot keep your changes. Use Save project before leaving.';
  atRisk=true;
}
window.addEventListener('beforeunload',event=>{
  if(atRisk){
    event.preventDefault();
    event.returnValue=true;
  }
});

export function recover(){
  try{
    const saved=localStorage.getItem(key);
    return saved&&readProject(saved);
  }catch{
    status.textContent='No local project could be restored.';
    return null;
  }
}

export function keep(project){
  try{
    localStorage.setItem(key,JSON.stringify(project));
    status.textContent='Saved in this browser.';
    atRisk=false;
  }catch{
    warn();
  }
}
