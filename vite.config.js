import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// localhost only: do not expose to the network until HTTPS and a CSP are in place.
export default defineConfig({
  server: { host: 'localhost' },
  preview: { host: 'localhost' },
  // Font files under 4 KB would be inlined as data: URIs, which the CSP (font-src 'self') blocks.
  // The app imports no other assets, so this only affects the bundled fonts.
  build: { assetsInlineLimit: 0 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['shelf_empty.png', 'shelf_with_book.png'],
      manifest: {
        name: 'My Library',
        short_name: 'Library',
        description: 'A private library of books you write.',
        theme_color: '#F3EDE3',
        background_color: '#F3EDE3',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'] },
    }),
  ],
})
