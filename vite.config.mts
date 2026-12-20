import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    // In development the API runs separately (npm run dev:server).
    // Proxying keeps it same-origin, exactly like production.
    proxy: {
      '/api': 'http://localhost:3000',
      '/px-api': 'http://localhost:3000',
    },
  },
});
