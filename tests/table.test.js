import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {readerTable} from '../src/table.js';
test('a trailing non-year field cannot be interpreted as a trend header after edits',()=>{
  const table=parseTable('Name,Code,Value,2024,<img src=x>\nNorth,AA,3,4,5');
  const html=readerTable({table,options:{}});
  assert.ok(!html.includes('<img')&&html.includes('&lt;img'));
});
