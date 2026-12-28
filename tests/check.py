import ctypes as c
import random, subprocess, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from bila import Runtime, I

if not __debug__:
    raise SystemExit('assertions required')
runtimes = [Runtime(name) for name in sys.argv[1:]]
assert runtimes
lite = 'build/bila-lite'
for i,ch in enumerate(b'abcdefghijklmnopqrstuvwxyz '):
    t, decoded = (c.c_int8*3)(), c.c_ubyte()
    r = runtimes[0]
    assert r.encode(ch,t)==0 and r.decode(t,c.byref(decoded))==0 and decoded.value==ch
    assert int(subprocess.check_output([lite,'pack',*map(str,t)]))==i
    code = subprocess.check_output([lite,'emit-llvm',*map(str,t)],text=True)
    assert f'ret i32 {i}\n' in code
for i in range(108):
    a,b,v = c.c_ubyte(),c.c_ubyte(),c.c_ubyte()
    assert r.split(i,c.byref(a),c.byref(b))==0
    assert (a.value,b.value)==(i%4,i%27)
    assert r.join(a,b,c.byref(v))==0 and v.value==i

for r in runtimes:
    x = (c.c_int8*5)(-128,127,-1,0,1)
    for n in range(1,6):
        for b in range(256):
            w = c.c_ubyte(b)
            out = I(999)
            rc = r.kernel(x,n,c.byref(w),1,c.byref(out))
            if b>242 or b%3**(5-n):
                assert (rc,out.value)==(-3,999)
            else:
                expected = sum(x[j]*(b//3**(4-j)%3-1) for j in range(n))
                assert (rc,out.value)==(0,expected)
    for a,n,size,err in [(None,1,1,-1),(x,5,0,-2),(x,16777216,1,-3)]:
        out = I(999)
        assert r.kernel(a,n,c.byref(w),size,c.byref(out))==err and out.value==999
    for a,b in [([1],[]),([128],[0]),([True],[1]),([0],[2])]:
        try: r.dot(a,b)
        except ValueError: continue
        raise AssertionError('accepted invalid input')
    assert r.dot([],[])==0
    rng = random.Random(108)
    count = 0
    for n in [1,4,5,6,31,32,33,255,256,257,1024,4097]*180:
        a = rng.choices(range(-128,128),k=n)
        b = rng.choices((-1,0,1),k=n)
        assert r.dot(a,b)==sum(u*v for u,v in zip(a,b))
        count += n
    print(r.backend,'PASS 1280 byte/length pairs, 2160 vectors,',count,'elements')
    assert r.matvec([1,2,3,4,5,6],bytes([242,162,0,0]),2)==[21,-21]
    for cols in range(1,34):
        a = rng.choices(range(-128,128),k=cols)
        matrix = [rng.choices((-1,0,1),k=cols) for _ in range(13)]
        packed = bytes(sum((v+1)*3**(4-j) for j,v in enumerate(row[i:i+5]))
                       for row in matrix for i in range(0,cols,5))
        assert r.matvec(a,packed,13)==[sum(u*v for u,v in zip(a,row)) for row in matrix]
    out = (I*2)(777,777)
    assert r.matrix(x,bytes([0,243]),2,2,5,out,2)==-3 and list(out)==[777,777]
    assert r.matrix(x,bytes([0,0]),2,2,5,out,1)==-2 and list(out)==[777,777]
    print(r.backend,'matvec PASS')

try:
    Runtime('../cdc')
except ValueError:
    pass
else:
    raise AssertionError('bad backend accepted')
