import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { renameSync } from 'node:fs'
import { defineConfig } from 'vite'
import { noExtraWasm } from './vite.config'
export default defineConfig({ base: './', mode: 'preview', plugins: [react(), tailwind(), noExtraWasm, { name: 'index', closeBundle: () => renameSync('dist-preview/preview.html', 'dist-preview/index.html') }], build: { outDir: 'dist-preview', target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: 'preview.html' } } })
