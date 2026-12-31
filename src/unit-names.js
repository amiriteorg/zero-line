// Symbols are case sensitive. Hg is mercury, not a spelling of hg.
// Keep the writer's spelling for display and compare aliases by their keys.
const symbols=new Set((
  '% ‰ ° °C °F K mm cm m km mm² cm² m² km² ha m³ cm³ L l cl ml mL '+
  'µg μg mg g kg t oz lb in ft yd mi ms s min h W kW MW GW TW Wh kWh MWh GWh TWh '+
  'J kJ MJ GJ kcal V A Hz kHz MHz GHz dB Pa hPa bar ppm ppb B kB MB GB TB bit '+
  '$ £ € ¥ ₹ kr. USD CAD AUD NZD GBP EUR DKK SEK NOK ISK CHF JPY CNY INR BRL MXN '+
  'PLN CZK HUF RON TRY RUB ZAR KRW HKD SGD AED ILS ARS CLP COP IDR THB TWD UAH'
).split(' '));

const aliases=new Map();
function group(key,words){
  for(const word of words.split(' ')) aliases.set(word,key);
}
group('%','percent procent prozent');
group('h','hour hours time timer stunde stunden heure heures hora horas');
group('day','day days dag dage tag tage jour jours día días');
group('year','year years år jahr jahre an ans année années año años');
group('people','person people persons personer mennesker personen menschen personnes personas');
group('kg','kilogram kilograms kilogramm kilogramme kilogrammes kilogramos');
group('g','gram grams gramm gramme grammes gramo gramos');
group('t','tonne tonnes tonnen tonelada toneladas');
group('m','meter meters metre metres mètre mètres metro metros');
group('km','kilometer kilometers kilometre kilometres kilomètre kilomètres kilómetro kilómetros');
group('L','liter liters litre litres litro litros');
group('EUR','euro euros');
group('dollar','dollar dollars dólares');
group('kr.','kr krone kroner kronor kronen couronnes coronas');
group('thousand','thousand thousands tusind tsd. tausend mille mil');
group('million','million millions millioner mio. mio millionen millón millones');
group('billion','billion billions milliard milliarder mia. mrd. milliarden milliards');

const scales=new Set(['thousand','million','billion']);
const atom=s=>symbols.has(s)?s:aliases.get(s.toLowerCase());

export function unitKey(s){
  const words=s.trim().replace(/\s+/g,' ');
  const ratio=words.match(/^(.*?)\s*\/\s*(.+)$/)||
    words.match(/^(?:(.+?) )?(?:per|pr\.|pro|par|por) (.+)$/i);
  if(ratio){
    const top=ratio[1]?atom(ratio[1]):'1';
    const bottom=atom(ratio[2])||(/^1(?:[., ]?000)+$/.test(ratio[2])&&ratio[2].replace(/\D/g,''));
    return top&&bottom?top+'/'+bottom:'';
  }
  const parts=words.split(' ').map(atom);
  if(parts.length===2&&parts.every(Boolean)&&parts.some(p=>scales.has(p))){
    return scales.has(parts[0])?parts.join(' '):parts.reverse().join(' ');
  }
  return atom(words)||'';
}

export function namedUnit(name){
  const ending=name.match(/\(([^()]*)\)$|\[([^\][]*)\]$|,\s*([^,]+(?:,\d{3})*)$/);
  const suffix=ending?.slice(1).find(Boolean)?.trim();
  if(suffix) return unitKey(suffix)?suffix:'';
  const last=name.split(/\s+/).at(-1);
  return symbols.has(last)&&!['A','B','K','V','W','J','L','in','bar'].includes(last)?last:'';
}

export function cellUnit(c){
  return c.unit||c.currency||(c.type==='percent'?'%':'');
}

export function unit(c){
  return cellUnit(c)||namedUnit(c.name);
}

export const percentage=c=>unitKey(unit(c))==='%';
