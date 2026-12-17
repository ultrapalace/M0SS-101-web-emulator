from pathlib import Path
import re
src=Path('vendor/firmware'); out=Path('port/generated'); out.mkdir(exist_ok=True)
def strip(s): return re.sub(r'^#include.*\n','',s,flags=re.M)
def remove(s,name):
    m=re.search(r'^(?:static )?(?:void|bool) '+name+r'\([^)]*\)\s*\{',s,re.M)
    assert m,name
    n=m.end(); level=1
    while level:
        if s[n]=='{': level+=1
        if s[n]=='}': level-=1
        n+=1
    return s[:m.start()]+s[n:]
def write(n,s): (out/n).write_text('#include "../platform.h"\n'+s)
s=strip((src/'midi.c').read_text());s=s[:s.index('static void uart_receive_isr')];s=s.replace('static struct bflb_device_s *uart0;','').replace('QueueHandle_t uart_queue;','');write('midi.c',s)
s=strip((src/'gpio.c').read_text())
for n in ['mux_gpio_init','connected_buttons_init','read_buttons','buttons_init','check_test_mode']: s=remove(s,n)
s=s.replace('static void process_buttons()', 'void process_buttons()').replace('    read_buttons();','')
write('gpio.c',s)
s=strip((src/'encoder.c').read_text());s=s[:s.index('void process_encoder')];s=s.replace('QueueHandle_t event_queue;','').replace('static void on_encoder','void on_encoder');write('encoder.c',s)
s=strip((src/'rgb_led.c').read_text());s=remove(s,'encode_rgb');s=remove(s,'update_leds');s=re.sub(r'^static ATTR_.*\n','',s,flags=re.M);write('rgb_led.c',s)
write('flash.c',strip((src/'flash.c').read_text()))
