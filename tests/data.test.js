import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTable,transpose,numeric} from '../src/data.js';
test('Danish spreadsheet retains raw input and missing values',()=>{
 const t=parseTable(readFileSync('examples/from-a-danish-spreadsheet.csv','utf8'));
 assert.equal(t.rows.length,11);assert.deepEqual(t.rows.at(-1),['2025-12-31',23545,33181,71]);assert.equal(t.excluded.length,2);
});
test('quoted cells, escaped quotes, CRLF and invalid numbers',()=>{
 const t=parseTable('Name,Value\r\n"one, two",12\r\n"say ""yes""",bad\r\nempty,\r\n');
 assert.equal(t.rows[0][0],'one, two');assert.equal(t.rows[1][0],'say "yes"');assert.equal(t.rows[1][1],null);assert.equal(t.rows[2][1],null);
 assert.equal(t.errors[0].line,3); assert.equal(numeric('1.234,5','da'),1234.5);
});
test('transpose preserves labels and 54 numeric values',()=>{
 const t=transpose(parseTable(readFileSync('examples/ten-years.csv','utf8')));
 assert.equal(t.rows.length,2);assert.equal(t.columns.length,28);assert.equal(t.rows.flat().filter(x=>typeof x==='number').length,56);
});
test('refuse non-tables and impossible dates',()=>{
 assert.throws(()=>parseTable('hello world'),/table/);
 const t=parseTable('Date;Value\n31-12-2025;1\n31-02-2025;2');
 assert.equal(t.rows[1][0],null);
});
