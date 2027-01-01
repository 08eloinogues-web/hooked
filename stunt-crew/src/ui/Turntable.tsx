import { useRef } from 'react';
import type { Game } from '../game/Game';

/** La pieza del centro se gira arrastrando y se acerca con la rueda, o con dos dedos. */
export function Turntable({ game, nota = true, libre }: { game: Game; nota?: boolean; libre?: () => void }) {
  const at = useRef(new Map<number, [number, number]>()); const suelta = (id: number) => at.current.delete(id);
  return <div className="turn" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at.current.set(e.pointerId, [e.clientX, e.clientY]); libre?.(); }} onDoubleClick={() => game.table.foco()} onPointerMove={(e) => { const p = at.current.get(e.pointerId); if (!p) return; const otro = [...at.current].find(([k]) => k !== e.pointerId)?.[1]; if (otro) { const d = (a: [number, number]) => Math.hypot(a[0] - otro[0], a[1] - otro[1]); game.table.near((d(p) - d([e.clientX, e.clientY])) * 3); } else game.table.drag(e.clientX - p[0], e.clientY - p[1]); at.current.set(e.pointerId, [e.clientX, e.clientY]); }} onPointerUp={(e) => suelta(e.pointerId)} onPointerCancel={(e) => suelta(e.pointerId)} onWheel={(e) => game.table.near(e.deltaY)}>{nota && <span>Arrastra para girarlo hacia cualquier lado, rueda para acercarte</span>}</div>;
}
