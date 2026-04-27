import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const isDev = process.env.NODE_ENV !== 'production';

export default defineConfig({
  plugins: [react()],

  ...(isDev && {
    server: {
      // En local sigue usando tus certificados y proxy
      // Necesitas tener instalado fs y los .pem del backend
      // Si no tienes los .pem, elimina el bloque https y usa http
      port: 5173,
      proxy: {
        '/push':     { target: 'https://localhost:3000', secure: false, changeOrigin: true },
        '/users':    { target: 'https://localhost:3000', secure: false, changeOrigin: true },
        '/register': { target: 'https://localhost:3000', secure: false, changeOrigin: true },
        '/metricas': { target: 'https://localhost:3000', secure: false, changeOrigin: true },
        '/health':   { target: 'https://localhost:3000', secure: false, changeOrigin: true },
      },
    },
  }),

  build: {
    outDir: 'dist',
  },
});