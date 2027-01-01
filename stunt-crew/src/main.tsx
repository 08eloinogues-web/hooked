import { createRoot } from 'react-dom/client';
import { Game } from './game/Game';
import { ui } from './game/state';
import * as rules from './org/org';
import { App } from './ui/App';
import './ui/ui.css';

const game = new Game(document.getElementById('view') as HTMLCanvasElement);
createRoot(document.getElementById('ui')!).render(<App game={game} />);
game.start().catch((e) => { console.error(e); ui.set({ screen: 'error', error: 'El juego no ha podido arrancar. Necesita un navegador con WebGPU o WebGL 2 y la aceleración por hardware activada.' }); });
import * as Gente from './gente/Pruebas';
if (/[?&](debug|manual)/.test(location.search)) Object.assign(window, { game, ui, gente: Gente, org: rules.org, rules, trampa: (rep = 700, money = 20000) => rules.org.set({ rep, money }) });
