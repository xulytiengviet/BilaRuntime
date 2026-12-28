# BilaRuntime ABI v1

The supported native target is Linux x86-64, System V, 64-bit size_t. Include [native/bila.h](native/bila.h) and the pinned cdcabi.h. Resolve each shared object's symbols through its own local handle. Keep libkernel.so beside libblood.so. Use trusted libraries only.

## Contract

- Check bila_version() == 0x10000 and the exact name from bila_backend() before use. V1 preserves symbol signatures, error meanings, element order and padding. Incompatible changes require a new major ABI.
- CDCABI interface 0x200 supplies B27, CRT108, T5, dot and tensor validation. B27-ALPHA maps a..z and space to 0..26. B27-BYTEPAIR-v1 maps a byte to quotient and remainder modulo 27 in 0..9,A..Q. Only numeric IDs share the balanced representation 13 + 9h + 3m + l.
- T5-MSB uses digits trit+1, most significant first. Five digits per byte, 0..242. Unused low digits must be zero. Each row starts on a byte boundary. Store the actual column count. The CLI receives unpacked trits and packs them through CDCABI.
- Inputs are signed INT8, accumulation is exact signed INT32 up to 16,777,215 columns. Non-null, distinct, correctly sized buffers are mandatory. Callers own storage throughout a synchronous call. Empty dot returns zero. Matrix rows and columns must be positive, output capacity is in elements.
- Status 0 means success. -1 invalid argument, -2 length/capacity, -3 range or encoding, -4 Blood trap. Discard matrix outputs on any failure. No retries through another backend.
- Only the public host entry points validate the full contract. Never call internal bila_kernel on unchecked data. Browser clients use wasm.mjs for checked dot only.
- The additive bila.dot.v1 message is local to this repo. Upstream calc.i32 is a separate typed addition DSL. The compiler accepts only the parsed operands, never raw program text. The Lite CLI emits constant pack IR and is tested independently of native/dot.ll.

## Adding a backend

Implement the internal function declared in native/runtime.c. Link with KERNEL defined and a unique BACKEND string. Register the exact name in bila.py and add a build target. Test with python3 tests/check.py cdc NAME and node tests/cir.mjs cdc NAME. Run the common benchmark and proof gates before promotion. Keep auxiliary codecs on the pinned CDCABI contract.

## Evidence boundaries

CI exercises 27 pack IDs, 108 CRT residues, 1,280 single-byte/length combinations per backend, 2,160 seeded vectors, row padding, invalid output capacity and malformed matrices. Blood Verify reconstructs random valid bytes. WASM has its own one-byte tests and large allocation. The optional upstream B27-G2P suite needs a separately authorized converter checkout and is excluded. Browser and Windows compatibility require separate validation.
