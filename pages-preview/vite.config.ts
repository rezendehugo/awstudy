import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "pages-preview",
  base: "/awstudy/",
  plugins: [react()],
  build: { outDir: "../dist-pages-preview", emptyOutDir: true },
});
