import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/anthropic': {
        target: 'https://openrouter.ai',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/anthropic/, '/api'),
        headers: {
          'Authorization': 'Bearer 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',
          'HTTP-Referer': 'http://localhost:5173',
        },
      },
    },
  },
})
