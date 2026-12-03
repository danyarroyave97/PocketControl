import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Solo localhost por defecto. Para probar en un móvil de la misma red:
    // npm run dev -- --host
    host: 'localhost'
  }
});
