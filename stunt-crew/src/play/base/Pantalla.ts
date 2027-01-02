import * as THREE from 'three/webgpu';
import { NAMES, PRODUCTS } from '../../org/catalog';
import { balance, clock, euro, org, patrimonio, room, stored } from '../../org/org';
import type { P3 } from '../../player/PlayerController';
import type { Stage } from '../Stage';

const F = '"Archivo Variable", Arial';
/** La pantalla del ordenador del despacho: las cuentas de verdad, vistas en la sala. */
export class Pantalla {
  private c = document.createElement('canvas'); private tex: THREE.CanvasTexture; private m: THREE.Mesh; private seg = 9; private firma = '';
  constructor(h: Stage, private donde: () => { id: number; p: P3; yaw: number } | null) {
    this.c.width = 768; this.c.height = 424; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; const mat = new THREE.MeshBasicNodeMaterial({ map: this.tex }); this.m = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 0.312), mat); this.m.visible = false; h.fx.group.add(this.m); h.movers.push(this.m);
  }
  tick(dt: number) { if ((this.seg += dt) < 0.8) return; this.seg = 0; const d = this.donde(); this.m.visible = !!d; if (!d) return; this.m.position.set(...d.p); this.m.rotation.y = d.yaw; const s = org.get(), k = [s.money, s.guardado, s.day, Math.floor(s.min / 10), s.orders.length, stored(s), s.hist.length].join(); if (k === this.firma) return; this.firma = k; this.pinta(); this.tex.needsUpdate = true; }
  private pinta() {
    const g = this.c.getContext('2d')!, s = org.get(), P = patrimonio(s), B = balance(s.day, s), W = 768, H = 424; g.fillStyle = '#0c0e10'; g.fillRect(0, 0, W, H); g.fillStyle = '#14171a'; g.fillRect(0, 0, 168, H); const t = (x: number, y: number, v: string, z: number, c = '#d9dbd8', w = 500, a: CanvasTextAlign = 'left') => { g.font = `${w} ${z}px ${F}`; g.fillStyle = c; g.textAlign = a; g.fillText(v, x, y); };
    t(22, 38, 'Gestión', 20, '#efece6', 700); ['Resumen', 'Pedidos', 'Almacén', 'Equipo'].forEach((q, i) => { if (!i) { g.fillStyle = '#f0502a'; g.fillRect(0, 62, 4, 30); } t(22, 84 + i * 38, q, 15, i ? '#83888c' : '#efece6', i ? 480 : 650); }); t(22, H - 22, `Día ${s.day}  ${clock(Math.floor(s.min))}`, 13, '#83888c');
    t(196, 40, 'Patrimonio', 14, '#83888c'); t(196, 84, euro(P.total), 42, '#efece6', 760); [['Efectivo', P.efectivo], ['Guardado', P.guardado], ['Hoy', B.beneficio]].forEach(([n, v], i) => { const x = 470 + i * 96; t(x, 40, n as string, 13, '#83888c'); t(x, 64, euro(v as number), 17, i === 2 && (v as number) < 0 ? '#e07052' : '#efece6', 650); });
    const D = [...s.hist.map((q) => q.in - q.out), B.beneficio].slice(-12), top = Math.max(60, ...D.map(Math.abs)); g.strokeStyle = '#2a2f33'; g.beginPath(); g.moveTo(196, 190); g.lineTo(740, 190); g.stroke(); D.forEach((v, i) => { const h = (Math.abs(v) / top) * 66; g.fillStyle = v < 0 ? '#8c4634' : '#8fa79a'; g.fillRect(200 + i * 45, v < 0 ? 191 : 190 - h, 28, Math.max(2, h)); });
    t(196, 288, 'Pedidos en curso', 14, '#83888c'); const O = s.orders.filter((o) => o.state !== 'oferta').slice(0, 3); if (!O.length) t(196, 316, 'Ninguno', 15, '#60666a'); O.forEach((o, i) => { t(196, 316 + i * 30, NAMES[o.who].nick, 15, '#efece6', 620); t(380, 316 + i * 30, `${o.n} ${PRODUCTS[o.p].name}`, 15, '#b9bcb8'); t(740, 316 + i * 30, euro(o.n * o.price), 15, '#efece6', 620, 'right'); }); t(740, 288, `Almacén ${stored(s)} / ${room(s)}`, 13, '#83888c', 480, 'right');
  }
}
