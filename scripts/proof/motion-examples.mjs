import {readFileSync} from 'node:fs';
import {parseTable} from '../../src/data.js';

export function example(kind,name,title,subtitle,percent=false){
  const original=readFileSync('examples/'+name+'.csv','utf8');
  return {title,subtitle,source:'Ember, CC BY 4.0',options:{kind,percent},table:parseTable(original)};
}
export const examples=[
  example('climb','all-countries','Wind and solar now supply 71% of Danish electricity','Share of generation across 40 European countries, 2000–2025.',true),
  example('zero','all-countries','Europe moved away from zero','Each dot is a country. The trail shows four years of change in the share of wind and solar.',true),
  example('stream','denmark-by-source','Denmark let go of coal','Electricity by source, in terawatt-hours.'),
  example('lights','denmark-by-source','Wind took the lead in Denmark','Share of electricity generation by source.'),
  example('flow','mix-2025','Eight countries, eight power mixes','Electricity sources as a share of each country’s generation in 2025.',true)
];
