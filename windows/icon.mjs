import { chromium } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await b.newPage();
  const src =
    "data:image/svg+xml;base64," +
    (await readFile("public/mascotte.svg")).toString("base64");
  const images = (
    await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [16, 24, 32, 48, 64, 128, 256].map((size) => {
        const c = document.createElement("canvas");
        c.width = c.height = size;
        c.getContext("2d").drawImage(img, 0, 0, size, size);
        return c.toDataURL().split(",")[1];
      });
    }, src)
  ).map((data) => Buffer.from(data, "base64"));
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((img, i) => {
    const start = 6 + i * 16;
    header[start] = header[start + 1] = img.readUInt32BE(16) % 256;
    header.writeUInt16LE(1, start + 4);
    header.writeUInt16LE(32, start + 6);
    header.writeUInt32LE(img.length, start + 8);
    header.writeUInt32LE(offset, start + 12);
    offset += img.length;
  });
  await writeFile("windows/mascotte.ico", Buffer.concat([header, ...images]));
} finally {
  await b.close();
}
