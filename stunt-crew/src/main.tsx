import { createRoot } from 'react-dom/client';
import { Game } from './game/Game';
import { ui } from './game/state';
import { career } from './career/career';
import { contract } from './career/catalog';
import * as rules from './career/career';
import { App } from './ui/App';
import './ui/ui.css';

const game = new Game(document.getElementById('view') as HTMLCanvasElement);
createRoot(document.getElementById('ui')!).render(<App game={game} />);
game.start().catch((e) => { console.error(e); ui.set({ screen: 'error', error: 'The studio could not start. This game needs a browser with WebGPU or WebGL 2 and hardware acceleration turned on.' }); });
if (/[?&](debug|manual)/.test(location.search)) Object.assign(window, { game, ui, career, careerRules: rules, __c: contract, careerCheat: (rep = 700, money = 20000) => career.set({ rep, money }) });
