import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Bundles the motion layer into ../assets/motion. One small entry, one lazy chunk per style.
// The version is in the file name, not a ?v= query: chunks import the entry back, and a query would
// make the browser load it twice. Bump it here and in every page's script tag together.
const ENTRY = "app-v71.js";

export default defineConfig({
  base: "./",
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: "../assets/motion",
    emptyOutDir: true,
    target: "es2020",
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: "app.js",
      output: { entryFileNames: ENTRY, chunkFileNames: "c-[name]-[hash].js", assetFileNames: "c-[name]-[hash][extname]" },
    },
  },
});
