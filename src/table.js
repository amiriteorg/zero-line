import {tableOptions,extent} from './table-options.js';
import {language,labels} from './language.js';
import {escapeHTML as esc} from './data.js';
import {formatter} from './numbers.js';
import {round,seriesColors} from './layout.js';

function spark(row,trend,columns,color,cell,[low,high],history){
  const paths=[];
  let segment=[];
  let missing='';
  const description=[];
  for(let i=0;i<trend.length;i++){
    const field=trend[i];
    const v=row[field];
    const x=round(2+116*i/(trend.length-1));
    description.push(columns[field].name+': '+cell(row,field,history?' %':undefined));
    if(!Number.isFinite(v)){
      segment=[];
      missing+=`<line x1="${x}" x2="${x}" y1="27" y2="30" stroke="currentColor"/>`;
      continue;
    }
    if(!segment.length) paths.push(segment);
    segment.push([x,round(28-26*(v-low)/(high-low||1))]);
  }
  const dots=paths.filter(path=>path.length===1).map(([[x,y]])=>
    `<circle cx="${x}" cy="${y}" r="2" fill="${color}"/>`).join('');
  const lines=paths.map(path=>`<polyline points="${path.join(' ')}" fill="none" stroke="${color}" stroke-width="1.75"/>`).join('');
  return `<svg width="120" height="32" viewBox="0 0 120 32" role="img" aria-label="${esc(description.join(', '))}">${missing}${lines}${dots}</svg>`;
}

export function readerTable(project,dark){
  const copy=labels(language(project));
  const {value,cell}=formatter(project);
  const {columns,rows}=project.table;
  const {heat,history,fields,trend}=tableOptions(project);
  const domain=history&&trend[0]>=4?[0,100]:extent(rows,trend);
  const [minimum,maximum]=extent(rows,[heat]);
  const color=seriesColors(columns,dark,project.options.theme)[0];
  const sorted=fields.includes(project.options.sortBy);
  const {sortBy,descending}=project.options;
  const order=descending?'descending':'ascending';
  const display=sorted?rows.slice().sort((a,b)=>{
    const x=a[sortBy],y=b[sortBy];
    if(x==null||y==null) return Number(x==null)-Number(y==null);
    const diff=typeof x==='number'?x-y:String(x).localeCompare(y);
    return descending?-diff:diff;
  }):rows;
  const heading=fields.map(i=>`<th scope="col" aria-sort="${sorted&&sortBy===i?order:'none'}"><button data-sort="${i}">${esc(columns[i].name)}</button></th>`).join('');
  const trendHeading=trend.length>1?'<th scope="col">'+esc(columns[trend[0]].name)+'–'+esc(columns[trend.at(-1)].name)+'</th>':'';
  const groups=[];
  for(const i of fields){
    const name=project.options.headers?.[i]||'';
    if(name&&groups.at(-1)?.name===name) groups.at(-1).span++;
    else groups.push({name,span:1});
  }
  if(trendHeading) groups.push({name:'',span:1});
  const grouped=groups.some(g=>g.name)?'<tr>'+groups.map(g=>'<th scope="colgroup" colspan="'+g.span+'">'+esc(g.name)+'</th>').join('')+'</tr>':'';
  const body=display.map(row=>{
    const cells=fields.map(i=>{
      const v=row[i];
      if(!i) return `<th scope="row">${esc(v)}</th>`;
      let content=Number.isFinite(v)?esc(cell(row,i)):esc(v??'—');
      if(project.options.focus===i) content='<strong>'+content+'</strong>';
      let style='';
      if(history&&i===2&&Number.isFinite(v)){
        content=`<span class="meter" style="width:${Math.max(0,Math.min(100,v))}%"></span>`+value(v,i,' %');
      }
      if(i===heat&&Number.isFinite(v)){
        const shade=98-73*Math.sqrt((v-minimum)/(maximum-minimum||1));
        // Interpolate RGB directly so contrast uses the exact rendered colour.
        const rgb=[18,64,100].map(v=>Math.round(v+(255-v)*(shade-25)/76));
        const light=rgb.reduce((sum,c,j)=>sum+[.2126,.7152,.0722][j]*((c/255+.055)/1.055)**2.4,0);
        style=`style="background:rgb(${rgb.join(',')});color:${light<.179?'#fff':'#000'}"`;
      }
      return `<td data-col="${i}" data-value="${esc(v)}" ${style}>${content}</td>`;
    });
    if(trend.length>1) cells.push('<td>'+spark(row,trend,columns,color,cell,domain,history&&trend[0]>=4)+'</td>');
    const highlight=String(row[0])===project.options.highlight;
    return (highlight?'<tr class="highlight">':'<tr>')+cells.join('')+'</tr>';
  });
  return `<div class="reader" style="${project.options.theme?.serif?'font-family:Times New Roman,serif;':''}--accent:${color}" lang="${language(project)}"><h2>${esc(project.title)}</h2><p>${esc(project.subtitle)}</p>
    <div class="row"><input type="search" aria-label="${copy.search}" placeholder="${copy.search}">
    <label><input type="checkbox" class="all"> ${copy.all}</label></div>
    <div role="status"></div><div class="scroll" tabindex="0" aria-label="Data">
    <table><thead>${grouped}<tr>${heading}${trendHeading}</tr></thead><tbody>${body.join('')}</tbody></table></div>
    <div class="row"><button class="prev">${copy.prev}</button><button class="next">${copy.next}</button></div>
    ${project.footnote?'<p class="footnote">'+esc(project.footnote)+'</p>':''}
    ${project.source?'<p>'+copy.source+': '+esc(project.source)+'</p>':''}</div>`;
}

export function searchable(area,project,dark){
  const details=document.createElement('details');
  const summary=document.createElement('summary');
  const body=document.createElement('div');
  summary.textContent='Search and sort rows';
  body.innerHTML=readerTable(project,dark);
  details.className='search-table';
  details.append(summary,body);
  if(project.options.headers) details.open=true;
  area.append(details);
  listenTable(body);
  details.ontoggle=()=>{
    if(details.open) body.querySelector('input[type=search]').focus();
  };
}

export function listenTable(root){
  const find=s=>root.querySelector(s);
  const copy=labels(find(".reader").lang);
  const body=find('tbody');
  const rows=[...body.rows];
  const search=find('input[type=search]');
  const all=find('.all');
  let sort=find('th:is([aria-sort="ascending"],[aria-sort="descending"]) button');
  let ascending=sort?.parentNode.getAttribute('aria-sort')!=='descending';
  let page=0;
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
