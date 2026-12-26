import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const githubPages = process.env.GITHUB_PAGES === 'true'

export default defineConfig({
  plugins: [react()],
  base: githubPages ? '/PDF-redact-local/' : './',
  worker: {
    format: 'es',
  },
})
