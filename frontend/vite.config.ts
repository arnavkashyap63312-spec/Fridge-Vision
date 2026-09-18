import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Dev proxy so the browser talks same-origin and FastAPI needs no CORS.
    proxy: { '/api': 'http://localhost:8000' },
  },
})
