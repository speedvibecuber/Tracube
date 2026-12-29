import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => (f.parentPath + "/" + f.name).slice(5))
  .sort();
const hash = createHash("sha256");
for (const file of files)
  hash.update(file).update(await readFile("dist/" + file));
// Let the browser request byte ranges for the optional video on demand.
const precache = files.filter((file) => !/\.(mp4|webm)$/i.test(file));
const version = hash.digest("hex").slice(0, 16);
// Leave updates waiting while the previous app has active clients.
await writeFile(
  "dist/sw.js",
  `
const prefix='tracube-'+self.registration.scope+'-'
const name=prefix+'${version}'
// Revalidate the pages and icon that keep the same name across releases.
const files=${JSON.stringify(["./", ...precache])}
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(
 files.map(file=>file==='./'||file.startsWith('event-worker/')||file.endsWith('.html')||file.endsWith('.svg')?new Request(file,{cache:'reload'}):file)
))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k))))))
self.addEventListener('fetch',e=>{
 if(!e.request.headers.has('range')&&e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(name).then(async c=>await c.match(e.request,{ignoreSearch:true,ignoreVary:true})||fetch(e.request)))
})
`,
);
