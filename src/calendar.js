// Common spellings and abbreviations. Fold accents only for recognition.
const names={
  en:'January February March April May June July August September October November December',
  da:'januar februar marts april maj juni juli august september oktober november december',
  sv:'januari februari mars april maj juni juli augusti september oktober november december',
  nb:'januar februar mars april mai juni juli august september oktober november desember',
  de:'Januar Februar März April Mai Juni Juli August September Oktober November Dezember',
  nl:'januari februari maart april mei juni juli augustus september oktober november december',
  fr:'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
  es:'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
  it:'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre',
  pt:'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'
};
export const months=names.en.split(' ');
const clean=s=>String(s).toLowerCase().normalize('NFD').replace(/[\p{M}.]/gu,'');
const aliases=new Map();
for(const list of Object.values(names)){
  list.split(' ').forEach((name,i)=>{
    const word=clean(name);
    aliases.set(word,i);
    if(!aliases.has(word.slice(0,3))) aliases.set(word.slice(0,3),i);
  });
}
for(const [word,i] of Object.entries({janv:0,fevr:1,mrz:2,juin:5,juil:6,juill:6,sept:8,set:8,dez:11})){
  aliases.set(word,i);
}
export const monthIndex=s=>aliases.get(clean(s))??-1;

export function calendarDate(input){
  const month=input.match(/^([\p{L}.]+)\s+(\d{4})$/u);
  if(month&&monthIndex(month[1])>=0) return month[2]+'-'+String(monthIndex(month[1])+1).padStart(2,'0')+'-01';
  const week=input.match(/^(\d{4})-W(\d{2})$/i);
  if(week){
    const first=new Date(Date.UTC(+week[1],0,4));
    first.setUTCDate(4-(first.getUTCDay()+6)%7+7*(week[2]-1));
    const thursday=new Date(+first+3*86400000);
    if(thursday.getUTCFullYear()===+week[1]) return first.toISOString().slice(0,10);
  }
  const clock=input.match(/^(?:(\d{4}-\d\d-\d\d)[T ])?([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if(clock){
    const day=clock[1]||'1970-01-01';
    const instant=day+'T'+clock[2].padStart(2,'0')+':'+clock[3]+':'+(clock[4]||'00')+'Z';
    if(Number.isFinite(Date.parse(instant))&&new Date(instant).toISOString().startsWith(day)) return instant;
  }
  return null;
}

export function orderedLabels(names){
  if(names.length<2) return false;
  const labels=names.map(s=>String(s).match(/^(.*?)(\d+)(\D*)$/));
  if(!labels.every(m=>m&&m[1]===labels[0][1]&&m[3]===labels[0][3])) return false;
  const direction=Math.sign(labels[1][2]-labels[0][2]);
  return direction!==0&&labels.every((m,i)=>!i||Math.sign(m[2]-labels[i-1][2])===direction);
}
