/**
 * Generates placeholder PWA icons (192x192 and 512x512) and writes them to public/.
 * Run: node scripts/generate-pwa-icons.js
 * Requires: npm install --save-dev pngjs
 */
import { PNG } from 'pngjs';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public');

// Theme color from manifest: #0f172a
const R = 15, G = 23, B = 42;

function createIcon(size) {
  const png = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (size * y + x) << 2;
      png.data[idx] = R;
      png.data[idx + 1] = G;
      png.data[idx + 2] = B;
      png.data[idx + 3] = 255;
    }
  }
  return PNG.sync.write(png);
}

async function main() {
  await mkdir(publicDir, { recursive: true });
  const [buf192, buf512] = [createIcon(192), createIcon(512)];
  await Promise.all([
    writeFile(path.join(publicDir, 'pwa-192.png'), buf192),
    writeFile(path.join(publicDir, 'pwa-512.png'), buf512),
  ]);
  console.log('Created public/pwa-192.png and public/pwa-512.png');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
