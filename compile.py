"""Compile a checked CVNSS-CIR calc expression into a standalone Blood cdylib."""
import ctypes
import pathlib
import subprocess
import sys
import tempfile

def compile_calc(source):
    root = pathlib.Path(__file__).resolve().parent
    code = subprocess.check_output(['node',root/'cir.mjs','blood',source],text=True)
    with tempfile.TemporaryDirectory() as directory:
        tmp = pathlib.Path(directory)
        (tmp/'package.blood').write_text('''Package {
    name: "bila"
    toolchain: "0.0.25"
    ffi: Ffi { symbols: ["bila_calc"] }
}
''')
        (tmp/'calc.blood').write_text(code)
        output = tmp/'libcalc.so'
        subprocess.run(['blood','build','bila','--emit','cdylib','--release','-o',output],cwd=tmp,check=True)
        lib = ctypes.CDLL(str(output))
        value = lib.bila_calc()
        if lib.blood_last_trap_code():
            raise RuntimeError('Blood trap')
        return value

if __name__=='__main__':
    print(compile_calc(sys.argv[1]))
