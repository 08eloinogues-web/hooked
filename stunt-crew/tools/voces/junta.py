"""Pasa a MP3 lo grabado y lo junta en paquetes pequeños con su índice. Uso: junta.py <clips.json> <caché> <public/assets/voz>"""
import sys, json, os, hashlib, subprocess, shutil, wave, re
from concurrent.futures import ThreadPoolExecutor
C, K, O = sys.argv[1:4]; d = json.load(open(C)); TOPE = 220_000
def mp3(w):
    m = w[:-4] + '.mp3'
    if not os.path.exists(m): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', m + '.t'], check=True); os.replace(m + '.t', m)
    return m
ruta = lambda c, t: f"{K}/{c}/{hashlib.sha1(t.encode()).hexdigest()[:16]}.wav"
T = sorted({ruta(c, t) for c, L in d['clips'].items() for _, t, _ in L}); falta = [w for w in T if not os.path.exists(w)]; print('sin grabar', len(falta))
with ThreadPoolExecutor(4) as x: list(x.map(mp3, [w for w in T if os.path.exists(w)]))
shutil.rmtree(O, ignore_errors=True); os.makedirs(O); idx = {}; total = 0
for c, L in d['clips'].items():
    G = {}
    for k, t, g in L: G.setdefault(g, []).append((k, t))
    idx[c] = []
    for g, Q in G.items():
        n = 0; buf = b''; ent = []
        def cierra():
            global total
            if ent: f = f'{c}_{g}_{n}.mp3'; open(f'{O}/{f}', 'wb').write(buf); idx[c].append([f, ent[:]]); total += len(buf)
        for k, t in Q:
            w = ruta(c, t)
            if not os.path.exists(w): continue
            b = open(w[:-4] + '.mp3', 'rb').read(); q = wave.open(w); ms = round(q.getnframes() / 24)
            if len(buf) + len(b) > TOPE and buf: cierra(); n += 1; buf = b''; ent = []
            buf += b; ent.append([k, len(b), ms])
        cierra()
json.dump({'quien': d['quien'], 'c': idx}, open(f'{O}/voz.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('MB', total / 1e6, 'paquetes', sum(map(len, idx.values())), 'indice KB', os.path.getsize(f'{O}/voz.json') // 1000)
