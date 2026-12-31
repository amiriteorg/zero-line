import {numeric,amount} from './cells.js';

const scales={mg:-3,g:0,kg:3,t:6,mm:-3,cm:-2,m:0,km:3};
const suffix=/(?<=\d)\s*(mg|kg|g|t|cm|mm|km|m|°C|°F)$/;
export const magnitude=s=>amount(s).replace(suffix,'');
export function baseUnit(s){
  const symbol=s.match(suffix)?.[1];
  if(symbol?.startsWith('°')) return symbol;
  return symbol&&(symbol.endsWith('m')?'m':'g');
}

export function convert(s,unit,locale){
  const symbol=s.match(suffix)?.[1];
  if(!symbol) return numeric(s,locale);
  if(baseUnit(s)!==unit) return null;
  const n=numeric(s.replace(suffix,''),locale);
  if(n===null||symbol===unit) return n;
  // Shift the decimal exponent once to avoid trailing binary noise in labels.
  const [digits,power=0]=String(n).split('e');
  const value=Number(digits+'e'+(+power+scales[symbol]));
  return Number.isFinite(value)?value:null;
}
