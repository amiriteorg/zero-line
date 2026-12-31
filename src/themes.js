const key='zero-line/themes/v1';
const field=id=>document.getElementById(id);
export function themes(project,update){
  const current=project.options.theme;
  const list=field('saved-themes');
  const name=field('theme-name');
  const status=field('theme-status');
  const type=field('typeface');
  const accent=field('accent');
  type.value=current?.serif?'serif':'sans';
  accent.value=current?.accent||'#005999';
  name.value=current?.name||'';
  status.textContent='';
  const saved=new Map();
  try{
    for(const entry of JSON.parse(localStorage.getItem(key)||'[]')){
      if(typeof entry?.name==='string'&&/^#[a-f0-9]{6}$/i.test(entry.accent)) saved.set(entry.name,entry);
    }
  }catch{
    status.textContent='Saved themes are unavailable in this browser.';
  }
  list.replaceChildren(new Option('Choose a theme',''));
  for(const key of saved.keys()) list.add(new Option(key));
  list.onchange=()=>{
    if(list.value) update('theme',saved.get(list.value));
  };
  const draft=()=>({serif:type.value==='serif',accent:accent.value,name:name.value.trim()});
  type.onchange=accent.onchange=()=>update('theme',draft());
  field('save-theme').onclick=()=>{
    const entry=draft();
    if(!entry.name){
      status.textContent='Name this theme first.';
      name.focus();
      return;
    }
    saved.set(entry.name,entry);
    try{
      localStorage.setItem(key,JSON.stringify([...saved.values()]));
      update('theme',entry);
      status.textContent='Saved in this browser.';
    }catch{
      status.textContent='Could not save this theme. Save a project to keep the settings.';
    }
  };
  field('reset-theme').onclick=()=>update('theme',null);
}
