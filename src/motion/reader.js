import {searchable} from '../table.js';
import {prepare} from './frame.js';
import {player} from './player.js';

const json=document.currentScript.previousElementSibling;
const figure=json.parentNode;
const project=JSON.parse(json.textContent);
const plan=prepare(project);
if(plan){
  const area=figure.querySelector('.image');
  const night=project.options.night!==false;
  player(area,plan,night);
  if(plan.data.kind==='table') searchable(area,project,night);
  figure.dataset.ready='true';
}
