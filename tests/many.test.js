import test from 'node:test';
import {many} from '../scripts/many/run.mjs';

test('200 seeded tables at three widths across all 14 chart types',()=>many(200));
