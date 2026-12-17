import fs from 'node:fs';
import assert from 'node:assert/strict';
import create from '../dist/engine/moss.js';
const m=await create({print:()=>{}});m._web_init();
const scenarios=[
 {name:'square',params:{}},
 {name:'saw',params:{10:1,11:1}},
 {name:'stacked-detune',params:{10:2,13:2,5:.3,8:.11}},
 {name:'lowpass-envelope',params:{2:.4,7:.2,26:.5,1:.2,29:.45,30:.5,6:.3}},
 {name:'highpass',params:{16:0,2:.3,7:.1}},
 {name:'bandpass',params:{16:2,2:.6,7:.15}},
 {name:'noise-xor',params:{34:.25,33:.3,18:1}},
 {name:'delay-modulation',params:{36:4050,37:.4,38:.25,3:.4,23:.2,24:.3}},
];
fs.writeFileSync('/tmp/moss-scenarios.json',JSON.stringify(scenarios));
const results=[];
for(const s of scenarios){m._web_boot();for(const [k,v] of Object.entries(s.params))m._web_set_cc(+k,v);m._web_midi(144,57,100);const samples=[],leds=[];for(let b=0;b<300;b++){if(b===200)m._web_midi(128,57,0);const p=m._web_audio()/4;samples.push(...m.HEAPF32.subarray(p,p+128));const q=m._web_leds();leds.push(...m.HEAPU8.subarray(q,q+111));}assert(samples.every(Number.isFinite));assert(Math.max(...samples.map(Math.abs))>0.01);fs.writeFileSync('/tmp/moss-'+s.name+'.f32',Buffer.from(new Float32Array(samples).buffer));results.push({name:s.name,leds});}
fs.writeFileSync('/tmp/moss-wasm-leds.json',JSON.stringify(results));
m._web_boot();m._web_button(14,1);m._web_button(14,0);assert.equal(m._web_selected(),2);m._web_turn(0);assert(m._web_cc(2)<1);m._web_save(0);const saved=m._web_cc(2);m._web_set_cc(2,.1);m._web_load(0);assert.equal(m._web_cc(2),saved);assert.equal(m._web_slot(),0);
m._web_button(22,1);m._web_button(0,1);m._web_button(0,0);m._web_button(22,0);assert.equal(m._web_selected(),31);
m._web_midi(144,60,100);m._web_midi(144,64,100);m._web_midi(128,60,0);m._web_midi(128,64,0);m._web_panic();
console.log('WASM: 8 audio scenarios, parameter selection, alternate selection, encoder, and preset round trip passed.');
