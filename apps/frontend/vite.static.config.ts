import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Vite configuration for the static publication (the public deployment).
 *
 * Swaps `@/lib/api` to the static reader, which fetches JSON compiled from
 * committed `content/` instead of calling a live backend.
 *
 * Usage: npm run build:static
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@/lib/api", replacement: path.resolve(__dirname, "./src/lib/api.static.ts") },
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
  },
  build: {
    outDir: "dist",
  },
});
