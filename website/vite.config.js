import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Vercel uses the default '/'. GitHub Pages builds with VITE_BASE=/ParkEase/website/.
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: { host: '0.0.0.0', port: 3000 },
  preview: { host: '0.0.0.0', port: 4173 },
});
