import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const dist = path.join(root, "dist")
const output = process.argv[2] ?? path.join(root, "tuantuan-demo.html")
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" }
const assets = {}
const directory = path.join(root, "public", "assets")
for (const file of fs.readdirSync(directory, { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || !types[path.extname(file.name)]) continue
  const full = path.join(file.parentPath, file.name)
  const name = path.relative(directory, full).replaceAll("\\", "/")
  assets[name] = `data:${types[path.extname(file.name)]};base64,${fs.readFileSync(full).toString("base64")}`
}

const original = fs.readFileSync(path.join(dist, "index.html"), "utf8")
const html = original
  .replace(/<link rel="stylesheet"[^>]* href="([^"]+)"[^>]*>/g, (_, href) =>
    `<style>${fs.readFileSync(path.join(dist, href), "utf8")}</style>`)
  .replace(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/g, (_, src) => {
    const script = fs.readFileSync(path.join(dist, src), "utf8").replace(/<\/script/gi, "<\\/script")
    return `<script>globalThis.__TUANTUAN_ASSETS__=${JSON.stringify(assets)}</script><script type="module">${script}</script>`
  })
if (html === original || /<script[^>]+src=|<link[^>]+rel="stylesheet"/.test(html)) {
  throw new Error("Unable to inline the production assets. Run the Vite build first.")
}
fs.writeFileSync(output, html)
console.log(`Standalone HTML: ${output}`)
