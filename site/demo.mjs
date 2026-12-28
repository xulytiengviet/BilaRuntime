import {runtime} from './wasm.mjs'
import kernel from './kernel.mjs'
const $=id=>document.getElementById(id)
const samples=[['Tiếng Việt','Tizb Vidf'],['Xin chào','Xin chaol'],['Đèn xanh','Denl xahp']]
function pack(t){
  const bytes=new Uint8Array(Math.ceil(t.length/5))
  t.forEach((v,i)=>bytes[Math.floor(i/5)]+=(v+1)*3**(4-i%5))
  return bytes
}
function buttons(id,items,fn){
  items.forEach(([name],i)=>{
    const el=document.createElement('button')
    el.textContent=name
    el.onclick=()=>{
      for(const b of $(id).children)b.setAttribute('aria-pressed',b===el)
      fn(items[i],i)
    }
    $(id).append(el)
  })
  $(id).firstChild.click()
}
buttons('samples',samples,([,s])=>{
  const bytes=[...new TextEncoder().encode(s)]
  const ids=bytes.flatMap(b=>[Math.floor(b/27),b%27])
  const trits=ids.map(i=>[Math.floor(i/9)-1,Math.floor(i/3)%3-1,i%3-1])
  const t=trits.flat(),w=pack(t)
  $('symbols').textContent=s
  $('pairs').textContent=bytes.map(b=>b.toString(27).padStart(2,'0').toUpperCase()).join(' ')
  $('first').textContent='Ký tự “'+s[0]+'” có giá trị '+bytes[0]+' = 27 × '+ids[0]+' + '+ids[1]+'. Mỗi byte dùng hai chữ số Base27.'
  $('digits').textContent=trits.map(a=>a.map(v=>['−','0','+'][v+1]).join('')).join(' ')
  $('packed').textContent=[...w].map(b=>b.toString(16).padStart(2,'0').toUpperCase()).join(' ')
  $('sizes').textContent=bytes.length+' byte UTF-8 → '+t.length+' trit → '+w.length+' byte T5 (hệ 16). Số vị trí đệm cuối là '+(5*w.length-t.length)+'.'
})
const layers=[
 ['CVNSS4.0 · Ký hiệu','Ứng dụng cung cấp adapter có phiên bản. CIR lưu văn bản nguồn và hình chiếu riêng. Trong ví dụ, “Tiếng Việt” được biểu diễn bằng “Tizb Vidf”.','CVNSS4.0-CIR/blob/main/src/cir.mjs'],
 ['CIR · Biểu diễn trung gian','Một nhánh chuyển ký hiệu qua UTF-8, Base27 và trit. Nhánh khác phân tích phép cộng calc.i32 có kiểm tra miền trước khi sinh mã. Việc chọn phép toán thuộc về ứng dụng.','BilaRuntime/blob/main/cir.mjs'],
 ['CDCABI · Hợp đồng dữ liệu','Quy định thứ tự trit, kích thước bộ đệm, các mã lỗi và phép toán tham chiếu. Bộ kiểm tra loại bỏ byte T5 sai quy cách trước khi gọi nhân tính toán.','CDCABI/blob/main/include/cdcabi.h'],
 ['C99 · Blood · LLVM','C99 là chuẩn đối chiếu. Blood xử lý từng nhóm năm trit rồi xử lý phần dư. Clang biên dịch nhân LLVM IR riêng. Bila-LLVM Lite đối chiếu đủ 27 mã pack.','BilaRuntime/tree/main/native'],
 ['Native · WebAssembly','Trên Linux x86-64, chọn cdc, blood hoặc llvm khi khởi tạo Runtime. Trên web, JavaScript truyền hai vùng nhớ cho nhân Blood và giải phóng sau mỗi phép tính.','BilaRuntime/blob/main/wasm.mjs'],
 ['TritProof · Kiểm chứng','Lớp kiểm chứng chạy song song với quá trình phát triển. Lean 4 kiểm tra chứng minh tham chiếu. Blood Verify sinh mẫu thử, còn CI đối chiếu kết quả các backend với phép toán độc lập.','TritProof']
]
buttons('layers',layers,([name,desc,path],i)=>{
  $('level').textContent=i===5?'KIỂM CHỨNG XUYÊN SUỐT':'TẦNG 0'+(i+1)
  $('name').textContent=name;$('detail').textContent=desc
  $('src').href='https://github.com/xulytiengviet/'+path
})
let dot
function run(){
  try{
    const m=JSON.parse($('message').value)
    if(m?.dialect!=='bila.dot.v1'||m.profile!=='T5-MSB')throw Error('Sai phiên bản hoặc quy ước T5.')
    const {x,weights:w}=m
    if(!Array.isArray(x)||!Array.isArray(w)||!x.length||x.length!==w.length||x.length>256)throw Error('Nhập hai mảng có cùng độ dài, từ 1 đến 256 phần tử cho bản web.')
    if(!x.every(v=>Number.isInteger(v)&&v>=-128&&v<128)||!w.every(v=>[-1,0,1].includes(v)))throw Error('Kiểm tra miền INT8 và trit −1, 0, 1.')
    const packed=pack(w)
    $('reply').textContent=dot(Int8Array.from(x),packed)
    $('math').textContent=x.map((v,i)=>v+' × ('+w[i]+')').join(' + ')
    $('status').textContent='BLOOD WASM · T5 ['+packed.join(', ')+']'
  }catch(e){
    $('reply').textContent='—';$('math').textContent=e instanceof SyntaxError?'Gói JSON sai cú pháp.':e.message
    $('status').textContent='TỪ CHỐI GÓI LỆNH'
  }
}
function reset(){
  const a=$('request').selectedIndex?[3,5]:[17,4]
  $('projection').textContent='CVNSS4.0 → Tihj togq '+a[0]+' val '+a[1]
  $('message').value=JSON.stringify({dialect:'bila.dot.v1',profile:'T5-MSB',x:a,weights:[1,1]},null,2).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g,'[$1, $2]')
  if(dot)run()
}
$('message').oninput=()=>{$('reply').textContent='—';$('math').textContent='Gửi lại để tính dữ liệu mới.';$('status').textContent=''}
$('send').disabled=true
$('request').onchange=$('reset').onclick=reset
reset()
try{
  dot=await runtime(Uint8Array.from(atob(kernel),v=>v.charCodeAt(0)))
  $('send').disabled=false;$('send').onclick=run
  run()
}catch{$('status').textContent='Trình duyệt chưa tải được Blood WebAssembly.'}
