import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// `VITE_BASE` lets CI build for a GitHub Pages *project* URL
// (e.g. /Synox/). Unset -> '/', which is what the custom domain needs.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  define: {
    global: 'globalThis',
    'process.env': {},
  },
  optimizeDeps: {
    include: ['wagmi', 'viem', '@web3modal/wagmi'],
  },
})
