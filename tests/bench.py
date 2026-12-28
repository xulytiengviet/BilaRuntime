import ctypes as c
import sys, statistics, time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from bila import Runtime,I
n = 65535
x = (c.c_int8*n)(*([7]*n))
w = (c.c_uint8*(n//5))(*([242]*(n//5)))
for name in sys.argv[1:]:
    r = Runtime(name)
    out = I()
    args = (x,n,w,len(w),c.byref(out))
    samples = []
    for _ in range(105):
        start = time.perf_counter_ns()
        status = r.kernel(*args)
        samples.append((time.perf_counter_ns()-start)/1000)
        if status or out.value!=n*7: raise RuntimeError('wrong result')
    data = sorted(samples[5:])
    print(name,'65535 trits, microseconds p50/p95',statistics.median(data),data[94])
