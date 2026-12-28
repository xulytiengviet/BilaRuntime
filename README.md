# BilaRuntime 1.0.0

[![Kiểm chứng](https://github.com/xulytiengviet/BilaRuntime/actions/workflows/blood.yml/badge.svg)](https://github.com/xulytiengviet/BilaRuntime/actions/workflows/blood.yml)

Runtime cho tích vô hướng và nhân ma trận–vector INT8 × tam phân đóng gói T5. **ABI v1** áp dụng cho Linux x86-64. Backend mặc định là CDCABI C99. Chọn Blood hoặc LLVM cho từng đối tượng Runtime, kể cả trong cùng một tiến trình. Khi backend yêu cầu bị thiếu, ứng dụng báo lỗi.

## Chạy từ mã nguồn

Ubuntu 24.04 hoặc WSL2 x86-64, Git, Make, GCC/G++, Clang 18, Python 3.10+, Node 22+. Cài [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25) và wasm-ld để xây hai đích Blood. Dùng Lean 4.19.0 cho kiểm chứng. CI ghi chi tiết [các bước cài đặt](.github/workflows/blood.yml).

```sh
git clone https://github.com/xulytiengviet/BilaRuntime.git
cd BilaRuntime
python3 bootstrap.py
make test
make blood
make wasm
make proof
python3 tests/bench.py cdc llvm blood
```

Lần đầu cần mạng để lấy các phụ thuộc theo [commit đã ghim](versions.json) và thư viện kiểm thử Blood. Sau khi build, các phép tính chạy cục bộ. Khi thay đổi phiên bản phụ thuộc, dùng checkout sạch. Bootstrap từ chối tự ghi đè checkout có chỉnh sửa.

```python
from bila import Runtime

for name in ("cdc", "llvm", "blood"):
    rt = Runtime(name)
    print(name, rt.dot([3,4,5], [1,0,-1]))  # -2
    print(rt.matvec([1,2,3,4,5,6], bytes([242,162,0,0]), 2))  # [21, -21]
```

```sh
echo '{"dialect":"bila.dot.v1","profile":"T5-MSB","x":[3,4,5],"weights":[1,0,-1]}' | python3 bila.py --backend blood
node cir.mjs mlir '17 + -4'
node cir.mjs blood '17 + -4'
python3 compile.py '17 + -4'  # 13
```

## Phân công giữa các kho

| Thành phần | Phạm vi thực thi |
|---|---|
| CVNSS4.0 | Ứng dụng cung cấp adapter có version và encode. CIR giữ nguồn gốc để phục hồi văn bản. |
| [CVNSS4.0-CIR](https://github.com/xulytiengviet/CVNSS4.0-CIR) | [cir.mjs](cir.mjs) chuyển hình chiếu tiếng Việt thành byte UTF-8, cặp Base27 và trit. Trình biên dịch chấp nhận hai số nguyên i32 cộng nhau, kiểm tra tràn rồi sinh MLIR hoặc Blood. |
| [CDCABI](https://github.com/xulytiengviet/CDCABI) | Chuẩn C cho đóng gói, kiểm tra tensor, Base27, CRT108 và phép toán tham chiếu. |
| [Bila-LLVM](https://github.com/xulytiengviet/Bila-llvm) | Build Lite và đối chiếu pack cùng LLVM IR cho đủ 27 mã. Backend tính toán dùng [LLVM IR riêng](native/dot.ll) qua Clang. |
| [Blood](https://github.com/anomalyco/blood) | [Nhân T5](blood/kernel.blood) biên dịch native và WASM, kiểm thử property 4.096 mẫu. [compile.py](compile.py) biên dịch và gọi hàm i32 qua C ABI. |
| [TritProof](https://github.com/xulytiengviet/TritProof) | Chạy bộ tham chiếu Lean 4, Python, C và JS. Bootstrap đối chiếu phiên bản CDCABI với manifest của TritProof. |

### Tiếng Việt

```js
import {project, dotIR} from './cir.mjs'
// adapter do ứng dụng cung cấp, dùng bản chuyển đổi được phép sử dụng.
const projection = await project('Tiếng Việt', adapter)
const ir = dotIR(projection, Array(projection.weights.length).fill(1))
console.log(JSON.stringify(ir))
```

Kết quả dot là số học trên trit. Tính tương đương ngôn ngữ cần đánh giá riêng. Kiểm thử tích hợp dùng adapter đồng nhất. Dữ liệu nguồn trong sidecar có thể chứa thông tin riêng tư. Chỉ chuyển phần IR cần tính toán cho bên nhận.

### WebAssembly

Tải artifact **verification** từ lần chạy CI đạt, giải nén và kiểm tra bằng `sha256sum -c build/SHA256SUMS`. Hoặc dùng `make wasm` để tự build. Phục vụ hai tệp qua HTTP cùng nguồn.

```js
import {runtime} from './wasm.mjs'
const dot = await runtime(await (await fetch('./build/bila.wasm')).arrayBuffer())
console.log(dot(Int8Array.of(3,4,5), Uint8Array.of(189))) // -2
```

## Đo lường và giới hạn

[Lần chạy đối chiếu](https://github.com/xulytiengviet/BilaRuntime/actions/runs/52240845573) trên GitHub Actions Ubuntu x64, 65.535 trit đã đóng gói, mọi trọng số +1, đầu vào 7. Đo 100 lượt qua ctypes sau 5 lượt làm nóng, gồm kiểm tra buffer. Thời gian tính bằng µs.

| Backend | p50 | p95 |
|---|---:|---:|
| CDCABI | 126,89 | 135,06 |
| LLVM | 160,54 | 169,15 |
| Blood | 84,47 | 92,18 |

WASM 3.318 byte, gzip 1.692 byte trong lần chạy này. Kết quả phụ thuộc CPU, dữ liệu và tải runner. Chưa đo suy luận LLM, TTS hoặc toàn bộ corpus.

Xem [hợp đồng v1](ABI.md) trước khi viết backend. Phạm vi ổn định là giao diện host và quy ước dữ liệu đã mô tả. Blood còn pre-alpha. TritProof xác nhận mô hình tham chiếu, chưa chứng minh mã máy, an toàn bộ nhớ hoặc toàn bộ adapter. Windows native, ARM, ESP32, mô hình AI và chứng nhận LTS nằm ngoài phạm vi 1.0. Mỗi phụ thuộc giữ điều kiện sử dụng riêng.
