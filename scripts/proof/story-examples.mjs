import {csv} from './tools.mjs';

export const source='Ember · Yearly Electricity Data · CC BY 4.0';
const denmark=csv('denmark-by-source');
const power=['Year,Wind,Coal,Solar',...denmark.map(r=>[r[0],r[1],r[7],r[2]].join(','))].join('\n');
const generation='Electricity generated in Denmark · TWh';
const countries=['Poland','Sweden'];
function values(file,column,suffix=''){
  const rows=csv(file);
  return countries.map(name=>rows.find(r=>r[0]===name)[column]+suffix);
}
function comparison(label,column,suffix=''){
  const numbers=values('carbon',column,suffix);
  return ['Country,'+label,...countries.map((name,i)=>name+','+numbers[i])].join('\n');
}
const fuels=['Source,Poland,Sweden',...['Coal','Nuclear','Hydro'].map((name,i)=>
  [name,...values('mix-2025',[8,6,3][i],'%')].join(','))].join('\n');

export const stories=[
  {name:'wind',night:true,steps:[
    {title:'When coal dwarfed wind',sentence:'In 2000, Danish coal plants generated nearly four times as much electricity as the country’s wind turbines.',
      description:'In 2000, coal supplied 16.67 TWh, wind 4.24 TWh and solar 0.00 TWh.',
      subtitle:generation,kind:'Bars',data:power,year:2000},
    {title:'The year wind took the lead',sentence:'Wind edged past coal in 2014. Coal never caught up again.',
      description:'In 2014, wind reached 13.08 TWh, above coal at 11.06 TWh. Solar supplied 0.60 TWh.',
      subtitle:generation,kind:'Lines',year:2014},
    {title:'Now even solar beats coal',sentence:'By 2025, solar panels alone generated more than five times as much electricity as coal in Denmark.',
      description:'In 2025, wind generated 19.05 TWh, solar 4.50 TWh and coal 0.82 TWh.',
      subtitle:generation,kind:'Lines',year:2025,highlight:'Solar'}
  ]},
  {name:'twins',night:false,steps:[
    {title:'Which grid is cleaner?',sentence:'Poland and Sweden each got a quarter of their electricity from wind and sun in 2025. Would you expect similar emissions?',
      description:'In 2025, the wind and solar shares were 25.2% in Poland and 25.4% in Sweden.',
      highlight:'Poland',subtitle:'Wind and solar share of electricity · 2025',kind:'Bars',data:comparison('Wind and solar',1,'%')},
    {title:'A sixteenfold gap',sentence:'For every kilowatt-hour generated, Poland emitted the equivalent of 591 grams of CO₂. In Sweden the figure was just 36.',
      description:'In 2025, greenhouse gas emissions per kilowatt-hour were just over sixteen times as high in Poland as in Sweden.',
      subtitle:'Grams of CO₂ equivalent per kWh · 2025',kind:'Columns',data:comparison('Carbon intensity',2)},
    {title:'Look at the other three quarters',sentence:'Coal supplied half of Poland’s electricity. In Sweden, dams and nuclear plants supplied two thirds of the total.',
      description:'Coal, nuclear power and hydro supplied 50.6%, 0% and 1% in Poland, compared with 0%, 27.4% and 40% in Sweden.',
      subtitle:'Share of all electricity · 2025',kind:'Grouped columns',data:fuels,colors:['#2457ad','#636369']}
  ]}
];
