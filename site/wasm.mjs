// Instantiate a local, trusted Blood module once and reuse it for synchronous calls.
export async function runtime(bytes) {
  const {instance:{exports:e}} = await WebAssembly.instantiate(bytes,{});
  e.__wasm_call_ctors?.();
  return function dot(x,w) {
    if (!(x instanceof Int8Array) || !(w instanceof Uint8Array))
      throw new TypeError('expected Int8Array and Uint8Array');
    const n = x.length;
    if (n > 16777215 || w.length !== Math.ceil(n/5) ||
        w.some(b=>b>242) || (n%5 && w.at(-1)%3**(5-n%5)))
      throw new RangeError('invalid T5');
    if (!n) return 0;
    const size = n+w.length;
    const p = e.blood_alloc(size,16)>>>0;
    if (!p) throw new Error('allocation failed');
    try {
      const memory = new Uint8Array(e.memory.buffer);
      memory.set(x,p);
      memory.set(w,p+n);
      return e.bila_kernel(p,n,p+n,w.length);
    } finally {
      e.blood_free(p,size);
    }
  };
}
