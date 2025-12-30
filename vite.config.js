// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
 
  plugins: [react()],
     base: '/',
  server: {
      historyApiFallback:true,

    proxy: {
      '/api': {
        target: 'https://syncbilwa-app-4qmvq.ondigitalocean.app',
        changeOrigin: true,
        secure: false
      }
    }
  }
});
