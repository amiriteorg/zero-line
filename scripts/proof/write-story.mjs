const q=s=>'document.querySelector('+JSON.stringify(s)+')';

export async function writeSteps(p,{night,steps},source){
  if(await p.eval('document.documentElement.classList.contains("dark")')!==night) await p.click('#switch-paper');
  for(const [i,s] of steps.entries()){
    if(i){
      await p.click('#story-start');
      await p.click('#add-step');
      await p.click('#story-done');
    }
    if(s.data){
      await p.type('#paste-data',s.data);
      await p.click('#import-data');
      await p.type('#source',source);
      await p.type('#chart-subtitle',s.subtitle);
    }
    await p.choose('#kind',s.kind);
    if(s.colors){
      if(!await p.eval(q('#colour-settings')+'.open')) await p.click('#colour-settings summary');
      for(const [j,color] of s.colors.entries()) await p.type('#color-'+(j+1),color);
    }
    await p.type('#description',s.description);
    if(s.highlight) await p.choose('#highlight',s.highlight);
    await p.click('#story-start');
    await p.type('#step-title',s.title);
    await p.type('#step-sentence',s.sentence);
    if(s.year) await p.choose('#step-year',String(s.year));
    await p.click('#story-done');
  }
}
