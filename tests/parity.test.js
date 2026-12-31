import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('help inventory accounts for all supplied lines and cites evidence for every can',()=>{
  const text=readFileSync('parity.md','utf8');
  const rows=text.split('\n').filter(line=>/^\| \d+ \|/.test(line));
  assert.equal(rows.length,638);
  const counts={can:0,partly:0,cannot:0,'does not apply':0};
  rows.forEach((row,i)=>{
    const [,id,,status,reason]=row.split('|').map(s=>s.trim());
    assert.equal(+id,i+1);
    assert.ok(Object.hasOwn(counts,status));
    assert.ok(reason.length>5);
    if(status==='can'){
      const refs=reason.match(/(?:scripts\/proof\/job\d+\.mjs|tests\/\w+\.test\.js)/g);
      assert.ok(refs,id);
      for(const path of refs) assert.ok(readFileSync(path,'utf8').length);
    }
    counts[status]++;
  });
  for(const [status,n] of Object.entries(counts)) assert.ok(text.includes('**'+status+'** '+n+'\n'));
  assert.equal(text.split('\n').filter(s=>/^\d+\. /.test(s)).length,10);
});
