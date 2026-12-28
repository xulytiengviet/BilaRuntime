import {runtime} from '../wasm.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
const bytes = readFileSync('build/bila.wasm');
const dot = await runtime(bytes);
const values = Int8Array.of(-128,127,1,-5,8);
for(let n=1;n<=5;n++) for(let b=0;b<256;b++) {
  const x = values.slice(0,n), w = Uint8Array.of(b);
  if (b>242 || b%3**(5-n)) assert.throws(()=>dot(x,w),RangeError);
  else assert.equal(dot(x,w),x.reduce((s,v,i)=>s+v*(Math.floor(b/3**(4-i))%3-1),0));
}
assert.equal(dot(new Int8Array(100001).fill(-128),new Uint8Array(20001)),12800128);
console.log('WASM PASS, raw/gzip bytes',bytes.length,gzipSync(bytes).length);
