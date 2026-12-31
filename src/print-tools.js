import {horizontal} from './time.js';

// Convert the live SVG geometry to the same hit targets used by the canvas.
// Work in client pixels so the controls follow the editor's zoom.
export function printPlot(svg,project){
  const grid=svg?.querySelector('line.grid');
  const {kind}=project.options;
  if(!grid||!['lines','area'].includes(kind)) return;
  const axis=horizontal(project.table);
  const {left,right,top:bottom}=grid.getBoundingClientRect();
  const series=project.table.columns.map((c,column)=>({column,name:c.name}));
  const targets=[];
  for(const path of svg.querySelectorAll('polyline.series')){
    let segment;
    const matrix=path.getScreenCTM();
    for(const point of path.points){
      const {x,y}=point.matrixTransform(matrix);
      const observation=axis.nearest((x-left)/(right-left));
      targets.push({x,y,index:+path.dataset.series,segment,observation});
      segment=[x,y];
    }
  }
  return {bottom,plot:{left,right,axis},items:[],targets,data:{series,kind}};
}
