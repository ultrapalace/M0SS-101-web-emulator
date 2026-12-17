#include "platform.h"
#include "../vendor/firmware/m0s.h"
#define FLASH_BASE 0x378000
#define FLASH_SIZE 0x80000
static uint8_t flash_bytes[FLASH_SIZE];
static uint32_t flash_revision;
static double clock_us=100000;
bool is_initial_boot=false;
bool test_mode=false;
extern struct pixel_t pixel_buf[37];
extern uint8_t button_state[27],button_pushes[27];
extern uint64_t button_time[27];
extern size_t note_lifo_p;
extern bool encoder_pressed;
extern int cur_midi_chan;
extern int cur_disp_num;
static mydsp engine;
static float samples[256];
static float *outputs[]={samples};
static float output_half[128];
static int phase=0;
static int reset_pending=0;
void extract(const char*,float*,float,float,float,float);
void declare(UIGlue*,float*,const char*,const char*);
static void openbox(struct UIGlue* u,char* k){}
static void closebox(struct UIGlue* u){}
static void meta(struct UIGlue* u,float* p,const char* k,const char* v){declare((UIGlue*)u,p,k,v);}
static void slider(struct UIGlue*u,const char*n,float*p,float i,float a,float b,float s){extract(n,p,i,a,b,s);}
static void button(struct UIGlue*u,const char*n,float*p){extract(n,p,0,0,0,0);}
static void meter(struct UIGlue*u,const char*n,float*p,float a,float b){}
static UIGlue ui={.openVerticalBox=openbox,.openHorizontalBox=openbox,.closeBox=closebox,.declare=meta,.addVerticalSlider=slider,.addHorizontalSlider=slider,.addNumEntry=slider,.addVerticalBargraph=meter,.addButton=button};
uint64_t bflb_mtimer_get_time_us(void){return (uint64_t)clock_us;}
void bflb_mtimer_delay_ms(int n){/* hardware-only blocking delay */}
int bflb_flash_read(uint32_t p,void*d,size_t n){if(p<FLASH_BASE||p-FLASH_BASE+n>FLASH_SIZE)return -1;memcpy(d,flash_bytes+p-FLASH_BASE,n);return 0;}
int bflb_flash_write(uint32_t p,const void*d,size_t n){if(p<FLASH_BASE||p-FLASH_BASE+n>FLASH_SIZE)return -1;memcpy(flash_bytes+p-FLASH_BASE,d,n);flash_revision++;return 0;}
int bflb_flash_erase(uint32_t p,size_t n){if(p<FLASH_BASE||p-FLASH_BASE+n>FLASH_SIZE)return -1;memset(flash_bytes+p-FLASH_BASE,255,n);flash_revision++;return 0;}
void GLB_SW_System_Reset(void){reset_pending=1;}
void web_boot(void){
 initmydsp(&engine,48000);buildUserInterfacemydsp(&engine,&ui);note_lifo_p=0;encoder_pressed=false;
 memset(button_state,1,27);memset(button_pushes,0,27);is_initial_boot=false;flash_init();if(is_initial_boot)save(16);load(16);set_ui_mode(UI_MODE_PLAY);phase=0;
}
void web_init(void){memset(flash_bytes,255,FLASH_SIZE);web_boot();}
float* web_audio(void){
 if(reset_pending){reset_pending=0;web_boot();}
 if(!phase){computemydsp(&engine,256,NULL,outputs);poll_gpio();}
 for(int i=0;i<128;i++){float v=samples[phase*128+i];int32_t raw=(int32_t)(v*32767);raw=raw < -32768 ? -32768 : raw > 32767 ? 32767 : raw;output_half[i]=(float)raw/32768.0f;}
 phase^=1;clock_us+=128.0*1000000.0/48000;return output_half;
}
void web_button(int n,int down){if(n<0||n>26)return;button_time[n]=(uint64_t)clock_us-50001;button_state[n]=!down;process_buttons();}
void web_turn(int up){on_encoder(up!=0);}
void web_midi(int a,int b,int c){uint8_t m[3]={a,b,c};if((a>>4)==11 && b==0)return;handle_midi(m,3);}
void web_panic(void){note_lifo_p=0;*get_signals()->gate=0;encoder_pressed=false;}
uint8_t* web_leds(void){render_lights();return (uint8_t*)pixel_buf;}
uint8_t* web_flash(void){return flash_bytes;}
int web_flash_size(void){return FLASH_SIZE;}
int web_revision(void){return flash_revision;}
float web_cc(int n){struct CC*c=get_ccs();return n>0&&n<NUM_CC&&c[n].p?*c[n].p:0;}
void web_set_cc(int n,float v){struct CC*c=get_ccs();if(n>0&&n<NUM_CC&&c[n].p)*c[n].p=fminf(c[n].max,fmaxf(c[n].min,v));}
int web_selected(void){struct Param p=get_param_selected();if(p.button<0)return 0;extern int get_cc(int,bool);return get_cc(p.button,p.alt);}
int web_slot(void){return get_current_slot();}
int web_channel(void){return cur_midi_chan;}
void web_load(int n){if(n>=0&&n<17)load_preset(n);}
void web_save(int n){if(n>=0&&n<17)save(n);}
