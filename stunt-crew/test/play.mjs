// Plays every production from offer to pay slip, through the same Commands a person's hands produce.
//   node test/play.mjs [production ...]      needs `npm run build` first
import { writeFile } from 'node:fs/promises'; import { ALL, PLAYS, SHOTS, close, open, report } from './bot.mjs';
async function play(id) {
  const R = report(), { ok, out } = R; const { b, p, errs } = await open();
  try {
    await p.evaluate(() => { localStorage.clear(); careerCheat(700, 0); career.set({ standing: { 'Calder Motor Works': 9, 'Northgate Freight': 9, 'Meridian Stunts': 9, 'Palladine Museum': 9, 'Nightjar Pictures': 9 } }); }); const diff = +(process.env.DIFF ?? 0);
    const r = await p.evaluate(async ([id, src, diff, seed]) => { const run = eval('(' + src + ')'); try { await bot.start(id, diff, seed); await run(); let r = await bot.finish(), takes = 1; const t = r; return { r: t, takes, framing: bot.framing }; } catch (e) { return { err: e.message, stack: e.message.includes('stack') || e instanceof TypeError ? e.stack.slice(0, 500) : undefined, at: ui.get().phase, tasks: ui.get().tasks, pos: [game.player.s.x, game.player.s.z], line: ui.get().line?.text }; } }, [id, PLAYS[id].toString(), diff, +(process.env.SEED ?? 5)]);
    if (r.err) { ok('plays through', false, JSON.stringify(r)); if (SHOTS) await shot(p, `${SHOTS}/fail_${id}.png`); } else { ok('the job can be prepared and performed', r.r.ok, `${r.r.why}, ${r.r.t} s, performance ${r.r.perf}, framing ${r.framing?.toFixed(2)}`); ok('main objective met', r.r.goals.main === true, JSON.stringify(r.r.goals)); const s = await p.evaluate(() => bot.bank()); ok('the money arrives', s.total > 0 && s.gained === s.total, `$${s.total}: ${s.lines.join(', ')}`); ok('back in the studio with nothing left behind', await p.evaluate(() => { const h = game.shoot.h; return !h.movers.length && !h.solids.length && !h.markers.length && game.props.list.length > 90; })); }
    ok('no errors', !errs.length, errs.slice(0, 3).join(' | '));
  } catch (e) { ok('finished', false, e.message.split('\n')[0]); } finally { await b.close(); } console.log(`${id}\n${out.join('\n')}`); return R.bad;
}
async function shot(p, f) { await p.evaluate(async () => { for (let i = 0; i < 3; i++) { game.view.render(); await new Promise((r) => setTimeout(r)); } }); await writeFile(f, await p.screenshot()); }
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL; let n = 0; const lanes = +(process.env.LANES ?? 3), queue = [...ids]; await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const f = await play(queue.shift()); n += f; } })); close(); console.log(n ? `${n} failed` : 'all productions played'); process.exit(n ? 1 : 0);
