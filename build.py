"""Produce the single self-contained game with Python 3.11, no pip packages."""
from pathlib import Path
from base64 import b64encode
import hashlib, json
root=Path(__file__).resolve().parent
src=root/'src'
def read(name):
    return (src/name).read_text(encoding='utf8')
html=read('index.html')
fonts=''
for family,filename in [('UI','SpaceGrotesk_700Bold'),('Display','BarlowCondensed_700Bold_Italic'),('Mono','DMMono_400Regular')]:
    data=b64encode((src/'fonts'/(filename+'.ttf')).read_bytes()).decode()
    fonts+="@font-face{font-family:"+family+";src:url(data:font/ttf;base64,"+data+") format('truetype')}\n"
notices='\n'.join(p.read_text(encoding='utf8') for p in sorted((src/'fonts').glob('*.txt')))
html=html.replace('/* FONTS */',fonts).replace('/* STYLE */',read('style.css')).replace('/* LOGIC */',read('scenery.js')+'\n'+read('telemetry.js')+'\n'+read('game.js')).replace('<!-- NOTICES -->','<!--\n'+notices+'\n-->')
recordings={p.stem:b64encode(p.read_bytes()).decode() for p in sorted(src.glob('*.pcm'))}
assert set(recordings)=={'Night_Current','Watcher','Glimpse'}
html=html.replace('</script>', 'const recordings='+json.dumps(recordings)+';\n</script>')
data=html.encode()
(root/'Catch_The_Illuminati_QA.html').write_bytes(data)
print(hashlib.sha256(data).hexdigest())
