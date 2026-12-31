import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {scalePolicy,suggestion} from '../src/suggest.js';
import {prepare,frame} from '../src/motion/frame.js';
import {readerTable} from '../src/table.js';

const cases=[
  ['survey','Svar;2021;2025\nJeg cykler på arbejde, også når det regner;41,5 %;47,2 %\nAldrig;12,3 %;14,7 %',
    'arrows',['%','%'],['47,2 %','14,7 %']],
  ['places','Place;2021;2025\nPortland, Oregon;600;630\nPortland, Maine;68;69',
    'arrows',['',''],['630','69']],
  ['surnames','Name;2021;2025\nJensen, Mette;13;15\nHolm, Peter;20;21',
    'arrows',['',''],['15','21']],
  ['leaders','Party;2021;2025\nRed (Smith);20.5;22\nBlue (Jones);30;28',
    'arrows',['',''],['22.0','28']],
  ['weather across','Reading;2021;2025\nRain, mm;726;744\nTemperature, °C;8.5;9\nSun, hours;1800;1905',
    'small',['mm','°C','hours'],['744 mm','9.0 °C','1,905 hours']],
  ['weather down','Month,Rain (mm),Temperature (°C)\nJanuary,30,6.5\nFebruary,40,9',
    'small',['mm','°C'],['40 mm','9.0 °C']],
  ['counts and shares','Year;Medlemmer;Andel (%)\n2021;60;20\n2025;66;22',
    'small',['','%'],['66','22%']],
  ['leader heading','Party (leader);2021;2025\nRed (Smith);21;22\nBlue;23;20',
    'arrows',['',''],['22','20']]
];

for(const [title,text,kind,symbols,values] of cases){
  test(title+' keeps units with the observations',()=>{
    const table=parseTable(text);
    assert.deepEqual(table.errors,[]);
    assert.deepEqual(scalePolicy(table).symbols,symbols);
    assert.equal(suggestion(table)[0],kind);
    const project={title,table,options:{kind}};
    const f=frame(prepare(project),320,680,{still:true});
    const shown=f.items.filter(t=>t.role==='value').map(t=>t.label);
    assert.deepEqual(shown.sort(),values.slice().sort());
    const html=readerTable(project,false);
    for(const v of values) assert.ok(html.includes('>'+v.replace(/(\d)%/,'$1 %')+'</td>'),v);
  });
}
