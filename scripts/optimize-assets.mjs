import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
const folder = path.resolve('public/images');
for (const file of await readdir(folder)) {
  if (!file.endsWith('.png')) continue;
  const output = path.join(folder, file.replace(/\.png$/, '.webp'));
  const result = await sharp(path.join(folder, file)).webp({ quality: 86 }).toFile(output);
  console.log(`${path.basename(output)}: ${Math.round(result.size / 1024)} KB`);
}
