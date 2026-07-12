import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En dev local, on proxifie /api vers le backend local pour faciliter les tests
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001'
    }
  },
  build: {
    outDir: 'dist'
  }
});
