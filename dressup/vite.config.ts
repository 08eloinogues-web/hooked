import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { defineConfig } from 'vite'
/** onnxruntime se carga desde public/wasm; la copia que añade el empaquetador no se usa. */
export const noExtraWasm = { name: 'sin-wasm-duplicado', generateBundle(_: unknown, b: Record<string, unknown>) { for (const k of Object.keys(b)) if (/ort-wasm.*\.wasm$/.test(k)) delete b[k] } }
export default defineConfig({ plugins: [react(), tailwind(), noExtraWasm], server: { port: 5173, proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false } } }, build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: (id) => (/node_modules\/(react|react-dom|scheduler|motion|framer-motion)/.test(id) ? 'ui' : undefined) } } } })
