import createMoss from './moss.js';
class MossProcessor extends AudioWorkletProcessor {
 constructor(options){super();this.ready=false;this.ticks=0;this.revision=-1;this.queue=[];
  this.port.onmessage=({data})=>{if(!this.ready){this.queue.push(data);return;}this.event(data);};
  createMoss({locateFile:p=>p,wasmBinary:options.processorOptions.wasm,print:()=>{},printErr:(s)=>this.port.postMessage({type:'error',message:s})}).then(m=>{
   this.m=m;m._web_init();const flash=options.processorOptions.flash;if(flash?.length===m._web_flash_size()){m.HEAPU8.set(flash,m._web_flash());m._web_boot();}
   this.ready=true;for(const e of this.queue)this.event(e);this.queue=[];this.port.postMessage({type:'ready'});this.snapshot();
  }).catch(e=>this.port.postMessage({type:'error',message:String(e)}));
 }
 event(e){
  const m=this.m;
  const numbered=[0,1,2,3,6,7,8,9,10,11,12,13,15,18,20,24,23];
  const before=m._get_ui_mode();
  switch(e.type){
   case 'button':m._web_button(e.n,e.down?1:0);break;
   case 'turn':m._web_turn(e.up?1:0);break;
   case 'midi':m._web_midi(...e.data);break;
   case 'panic':m._web_panic();break;
   case 'load':
    m._web_load(e.slot);
    this.port.postMessage({type:'load-result',slot:e.slot,loaded:m._web_slot()===e.slot});
    break;
   case 'save':
    m._web_save(e.slot);
    this.port.postMessage({type:'save-result',slot:e.slot,saved:m._web_slot()===e.slot});
    break;
  }
  const slot=numbered.indexOf(e.n);
  if(e.type==='button'&&!e.down&&slot>=0&&m._get_ui_mode()===0){
   if(before===1)this.port.postMessage({type:'load-result',slot,loaded:m._web_slot()===slot});
   if(before===2)this.port.postMessage({type:'save-result',slot,saved:m._web_slot()===slot});
  }
  this.snapshot();
  if(m._web_revision()!==this.revision)this.persist();
 }
 persist(){const m=this.m;this.revision=m._web_revision();const p=m._web_flash();this.port.postMessage({type:'flash',bytes:m.HEAPU8.slice(p,p+m._web_flash_size())});}
 snapshot(){const m=this.m,p=m._web_leds();this.port.postMessage({type:'state',leds:m.HEAPU8.slice(p,p+111),values:Array.from({length:44},(_,i)=>m._web_cc(i)),selected:m._web_selected(),mode:m._get_ui_mode(),slot:m._web_slot(),channel:m._web_channel()});}
 process(inputs,outputs){if(!this.ready)return true;const m=this.m,p=m._web_audio()/4;const samples=m.HEAPF32.subarray(p,p+128);for(const ch of outputs[0])ch.set(samples);
 if(++this.ticks%(m._get_ui_mode()===0?8:16)===0){this.snapshot();this.port.postMessage({type:'wave',samples:new Float32Array(samples)});}
 if(this.ticks%180===0&&m._web_revision()!==this.revision){this.revision=m._web_revision();const p=m._web_flash();this.port.postMessage({type:'flash',bytes:m.HEAPU8.slice(p,p+m._web_flash_size())});}return true;
 }
}
registerProcessor('moss-101',MossProcessor);
