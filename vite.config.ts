import mdx from "@mdx-js/rollup";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    mdx({
      providerImportSource: "@mdx-js/react",
      remarkPlugins: [],
      rehypePlugins: [],
      // Treat .md files as MDX
      include: /\.(mdx|md)$/,
    }),
    react(),
  ],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      { find: "~", replacement: path.resolve(__dirname) },
    ],
  },
  optimizeDeps: {
    include: ["@mdx-js/react"],
  },
});
