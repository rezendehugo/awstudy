import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ["macbook.lamancha-gar.ts.net"],
    hmr: { port: 24679 },
  },
  build: {
    outDir: "dist",
  },
});
