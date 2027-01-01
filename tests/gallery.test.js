import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';

test('gallery contains nine standalone exports with checked headlines',()=>{
  const text=readFileSync('examples/gallery.html','utf8');
  const charts=[...text.matchAll(/<script type="application\/json">(.+?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  assert.equal(charts.length,9);
  assert.ok(text.includes('<iframe')&&text.includes('When coal dwarfed wind')&&text.includes('Now even solar beats coal'),'The wind story opens inside the gallery');
  assert.equal(charts[3].table.columns[charts[3].options.stackFocus].name,'Hydro');
  assert.ok(charts.every(c=>c.options.description&&c.source.includes('Ember')));
  const rows=charts.map(c=>c.table.rows);
  const claims=[
    ['71%',rows[0].at(-1)[1]===71],
    ['Three countries',rows[1].filter(r=>r[1]>60).length===3],
    ['Luxembourg',rows[2][0][0]==='Luxembourg'&&rows[2][0][2]-rows[2][0][1]===49.3],
    ['Norway',rows[3].find(r=>r[0]==='Norway')[1]===89.9],
    ['2014',rows[4].find(r=>r[1]>r[2])[0]===2014],
    ['4.5',rows[5].at(-1)[2]===4.5],
    ['2024',rows[6].reduce((a,b)=>a[1]>b[1]?a:b)[0]===2024],
    ['Poland',rows[7].find(r=>r[0]==='Poland')[2]>16*rows[7].find(r=>r[0]==='Sweden')[2]],
    ['Albania',rows[8].reduce((a,b)=>a[3]<b[3]?a:b)[0]==='Albania']
  ];
  for(const [index,[phrase,valid]] of claims.entries()){
    assert.ok(charts[index].title.includes(phrase)&&valid,charts[index].title);
  }
  assert.doesNotMatch(text,/localStorage|<script src=|<link rel="stylesheet"/);
});
