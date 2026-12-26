// Mundo vacío para probar red e interfaz sin coste gráfico.
import * as THREE from '../vendor/three.module.min.js';
export class World { constructor() { this.q = 0; this.t = 0; this.scene = new THREE.Scene(); this.P = {}; this.weather = 'sol'; this.hour = 12; this.rig = { x: 0, z: 0, a: 0 }; this.lookT = { y: 0, p: 0 }; this.r = { shadowMap: {}, dispose() {}, forceContextLoss() {}, info: { render: {}, reset() {} } }; this.spl = { burst() {} }; this.water = { ring() {} }; this.bobP = { x: 0, y: 0, z: -12 }; }
  bulk() { return .3; }
  aboard(on) { this.own = on ? {} : null; if (!on) this.rig = { x: 0, z: 0, a: 0 }; } setRig(r) { this.rig = { ...r }; } isSky() { return false; }
  resize() {} lite() {} setLook() {} setGear() {} setWeather(w) { this.weather = w; } event() {} endLeap() {} render() {} project() { return { x: .5, y: .3, ok: true }; } pick() { return { x: 0, z: -12 }; } update(dt) { this.t += dt; } async load(z, p) { p(.5); await new Promise(r => setTimeout(r, 200)); this.zone = z; p(1); } }
