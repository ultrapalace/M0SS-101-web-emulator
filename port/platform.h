#ifndef WEB_PLATFORM_H
#define WEB_PLATFORM_H
#include <math.h>
#include <stdint.h>
#include <stdbool.h>
#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#define min(a,b) ((a)<(b)?(a):(b))
#define max(a,b) ((a)>(b)?(a):(b))
#include "../vendor/firmware/dsp.h"
#include "../vendor/firmware/midi.h"
#include "../vendor/firmware/gpio.h"
#include "../vendor/firmware/flash.h"
#include "../vendor/firmware/rgb_led.h"
uint64_t bflb_mtimer_get_time_us(void);
void bflb_mtimer_delay_ms(int);
int bflb_flash_read(uint32_t,void*,size_t);
int bflb_flash_write(uint32_t,const void*,size_t);
int bflb_flash_erase(uint32_t,size_t);
void GLB_SW_System_Reset(void);
void handle_encoder_press(bool);
void reset_ccs(void);
void handle_midi(uint8_t*,uint8_t);
void process_buttons(void);
void on_encoder(bool);
#endif
