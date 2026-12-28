"""Linux x86-64 host for the BilaRuntime ABI v1."""
import ctypes as c
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
I, U, N, P = c.c_int32, c.c_uint32, c.c_size_t, c.c_void_p

class Runtime:
    def __init__(self, backend='cdc'):
        if backend not in ('cdc','llvm','blood'):
            raise ValueError('unknown backend')
        lib = c.CDLL(str(ROOT/'build'/f'lib{backend}.so'))
        def bind(name, restype, *args):
            f = getattr(lib, name)
            f.restype, f.argtypes = restype, args
            return f
        if bind('bila_version',U)() != 0x10000 or bind('bila_backend',c.c_char_p)() != backend.encode():
            raise RuntimeError('incompatible runtime')
        self.backend = backend
        self.kernel = bind('bila_dot',I,P,N,P,N,P)
        self.pack = bind('cdc_t5_pack',I,P,N,P,N)
        self.encode = bind('cdc_b27_encode',I,c.c_uint8,P)
        self.decode = bind('cdc_b27_decode',I,P,P)
        self.split = bind('cdc_crt_split',I,c.c_uint8,P,P)
        self.join = bind('cdc_crt_join',I,c.c_uint8,c.c_uint8,P)

    def dot(self, x, weights):
        n = len(x)
        if n != len(weights) or n > 16777215:
            raise ValueError('invalid dimension')
        for seq, lo, hi in ((x,-128,127),(weights,-1,1)):
            if any(type(v) is not int or not lo <= v <= hi for v in seq):
                raise ValueError('invalid element')
        a, w = (c.c_int8*n)(*x), (c.c_int8*n)(*weights)
        packed = (c.c_uint8*((n+4)//5))()
        result = I()
        if self.pack(w,n,packed,len(packed)):
            raise ValueError('pack failed')
        status = self.kernel(a,n,packed,len(packed),c.byref(result))
        if status:
            raise RuntimeError(f'{self.backend} status {status}')
        return result.value

if __name__ == '__main__':
    import argparse, sys
    p = argparse.ArgumentParser()
    p.add_argument('--backend',choices=['cdc','llvm','blood'],default='cdc')
    args = p.parse_args()
    ir = json.load(sys.stdin)
    if ir.get('dialect') != 'bila.dot.v1' or ir.get('profile') != 'T5-MSB':
        p.error('expected bila.dot.v1, T5-MSB')
    print(json.dumps(dict(backend=args.backend, result=Runtime(args.backend).dot(ir['x'],ir['weights']))))
