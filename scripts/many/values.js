// Independent of the renderer. Compare exact numbers on the marks with
// imported cells, then check their rounded SVG coordinates against the scale.
const attr=(node,key)=>Number(node.getAttribute(key));
const all=(root,query)=>Array.from(root.querySelectorAll(query));
function expect(ok,what){
  if(!ok) throw Error(what);
}
function near(a,b){
  // The writer stores each end of a segment to 0.001 CSS pixels.
  expect(Math.abs(a-b)<.003,'Expected '+b+' px, saw '+a);
}

export function measurements(root,{table,options:o}){
  const {rows,columns}=table;
  const {kind}=o;
  function read(s){
    const digits=s.replace(/[^0-9e.,+\-]/g,'');
    return Number(o.numbers==='en'?digits.replaceAll(',',''):digits.replaceAll('.','').replace(',','.'));
  }
  function scale(nodes,axis){
    const a=nodes[0],b=nodes.at(-1);
    expect(a!==b,'Need two labelled ticks on '+axis);
    const lo=read(a.textContent),hi=read(b.textContent);
    return v=>attr(a,axis)+(v-lo)/(hi-lo)*(attr(b,axis)-attr(a,axis))-(axis==='y'?4:0);
  }
  const both=rows.filter(r=>Number.isFinite(r[1])&&Number.isFinite(r[2]));
  const xTicks=all(root,'.xtick');
  const yTicks=all(root,'.ytick');
  const fields=columns.map((_,i)=>i).slice(1);
  let count=0;
  if(kind==='table'){
    const body=all(root,'tbody tr');
    expect(body.length===rows.length,'Table length');
    body.forEach((tr,i)=>{
      const cells=all(tr,'td[data-col]');
      expect(cells.length===fields.length,'Table columns');
      for(const td of cells){
        const v=rows[i][td.dataset.col];
        expect(td.dataset.value===String(v??'')&&(v===null||read(td.textContent)===v),'Table value '+td.textContent);
        if(v!==null) count++;
      }
    });
  }else if(kind==='map'){
    const regions=all(root,'path[data-region]');
    expect(regions.length===rows.length,'District count');
    const swatches=all(root,'.swatch');
    const keys=all(root,'.key');
    const limits=keys.slice(0,4).map(t=>read(t.textContent.split('<').at(-1)));
    regions.forEach((path,i)=>{
      const [name,v]=rows[i];
      expect(path.dataset.region===String(name)&&path.dataset.value===String(v??''),'Map value');
      const bucket=v===null?5:limits.filter(n=>n<=v).length;
      expect(path.getAttribute('fill')===swatches[bucket].getAttribute('fill'),'Map colour '+v+' '+limits);
      if(v!==null) count++;
    });
  }else if(['lines','area','small'].includes(kind)){
    const active=fields;
    for(const [panel,i] of active.entries()){
      const ticks=kind==='small'?yTicks.slice(panel*2,panel*2+2):yTicks;
      const y=scale(ticks,'y');
      const grid=all(root,'.grid')[kind==='small'?panel*2:0];
      const left=attr(grid,'x1'),right=attr(grid,'x2');
      expect(right>left,'Reversed or empty plot');
      const expected=rows.map((r,j)=>({x:left+(right-left)*j/(rows.length-1),value:r[i]}))
        .filter(d=>Number.isFinite(d.value));
      let j=0;
      for(const line of all(root,'.series[data-series="'+i+'"]')){
        const exact=line.dataset.values.split(' ').map(Number);
        expect(line.points.length===exact.length,'Point count');
        for(const [k,v] of exact.entries()){
          expect(v===expected[j]?.value,'Line value');
          near(line.points[k].x,expected[j++].x);
          near(line.points[k].y,y(v));
          count++;
        }
      }
      expect(j===expected.length,'Missing series '+i);
    }
    expect(all(root,'.series').every(l=>active.includes(+l.dataset.series)),'Extra series');
  }else if(['arrows','dots','scatter'].includes(kind)){
    const scatter=kind==='scatter';
    const marks=all(root,scatter?'.bubble':'.change');
    expect(marks.length===both.length,'Pairs');
    const x=scale(xTicks,'x');
    const y=scatter&&scale(yTicks,'y');
    const max=Math.max(...both.map(r=>r[3]||0));
    const radius=attr(root,'width')<450?14:24;
    if(!scatter) both.sort((a,b)=>(b[2]-b[1])-(a[2]-a[1]));
    marks.forEach((node,j)=>{
      const [name,a,b,z]=scatter?both.find(r=>String(r[0])===node.textContent):both[j];
      if(scatter){
        expect(+node.dataset.x===a&&+node.dataset.y===b&&node.dataset.size===String(z??''),'Bubble '+name);
        near(attr(node,'cx'),x(a));
        near(attr(node,'cy'),y(b));
        near(attr(node,'r'),z==null?4:radius*Math.sqrt(z/(max||1)));
        if(z!=null) count++;
      }else{
        expect(+node.dataset.start===a&&+node.dataset.end===b,'Change '+name);
        near(attr(node,'x1'),x(a));
        near(attr(node,'x2'),x(b));
      }
      count+=2;
    });
  }else{
    const single=kind==='bars'||kind==='vertical';
    const active=single?[o.metric||fields.at(-1)]:kind==='grouped'?fields.slice(0,2):fields;
    const marks=all(root,'.bar');
    const vertical=yTicks.length>0;
    const y=vertical&&scale(yTicks,'y');
    const size=node=>attr(node,vertical?'height':'width');
    const longest=marks.reduce((a,b)=>size(a)>size(b)?a:b);
    const unit=size(longest)/Math.abs(+longest.dataset.length||1);
    const zero=vertical?y(0):attr(root.querySelector('.zero'),'x1');
    const seen=new Set();
    const amounts=all(root,'.amount');
    for(const node of marks){
      const j=+node.dataset.row,i=+node.dataset.column;
      const row=rows[j],v=row[i];
      expect(active.includes(i)&&Number.isFinite(v)&&+node.dataset.value===v&&!seen.has(j+':'+i),'Bar value');
      seen.add(j+':'+i);
      if(!vertical&&['bars','vertical','clusters','grouped'].includes(kind)){
        expect(read(amounts[count].textContent)===v,'Printed bar value');
      }
      const total=active.reduce((a,k)=>a+Math.abs(row[k]||0),0);
      const length=kind==='stacked'&&total?v*100/total:v;
      expect(length===+node.dataset.length&&size(node)>=0,'Invalid bar length');
      const combined=kind==='stacked'||kind==='columns';
      const offset=combined?active.filter(k=>k<i&&(row[k]<0)===(v<0)).reduce((sum,k)=>sum+row[k],0):0;
      const start=kind==='stacked'&&total?offset*100/total:offset;
      if(vertical){
        near(attr(node,'y'),y(start+Math.max(0,length)));
        near(size(node),Math.abs(y(start)-y(start+length)));
      }else{
        near(attr(node,'x'),zero+unit*(start+Math.min(0,length)));
        near(size(node),unit*Math.abs(length));
      }
      count++;
    }
    expect(rows.reduce((n,r)=>n+active.filter(i=>Number.isFinite(r[i])).length,0)===count,'Missing bars');
  }
  return count;
}
