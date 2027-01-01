import {readFileSync} from 'node:fs';

const read=name=>readFileSync('examples/'+name+'.csv','utf8').trim();
const rows=name=>read('data/'+name).split('\n').slice(1).map(s=>s.split(','));
const csv=(head,body)=>[head,...body.map(r=>r.join(','))].join('\n');
const num=(v,n=1)=>Number(v).toFixed(n);
const wb='World Bank · WDI · CC BY 4.0 · 16 Dec 2026';
const ember='Ember · CC BY 4.0 · 31 Dec 2026';
const life=rows('oecd').map(([name,...values])=>[name,...values.map(v=>num(v,5))]);
const carbon=read('carbon').split('\n').slice(1).map(s=>s.split(','));
const earthquakes=rows('earthquakes').map(([time,lat,lon,mag,id])=>{
  const label=id==='official19600522191120_30'?'Chile · '+time.slice(0,10):'UTC '+time.slice(0,16).replace('T',' ');
  return [label,lat,lon,mag];
});
const energy=read('denmark-by-source').split('\n').slice(1).map(s=>s.split(',').slice(1).map(Number));
const total=row=>row.reduce((sum,v)=>sum+v,0);
const change=energy.at(-1).map((v,i)=>v-energy[0][i]);
const bridge=[['2000',num(total(energy[0]),2)],['Wind',num(change[0],2)],['Solar',num(change[1],2)],
  ['Bioenergy',num(change[3],2)],['Gas',num(change[5],2)],['Coal',num(change[6],2)],
  ['Other',num(change[2]+change[4]+change[7],2)],['2025',num(total(energy.at(-1)),2)]];
function step(kind,title,subtitle,data,options={}){
  return {kind,title,subtitle,data,options};
}

export const collection=[
  {id:'life',topic:'Life expectancy',source:wb,steps:[
    step('rank','South Korea climbed from 36th to sixth','Life expectancy at birth in today’s 38 OECD countries. Tap a line to follow another country.',
      csv('Country,1961,1970,1980,1990,2000,2010,2020,2024',life),{highlight:'South Korea',compareName:'South Korea'}),
    step('bars','Less than half a year separates the top three','Life expectancy at birth in years, 2024. The line marks the 38-country average.',
      csv('Country,Years',life.map(r=>[r[0],r.at(-1)])),{highlight:'South Korea',barGuide:'mean',decimals:2,topGap:3})
  ]},
  {id:'heat',topic:'Climate',source:'NASA GISTEMP v4 · Public domain · 28 Dec 2026',steps:[
    step('lines','2024 was the warmest year on record','Global annual temperature relative to the 1951–80 average, in °C. Complete years through 2025.',
      csv('Year,Global',rows('temperature').map(([y,v])=>[y,num(v,2)])),{decimals:2,markYears:[2024]})
  ]},
  {id:'age',topic:'Japan',source:wb,steps:[
    step('pyramid','In Japan, 13% of women are 80 or older','Share of each sex by age, from 1960 to 2025. The oldest group includes everyone aged 80 and up.',
      csv('Age,Year,Men,Women',rows('japan').map(([band,y,m,w])=>[band,y,num(m)+'%',num(w)+'%'])),{highlight:'80+'})
  ]},
  {id:'quakes',topic:'Earthquakes',source:'USGS · Public domain · 1 Jan 2027',steps:[
    step('places','The biggest quakes trace the Pacific rim','100 earthquakes of magnitude 8 or greater, 1900–2025. Each dot marks an epicentre.',
      csv('Event,Latitude,Longitude,Magnitude',earthquakes),{decimals:2,pacific:true,highlightFrom:9}),
    step('distribution','Only five reached magnitude 9','The same 100 earthquakes, grouped by magnitude. Each dot is one earthquake.',
      csv('Event,Magnitude',earthquakes.map(([event,,,mag])=>[event,mag])),{decimals:2,binWidth:.1,highlightFrom:9})
  ]},
  {id:'trains',topic:'Rail travel',source:'World Bank · UIC & OECD · CC BY 4.0 · 16 Dec 2026',steps:[
    step('climb','UK rail travel more than doubled by 2019','Billions of passenger-kilometres, 1995–2020. In the UK the total rose from 37.2 to 82.6 by 2019.',
      csv('Year,UK,France,Germany,Italy',rows('rail').map(([y,...v])=>[y,...v.map(x=>num(x/1000))])),{highlight:'UK',markYears:[2019,1995]})
  ]},
  {id:'power',topic:'Denmark',source:ember,steps:[
    step('waterfall','The fall in coal outweighed the rise in wind','Change in annual electricity generation, in TWh. Start with 2000 and follow each fuel to the 2025 total.',
      csv('Step,Change',bridge),{decimals:2})
  ]},
  {id:'births',topic:'Family size',source:wb,steps:[
    step('dots','South Korea fell below one birth per woman','Births per woman in 216 countries and territories with figures for both years. The rate fell in 215.',
      csv('Country,1960,2024',rows('fertility')),{highlight:'South Korea',decimals:2,pairedCloud:true})
  ]},
  {id:'carbon',topic:'Electricity',source:ember,steps:[
    step('scatter','Poland emitted over 16 times as much CO₂ per kWh as Sweden','Electricity in 2025. Circle area shows generation.',
      read('carbon'),{highlight:'Poland',compareName:'Sweden'}),
    step('zero','The median was 236 grams per kWh','Grams of CO₂ per kWh. Each dot stands for one of the 40 countries in this sample.',
      csv('Country,Grams',carbon.map(r=>[r[0],r[2]])),{highlight:'Poland',median:true})
  ]},
  {id:'cities',topic:'Where we live',source:wb,steps:[
    step('stream','The world became mostly urban in 2007','Share of the global population, 1960–2024. Each country sets its own definition of urban.',
      csv('Year,Urban,Rural',rows('cities').map(([y,v])=>[y,num(v)+'%',num(100-v)+'%'])),{highlight:'Urban',markYears:[2007]})
  ]}
];
