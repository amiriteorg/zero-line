import {parseTable} from '../data.js';

export function gallerySteps(entry,night){
  return entry.steps.map(({title,subtitle,data,kind,options})=>({
    format:'zero-line',version:1,original:data,corrections:[],table:parseTable(data),
    title,subtitle,source:entry.source,sentence:'',
    options:{kind,night,live:true,description:subtitle,...options}
  }));
}

export function galleryProject(entry,night,index=0){
  const list=gallerySteps(entry,night);
  const project=list[index];
  if(!project) return;
  if(list.length>1){
    list[index]=null;
    project.story={index,steps:list};
  }
  return project;
}
