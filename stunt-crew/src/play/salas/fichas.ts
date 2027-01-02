import type { Ficha } from './Sala';
import { Casino } from './Casino';
import { Pub } from './Pub';
import { Cafeteria } from './Cafeteria';
import { Discoteca } from './Discoteca';
import { Hotel, HotelPlanta, HotelSpa } from './Hotel';
import { Restaurante } from './Restaurante';
const NORTE = -70.52;
/** Los locales nuevos, con su puerta. El orden da a cada uno su solar: los nuevos se añaden al final. */
export const FICHAS: Ficha[] = [
  { id: 'casino', nombre: 'Casino Almenara', rotulo: 'CASINO ALMENARA', que: 'Ruleta, blackjack y máquinas', abre: [0, 24], x: 20, z: NORTE, yaw: 0, ancho: 12.4, umbral: 13, tinte: [0x2a0d10, 0x8f6c34, 0xffcf7a], icono: 'ficha', musica: 'casino', rumor: 0.05, hace: (S) => new Casino(S) },
  { id: 'pub', nombre: 'El Farol', rotulo: 'EL FAROL', que: 'Cerveza, dardos y billar', abre: [0, 24], x: 38.5, z: NORTE, yaw: 0, ancho: 8.6, lado: -1, umbral: 4, tinte: [0x14302a, 0x6a4a22, 0xffb860], icono: 'jarra', musica: 'taberna', rumor: 0.06, hace: (S) => new Pub(S) },
  { id: 'cafeteria', nombre: 'Tueste', rotulo: 'TUESTE', que: 'Café, desayunos y bollería', abre: [0, 24], x: 30.2, z: NORTE, yaw: 0, ancho: 7, umbral: 4, tinte: [0x2f5a4c, 0x9a6a3c, 0xffe0b0], icono: 'taza', musica: 'salon', rumor: 0.045, hace: (S) => new Cafeteria(S) },
  { id: 'restaurante', nombre: 'Casa Ulloa', rotulo: 'CASA ULLOA', que: 'Cocina de la casa y bodega', abre: [0, 24], x: 48.4, z: NORTE, yaw: 0, ancho: 9.6, umbral: 9.5, tinte: [0x3a1c12, 0xa8843e, 0xffd090], icono: 'plato', musica: 'salon', rumor: 0.045, hace: (S) => new Restaurante(S) },
  { id: 'discoteca', nombre: 'Cénit', rotulo: 'CÉNIT', que: 'Pista, cabina y reservados', abre: [0, 24], x: 60, z: NORTE, yaw: 0, ancho: 11, umbral: 4, tinte: [0x101016, 0x6a6e78, 0xc060ff], icono: 'nota', musica: 'club', rumor: 0.07, hace: (S) => new Discoteca(S) },
  { id: 'hotel', nombre: 'Gran Hotel Marea', rotulo: 'GRAN HOTEL MAREA', que: 'Habitaciones, comedor y piscina', abre: [0, 24], x: 74, z: NORTE, yaw: 0, ancho: 13, umbral: 11.5, tinte: [0x22344c, 0xa8843e, 0xffdca0], icono: 'cama', musica: 'hilo', rumor: 0.03, hace: (S) => new Hotel(S) },
  { id: 'hotel_planta', nombre: 'Segunda planta', rotulo: '', que: '', abre: [0, 24], x: 0, z: 0, yaw: 0, ancho: 1, tinte: [0, 0, 0], icono: 'cama', musica: 'hilo', rumor: 0, oculta: true, hace: (S) => new HotelPlanta(S) },
  { id: 'hotel_spa', nombre: 'Piscina del Marea', rotulo: '', que: '', abre: [0, 24], x: 0, z: 0, yaw: 0, ancho: 1, tinte: [0, 0, 0], icono: 'cama', musica: 'hilo', rumor: 0, oculta: true, hace: (S) => new HotelSpa(S) },
];
