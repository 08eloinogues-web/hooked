// Agua navegable de cada zona: rejilla de 2 m sacada del relieve. La usan el juego y el servidor.
const X0 = -34, Z0 = -54, STEP = 2, W = 35, H = 25;
const RAW = {
  lago: 'fs8wfso.fs8wfso.fs8wfsg.fs8wfsg.fs8wfsg.fs8wfsg.fs8wfsg.fs8wfsg.fs8wfso.7w4g7w8.1z141yw.zik0zg.hra0hq.8vn08v.4fti4f.4fti4f.4fti4f.4fti4f.4fti4f.4fti4f.8vn08v.8vn08v.hra0hr.zihkhr.1z0szr3',
  rio: 'hjqww0.hr8lxc.8vllog.8qlszk.8o3wn4.2ruj9c.2huxvk.2dhm9s.5kv7k.i2cxs.jxs74.9y6tc.13wyyo.g6xog.g4tts.ju9s0.g32m8.axnnk.jqeps.jz0g0.9zi80.9zjsw.9zklc.4xbsw.26txc',
  costa: '2hwcf.2hwcf.18y67.18y67.18y67.18y67.18y67.18y67.2hwcf.4zsov.jz6rj.8vn08v.4fti4f.27wr27.13ydj3.13ydj3.jz6rj.jz6rj.jz6rj.jz6rj.jz6rj.jz6rj.jz6rj.13vx1b.13nbb3',
  abismo: 'fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.e23fe2n.bymhtz3.bymhtz3.bymhtz3.e23fe2n.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8wfsv.fs8tzb3.fs8ldkv',
  manglar: 'fnt2y2g.3tmemls.1ulbzzk.v2tbz4.dbjbhc.fjivog.gnmvhs.h7xasw.hr9z08.zijxvg.1q7yrry.3gdfti7.faiv767.esrl6of.faivacf.fak4a4f.fak4bn3.7w9g0jn.4fthxc.27wqv4.27wqv4.13ydc0.13ydc0.13ydfk.27mx1c',
  fiordo: 'fs8v6rk.fs8tp1c.fs8v6rk.c32ayo0.c32bbpc.c32b6k0.c32b6k8.fs8wa9c.fs8wfso.fox1aig.fjx8lmg.farlzzs.farm0os.fjx8mbg.fox1b4c.fs8wfpq.fs8wfpr.fexfxcf.euy95vj.euy95vj.fexfxfj.fs8wfsv.fs8wfsv.fs8wfsv.fs8mltr',
  volcan: 'bu6obun.fs8wfsv.fs8wfsv.fs8wflz.fs8wfer.fs8wfer.fs8wfer.fll6683.etabldv.dthrz0n.dthrz7j.dthrz7j.et0c073.etablku.fblksu4.fs8wfso.fs8wfso.fs8wfso.fs8wfso.fs8wfso.fs8wfss.fs8wfsu.fs8wfsv.fs8wfsv.7w46dxb',
};
// Puestos de salida de las barcas.
export const SPAWN = {
  lago: [[0,-13],[-7,-16],[3,-20],[7,-10],[-6,-8],[-4,-23],[10,-17],[-13,-11],[-12,-22],[9,-25],[2,-28],[15,-11]],
  rio: [[0,-12],[4,-15],[-5,-13],[-3,-8],[5,-10],[-5,-18],[-8,-9],[9,-13],[6,-20],[-10,-14],[-2,-23],[9,-7]],
  costa: [[0,-13],[-7,-16],[3,-20],[7,-10],[-6,-8],[-4,-23],[10,-17],[-13,-11],[-12,-22],[9,-25],[2,-28],[15,-11]],
  abismo: [[0,-13],[-7,-16],[3,-20],[7,-10],[-6,-8],[-4,-23],[10,-17],[-13,-11],[-12,-22],[9,-25],[2,-28],[15,-11]],
  manglar: [[0,-13],[-4,-17],[-4,-9],[4,-17],[4,-9],[-8,-13],[0,-21],[8,-13],[-8,-21],[8,-21],[-9,-6],[9,-6]],
  fiordo: [[0,-13],[-7,-13],[0,-20],[7,-13],[3,-6],[-4,-6],[-7,-20],[7,-20],[10,-6],[-11,-7],[0,-27],[14,-13]],
  volcan: [[0,-13],[-7,-13],[0,-20],[7,-13],[3,-6],[-4,-6],[-7,-20],[7,-20],[10,-6],[-11,-7],[0,-27],[14,-13]],
};
const GRID = {}; for (const z in RAW) GRID[z] = RAW[z].split('.').map(r => parseInt(r, 36).toString(2).padStart(W, '0'));
export const free = (zone, x, z) => { const i = Math.round((x - X0) / STEP), j = Math.round((z - Z0) / STEP); return i >= 0 && i < W && j >= 0 && j < H && GRID[zone]?.[j][i] === '1'; };
export const YAW = 1.1, ROW = 3.2, TURN = 0.95, GAP = 4.6; // giro máximo, m/s, rad/s y distancia mínima entre barcas
// La barca cabe si hay agua bajo quien pesca y bajo la proa.
const ROCKS = { rio: [[-18.7,-36.02,1.9],[-7.81,-38.55,2.22],[-16.44,-32.53,1.56],[-9.84,-20.58,1.36],[-16.75,-38.39,1.95],[-17.21,-57.84,1.81],[-15.1,-39.82,1.56],[-10.84,-54.88,1.08],[0.65,-23.7,1.51],[-8.66,-26.76,1.58],[-16.21,-42.6,1.59],[2.68,-20.9,0.8],[-1.02,-18.97,1.79],[-11.92,-46.86,1.16]],
  fiordo: [[-19,-31,3.4],[22,-52,5.5],[-12,-70,7],[14,-104,11],[-30,-122,13],[24,-23,1.9],[-23,-17,2.2],[18,-34,1.5],[-27,-45,2.6],[6,-52,2.4],[-3,-84,3],[29,-72,3.4],[-26,-61,1.7],[12,-42,1.3]] }; // x, z, radio
export const fits = (zone, p) => { const b = toWorld(p, 0, -3); if (!free(zone, p.x, p.z) || !free(zone, b.x, b.z)) return false; return !ROCKS[zone] || [0, -1.5, -3, -4.4].every(k => { const q = toWorld(p, 0, k); return ROCKS[zone].every(r => Math.hypot(r[0] - q.x, r[1] - q.z) > r[2] * 1.2 + (k < -4 ? 0.3 : 0.85)); }); };
// Movimiento permitido: por agua y sin acercarse a otra barca.
export function canMove(zone, from, x, z, a, others) { if (!fits(zone, { x, z, a })) return false; return others.every(o => { const d = Math.hypot(o.x - x, o.z - z); return d >= GAP || d >= Math.hypot(o.x - from.x, o.z - from.z); }); }
export function spawnFor(zone, others) { let best = SPAWN[zone][0], bd = -1; for (const p of SPAWN[zone]) { const d = Math.min(99, ...others.map(o => Math.hypot(o.x - p[0], o.z - p[1]))); if (d >= 5) { best = p; break; } if (d > bd) { bd = d; best = p; } } return { x: best[0], z: best[1], a: Math.max(-0.7, Math.min(0.7, best[0] * 0.035)) }; }
// De la barca al mundo: el juego calcula todo mirando hacia -z desde el origen.
export const toWorld = (r, x, z) => ({ x: r.x + x * Math.cos(r.a) + z * Math.sin(r.a), z: r.z - x * Math.sin(r.a) + z * Math.cos(r.a) });
