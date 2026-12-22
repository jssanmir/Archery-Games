/**
 * Pasa a WebP los gráficos de las tarjetas de los modos (scripts/modos/dibujos.mjs) con el Chromium de
 * Playwright y Pillow, y los deja en public/modos/<modo>.webp.
 *
 *   node scripts/modos/generar.mjs
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIBUJOS } from './dibujos.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const SALIDA = join(resolve(dirname(fileURLToPath(import.meta.url)), '../..'), 'public/modos');
mkdirSync(SALIDA, { recursive: true });

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 720, height: 280 }, deviceScaleFactor: 1.5 });
for (const [modo, dibujo] of Object.entries(DIBUJOS)) {
  const ruta = join(SALIDA, modo);
  await pagina.setContent(`<body style="margin:0">${dibujo()}</body>`);
  await pagina.screenshot({ path: `${ruta}.png` });
  execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=86, method=6)', `${ruta}.png`, `${ruta}.webp`]);
  rmSync(`${ruta}.png`);
}
await navegador.close();
