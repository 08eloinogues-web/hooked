import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { defineConfig } from 'vite'
export default defineConfig({ plugins: [react(), tailwind()], server: { port: 5173, proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false } } }, build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: (id) => (/node_modules\/(react|react-dom|scheduler|motion|framer-motion)/.test(id) ? 'ui' : undefined) } } } })
