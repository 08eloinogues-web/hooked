import { createRoot } from 'react-dom/client';
import { Game } from './game/Game';
import { ui } from './game/state';
import { traeIconos } from './ui/marks';
import { voces } from './audio/Voces';
import * as rules from './org/org';
import { App } from './ui/App';
import './ui/ui.css';
import './ui/marca.css';

const game = new Game(document.getElementById('view') as HTMLCanvasElement);
createRoot(document.getElementById('ui')!).render(<App game={game} />);
game.start().catch((e) => { console.error(e); ui.set({ screen: 'error', error: 'El juego no ha podido arrancar. Necesita un navegador con WebGPU o WebGL 2 y la aceleración por hardware activada.' }); });
import * as Gente from './gente/Pruebas';
import * as Bandas from './org/bandas';
import { BANDA_IDS, BANDAS, bandaDe } from './org/hampa';
import { barrioDe } from './org/catalog';
void traeIconos();
if (/[?&](debug|manual)/.test(location.search)) Object.assign(window, { game, ui, voces, gente: Gente, hampa: { ids: BANDA_IDS, B: BANDAS, bandaDe, barrioDe, ...Bandas, pierde: Bandas.pierdeCliente, ley: Bandas.anotaLey, amanece: Bandas.amaneceHampa }, org: rules.org, rules, trampa: (rep = 700, money = 20000) => rules.org.set({ rep, money }) });
