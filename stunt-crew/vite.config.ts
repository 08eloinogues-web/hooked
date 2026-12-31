import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/** Co-op on a home network: the development server passes each performer's state on to the others. Nothing is kept. */
const crew = { name: 'crew', configureServer(server: import('vite').ViteDevServer) { server.ws.on('crew:say', (m, from) => { for (const c of server.ws.clients) if (c !== from) c.send('crew:say', m); }); } };
export default defineConfig({
  base: './',
  plugins: [react(), crew],
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 },
  server: { host: true },
});
