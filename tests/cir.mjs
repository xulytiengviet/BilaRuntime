import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {project,dotIR,compile} from '../cir.mjs';
import * as cir from '../deps/CVNSS4.0-CIR/src/cir.mjs';
const bytes = Uint8Array.from({length:256},(_,i)=>i);
assert.deepEqual(cir.decode27(cir.encode27(bytes)),bytes);
assert.throws(()=>compile('2147483647 + 1','blood'));
assert.throws(()=>compile('1 + 2; exit','mlir'));
assert.match(compile('-1 + 3','mlir'),/arith.addi/);
await assert.rejects(project('Việt Nam'));
const source = 'Tiếng Việt • Đường đến Bến Tre';
const p = await project(source,{version:'fixture-only',encode:s=>s});
assert.equal(cir.recoverVietnamese(p.symbol),source);
assert.equal(cir.bytesText(cir.decode27(p.digits)),source);
const x = p.weights.map((_,i)=>i%127);
const ir = dotIR(p,x);
for (const backend of process.argv.slice(2).length ? process.argv.slice(2) : ['cdc','llvm']) {
  const result = JSON.parse(execFileSync('python3',['bila.py','--backend',backend],{input:JSON.stringify(ir)}));
  assert.equal(result.result,x.reduce((s,v,i)=>s+v*p.weights[i],0));
  assert.equal(result.backend,backend);
}
console.log('CIR bridge PASS');
