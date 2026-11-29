import { defineConfig } from "vite";

// Served under /remote/ by the FreeTitan daemon.
export default defineConfig({
  base: "/remote/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2020",
  },
  server: {
    proxy: { "/api": "http://127.0.0.1:8088", "/fonts": "http://127.0.0.1:8088" },
  },
});
