import type { Ficha } from './Sala';
import { Casino } from './Casino';
const NORTE = -70.52;
/** Los locales nuevos, con su puerta. El orden da a cada uno su solar: los nuevos se añaden al final. */
export const FICHAS: Ficha[] = [
  { id: 'casino', nombre: 'Casino Almenara', rotulo: 'CASINO ALMENARA', que: 'Ruleta, blackjack y máquinas', abre: [17, 4], x: 20, z: NORTE, yaw: 0, ancho: 12.4, tinte: [0x2a0d10, 0x8f6c34, 0xffcf7a], icono: 'ficha', musica: 'casino', rumor: 0.05, hace: (S) => new Casino(S) },
];
