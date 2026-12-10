import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // GitHub Pages serves this repo at https://j-ar-vis.github.io/dayloop/
  base: mode === 'production' ? '/dayloop/' : '/',
  plugins: [react(), tailwindcss()],
}))
