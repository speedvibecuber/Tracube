import { readdir, readFile, writeFile } from "node:fs/promises";
const notices = [
  "@cubing/lazy-promise 0.1.3 · Lucas Garron · MIT (same terms as three below) · https://codeberg.org/cubing/lazy-promise",
  await readFile("public/events/NOTICE.txt", "utf8"),
  "cubing.js 0.66.1 · MPL-2.0 · https://www.npmjs.com/package/cubing/v/0.66.1 · https://www.mozilla.org/MPL/2.0/",
  "mogbang/tracube · route solver and last-layer tables",
  await readFile("KHUBE-LICENSE.txt", "utf8"),
];
for (const pkg of [
  "lucide-react",
  "peerjs",
  "@msgpack/msgpack",
  "eventemitter3",
  "peerjs-js-binarypack",
  "webrtc-adapter",
  "sdp",
  "three",
  "random-uint-below",
  "@cubing/lazy-promise",
  "dexie",
  "dexie-react-hooks",
  "scheduler",
  "react",
  "react-dom",
  "aes-js",
  "rxjs",
  "tslib",
  "gan-web-bluetooth",
  "@fontsource-variable/sora",
  "@fontsource-variable/inter",
  "@fontsource-variable/space-grotesk",
  "@fontsource-variable/jetbrains-mono",
]) {
  const path = "node_modules/" + pkg + "/";
  notices.push(pkg);
  for (const file of await readdir(path)) {
    if (/^(license|copyrightnotice|notice)(\.(txt|md))?$/i.test(file))
      notices.push(await readFile(path + file, "utf8"));
  }
}
await writeFile((process.argv[2] || "dist") + "/third-party.txt", notices.join("\n\n"));
