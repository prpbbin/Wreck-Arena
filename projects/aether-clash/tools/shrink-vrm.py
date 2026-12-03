# Makes a .vrm (glTF binary) lighter for phones: resizes every texture to at most MAX pixels.
# Usage: python3 tools/shrink-vrm.py in.vrm out.vrm [max=512]
import json, struct, sys, io
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
MAX = int(sys.argv[3]) if len(sys.argv) > 3 else 512
d = open(src, 'rb').read()
jlen = struct.unpack('<I', d[12:16])[0]
j = json.loads(d[20:20 + jlen])
bin_off = 20 + jlen + 8
binc = d[bin_off:]

images = {im['bufferView']: im for im in j.get('images', []) if 'bufferView' in im}
out = bytearray()
for i, bv in enumerate(j['bufferViews']):
    start = bv.get('byteOffset', 0)
    data = binc[start:start + bv['byteLength']]
    if i in images:
        im = images[i]
        img = Image.open(io.BytesIO(data))
        name = (im.get('name') or '').lower()
        limit = 64 if 'thumb' in name else MAX // 2 if name.endswith('_nml') or name.endswith('_spe') else MAX
        if max(img.size) > limit:
            img.thumbnail((limit, limit), Image.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, 'PNG', optimize=True)
        data = buf.getvalue()
        im['mimeType'] = 'image/png'
    while len(out) % 4: out.append(0)
    bv['byteOffset'] = len(out)
    bv['byteLength'] = len(data)
    out += data
while len(out) % 4: out.append(0)
j['buffers'][0]['byteLength'] = len(out)
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
total = 12 + 8 + len(js) + 8 + len(out)
res = struct.pack('<III', 0x46546C67, 2, total) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + out
open(dst, 'wb').write(res)
print(f'{len(d)/1e6:.1f} MB -> {len(res)/1e6:.1f} MB')
