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
