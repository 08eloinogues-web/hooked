/** Las lámparas de casa se reutilizan. Cada luz nueva obliga al motor a preparar otra vez todos los materiales; con las mismas de siempre, volver a casa no cuesta nada. */
import * as THREE from 'three/webgpu';
const TODAS: THREE.PointLight[] = []; let usadas = 0;
export function bombilla(color: string, fuerza: number, alcance: number, caida: number) { const l = (TODAS[usadas] ??= new THREE.PointLight()); usadas++; l.color.set(color); l.intensity = fuerza; l.distance = alcance; l.decay = caida; l.position.set(0, 0, 0); l.visible = true; l.castShadow = false; return l; }
/** Al recoger la casa vuelven todas a la caja, en el mismo orden. */
export function recogeBombillas() { for (const l of TODAS) l.removeFromParent(); usadas = 0; }
/** Las dos que no son de nadie: el fogonazo y la luz de cara. Están desde el principio, apagadas. */
export const FOGONAZO = new THREE.PointLight(0xffc98a, 0, 9, 1.8), CLAVE = new THREE.PointLight('#ffdcb4', 0, 5, 1.1);
