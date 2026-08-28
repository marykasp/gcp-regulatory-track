import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      // allow reading ../notes/*.md (sibling directory, outside the Vite project root)
      allow: [".."],
    },
  },
});
