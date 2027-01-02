"""Una persona, un archivo: mete las imágenes al final del propio GLB y apunta dónde están.   uso: empaqueta.py <carpeta> <salida.glb>"""
import json, os, struct, sys
d, out = sys.argv[1:3]; b = open(d+'/crew.glb','rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); m = struct.unpack('<I', b[20+n:24+n])[0]; B = bytearray(b[28+n:28+n+m]); H = {}
for f in sorted(os.listdir(d)):
    if f.endswith(('.jpg','.webp')): B += b'\0'*(-len(B) % 4); q = open(d+'/'+f,'rb').read(); H[f.split('.')[0]] = [len(B), len(q), 'image/webp' if f.endswith('webp') else 'image/jpeg']; B += q
B += b'\0'*(-len(B) % 4); j['buffers'][0]['byteLength'] = len(B); j['extras'] = {'laminas': H}; J = json.dumps(j, separators=(',',':')).encode(); J += b' '*(-len(J) % 4)
open(out,'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(J)+len(B))+struct.pack('<I4s', len(J), b'JSON')+J+struct.pack('<I4s', len(B), b'BIN\0')+B)
