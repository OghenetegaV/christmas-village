import { defineConfig } from 'vite';
import { resolve } from 'path';
export default defineConfig({
  build: { rollupOptions: { input: { toy: resolve(__dirname, 'index.html'), real: resolve(__dirname, 'real.html'), make: resolve(__dirname, 'make.html') } } },
});
