/**
 * Pasa a PNG el arte de scripts/tienda/dibujos.mjs con el Chromium de Playwright y lo pone en su sitio:
 * iconos de Android (normal, redondo y primer plano del adaptativo), icono y arranque de iOS, arranques de
 * Android, favicon, y el icono de 512 y el gráfico destacado de Google Play. Cada PNG de la app se rehace
 * con el mismo tamaño que tenía.
 *
 *   node scripts/tienda/arte.mjs
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from './dibujos.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const RES = join(RAIZ, 'android/app/src/main/res');
const ASSETS = join(RAIZ, 'ios/App/App/Assets.xcassets');

/** Ancho y alto de un PNG (de su cabecera IHDR). */
function medidas(ruta) {
  const b = execFileSync('head', ['-c', '24', ruta]);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ deviceScaleFactor: 1 });

async function png(svg, ancho, alto, ruta, transparente = false) {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.screenshot({ path: ruta, clip: { x: 0, y: 0, width: ancho, height: alto }, omitBackground: transparente });
  console.log(ruta.replace(RAIZ + '/', ''), `${ancho}x${alto}`);
}

async function rehacer(ruta, dibujo, transparente = false) {
  if (!existsSync(ruta)) return;
  const [w, h] = medidas(ruta);
  await png(dibujo(w, h), w, h, ruta, transparente);
}

for (const carpeta of readdirSync(RES).filter((c) => /^mipmap-.*dpi$/.test(c))) {
  await rehacer(join(RES, carpeta, 'ic_launcher.png'), (w) => D.icono(w));
  await rehacer(join(RES, carpeta, 'ic_launcher_round.png'), (w) => D.iconoRedondo(w), true);
  await rehacer(join(RES, carpeta, 'ic_launcher_foreground.png'), (w) => D.primerPlano(w), true);
}
for (const carpeta of readdirSync(RES).filter((c) => c.startsWith('drawable'))) {
  await rehacer(join(RES, carpeta, 'splash.png'), (w, h) => D.arranque(w, h));
}
await rehacer(join(ASSETS, 'AppIcon.appiconset/AppIcon-512@2x.png'), (w) => D.icono(w));
for (const f of readdirSync(join(ASSETS, 'Splash.imageset')).filter((f) => f.endsWith('.png'))) {
  await rehacer(join(ASSETS, 'Splash.imageset', f), (w, h) => D.arranque(w, h));
}
writeFileSync(
  join(RES, 'values/ic_launcher_background.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#102410</color>\n</resources>\n',
);

const PLAY = join(RAIZ, 'docs/google-play/ficha');
await png(D.icono(512), 512, 512, join(PLAY, 'icono-512.png'));
await png(D.grafico(), 1024, 500, join(PLAY, 'grafico-destacado-1024x500.png'));

// Favicon: el icono a 64 px, convertido a .ico con Pillow
const tmp = join(RAIZ, 'public/favicon-64.png');
await png(D.icono(64), 64, 64, tmp);
execFileSync('python3', ['-c', `from PIL import Image; import os; Image.open('${tmp}').save('${join(RAIZ, 'public/favicon.ico')}', sizes=[(16,16),(32,32),(48,48),(64,64)]); os.remove('${tmp}')`]);

await navegador.close();
