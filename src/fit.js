// Scale only the editor. Its SVG and saved picture retain their actual width.
export function previewFit(article,button){
  const toolbar=article.previousElementSibling;
  let actual=false;
  function refresh(){
    if(article.hasAttribute('data-full')){
      article.style.zoom=1;
      return;
    }
    const available=Math.floor(toolbar.getBoundingClientRect().width)-1;
    const natural=parseInt(article.style.width);
    const fit=Math.min(1,available/natural);
    const scale=actual?1:fit;
    article.style.zoom=scale;
    button.disabled=fit===1;
    button.textContent=Math.round(100*scale)+'%'+(fit===1?'':actual?' · Fit':' · Full size');
    if(!actual) article.parentElement.scrollLeft=0;
  }
  button.onclick=()=>{
    actual=!actual;
    refresh();
  };
  // Updating zoom can change the observed toolbar's width in WebKit.
  // Wait for the next layout pass before writing any size.
  let pending;
  new ResizeObserver(()=>{
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(refresh);
  }).observe(toolbar);
  return ()=>{
    actual=false;
    refresh();
  };
}
