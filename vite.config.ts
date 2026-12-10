import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Flask demo API (backend/run.py) listens on :5000; the dev server forwards /api to it so cookies stay same-origin.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: false } } },
  preview: { proxy: { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: false } } },
})
