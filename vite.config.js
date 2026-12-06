import { defineConfig } from "vite"

export default defineConfig({
  base: "./",
  esbuild: { jsx: "automatic" },
  server: { proxy: { "/api": process.env.TUANTUAN_API_URL ?? "http://127.0.0.1:8081" } },
  preview: { proxy: { "/api": process.env.TUANTUAN_API_URL ?? "http://127.0.0.1:8081" } },
})
