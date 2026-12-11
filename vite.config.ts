import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode, isSsrBuild }) => ({
  // GitHub Pages serves this repo at https://j-ar-vis.github.io/dayloop/
  base: mode === 'production' ? '/dayloop/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    ...(!isSsrBuild
      ? [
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
}))
