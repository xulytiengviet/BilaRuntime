// CVNSS4.0-CIR byte-pair digits are positional IDs, never CDC alphabet bytes.
import * as cir from './deps/CVNSS4.0-CIR/src/cir.mjs';
import {pathToFileURL} from 'node:url';

export async function project(source, adapter) {
  const symbol = await cir.projectVietnamese(source,adapter);
  const digits = cir.encode27(cir.textBytes(symbol.projected));
  const weights = Array.from(digits,d => cir.symbolTrits(cir.ALPHABET.indexOf(d))).flat();
  return {symbol, digits, weights, profile:'B27-BYTEPAIR-v1'};
}

export function dotIR(projection,x) {
  if (projection.profile !== 'B27-BYTEPAIR-v1' || x.length !== projection.weights.length)
    throw new Error('profile or dimension mismatch');
  return {dialect:'bila.dot.v1',profile:'T5-MSB',x,weights:projection.weights};
}

export function compile(source,target) {
  const ir = cir.parseCalc(source);
  if (target === 'mlir') return cir.lowerMLIR(ir).code;
  if (target !== 'blood') throw new Error('unsupported target');
  const [a,b] = ir.operands;
  return `namespace bila\npriv fn calc() -> i32 { ${a} + (${b}) }\n@export("bila_calc")\npub fn evaluate() -> i32 { calc() }\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.stdout.write(compile(process.argv[3],process.argv[2]));
