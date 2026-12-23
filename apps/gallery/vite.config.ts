import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (normalized.includes('/node_modules/three/')) {
            return 'vendor-three';
          }
          if (normalized.includes('/node_modules/@react-three/')) {
            return 'vendor-r3f';
          }
          if (
            normalized.includes('/node_modules/gsap/') ||
            normalized.includes('/node_modules/@gsap/')
          ) {
            return 'vendor-gsap';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (
            normalized.includes('/src/data/khattStudioData') ||
            normalized.includes('/src/engine/wasmWeaveEngine') ||
            normalized.includes('/src/utils/wallpaperExport')
          ) {
            return 'studio-engine';
          }
          return undefined;
        },
      },
    },
  },
});
