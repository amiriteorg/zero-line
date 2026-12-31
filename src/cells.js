export const months='January February March April May June July August September October November December'.split(' ');
export const monthIndex=s=>months.findIndex(m=>[m,m.slice(0,3)].includes(s));

export function dateValue(s,order='day') {
  const slash=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(slash){
    const month=slash[order==='day'?2:1].padStart(2,'0');
    const day=slash[order==='day'?1:2].padStart(2,'0');
    s=slash[3]+'-'+month+'-'+day;
  }
  const quarter=s.match(/^(\d{4})[- ]?Q([1-4])$/i);
  if(quarter) s=quarter[1]+'-'+String(quarter[2]*3-2).padStart(2,'0');
  if(/^\d{4}-\d{2}$/.test(s)) s+='-01';
  const m = s.match(/^(?:(\d{4})-(\d{2})-(\d{2})|(\d{2})-(\d{2})-(\d{4}))$/);
  if (!m) return null;
  const [y, mo, d] = m[1] ? [+m[1], +m[2], +m[3]] : [+m[6], +m[5], +m[4]];
  const v = new Date(Date.UTC(y, mo - 1, d));
  return v.getUTCFullYear() === y && v.getUTCMonth() === mo - 1 && v.getUTCDate() === d ? v.toISOString().slice(0, 10) : null;
}
const monetary=/^(kr\.|[$£€¥₹]|[A-Z]{3})\s*(?=[+−\d-])|(?<=\d)\s*(kr\.|[$£€¥₹]|[A-Z]{3})$/;
export function currency(s){
  const found=s.match(monetary);
  return found?.[1]||found?.[2];
}
export const amount=s=>s.replace(monetary,'');

export function numeric(s, locale = "en") {
  s = String(s).trim().replace(/[\u00a0\u202f ]/g, "").replace(/%$/, "").replace(/^−/, "-");
  if(/^\(\d[\d.,]*\)$/.test(s)) s='-'+s.slice(1,-1);
  if(/^[+-]?\d{1,3}(?:['’]\d{3})+(?:[.,]\d+)?$/.test(s)) s=s.replace(/['’]/g,'');
  if (!s) return null;
  const re = locale === "da" ? /^[+-]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(?:e[+-]?\d+)?$/i : /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:e[+-]?\d+)?$/i;
  if (!re.test(s)) return null;
  const n = Number(locale === "da" ? s.replaceAll(".", "").replace(",", ".") : s.replaceAll(",", ""));
  return Number.isFinite(n) ? n : null;
}
