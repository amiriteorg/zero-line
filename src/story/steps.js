// The active chart stays in the normal editor. Its slot is empty so a
// saved project never contains two competing copies of the same step.
export function steps(project){
  const {story,view,...chart}=project;
  if(!story) return [chart];
  const list=story.steps.slice();
  list[story.index]=chart;
  return list;
}

function active(list,index){
  const chart=list[index];
  if(list.length===1) return chart;
  list[index]=null;
  return {...chart,story:{index,steps:list}};
}

export function selectStep(project,index){
  return active(steps(project),index);
}

export function addStep(project){
  const list=steps(project);
  const index=project.story?.index??0;
  const next=structuredClone(list[index]);
  next.sentence='';
  delete next.options.description;
  list.splice(index+1,0,next);
  return active(list,index+1);
}

export function moveStep(project,direction){
  const list=steps(project);
  const i=project.story.index;
  const next=i+direction;
  if(!list[next]) return project;
  list.splice(next,0,...list.splice(i,1));
  return active(list,next);
}

export function removeStep(project){
  const list=steps(project);
  list.splice(project.story.index,1);
  return active(list,Math.min(list.length-1,project.story.index));
}
