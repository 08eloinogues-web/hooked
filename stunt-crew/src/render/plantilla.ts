/** Materiales con molde: el dibujo se prepara una sola vez y cada persona solo pone sus valores (su cara, su ropa, su color). Así, que llegue alguien nuevo no obliga a fabricar nada. */
import * as THREE from 'three/webgpu';
import { nodeObject } from 'three/tsl';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** Lo que cambia de uno a otro va en `_v`: el motor no lo cuenta al decidir si dos materiales son el mismo programa. */
export class DeMolde extends THREE.MeshStandardNodeMaterial { _v: Record<string, unknown> = {}; override copy(s: any) { super.copy(s); this._v = s._v ?? {}; return this; } }
/** Lee el valor de quien se está dibujando. En la sombra, el motor pone su propio material: entonces se mira el del cuerpo. */
class Valor extends (THREE as N).MaterialReferenceNode { static get type() { return 'ValorDeMolde'; } updateReference(e: N) { const m = e.material; (this as N).reference = m?._v ? m : e.object?.material?._v ? e.object.material : (this as N).reference; return (this as N).reference; } }
export const valor = (k: string, tipo: 'texture' | 'float' | 'vec3' | 'color'): N => (nodeObject as N)(new (Valor as N)('_v.' + k, tipo));
const MOLDES = new Map<string, DeMolde>();
/** `hace` dibuja el molde la primera vez; después solo se copia con los valores de quien lo lleva. */
export function deMolde(id: string, v: Record<string, unknown>, hace: (m: DeMolde) => void) { let m = MOLDES.get(id); if (!m) { m = new DeMolde(); m._v = v; hace(m); MOLDES.set(id, m); } const c = m.clone() as DeMolde; c._v = v; c.name = m.name; return c; }
