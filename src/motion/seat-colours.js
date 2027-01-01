const palette=['#3074c4','#d78732','#339383','#b84e71','#9786c9','#658034','#9b572f',
  '#50a8c1','#bd443b','#d3ac49','#596497','#a5669e','#818c95'];

export function seatColours(series,options){
  const chosen=series.map(s=>{
    const hex=options.seatColors?.[s.name]||s.color;
    return /^#[a-f0-9]{6}$/i.test(hex)?hex.toLowerCase():null;
  });
  const used=new Set(chosen.filter(Boolean));
  let n=0;
  return chosen.map(hex=>{
    if(hex) return hex;
    let colour;
    do{
      colour=palette[n]||'#'+((n*0x9e3779)&0xffffff).toString(16).padStart(6,'0');
      n++;
    }while(used.has(colour));
    used.add(colour);
    return colour;
  });
}
