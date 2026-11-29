import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/wedding-website/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1500 },
});
