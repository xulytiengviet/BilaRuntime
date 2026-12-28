; Internal kernel, 64-bit size_t. Host checks bounds, padding and nonzero n.
define i32 @bila_kernel(ptr readonly %x, i64 %n, ptr readonly %w, i64 %len) {
entry:
  br label %loop
loop:
  %i = phi i64 [0, %entry], [%next, %loop]
  %sum = phi i32 [0, %entry], [%acc, %loop]
  %j = udiv i64 %i, 5
  %k = urem i64 %i, 5
  %divs = extractelement <5 x i32> <i32 81,i32 27,i32 9,i32 3,i32 1>, i64 %k
  %wp = getelementptr i8, ptr %w, i64 %j
  %xp = getelementptr i8, ptr %x, i64 %i
  %b = load i8, ptr %wp
  %v = load i8, ptr %xp
  %byte = zext i8 %b to i32
  %input = sext i8 %v to i32
  %q = udiv i32 %byte, %divs
  %digit = urem i32 %q, 3
  %t = sub i32 %digit, 1
  %prod = mul nsw i32 %input, %t
  %acc = add nsw i32 %sum, %prod
  %next = add i64 %i, 1
  %done = icmp eq i64 %next, %n
  br i1 %done, label %exit, label %loop
exit:
  ret i32 %acc
}
