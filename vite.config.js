import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // GitHub Pages serves this project from /ParkEase/; local development stays at /.
  base: process.env.GITHUB_ACTIONS === "true" ? "/ParkEase/" : "/",
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:4000",
    },
  },
});
