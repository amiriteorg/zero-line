import {steps} from './steps.js';
import {publicChart} from '../publish.js';
import {borders} from '../geography.js';
import {prepare} from '../motion/frame.js';
import {escapeHTML as esc} from '../data.js';

export function storyData(project){
  return steps(project).map((step,i)=>{
    const data=publicChart(step,borders(step.options,step.table));
    const plan=prepare(data);
    if(!plan||plan.map&&!plan.map.shapes.some(s=>s.index>=0)){
      throw Error('Choose a chart that fits the data in step '+(i+1)+'.');
    }
    return {...data,sentence:step.sentence,moment:step.moment};
  });
}

export function storyHTML(charts){
  const data=JSON.stringify(charts).replaceAll('<','\\u003c');
  const first=charts[0];
  const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'";
  return `<!doctype html><html lang="${first.options.language}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<title>${esc(first.title)}</title><style>body{margin:0}${STORY_CSS}</style><style>${MOTION_FONTS}</style>
</head><body><main class="story" aria-label="Chart story"></main>
<script type="application/json">${data}</script><script>${STORY_READER}</script></body></html>`;
}
