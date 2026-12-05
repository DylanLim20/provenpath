import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { aiPlugin } from './server/aiPlugin.ts'

export default defineConfig(({ mode }) => {
  // Loaded in the Node process only. No VITE_ prefix, so keys never reach the browser bundle.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: './',
    plugins: [react(), tailwindcss(), aiPlugin(env)],
  }
})
