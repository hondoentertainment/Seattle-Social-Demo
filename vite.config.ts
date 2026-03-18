import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const base = process.env.BASE_PATH || '/';
    return {
      base,
      server: {
        port: 5173,
        host: '0.0.0.0',
      },
      plugins: [
        react(),
        VitePWA({
          registerType: 'autoUpdate',
          workbox: {
            globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
            runtimeCaching: [
              {
                urlPattern: /^https:\/\/.*\/api\/.*/,
                handler: 'NetworkFirst',
                options: {
                  cacheName: 'api-cache',
                  networkTimeoutSeconds: 10,
                  expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
                  cacheableResponse: { statuses: [0, 200] },
                },
              },
              {
                urlPattern: /^https:\/\/.*\.(?:unsplash|mixkit|pravatar).*\/.*/,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'event-assets',
                  expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
                },
              },
            ],
          },
          manifest: {
            name: 'Seattle Social',
            short_name: 'Seattle Social',
            description: 'Discover premium local events in Seattle',
            theme_color: '#0f172a',
            background_color: '#0f172a',
            start_url: '/',
            display: 'standalone',
            orientation: 'portrait-primary',
            icons: [
              { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
              { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
            ],
          },
        }),
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        rollupOptions: {
          output: {
            manualChunks: (id) => {
              if (id.includes('node_modules')) {
                if (id.includes('firebase') || id.includes('@firebase')) return 'firebase';
                if (id.includes('react-dom') || id.includes('react-router') || id.includes('scheduler') || id.includes('react/')) return 'react-vendor';
                if (id.includes('leaflet') || id.includes('react-leaflet')) return 'leaflet';
                if (id.includes('@sentry')) return 'sentry';
              }
            },
          },
        },
      },
    };
});
