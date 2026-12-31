import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" keeps the build portable: it works at a domain root (Vercel)
// and under a sub-path (GitHub Pages project site at /vitalx/).
// The dev server proxies /api to Django, so the browser only ever talks
// to its own origin — in the live preview too, where the proxy (running
// server-side in the sandbox) reaches Django on 127.0.0.1:8000.
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    host: "0.0.0.0",
    port: 5173,
    allowedHosts: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:8000", changeOrigin: true },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    allowedHosts: true,
  },
});
