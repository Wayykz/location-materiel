import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Les appels /api sont redirigés vers l'API Express
    proxy: { '/api': 'http://localhost:3000' },
  },
});
