import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cciPackingPrecision } from './scripts/format-cci-packings.mjs'

export default defineConfig({
  plugins: [react(), cciPackingPrecision()],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
})
