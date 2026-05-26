import react from "@vitejs/plugin-react";
import autoprefixer from "autoprefixer";
import tailwindcss from "tailwindcss";
import { defineConfig } from "vite";

const backendUrl = process.env.VITE_DEV_PROXY_TARGET || "http://127.0.0.1:5000";

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: {
      plugins: [tailwindcss(), autoprefixer()]
    }
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: backendUrl,
        changeOrigin: true,
        secure: false,
        proxyTimeout: 15000
      },
      "/uploads": {
        target: backendUrl,
        changeOrigin: true,
        secure: false,
        proxyTimeout: 15000
      }
    }
  }
});
