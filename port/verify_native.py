import ctypes,json,numpy as np
m=ctypes.CDLL('/tmp/moss-native.so');m.web_audio.restype=ctypes.POINTER(ctypes.c_float);m.web_leds.restype=ctypes.POINTER(ctypes.c_ubyte);m.web_set_cc.argtypes=[ctypes.c_int,ctypes.c_float];m.web_init()
ws=json.load(open('/tmp/moss-wasm-leds.json'));report=[]
for index,s in enumerate(json.load(open('/tmp/moss-scenarios.json'))):
 m.web_boot()
 for k,v in s['params'].items(): m.web_set_cc(int(k),v)
 m.web_midi(144,57,100);samples=[];leds=[]
 for b in range(300):
  if b==200: m.web_midi(128,57,0)
  samples.extend(m.web_audio()[:128]);leds.extend(m.web_leds()[:111])
 w=np.fromfile('/tmp/moss-'+s['name']+'.f32',dtype=np.float32);n=np.array(samples);diff=abs(n-w)
 mismatch=int(np.count_nonzero(np.array(leds)!=ws[index]['leds']))
 report.append({'scenario':s['name'],'max_sample_difference':float(diff.max()),'rms_difference':float(np.sqrt(np.mean(diff**2))),'led_byte_mismatches':mismatch})
 assert np.isfinite(n).all()
 assert diff.max()<.01,(s['name'],diff.max())
 assert mismatch==0,(s['name'],mismatch)
print(json.dumps(report,indent=2));open('port/verification.json','w').write(json.dumps(report,indent=2))
