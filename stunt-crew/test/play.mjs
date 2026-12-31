// Juega cada encargo de principio a fin, con las mismas órdenes que darían las manos de una persona.
//   node test/play.mjs [encargo ...]      antes: `npm run build`
import { writeFile } from 'node:fs/promises'; import { ALL, PLAYS, SHOTS, close, open, report } from './bot.mjs';
async function play(id) {
  const R = report(), { ok, out } = R; const { b, p, errs } = await open();
  try {
    await p.evaluate(() => { rules.resetOrg(); org.set({ met: true, rep: 700 }); }); const diff = +(process.env.DIFF ?? 0);
    const r = await p.evaluate(async ([id, src, diff, seed]) => { const run = eval('(' + src + ')'); try { await bot.start(id, diff, seed); await run(); return { r: await bot.finish(), framing: bot.framing }; } catch (e) { return { err: e.message, stack: e instanceof TypeError ? e.stack.slice(0, 500) : undefined, at: ui.get().phase, tasks: ui.get().tasks, pos: [game.player.s.x, game.player.s.z], line: ui.get().line?.text }; } }, [id, PLAYS[id].toString(), diff, +(process.env.SEED ?? 5)]);
    if (r.err) { ok('se puede jugar entero', false, JSON.stringify(r)); if (SHOTS) await shot(p, `${SHOTS}/fail_${id}.png`); } else { ok('se puede preparar y hacer', r.r.ok, `${r.r.why}, ${r.r.t} s, ejecución ${r.r.perf}`); ok('objetivo principal', r.r.goals.main === true, JSON.stringify(r.r.goals)); const s = await p.evaluate(() => bot.bank()); ok('el dinero llega', s.total > 0 && s.gained === s.total, `${s.total} €: ${s.lines.join(', ')}`); ok('de vuelta en el local', s.vuelta === 'base'); }
    ok('sin errores', !errs.length, errs.slice(0, 3).join(' | '));
  } catch (e) { ok('termina', false, e.message.split('\n')[0]); } finally { await b.close(); } console.log(`${id}\n${out.join('\n')}`); return R.bad;
}
async function shot(p, f) { await p.evaluate(async () => { for (let i = 0; i < 3; i++) { game.view.render(); await new Promise((r) => setTimeout(r)); } }); await writeFile(f, await p.screenshot()); }
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL; let n = 0; const lanes = +(process.env.LANES ?? 3), queue = [...ids]; await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const f = await play(queue.shift()); n += f; } })); close(); console.log(n ? `${n} fallos` : 'todos los encargos jugados'); process.exit(n ? 1 : 0);
