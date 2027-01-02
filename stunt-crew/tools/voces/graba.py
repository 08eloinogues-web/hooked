"""Graba los trozos que saca frases.mjs con un modelo de voz local (Supertonic 3, ONNX) y los deja en caché como WAV de 24 kHz.
Uso: graba.py <carpeta del modelo> <clips.json> <caché> <parte> <partes>"""
import sys, json, os, struct, re, unicodedata, zlib, hashlib, wave
import numpy as np, onnxruntime as o
M, C, K, I, N = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); SR, HOP, PASOS = 44100, 3072, 5
q = o.SessionOptions(); q.intra_op_num_threads = 1; q.inter_op_num_threads = 1
dp, te, ve, vo = [o.InferenceSession(f'{M}/{n}.onnx', q, providers=['CPUExecutionProvider']) for n in ('duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder')]
b = open(M + '/voice.bin', 'rb').read(); a = np.frombuffer(b[48:], '<f4'); TTL = a[:10 * 50 * 256].reshape(10, 50, 256); SDP = a[10 * 50 * 256:].reshape(10, 8, 16); IX = np.fromfile(M + '/unicode_indexer.bin', '<i4')
def ids(t): t = '<es>' + re.sub(r'\s+', ' ', unicodedata.normalize('NFKD', t)).strip() + '</es>'; return [int(IX[ord(c)]) for c in t if ord(c) < 65536 and IX[ord(c)] >= 0]
def voz(t, v, ritmo, sem):
    X = np.array([ids(t)], 'i8'); m = np.ones((1, 1, X.shape[1]), 'f4'); ttl = TTL[v][None].astype('f4'); d = float(dp.run(None, dict(text_ids=X, style_dp=SDP[v][None].astype('f4'), text_mask=m))[0][0]) / ritmo
    e = te.run(None, dict(text_ids=X, style_ttl=ttl, text_mask=m))[0]; n = max(1, int(np.ceil(d * SR / HOP))); x = np.random.default_rng(sem).standard_normal((1, 144, n)).astype('f4'); lm = np.ones((1, 1, n), 'f4')
    for k in range(PASOS): x = ve.run(None, dict(noisy_latent=x, text_emb=e, style_ttl=ttl, latent_mask=lm, text_mask=m, current_step=np.array([k], 'f4'), total_step=np.array([PASOS], 'f4')))[0]
    return vo.run(None, dict(latent=x))[0][0][:int(d * SR)]
# a 24 kHz con un filtro de sinc: 44100·80/147
L, D = 80, 147; h = np.sinc(np.arange(-16 * D, 16 * D + 1) / D) * np.hanning(32 * D + 1); h *= L / h.sum()
def baja(w):
    n = len(w) * L // D; out = np.zeros(n, 'f4'); c = np.arange(n) * D; i0 = c // L; f = c - i0 * L; P = np.pad(w, 40); tap = np.arange(-29, 31)
    for j in tap: u = j * L - f + 16 * D; ok = (u >= 0) & (u < len(h)); out += np.where(ok, h[np.clip(u, 0, len(h) - 1)], 0) * P[np.clip(i0 + j + 40, 0, len(P) - 1)]
    return out
def env(w): k = 240; n = len(w) // k; return np.sqrt((w[:n * k].reshape(n, k) ** 2).mean(1) + 1e-12)
def recorta(w):
    e = env(w); u = max(0.006, e.max() * 0.045); s = np.nonzero(e > u)[0]
    if not len(s): return w, 0
    a, z = max(0, s[0] - 3) * 240, min(len(w), (s[-1] + 7) * 240); w = w[a:z].copy(); k = 120; w[:k] *= np.linspace(0, 1, k); w[-720:] *= np.linspace(1, 0, min(720, len(w)))[-len(w[-720:]):]
    e = env(w); act = e[e > e.max() * 0.15]; g = 0.11 / max(1e-4, np.sqrt((act ** 2).mean())); w *= g; p = abs(w).max(); return (w * 0.95 / p if p > 0.95 else w), len(s) * 0.01
d = json.load(open(C)); T = [(c, k, t) for c, L_ in d['clips'].items() for k, t, _ in L_]; T = [x for i, x in enumerate(sorted(T)) if i % N == I]; hechos = 0
for c, k, t in T:
    f = f"{K}/{c}/{hashlib.sha1(t.encode()).hexdigest()[:16]}.wav"
    if os.path.exists(f): continue
    os.makedirs(os.path.dirname(f), exist_ok=True); V = d['timbres'][c]; mejor = None; nl = len(re.sub(r'\W', '', t))
    for s in range(4):
        w, act = recorta(baja(voz(t, V['v'][0][0], V['r'], zlib.crc32(t.encode()) + s))); cps = nl / max(0.05, len(w) / 24000); mal = abs(np.log(max(cps, 0.1) / 13)) + (0 if act > 0.08 else 5)
        if mejor is None or mal < mejor[0]: mejor = (mal, w)
        if mal < (0.95 if nl < 8 else 0.55): break
    w = mejor[1]; q_ = wave.open(f + '.t', 'wb'); q_.setnchannels(1); q_.setsampwidth(2); q_.setframerate(24000); q_.writeframes((np.clip(w, -1, 1) * 32767).astype('<i2').tobytes()); q_.close(); os.replace(f + '.t', f); hechos += 1
    if hechos % 100 == 0: print(I, hechos, len(T), flush=True)
print('fin', I, hechos, flush=True)
