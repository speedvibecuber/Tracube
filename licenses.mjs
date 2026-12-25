import { readdir, readFile, writeFile } from "node:fs/promises";
const notices = [
  "mogbang/tracube · route solver and last-layer tables",
  await readFile("KHUBE-LICENSE.txt", "utf8"),
];
for (const pkg of [
  "lucide-react",
  "dexie",
  "dexie-react-hooks",
  "scheduler",
  "react",
  "react-dom",
  "aes-js",
  "rxjs",
  "tslib",
  "gan-web-bluetooth",
  "@fontsource-variable/inter",
  "@fontsource-variable/space-grotesk",
  "@fontsource-variable/jetbrains-mono",
]) {
  const path = "node_modules/" + pkg + "/";
  notices.push(pkg);
  for (const file of await readdir(path)) {
    if (/^(license|copyrightnotice|notice)(\.txt)?$/i.test(file))
      notices.push(await readFile(path + file, "utf8"));
  }
}
await writeFile("dist/third-party.txt", notices.join("\n\n"));
