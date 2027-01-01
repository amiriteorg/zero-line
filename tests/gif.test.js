import test from 'node:test';
import assert from 'node:assert/strict';
import {writer,gifSize} from '../src/film/gif.js';
test('GIF89a loop, dimensions and duration limits',()=>{
  const gif=writer(4,3);
  gif.add(new Uint8Array(4*3*4),10);
  const bytes=Buffer.from(gif.finish());
  assert.equal(bytes.subarray(0,6).toString(),'GIF89a');
  assert.equal(bytes.readUInt16LE(6),4);
  assert.equal(bytes.readUInt16LE(8),3);
  assert.equal(bytes.at(-1),59);
  assert.ok(bytes.includes('NETSCAPE2.0'));
  assert.equal(gifSize({width:1920,height:1080,frames:300}).width,480);
  assert.equal(gifSize({width:1080,height:1920,frames:6000}).count,150);
});
