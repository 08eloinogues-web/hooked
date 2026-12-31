import { useEffect, useState } from 'react';
import type { Contract } from '../career/catalog';

export const cash = (n: number) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US');
/** One flat mark per company, drawn on the same 24 unit grid. */
const MARKS: Record<Contract['mark'], string> = {
  column: 'M4 21h16M6 18h12M8 18V7M16 18V7M12 18V7M5 7h14M7 4h10l2 3H5Z', bird: 'M2 13c4 0 5-6 10-6 2 0 3 1 4 2l5-1-3 4c0 5-4 7-8 7-3 0-5-2-8-6ZM15 11h.010',
  ramp: 'M2 20h20V8L2 20ZM13 6.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  cog: 'M12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22M4.900 4.900l2.500 2.500M16.600 16.600l2.500 2.500M4.900 19.100l2.500-2.500M16.600 7.400l2.500-2.500',
  freight: 'M2 6h12v11H2ZM14 10h4l4 4v3h-8M6 17a2 2 0 1 0 4 0M15.500 17a2 2 0 1 0 4 0',
  leaf: 'M12 22V11M12 14C4 14 3 7 3 3c6 0 9 3 9 11Zm0-3c0-5 3-8 9-8 0 6-3 9-9 9', box: 'M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10', arch: 'M3 21V11a9 9 0 0 1 18 0v10M8 21V12a4 4 0 0 1 8 0v9', wave: 'M2 9c4-5 6-5 10 0s6 5 10 0M2 16c4-5 6-5 10 0s6 5 10 0', mask: 'M3 5c6 2 12 2 18 0 0 9-3 14-9 16C6 19 3 14 3 5ZM7 10h3M14 10h3M9 16c2-1.500 4-1.500 6 0', chevron: 'M3 4l8 8-8 8M12 4l8 8-8 8', ring: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
};
export const Mark = ({ c }: { c: { mark: Contract['mark'] | '' } }) => <svg className="mk" viewBox="0 0 24 24" aria-hidden>{c.mark ? <path d={MARKS[c.mark]} pathLength={1} /> : <path d="M4 6h16v12H4ZM4 7l8 6 8-6" pathLength={1} />}</svg>;

/** Text that arrives the way it is spoken. */
export function Typed({ text, cps = 44 }: { text: string; cps?: number }) {
  const [n, set] = useState(0); useEffect(() => { set(0); const t = performance.now(); let id = 0; const f = () => { const k = Math.floor(((performance.now() - t) / 1000) * cps); set(k); if (k < text.length) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [text, cps]);
  return <span aria-label={text}><span aria-hidden>{text.slice(0, n)}</span><span aria-hidden className="unsaid">{text.slice(n)}</span></span>;
}
