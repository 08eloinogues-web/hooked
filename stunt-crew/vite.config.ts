import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/** Co-op on a home network: the development server passes each performer's state on to the others. Nothing is kept. */
const compania = { name: 'compania', configureServer(server: import('vite').ViteDevServer) { server.ws.on('mano:di', (m, from) => { for (const c of server.ws.clients) if (c !== from) c.send('mano:di', m); }); } };
export default defineConfig({
  base: './',
  plugins: [react(), compania],
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 },
  server: { host: true },
});
