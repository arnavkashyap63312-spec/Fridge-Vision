import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      // Manifests live in public/ so the document can switch between the light
      // and dark icon sets before first paint (see index.html + SettingsProvider).
      manifest: false,
      workbox: {
        // Only precache the app's own static build files. Never add runtime
        // caching here: API responses and user data must never be cached.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,webmanifest}'],
        globIgnores: ['**/*.mp4', '**/*.wav'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api(?:\/|$)/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
  server: {
    // Dev proxy so the browser talks same-origin and FastAPI needs no CORS.
    proxy: { '/api': 'http://localhost:8000' },
  },
})
