#ifndef BILA_H
#define BILA_H
#include "cdcabi.h"
#ifdef __cplusplus
extern "C" {
#endif
#define BILA_ABI_V1 0x10000u
#define BILA_BACKEND_ERROR (-4)
uint32_t bila_version(void);
const char *bila_backend(void);
/* Caller owns non-overlapping buffers. Output unchanged on failure. */
int bila_dot(const int8_t *x,size_t n,const uint8_t *w,size_t len,int32_t *result);
/* Each row has its own zero-padded final T5 byte. Discard outputs on error. */
int bila_matvec(const int8_t *x,const uint8_t *w,size_t len,size_t rows,
                size_t cols,int32_t *out,size_t cap);
#ifdef __cplusplus
}
#endif
#endif
