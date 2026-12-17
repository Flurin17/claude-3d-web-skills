import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: [repoRoot] } },
  // three.js alone is ~700 kB; this is a local demo gallery, not a production bundle.
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2500 },
});
