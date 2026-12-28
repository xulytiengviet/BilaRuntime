CDC = deps/CDCABI
LITE = deps/Bila-llvm/mlir/examples/cvnss/lite/main.cpp
CCFLAGS = -std=c99 -O3 -Wall -Wextra -fPIC -I$(CDC)/include
SOURCES = native/runtime.c $(CDC)/src/cdcabi.c
INPUTS = $(SOURCES) native/bila.h $(CDC)/include/cdcabi.h
.PHONY: all test blood proof bench clean
all: build/libcdc.so build/libllvm.so build/bila-lite
build:
	mkdir -p build
build/bila-lite: $(LITE) | build
	$(CXX) -std=c++17 -O2 $< -o $@
build/libcdc.so: $(INPUTS) | build
	$(CC) $(CCFLAGS) -DBACKEND='"cdc"' -shared $(SOURCES) -o $@
build/dot.o: native/dot.ll | build
	clang -O3 -fPIC -c $< -o $@
build/libllvm.so: $(INPUTS) build/dot.o
	$(CC) $(CCFLAGS) -DBACKEND='"llvm"' -DKERNEL -shared $(SOURCES) build/dot.o -o $@
build/libkernel.so: $(wildcard blood/*.blood) | build
	cd blood && blood pkg lock && blood test && blood build bila --release --emit cdylib -o ../$@
build/libblood.so: $(INPUTS) build/libkernel.so
	$(CC) $(CCFLAGS) -DBACKEND='"blood"' -DKERNEL -DBLOOD -shared $(SOURCES) -Lbuild -lkernel -Wl,-rpath,'$$ORIGIN',-z,defs -o $@
test: all
	python3 tests/check.py cdc llvm
	node tests/cir.mjs
blood: all build/libblood.so
	python3 tests/check.py cdc llvm blood
proof:
	cd deps/TritProof && python3 tritproof.py verify
bench: all
	python3 tests/bench.py cdc llvm
clean:
	rm -rf build
.PHONY: wasm
wasm: | build
	cd blood && blood pkg lock && blood build bila --target wasm32-unknown-unknown --release --emit cdylib -o ../build/bila.wasm
	node tests/wasm.mjs
