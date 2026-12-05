import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Em produção o site fica em https://frbusinesscontato-gif.github.io/danlub-sistema-comercial/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/danlub-sistema-comercial/' : '/',
  server: { port: 5173 },
}))
