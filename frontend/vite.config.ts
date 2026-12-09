import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const backend = process.env.BACKEND_URL ?? 'http://127.0.0.1:8787'
const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': dir('./src'), '@shared': dir('../shared') },
  },
  server: {
    port: 5180,
    fs: { allow: ['..'] },
    // Same-origin in dev, so the session cookie works for both HTTP and WebSocket.
    proxy: {
      '/api': backend,
      '/ws': { target: backend, ws: true },
    },
  },
})
