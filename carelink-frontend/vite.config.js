import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  plugins: [react()],

  server: {
    https: {
      key:  fs.readFileSync('../carelink-backend/localhost+2-key.pem'),
      cert: fs.readFileSync('../carelink-backend/localhost+2.pem'),
    },
    port: 5173,

    proxy: {
      '/push':     { target: 'https://localhost:3000', secure: false, changeOrigin: true },
      '/users':    { target: 'https://localhost:3000', secure: false, changeOrigin: true },
      '/register': { target: 'https://localhost:3000', secure: false, changeOrigin: true },
      '/metricas': { target: 'https://localhost:3000', secure: false, changeOrigin: true },
      '/health':   { target: 'https://localhost:3000', secure: false, changeOrigin: true },
    },
  },
});
