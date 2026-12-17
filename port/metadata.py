import re,json
from pathlib import Path
s=Path('vendor/firmware/m0s.h').read_text();meta={};params={}
for field,key,value in re.findall(r'->declare\(.*?&dsp->(\w+), "([^"]*)", "([^"]*)"\);',s): meta.setdefault(field,{})[key]=value
for name,field,nums in re.findall(r'->addHorizontalSlider\(.*?"([^"]+)", &dsp->(\w+), (.*?)\);',s):
    values=[float(x) for x in re.findall(r'\(FAUSTFLOAT\)([-\de+.]+)f',nums)];m=meta[field]
    if 'midi' in m: params[m['midi']]={'name':name,'init':values[0],'min':values[1],'max':values[2],'step':values[3],'meta':m}
Path('dist/params.json').write_text(json.dumps(params,indent=2))
