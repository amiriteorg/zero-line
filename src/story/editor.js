import {mount} from './reader.js';
import {storyData,storyHTML} from './publish.js';
import {steps,addStep,selectStep,moveStep,removeStep} from './steps.js';

const $=selector=>document.querySelector(selector);

export function storyEditor({project,plan,desk,commit,save}){
  const button=$('#story-start');
  const panel=$('#story-editor');
  const preview=$('#story-preview');
  const list=$('#step-list');
  const title=$('#step-title');
  const sentence=$('#step-sentence');
  const year=$('#step-year');
  const mode=$('#step-mode');

  function refresh(){
    const p=project();
    const index=p.story?.index??0;
    const charts=steps(p);
    const count=charts.length;
    button.textContent=p.story?'Story '+(index+1)+'/'+count:'Story';
    $('#html').textContent=p.story?'Save story HTML':'Save HTML';
    $('#exports [data-run=html]').textContent=p.story?'Save story HTML':'Interactive HTML';
    $('#embed summary').textContent=p.story?'Embed this step':'Embed in an article';
    if(panel.hidden) return;
    list.replaceChildren(...charts.map((c,i)=>new Option((i+1)+' · '+c.title,i)));
    list.value=index;
    title.value=p.title;
    sentence.value=p.sentence||'';
    const years=plan()?.data.years.filter(Number.isInteger)??[];
    year.parentElement.hidden=years.length<2;
    year.replaceChildren(...years.map(y=>new Option(y,y)));
    year.value=years.includes(p.moment?.year)?p.moment.year:years.at(-1);
    mode.parentElement.hidden=p.options.kind!=='stream'||!years.length;
    mode.value=p.moment?.mode??0;
    $('#step-order').hidden=!p.story;
    $('#earlier').disabled=!index;
    $('#later').disabled=index===count-1;
    $('#save-story').disabled=!p.story;
  }

  button.onclick=()=>{
    if($('#actions').classList.contains('visible')) $('#menu').click();
    if(desk.show(panel,button)){
      refresh();
      list.focus();
    }
  };
  $('#story-done').onclick=()=>desk.close(true);
  list.onchange=()=>commit(p=>selectStep(p,+list.value));
  title.onchange=()=>commit(p=>({...p,title:title.value}));
  sentence.onchange=()=>commit(p=>({...p,sentence:sentence.value}));
  year.onchange=mode.onchange=()=>commit(p=>({...p,moment:{year:+year.value,mode:+mode.value}}));
  $('#add-step').onclick=()=>{
    commit(addStep);
    title.focus();
    title.select();
  };
  $('#earlier').onclick=()=>commit(p=>moveStep(p,-1));
  $('#later').onclick=()=>commit(p=>moveStep(p,1));
  $('#remove-step').onclick=()=>{
    commit(removeStep);
    list.focus();
  };

  function publish(action){
    try{
      action(storyData(project()));
    }catch(error){
      desk.close();
      desk.warn(error.message);
    }
  }
  function download(){
    publish(charts=>{
      save('story.html',storyHTML(charts),'text/html');
      desk.warn('Download started.');
    });
  }
  $('#save-story').onclick=download;
  $('#read-story').onclick=()=>publish(charts=>{
    desk.close();
    preview.showModal();
    const root=preview.querySelector('.story');
    const dispose=mount(root,charts);
    const close=document.createElement('button');
    close.textContent='Close';
    close.onclick=()=>preview.close();
    root.querySelector('.meterbar').append(close);
    preview.onclose=()=>{
      dispose();
      button.focus();
    };
  });
  return {refresh,download};
}
