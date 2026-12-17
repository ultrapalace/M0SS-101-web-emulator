import {drawLegend} from './newstroke.js';
import {binaryBar,isPresetMode,paintPanel,showPresetCancel} from './panel-display.js';
const $=id=>document.getElementById(id), panel=$('panel'), art=$('panel-art');
// Keep browser editing and callout gestures off the instrument surface.
for(const type of ['contextmenu','selectstart','dragstart']){
 document.querySelector('main').addEventListener(type,event=>event.preventDefault());
}
drawLegend($('wordmark'),{x:1,y:26,text:'M0SS-101',size:24,anchor:'start'});
const params=await fetch('params.json').then(r=>r.json());
const svgNS='http://www.w3.org/2000/svg';
function svg(tag,attrs,text){const e=document.createElementNS(svgNS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;art.append(e);return e;}
function label(x,y,text,cls='',anchor='middle',size=13){return drawLegend(art,{x,y,text,size:size*.84,anchor,style:cls});}
function position(e,x,y){e.style.left=x/480*100+'%';e.style.top=y/900*100+'%';panel.append(e);}
svg('path',{class:'wire',d:'M77 105 H25 V788 H62 V837 H254 V755 H270 M25 335 H65 M25 400 H65 M230 300 H183 V465 H148 M183 335 H148 M183 400 H148 M249 300 H425 V342 M340 300 V342 M340 430 V528 H212 V754 H174 V765 M212 575 H258 M425 430 V535 M405 545 H390 V755 H343 M390 575 H343 M390 635 H343 M390 695 H343 M254 755 V695 H270 M65 465 H55 V720 H92 V822 H237 V635 H270'});
label(103,48,'OSC·1');label(360,48,'OSC·2');label(227,240,'MXR');label(230,291,'LFO');label(425,542,'ENV');label(51,616,'VCF');label(175,768,'VCA');
const buttons=[
[0,100,105,'WAV','PW',1],[1,180,70,'OCT','',2],[2,270,70,'OCT','DTN',3],[3,360,105,'WAV','PW',4],
[4,180,235,'OS1','XOR'],[5,270,235,'OS2','NSE'],[6,120,335,'LFO.PWM','',5],[7,230,322,'','WN·PN',6],
[8,340,370,'LFO.VCA','',7],[9,425,370,'LFO.ENV','',8],[10,120,400,'LFO.OSC','',9],[11,120,465,'LFO.VCF','',10],
[12,230,470,'FRQ','LO-HI',11],[13,92,565,'','K·T',12],[14,170,580,'CTF','SAVE'],[15,320,575,'ENV.VCA','',13],
[16,425,575,'A',''],[17,170,655,'RES','LOAD'],[18,320,635,'ENV.VCF','',14],[19,425,635,'D','D-TM'],
[20,320,695,'ENV.OSC','',15],[21,425,695,'S','D-FB'],[22,38,800,'ALT',''],[23,120,790,'VOL','GLIDE',17],
[24,320,755,'ENV.PWM','LEARN',16],[25,425,755,'R','D-MX']];
const controls={};let focusedCC=0;
for(const [n,x,y,main,alt,num]of buttons){
 if([16,19,21,25].includes(n))label(x+23,y+5,main,'','start');else if(main)label(x,y-19,main,'','middle',n===22?13:15);
 if(alt){if([0,2,3,7,13].includes(n))label(x+22,y+5,alt,'secondary','start');else label(x,y+26,alt,'secondary');}
 if(num)label(x-23,y+4,''+num,'num');
 const b=document.createElement('button');b.className='hardware-button';b.dataset.button=n;b.title=[main||({7:'LFO waveform',13:'Filter type'}[n]),alt&&'ALT: '+alt].filter(Boolean).join(' · ');b.setAttribute('aria-label',b.title);b.innerHTML='<span class="switch"></span>';position(b,x,y);controls[n]=b;
}
const ledDefs=[[0,100,145,'SQR'],[1,100,180,'SAW'],[2,180,105,'0'],[3,180,145,'−1'],[4,180,180,'−2'],[7,270,105,'0'],[8,270,145,'−1'],[9,270,180,'−2'],[6,360,145,'SQR'],[5,360,180,'SAW'],[10,230,355,'TRI'],[11,230,390,'SQR'],[12,230,425,'RND'],[13,340,410],[14,425,410],[17,78,335],[15,78,400],[16,78,465],[23,92,603,'HP'],[24,92,640,'LP'],[25,92,677,'BP'],[19,273,575],[20,273,635],[21,273,695],[22,273,755],[18,175,790]];
const leds=[];for(const[n,x,y,t]of ledDefs){const e=document.createElement('span');e.className='led';e.dataset.led=n;position(e,x,y);leds[n]=e;if(t)label(x+16,y+5,t,'','start',14);}
for(let i=0;i<11;i++){const e=document.createElement('span');e.className='led led-index';e.textContent=i;e.dataset.led=36-i;position(e,80+i*32,861);leds[36-i]=e;}
const knob=document.createElement('div');knob.id='encoder';knob.className='encoder';knob.tabIndex=0;knob.role='slider';knob.setAttribute('aria-label','Panel encoder. Press or press and turn.');knob.setAttribute('aria-orientation','vertical');knob.setAttribute('aria-valuemin','0');knob.setAttribute('aria-valuemax','100');knob.setAttribute('aria-valuenow','0');knob.innerHTML='<span class="knob-marker"></span>';panel.append(knob);
const webEncoder=$('web-encoder'), panelStage=document.querySelector('.panel-stage');
const ALT=22, ENCODER=26;
let ctx,node,gain,startPromise,state,active=false,engineReady=false,angle=-115,db;
let altLatch=false,altTarget=null,encoderGesture=null;
const heldKeys=new Map(),heldButtons=new Set();
controls[ALT].setAttribute('aria-pressed','false');
const flashKey='moss-101-flash-v1';
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
async function flashRead(){try{const s=localStorage.getItem(flashKey);if(s)return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}catch(e){toast('Preset storage is unavailable in this browser.');}return null;}
function flashWrite(bytes){try{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));localStorage.setItem(flashKey,btoa(s));}catch(e){$('saved-status').textContent='STORAGE UNAVAILABLE';}}
let resumePromise;
function powerUI(){active=engineReady&&ctx?.state==='running';$('power').classList.toggle('on',active);$('power-label').textContent=active?'Audio on':'Enable audio';$('engine-status').textContent=active?'ENGINE RUNNING':'AUDIO OFF';}
function requestPlaybackAudioSession(forceCycle=false){
 try{
  if(!navigator.audioSession)return;
  if(forceCycle){
   navigator.audioSession.type='ambient';
   setTimeout(()=>{try{navigator.audioSession.type='playback';}catch{}},0);
  }else navigator.audioSession.type='playback';
 }catch{}
}
function unlockIOSAudio(context){
 const oscillator=context.createOscillator(),unlockGain=context.createGain();
 oscillator.frequency.value=20;unlockGain.gain.value=0.00001;
 oscillator.connect(unlockGain).connect(context.destination);
 oscillator.start();oscillator.stop(context.currentTime+0.05);
}
function resumeAudio(context){
 if(context.state==='running')return Promise.resolve();
 if(resumePromise)return resumePromise;
 resumePromise=new Promise((resolve,reject)=>{
  const gestures=['pointerdown','pointerup','touchend','keydown','click'];
  const options={capture:true,passive:true};
  let settled=false;
  const finish=error=>{
   if(settled)return;
   settled=true;
   clearTimeout(timer);
   for(const type of gestures)window.removeEventListener(type,tryResume,options);
   context.removeEventListener('statechange',checkState);
   if(error)reject(error);
   else resolve();
  };
  const checkState=()=>{
   if(context.state==='running')finish();
   else if(context.state==='closed')finish(new Error('Audio was interrupted. Tap Enable audio to retry.'));
  };
  const tryResume=event=>{
   if(settled||(event&&!event.isTrusted))return;
   if(context.state==='running'||context.state==='closed'){checkState();return;}
   // Touch pointerdown is too early to unlock audio. Retry within the trusted release.
   if(navigator.userActivation?.isActive===false)return;
   requestPlaybackAudioSession();
   try{
    unlockIOSAudio(context);
    context.resume().then(checkState,checkState);
   }catch(error){finish(error);}
  };
  const timer=setTimeout(()=>finish(new Error('Audio could not start. Tap Enable audio to retry.')),8000);
  for(const type of gestures)window.addEventListener(type,tryResume,options);
  context.addEventListener('statechange',checkState);
  tryResume();
 }).finally(()=>{resumePromise=null;});
 return resumePromise;
}
async function start(){
 if(engineReady){
  try{await resumeAudio(ctx);powerUI();}
  catch(error){powerUI();toast(error.message);throw error;}
  return;
 }
 if(startPromise)return startPromise;
 requestPlaybackAudioSession();
 $('power-label').textContent='Starting…';
 startPromise=(async()=>{
  ctx=new(window.AudioContext||window.webkitAudioContext)({sampleRate:48000,latencyHint:'interactive'});
  await resumeAudio(ctx);
  if(ctx.sampleRate!==48000)throw new Error('This browser cannot create the required 48 kHz audio context.');
  const [wasm,flash]=await Promise.all([fetch('engine/moss.wasm').then(r=>{if(!r.ok)throw new Error('Could not load firmware.');return r.arrayBuffer();}),flashRead()]);
  await ctx.audioWorklet.addModule('engine/worklet.js');
  node=new AudioWorkletNode(ctx,'moss-101',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{wasm,flash}});
  gain=ctx.createGain();gain.gain.value=+$('monitor-volume').value/100*.5;node.connect(gain).connect(ctx.destination);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Audio engine startup timed out.')),20000);node.port.onmessage=({data:e})=>{if(e.type==='ready'){clearTimeout(timer);resolve();}else if(e.type==='error'){clearTimeout(timer);reject(new Error(e.message));toast(e.message);}else if(e.type==='state'){state=e;render(e);}else if(e.type==='wave')drawScope(e.samples);else if(e.type==='flash')flashWrite(e.bytes);else if(e.type==='load-result')toast(e.loaded?'Loaded slot '+(e.slot+1):'This slot is empty.');else if(e.type==='save-result')toast(e.saved?'Saved slot '+(e.slot+1):'Could not save this slot.');};node.onprocessorerror=()=>{clearTimeout(timer);reject(new Error('Audio processor stopped.'));toast('Audio processor stopped. Reload to restart.');};});
  await resumeAudio(ctx);
  engineReady=true;
  ctx.onstatechange=()=>{powerUI();if(ctx.state==='interrupted'||ctx.state==='suspended')$('param-help').textContent='Tap Enable audio to resume sound.';};
  powerUI();$('param-help').textContent='Press a panel control, then turn the encoder.';
 })();
 try{await startPromise;}catch(e){engineReady=false;node?.disconnect();node=null;ctx?.close().catch(()=>{});ctx=null;startPromise=null;powerUI();toast(e.message);throw e;}
}
function send(e){if(engineReady&&ctx?.state==='running'){node.port.postMessage(e);return Promise.resolve();}return start().then(()=>node.port.postMessage(e)).catch(()=>{});}
$('power').onclick=async()=>{try{if(active){releaseAll();await ctx.suspend();powerUI();drawScope();}else await start();}catch{}};
$('monitor-volume').oninput=e=>{if(gain)gain.gain.setTargetAtTime(+e.target.value/100*.5,ctx.currentTime,.01);};
function ccForButton(n,alt){return +Object.keys(params).find(k=>{const m=params[k].meta;return alt?(+m.alt===n&&m.alt!==undefined||+m['alt-sel']===n&&m['alt-sel']!==undefined||+m.asb===n&&m.asb!==undefined):(+m.mod===n&&m.mod!==undefined||+m.sel===n&&m.sel!==undefined);})||0;}
function buttonDown(n){
 if(heldButtons.has(n))return;
 heldButtons.add(n);
 (n===ENCODER?knob:controls[n])?.classList.add('pressed');
 if(n!==ALT){
  if(altLatch&&altTarget===null)altTarget=n;
  const cc=ccForButton(n,heldButtons.has(ALT));
  if(n!==ENCODER&&!isPresetMode(state))focusedCC=cc;
 }
 send({type:'button',n,down:true});
}
function buttonUp(n){
 if(!heldButtons.delete(n))return;
 (n===ENCODER?knob:controls[n])?.classList.remove('pressed');
 send({type:'button',n,down:false});
 if(altLatch&&altTarget===n)setAltLatch(false);
}
function setAltLatch(on){
 altLatch=on;
 altTarget=null;
 controls[ALT].classList.toggle('alt-on',on);
 controls[ALT].setAttribute('aria-pressed',String(on));
 if(on)buttonDown(ALT);
 else buttonUp(ALT);
 updateControlHint();
}
for(const [id,button] of Object.entries(controls)){
 const n=+id;
 const press=()=>{if(n===ALT)setAltLatch(!altLatch);else buttonDown(n);};
 const release=()=>{if(n!==ALT||!altLatch)buttonUp(n);};
 button.onpointerdown=event=>{
  if(event.button!==0)return;
  event.preventDefault();
  button.setPointerCapture(event.pointerId);
  press();
 };
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
 button.onkeydown=event=>{
  if(![' ','Enter'].includes(event.key)||event.repeat)return;
  event.preventDefault();
  press();
 };
 button.onkeyup=event=>{
  if([' ','Enter'].includes(event.key)){event.preventDefault();release();}
 };
}
const DRAG_THRESHOLD=5;
const PIXELS_PER_TURN=6;
function moveEncoder(event){
 const gesture=encoderGesture;
 if(gesture?.pointerId!==event.pointerId)return;
 if(!gesture.moved&&Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY)<DRAG_THRESHOLD)return;
 gesture.moved=true;
 gesture.surface.classList.add('turning');
 const steps=Math.trunc((gesture.lastY-event.clientY)/PIXELS_PER_TURN);
 if(!steps)return;
 for(let i=0;i<Math.min(8,Math.abs(steps));i++)turn(steps>0);
 gesture.lastY-=steps*PIXELS_PER_TURN;
}
function finishEncoder(event){
 const gesture=encoderGesture;
 if(gesture?.pointerId!==event.pointerId)return;
 const released=event.type==='pointerup';
 if(released)moveEncoder(event);
 encoderGesture=null;
 gesture.surface.classList.remove('turning');
 if(!gesture.presses)return;
 if(gesture.deferPress){
  gesture.surface.classList.remove('pressed');
  if(!released||gesture.moved)return;
  buttonDown(ENCODER);
 }
 buttonUp(ENCODER);
}
function turn(up){
 if(altLatch&&(altTarget===null||altTarget===ENCODER))setAltLatch(false);
 angle+=up?9:-9;
 panelStage.style.setProperty('--angle',angle+'deg');
 if(heldButtons.has(ALT)&&!altLatch)focusedCC=heldButtons.has(ENCODER)?43:42;
 else if(!altLatch&&!heldButtons.has(ALT)&&state?.selected)focusedCC=state.selected;
 send({type:'turn',up});
}
for(const surface of [knob,webEncoder]){
 surface.onpointerdown=event=>{
  if(encoderGesture||heldButtons.has(ENCODER)||event.button!==0)return;
  event.preventDefault();
  if(event.pointerType==='mouse')surface.focus({preventScroll:true});
  surface.setPointerCapture(event.pointerId);
  const presses=surface===knob;
  // In preset modes, only a stationary tap can confirm.
  const deferPress=presses&&isPresetMode(state);
  encoderGesture={surface,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,lastY:event.clientY,presses,deferPress,moved:false};
  if(deferPress)surface.classList.add('pressed');
  else if(presses)buttonDown(ENCODER);
 };
 surface.onpointermove=moveEncoder;
 surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=finishEncoder;
 surface.addEventListener('wheel',event=>{
  if(!event.deltaY)return;
  event.preventDefault();
  turn(event.deltaY<0);
 },{passive:false});
 surface.onkeydown=event=>{
  if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(event.key)){
   event.preventDefault();
   turn(['ArrowUp','ArrowRight'].includes(event.key));
  }else if([' ','Enter'].includes(event.key)){
   event.preventDefault();
   if(surface===knob&&!encoderGesture&&!event.repeat)buttonDown(ENCODER);
  }
 };
 surface.onkeyup=event=>{
  if([' ','Enter'].includes(event.key)&&surface===knob){
   event.preventDefault();
   if(!encoderGesture)buttonUp(ENCODER);
  }
 };
 surface.onblur=()=>{if(surface===knob&&!encoderGesture)buttonUp(ENCODER);};
}
$('decrease').onclick=()=>turn(false);$('increase').onclick=()=>turn(true);
const friendly={'cutoff':'Filter cutoff','resonance':'Resonance','attack':'Attack','decay':'Decay','sustain':'Sustain','release':'Release','lfo-freq':'LFO frequency','volume':'Master volume','osc1-vol':'Oscillator 1 level','osc2-vol':'Oscillator 2 level','osc1-wavform':'Oscillator 1 wave','osc2-wavform':'Oscillator 2 wave','osc1-oct':'Oscillator 1 octave','osc2-oct':'Oscillator 2 octave','lfo-wavform':'LFO waveform','hp-lp-bp':'Filter mode','detune':'Oscillator 2 detune','d_time':'Delay time','d_fb':'Delay feedback','d_wet':'Delay mix','osc-1-pw':'Oscillator 1 pulse width','osc-2-pw':'Oscillator 2 pulse width','xor-vol':'XOR level','noise-vol':'Noise level','noise-color':'Noise colour','key-track':'Filter key tracking','lfo-range':'LFO range','env-vca-inv':'Envelope inversion','fine-tune':'Fine tune','transpose':'Transpose','adsr-bias':'Envelope curve','pbend-up':'Bend up range','pbend-dn':'Bend down range','glide':'Glide'};
function displayValue(p,v){if(p.meta.sel!==undefined||p.meta['alt-sel']!==undefined){const names={'osc1-wavform':['SQR','SAW','BOTH'],'osc2-wavform':['SQR','SAW','BOTH'],'osc1-oct':['0','−1','−2'],'osc2-oct':['0','−1','−2'],'lfo-wavform':['TRI','SQR','RND'],'hp-lp-bp':['HP','LP','BP'],'noise-color':['WHITE','PINK'],'lfo-range':['LOW','HIGH']};return(names[p.name]||['OFF','ON'])[Math.round(v)];}if(p.name==='d_time')return(v/48).toFixed(1)+' ms';if(p.name==='fine-tune')return Math.round(v)+' ct';if(['transpose','pbend-up','pbend-dn','adsr-bias'].includes(p.name))return v.toFixed(1);return Math.round((v-p.min)/(p.max-p.min)*100)+'%';}
function updateControlHint(mode=state?.mode??0){
 const modes=['','LOAD: CHOOSE A NUMBER','SAVE: CHOOSE A NUMBER','MIDI LEARN','ASSIGNABLE','RESET','FACTORY RESET','PANIC','CLEAR MIDI'];
 $('selected-hint').textContent=modes[mode]||(altLatch?'ALT':'');
}
function render(s){
 updateControlHint(s.mode);
 showPresetCancel(s);
 const id=focusedCC||s.selected,p=params[id];
 const number=s.values[id];
 const toggle=s.mode===0&&p?.min===0&&p.max===1&&(p.meta.sel!==undefined||p.meta['alt-sel']!==undefined);
 paintPanel(leds,s,{
  order:'grb',
  isAnalog:i=>i>=26||[13,15,16,17,18,19,20,21,22].includes(i),
  overlay:i=>toggle&&i>=26?binaryBar(36-i,number===1):undefined,
 });
 if(p){
  const v=s.values[id], value=displayValue(p,v);
  const name=friendly[p.name]||p.name.replace('lfo-to-','LFO → ').replace('env-to-','ENV → ').toUpperCase();
  $('param-name').textContent=name;
  $('param-value').textContent=value;
  $('param-help').textContent=p.meta.sel!==undefined||p.meta['alt-sel']!==undefined?'Press this control to cycle its settings.':'Turn the encoder to adjust. The LED row shows the value.';
  const percent=(v-p.min)/(p.max-p.min)*100;
  $('param-fill').style.width=percent+'%';
  for(const surface of [knob,webEncoder]){
   surface.setAttribute('aria-valuenow',Math.round(percent));
   surface.setAttribute('aria-valuetext',`${name}: ${value}`);
  }
 }
 for(const[n,b]of Object.entries(controls)){const p=params[s.selected],m=p?.meta;b.classList.toggle('selected',!!m&&((m.mod!==undefined&&+m.mod===+n)||(m.alt!==undefined&&+m.alt===+n)));}
 if(!render.lastSlot||render.lastSlot!==s.slot+1){$('preset').value=s.slot;render.lastSlot=s.slot+1;}
}
function drawScope(samples){
 const canvas=$('scope'),c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);
 c.strokeStyle=samples?'#d1e4aa':'#3c413c';
 c.lineWidth=samples?2:1;
 c.beginPath();
 if(samples){
  for(let i=0;i<samples.length;i++){
   const x=i/(samples.length-1)*w,y=h/2-samples[i]*h*.4;
   if(i)c.lineTo(x,y);else c.moveTo(x,y);
  }
 }else{c.moveTo(0,h/2);c.lineTo(w,h/2);}
 c.stroke();
}
drawScope();
let octave=3;const pitches=[0,2,4,5,7,9,11,12],letters=['a','w','s','e','d','f','t','g','y','h','u','j','k'];const keyEls={};
for(let i=0;i<8;i++){const semitone=pitches[i],b=document.createElement('button');b.className='key white';b.dataset.semitone=semitone;b.setAttribute('aria-label',['C','D','E','F','G','A','B','C'][i]+' key');b.innerHTML=`<span>${letters[semitone].toUpperCase()}</span>`;$('keyboard').append(b);keyEls[semitone]=b;}
for(const [semi,white]of [[1,1],[3,2],[6,4],[8,5],[10,6]]){const b=document.createElement('button');b.className='key black';b.style.left=(white/8*100)+'%';b.dataset.semitone=semi;b.setAttribute('aria-label',['C sharp','','D sharp','','','F sharp','','G sharp','','A sharp'][semi-1]+' key');b.innerHTML=`<span>${letters[semi].toUpperCase()}</span>`;$('keyboard').append(b);keyEls[semi]=b;}
const noteNames=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
function noteOn(semi,id){if(heldKeys.has(id))return;const pitch=(octave+1)*12+semi;heldKeys.set(id,{pitch,semi});keyEls[semi]?.classList.add('active');$('note-name').textContent=noteNames[pitch%12]+(Math.floor(pitch/12)-1);send({type:'midi',data:[0x90,pitch,100]});}
function noteOff(id){const held=heldKeys.get(id);if(!held)return;heldKeys.delete(id);if(![...heldKeys.values()].some(n=>n.semi===held.semi))keyEls[held.semi]?.classList.remove('active');send({type:'midi',data:[0x80,held.pitch,0]});if(!heldKeys.size)$('note-name').textContent='—';}
for(const [semi,b]of Object.entries(keyEls)){b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);noteOn(+semi,'p'+e.pointerId);};b.onpointerup=b.onpointercancel=e=>noteOff('p'+e.pointerId);}
function releaseAll(){
 encoderGesture=null;
 for(const surface of [knob,webEncoder])surface.classList.remove('pressed','turning');
 for(const id of [...heldKeys.keys()])noteOff(id);
 if(altTarget!==null)buttonUp(altTarget);
 if(altLatch)setAltLatch(false);
 for(const n of [...heldButtons])buttonUp(n);
 if(startPromise)send({type:'panic'});
}
$('preset-cancel').onclick=()=>{
 if(altLatch)setAltLatch(false);
 buttonDown(ALT);
 buttonUp(ALT);
};
$('panic').onclick=()=>{releaseAll();toast('All notes off');};
$('oct-down').onclick=()=>{releaseAll();octave=Math.max(0,octave-1);$('oct-label').textContent='OCT '+octave;};$('oct-up').onclick=()=>{releaseAll();octave=Math.min(7,octave+1);$('oct-label').textContent='OCT '+octave;};
window.addEventListener('keydown',e=>{if($('guide-dialog').open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='Escape'){releaseAll();return;}if(e.key==='Alt'){e.preventDefault();if(!e.repeat)buttonDown(22);return;}const semi=letters.indexOf(e.key.toLowerCase());if(semi>=0&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();noteOn(semi,'k'+e.key.toLowerCase());}});
window.addEventListener('keyup',e=>{if(e.key==='Alt'&&!altLatch)buttonUp(22);noteOff('k'+e.key.toLowerCase());});window.addEventListener('blur',releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll();else if(ctx){requestPlaybackAudioSession(true);ctx.resume().then(powerUI).catch(()=>{});}});window.addEventListener('pageshow',()=>{if(ctx)requestPlaybackAudioSession(true);});
for(let i=0;i<17;i++){const o=document.createElement('option');o.value=i;o.textContent=`${String(i+1).padStart(2,'0')} / ${i===16?'Startup patch':'Preset slot'}`;$('preset').append(o);}$('preset').value=16;
$('save').onclick=()=>send({type:'save',slot:+$('preset').value});
$('load').onclick=()=>send({type:'load',slot:+$('preset').value});
$('midi').onclick=async()=>{if(!navigator.requestMIDIAccess){toast('Web MIDI is unavailable here. Use the on-screen keys, or try Chrome on desktop.');return;}try{await start();const access=await navigator.requestMIDIAccess({sysex:false});const connect=()=>{for(const input of access.inputs.values())input.onmidimessage=e=>{const data=[...e.data];if(data.length<3)data.push(0);send({type:'midi',data:data.slice(0,3)});};$('midi-status').textContent=access.inputs.size?`${access.inputs.size} MIDI INPUT${access.inputs.size>1?'S':''} · CH ${state?.channel===17?'OMNI':state?.channel||'OMNI'}`:'NO MIDI INPUT FOUND';};access.onstatechange=connect;connect();$('midi').textContent='MIDI connected';}catch(e){toast('MIDI could not connect: '+e.message);}};
$('guide').onclick=()=>{releaseAll();$('guide-dialog').showModal();};$('close-guide').onclick=$('start-playing').onclick=()=>$('guide-dialog').close();
