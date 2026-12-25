// Regenerate the four launcher icons with Node 24 using "node scripts/icons.mjs".
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const directory = new URL("../public/icons/", import.meta.url);
mkdirSync(directory, { recursive: true });

// The two radius-13 circles in Artwork.Logo are centred at (15,21) and (28,17).
// Translate their midpoint to the origin and use lighter colours on dark green.
const palette = [
  [
    [16, 75, 67],
    [8, 46, 41],
  ],
  [
    [222, 255, 243],
    [146, 225, 202],
  ],
  [
    [228, 255, 133],
    [166, 230, 79],
  ],
  [
    [84, 189, 99],
    [34, 139, 73],
  ],
];

function raster(size, width) {
  const stride = 1 + size * 3;
  const rows = Buffer.alloc(size * stride); // filter byte 0 followed by opaque RGB pixels
  const scale = 39 / (width * size);
  const samples = 8;
  for (let y = 0; y < size; y++) {
    const t = (y + 0.5) / size;
    const colors = palette.map(([top, bottom]) =>
      top.map((channel, i) => channel + (bottom[i] - channel) * t),
    );
    for (let x = 0; x < size; x++) {
      const counts = [0, 0, 0, 0];
      for (let sy = 0; sy < samples; sy++) {
        const v = (y + (sy + 0.5) / samples - size / 2) * scale;
        for (let sx = 0; sx < samples; sx++) {
          const u = (x + (sx + 0.5) / samples - size / 2) * scale;
          const left = (u + 6.5) ** 2 + (v - 2) ** 2 <= 13 ** 2;
          const right = (u - 6.5) ** 2 + (v + 2) ** 2 <= 13 ** 2;
          counts[Number(left) + 2 * Number(right)]++;
        }
      }
      for (let channel = 0; channel < 3; channel++) {
        const sum = counts.reduce((total, count, i) => total + count * colors[i][channel], 0);
        rows[y * stride + 1 + x * 3 + channel] = Math.round(sum / samples ** 2);
      }
    }
  }
  return rows;
}

function chunk(name, data) {
  const bytes = Buffer.concat([Buffer.from(name), data]);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(bytes));
  return Buffer.concat([length, bytes, checksum]);
}

function icon(name, size, width = 0.74) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  const png = Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raster(size, width), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  writeFileSync(new URL(name, directory), png);
}

icon("overlap-192.png", 192);
icon("overlap-512.png", 512);
icon("apple-touch-icon.png", 180);
// Leave extra margin inside the standard 80% diameter maskable safe zone.
icon("overlap-maskable.png", 512, 0.66);
