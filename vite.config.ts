import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    watch: { ignored: ['**/.local/**', '**/test-results/**', '**/playwright-report/**'] },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          calendar: ['lunar-typescript'],
          ziwei: ['iztro'],
          astronomy: ['astronomy-engine'],
        },
      },
    },
  },
});
