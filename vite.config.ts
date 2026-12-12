import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode, isSsrBuild }) => {
  const basePath = mode === 'production' ? '/dayloop/' : '/'

  return {
    // GitHub Pages serves this repo at https://j-ar-vis.github.io/dayloop/
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      ...(!isSsrBuild
        ? [
            VitePWA({
              registerType: 'autoUpdate',
              injectRegister: false,
              includeAssets: [
                'icon.svg',
                'apple-touch-icon.png',
                'pwa-192x192.png',
                'pwa-512x512.png',
                'pwa-maskable-512x512.png',
                'sw-push.js',
              ],
              manifest: {
                name: 'DayLoop — Daily Habit Tracker',
                short_name: 'DayLoop',
                description:
                  'Checkbox-first daily habit tracker with analytics, streaks, heatmaps, and reminders.',
                start_url: basePath,
                scope: basePath,
                display: 'standalone',
                background_color: '#020617',
                theme_color: '#020617',
                icons: [
                  {
                    src: `${basePath}pwa-192x192.png`,
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: `${basePath}pwa-512x512.png`,
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: `${basePath}pwa-maskable-512x512.png`,
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                  {
                    src: `${basePath}icon.svg`,
                    sizes: 'any',
                    type: 'image/svg+xml',
                    purpose: 'any',
                  },
                ],
                shortcuts: [
                  {
                    name: 'Today Checklist',
                    short_name: 'Today',
                    url: `${basePath}today`,
                    icons: [{ src: `${basePath}pwa-192x192.png`, sizes: '192x192' }],
                  },
                  {
                    name: 'Analytics Dashboard',
                    short_name: 'Stats',
                    url: `${basePath}dashboard`,
                    icons: [{ src: `${basePath}pwa-192x192.png`, sizes: '192x192' }],
                  },
                  {
                    name: 'Your Habits',
                    short_name: 'Habits',
                    url: `${basePath}habits`,
                    icons: [{ src: `${basePath}pwa-192x192.png`, sizes: '192x192' }],
                  },
                ],
              },
              workbox: {
                importScripts: ['sw-push.js'],
                globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
                globIgnores: ['**/og-image.png', '**/downloads/**'],
                cleanupOutdatedCaches: true,
                navigateFallback: `${basePath}index.html`,
                navigateFallbackDenylist: [
                  /^\/dayloop\/auth\//,
                  /^\/auth\//,
                  /\/auth\/v1\//,
                  /[?&](code|error|token_hash|type)=/,
                ],
                runtimeCaching: [
                  {
                    urlPattern: ({ url }) =>
                      url.hostname.endsWith('.supabase.co') ||
                      url.pathname.includes('/auth/v1/'),
                    handler: 'NetworkOnly',
                  },
                  {
                    urlPattern: ({ request, sameOrigin }) =>
                      sameOrigin &&
                      ['style', 'script', 'font', 'image'].includes(request.destination),
                    handler: 'StaleWhileRevalidate',
                    options: {
                      cacheName: 'dayloop-static-assets',
                      expiration: {
                        maxEntries: 80,
                        maxAgeSeconds: 30 * 24 * 60 * 60,
                      },
                    },
                  },
                ],
              },
            }),
            visualizer({
              filename: 'stats.html',
              gzipSize: true,
              brotliSize: true,
              open: false,
            }),
          ]
        : []),
    ],
    build: isSsrBuild
      ? undefined
      : {
          rollupOptions: {
            output: {
              manualChunks(id) {
                if (!id.includes('node_modules')) return
                if (
                  id.includes('/recharts/') ||
                  id.includes('/d3-') ||
                  id.includes('/victory-vendor/')
                ) {
                  return 'recharts'
                }
                if (id.includes('/@supabase/')) {
                  return 'supabase'
                }
                if (id.includes('/@tanstack/') || id.includes('/idb-keyval/')) {
                  return 'query'
                }
                if (
                  id.includes('/react/') ||
                  id.includes('/react-dom/') ||
                  id.includes('/react-router')
                ) {
                  return 'react-vendor'
                }
              },
            },
          },
        },
  }
})
