import {mount} from './reader.js';

const charts=JSON.parse(document.currentScript.previousElementSibling.textContent);
mount(document.querySelector('.story'),charts);
