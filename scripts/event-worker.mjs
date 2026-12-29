// Bundle these native ES modules separately. A normal app build wraps dynamic
// imports with Vite's DOM preloader, which cannot run in the scramble worker.
import { rolldown } from "rolldown";
import { fileURLToPath } from "node:url";
import { rm } from "node:fs/promises";
const entry = fileURLToPath(import.meta.resolve("cubing/scramble"));
const bundle = await rolldown({
  platform: "browser",
  input: {
    scramble: entry,
    "search-worker-entry": fileURLToPath(
      new URL(
        "../chunks/search-worker-entry.js",
        import.meta.resolve("cubing/scramble"),
      ),
    ),
  },
});
const dir = "public/event-worker";
await rm(dir, { recursive: true, force: true });
await bundle.write({
  dir,
  format: "es",
  minify: true,
  entryFileNames: "[name].js",
  chunkFileNames: "[name]-[hash].js",
});
await bundle.close();
