import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages publica la app en https://danyarroyave97.github.io/PocketControl/.
  // Se aplica al build y a `vite preview` (que simula producción); el dev server usa la raíz.
  base: command === 'build' || isPreview ? '/PocketControl/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    // Solo localhost por defecto. Para probar en un móvil de la misma red:
    // npm run dev -- --host
    host: 'localhost'
  }
}));
