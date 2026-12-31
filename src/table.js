import {language,labels} from './language.js';
import {escapeHTML as esc} from './data.js';
import {formatter} from './numbers.js';
import {round,seriesColors} from './layout.js';

function spark(row,first,years,color,value){
  const paths=[];
  let segment=[];
  let missing='';
  const description=[];
  for(let i=0;i<years.length;i++){
    const v=row[first+i];
    const x=round(2+116*i/(years.length-1));
    description.push(years[i]+': '+value(v,first+i,' %'));
    if(!Number.isFinite(v)){
      segment=[];
      missing+=`<line x1="${x}" x2="${x}" y1="27" y2="30" stroke="currentColor"/>`;
      continue;
    }
    if(!segment.length) paths.push(segment);
    segment.push([x,round(28-v*.26)]);
  }
  const lines=paths.map(path=>`<polyline points="${path.join(' ')}" fill="none" stroke="${color}" stroke-width="1.75"/>`).join('');
  return `<svg width="120" height="32" viewBox="0 0 120 32" role="img" aria-label="${esc(description.join(', '))}">${missing}${lines}</svg>`;
}

export function readerTable(project,dark){
  const copy=labels(language(project));
  const {value}=formatter(project);
  const {columns,rows}=project.table;
  const first=columns.findIndex((c,i)=>i>0&&/^\d{4}$/.test(c.name));
  const years=columns.slice(first).map(c=>c.name);
  const history=first===4&&columns[1].name==='Code'&&columns[2].name.includes('%')&&
    years.length>1&&years.every((name,i)=>/^\d{4}$/.test(name)&&+name===+years[0]+i);
  const fields=columns.map((_,i)=>i).filter(i=>!history||i<first&&columns[i].name!=='Code');
  const color=seriesColors(columns,dark,project.options.theme)[0];
  const maximum=rows.reduce((m,r)=>Math.max(m,r[3]||0),1);
  const heading=fields.map(i=>`<th scope="col" aria-sort="none"><button data-sort="${i}">${esc(columns[i].name)}</button></th>`).join('');
  const trend=history?'<th scope="col">'+esc(years[0])+'–'+esc(years.at(-1))+'</th>':'';
  const body=rows.map(row=>{
    const cells=fields.map(i=>{
      const v=row[i];
      if(!i) return `<th scope="row">${esc(v)}</th>`;
      let content=Number.isFinite(v)?esc(value(v,i,columns[i].type==='percent'?' %':'')):esc(v??'—');
      let style='';
      if(history&&i===2&&Number.isFinite(v)){
        content=`<span class="meter" style="width:${Math.max(0,Math.min(100,v))}%"></span>`+value(v,i,' %');
      }
      if(history&&i===3&&Number.isFinite(v)){
        const shade=98-73*Math.sqrt(Math.max(0,v)/maximum);
        // Interpolate RGB directly so contrast uses the exact rendered colour.
        const rgb=[18,64,100].map(v=>Math.round(v+(255-v)*(shade-25)/76));
        const light=rgb.reduce((sum,c,j)=>sum+[.2126,.7152,.0722][j]*((c/255+.055)/1.055)**2.4,0);
        style=`style="background:rgb(${rgb.join(',')});color:${light<.179?'#fff':'#000'}"`;
        content=value(v,i,'');
      }
      return `<td data-col="${i}" data-value="${esc(v)}" ${style}>${content}</td>`;
    });
    if(history) cells.push('<td>'+spark(row,first,years,color,value)+'</td>');
    return '<tr>'+cells.join('')+'</tr>';
  });
  return `<div class="reader" style="${project.options.theme?.serif?'font-family:Times New Roman,serif;':''}--accent:${color}" lang="${language(project)}"><h2>${esc(project.title)}</h2><p>${esc(project.subtitle)}</p>
    <div class="row"><input type="search" aria-label="${copy.search}" placeholder="${copy.search}">
    <label><input type="checkbox" class="all"> ${copy.all}</label></div>
    <div role="status"></div><div class="scroll" tabindex="0" aria-label="Data">
    <table><thead><tr>${heading}${trend}</tr></thead><tbody>${body.join('')}</tbody></table></div>
    <div class="row"><button class="prev">${copy.prev}</button><button class="next">${copy.next}</button></div>
    ${project.footnote?'<p class="footnote">'+esc(project.footnote)+'</p>':''}
    ${project.source?'<p>'+copy.source+': '+esc(project.source)+'</p>':''}</div>`;
}

export function listenTable(root){
  const find=s=>root.querySelector(s);
  const copy=labels(find(".reader").lang);
  const body=find('tbody');
  const rows=[...body.rows];
  const search=find('input[type=search]');
  const all=find('.all');
  let sort,ascending=true,page=0;
  function show(){
    const term=search.value.toLowerCase().trim();
    const matches=rows.filter(r=>r.cells[0].textContent.toLowerCase().startsWith(term));
    const count=all.checked?rows.length:15;
    const start=page*count;
    body.replaceChildren(...matches.slice(start,start+count));
    find('.prev').disabled=page===0;
    find('.next').disabled=start+count>=matches.length;
    const order=sort?', '+copy.sort+' '+sort.textContent+' '+(ascending?copy.asc:copy.desc):'';
    find('[role=status]').textContent=(matches.length?start+1:0)+'–'+Math.min(start+count,matches.length)+' '+copy.of+' '+matches.length+order;
  }
  search.oninput=all.onchange=()=>{
    page=0;
    show();
  };
  find('.prev').onclick=()=>{
    page--;
    show();
  };
  find('.next').onclick=()=>{
    page++;
    show();
  };
  root.querySelectorAll('[data-sort]').forEach(button=>button.onclick=()=>{
    button.focus({preventScroll:true});
    if(sort) sort.parentNode.setAttribute('aria-sort','none');
    ascending=sort!==button||!ascending;
    sort=button;
    button.parentNode.setAttribute('aria-sort',ascending?'ascending':'descending');
    const col=+button.dataset.sort;
    const value=r=>col?r.querySelector('[data-col="'+col+'"]').dataset.value:r.cells[0].textContent;
    rows.sort((a,b)=>{
      const x=value(a),y=value(b);
      if(!x||!y) return Number(!x)-Number(!y);
      const diff=col&&Number.isFinite(+x)&&Number.isFinite(+y)?x-y:x.localeCompare(y);
      return ascending?diff:-diff;
    });
    page=0;
    show();
  });
  show();
}
