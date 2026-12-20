import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => ({
  // Use the repository subpath for production builds on GitHub Pages.
  // Keep the root path for the local Vite development server.
  base: command === "build" ? "/ParkEase/" : "/",
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:4000",
    },
  },
}));
