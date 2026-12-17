#!/bin/sh
set -eu
python port/prepare.py
EMCC=${EMCC:-emcc}
"$EMCC" port/bridge.c port/generated/*.c -O2 -ffp-contract=off -fwrapv -Wno-incompatible-pointer-types -s MODULARIZE=1 -s EXPORT_ES6=1 -s ENVIRONMENT='web,worker,node' -s EXPORTED_RUNTIME_METHODS='["HEAPF32","HEAPU8"]' -s FILESYSTEM=0 -s INITIAL_MEMORY=16777216 -s ALLOW_MEMORY_GROWTH=0 -s EXPORTED_FUNCTIONS='["_web_init","_web_boot","_web_audio","_web_button","_web_turn","_web_midi","_web_panic","_web_leds","_web_flash","_web_flash_size","_web_revision","_web_cc","_web_set_cc","_web_selected","_web_slot","_web_channel","_web_load","_web_save","_get_ui_mode"]' -o dist/engine/moss.js
