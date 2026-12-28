#include "bila.h"
uint32_t bila_version(void) {
    return cdc_is_compatible(0x200, CDC_CAP_B27 | CDC_CAP_CRT108 |
        CDC_CAP_T5 | CDC_CAP_DOT_I8 | CDC_CAP_TENSOR_LAYOUT) ? BILA_ABI_V1 : 0;
}
const char *bila_backend(void) { return BACKEND; }
#ifdef KERNEL
extern int32_t bila_kernel(const int8_t *,size_t,const uint8_t *,size_t);
#ifdef BLOOD
extern uint32_t blood_last_trap_code(void);
#endif
#endif

int bila_dot(const int8_t *x,size_t n,const uint8_t *w,size_t len,int32_t *result) {
    if (!x || !w || !result) return CDC_INVALID;
    if (n > 16777215u) return CDC_RANGE;
    if (len != cdc_t5_size(n)) return CDC_CAPACITY;
    if (!n) { *result=0; return CDC_OK; }
#ifdef KERNEL
    uint64_t shape[] = {n};
    int status = cdc_tensor_validate(CDC_DTYPE_T5,shape,1,w,len);
    if (status) return status;
    int32_t value = bila_kernel(x,n,w,len);
#ifdef BLOOD
    if (blood_last_trap_code()) return BILA_BACKEND_ERROR;
#endif
    *result=value;
    return CDC_OK;
#else
    return cdc_t5_dot_i8(x,w,len,n,result);
#endif
}

int bila_matvec(const int8_t *x,const uint8_t *w,size_t len,size_t rows,
                size_t cols,int32_t *out,size_t cap) {
#ifndef KERNEL
    return cdc_t5_matvec_i8(x,w,len,rows,cols,out,cap);
#else
    if (!x || !w || !out || !rows || !cols) return CDC_INVALID;
    if (cols > 16777215u || rows > SIZE_MAX/sizeof(*out)) return CDC_RANGE;
    size_t stride = cdc_t5_size(cols);
    if (rows > SIZE_MAX/stride) return CDC_RANGE;
    if (len != rows*stride || cap < rows) return CDC_CAPACITY;
    uint64_t shape[] = {rows,cols};
    int status = cdc_tensor_validate(CDC_DTYPE_T5,shape,2,w,len);
    if (status) return status;
    for (size_t i=0; i<rows; i++) {
        int32_t value = bila_kernel(x,cols,w+i*stride,stride);
#ifdef BLOOD
        if (blood_last_trap_code()) return BILA_BACKEND_ERROR;
#endif
        out[i]=value;
    }
    return CDC_OK;
#endif
}
