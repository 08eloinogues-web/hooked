import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/** Co-op on a home network: the development server passes each performer's state on to the others. Nothing is kept. */
const compania = { name: 'compania', configureServer(server: import('vite').ViteDevServer) { server.ws.on('mano:di', (m, from) => { for (const c of server.ws.clients) if (c !== from) c.send('mano:di', m); }); } };
/** Los iconos de los artículos son cientos de ficheros diminutos: al construir van juntos en uno. */
const iconos = { name: 'iconos', apply: 'build' as const, closeBundle() { const d = 'dist/assets/ui/kit'; if (!existsSync(d)) return; const o: Record<string, string> = {}; for (const f of readdirSync(d).sort()) if (f.endsWith('.webp')) o[f.slice(0, -5)] = readFileSync(`${d}/${f}`).toString('base64'); writeFileSync('dist/assets/ui/kit.json', JSON.stringify(o)); rmSync(d, { recursive: true }); } };
export default defineConfig({
  base: './',
  plugins: [react(), compania, iconos],
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 },
  server: { host: true },
});
