import {prepare} from './frame.js';
import {player} from './player.js';

const json=document.currentScript.previousElementSibling;
const figure=json.parentNode;
const project=JSON.parse(json.textContent);
const plan=prepare(project);
if(plan){
  player(figure.querySelector('.image'),plan,project.options.night!==false);
  figure.dataset.ready='true';
}
