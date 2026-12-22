/**
 * Pasa a WebP los gráficos de las tarjetas de los modos (scripts/modos/dibujos.mjs) con el Chromium de
 * Playwright y Pillow, y los deja en public/modos/<modo>.webp. ELEGIDOS dice qué opción lleva cada modo.
 *
 *   node scripts/modos/generar.mjs                 → los elegidos, en public/modos
 *   node scripts/modos/generar.mjs --todas <dir>   → las 18 opciones (<modo>-<opción>.webp), en <dir>
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIBUJOS } from './dibujos.mjs';

const ELEGIDOS = { cricket: 'a', 'batalla-naval': 'a', escalera: 'a', poker: 'a', cazador: 'c', asesino: 'a' };

const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const i = process.argv.indexOf('--todas');
const salida = i > 0 ? resolve(process.argv[i + 1]) : join(RAIZ, 'public/modos');
mkdirSync(salida, { recursive: true });

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 720, height: 280 }, deviceScaleFactor: 1.5 });
for (const [modo, opciones] of Object.entries(DIBUJOS)) {
  for (const [opcion, dibujo] of Object.entries(opciones)) {
    if (i < 0 && ELEGIDOS[modo] !== opcion) continue;
    const ruta = join(salida, i > 0 ? `${modo}-${opcion}` : modo);
    await pagina.setContent(`<body style="margin:0">${dibujo()}</body>`);
    await pagina.screenshot({ path: `${ruta}.png` });
    execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=86, method=6)', `${ruta}.png`, `${ruta}.webp`]);
    rmSync(`${ruta}.png`);
  }
}
await navegador.close();
