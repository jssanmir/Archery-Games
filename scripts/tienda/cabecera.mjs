/**
 * Imágenes de «Header and Search Results» de App Store Connect (iOS 27): la cabecera de la página del
 * producto, el resultado de búsqueda y la universal, que vale para los dos sitios. No llevan texto, así que
 * sirven para todos los idiomas. Lo importante queda dentro de la zona segura de Apple:
 * https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications/
 *
 *   node scripts/tienda/cabecera.mjs            → docs/app-store/cabecera/*.png
 *   node scripts/tienda/cabecera.mjs --guias    → lo mismo con la zona segura marcada, en /tmp, para revisar
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carta } from '../modos/dibujos.mjs';
import { C, defsComunes, emblema, flecha } from './dibujos.mjs';

/** Medidas de Apple: lienzo y zona segura (x, y, ancho, alto). */
const IMAGENES = {
  'universal-5244x2950': { ancho: 5244, alto: 2950, segura: [1921, 660, 1402, 962] },
  'cabecera-3840x1646': { ancho: 3840, alto: 1646, segura: [1097, 493, 1646, 661] },
  'busqueda-3840x2560': { ancho: 3840, alto: 2560, segura: [836, 765, 2168, 1030] },
};

const rango = (n) => [...Array(n).keys()];
const rad = (g) => (g * Math.PI) / 180;

/** Flecha en vuelo hacia el centro, con estela. `g` es el ángulo desde el centro y `r` la distancia de la punta. */
function vuelo(g, r, largo, pluma, pluma2) {
  const x = r * Math.cos(rad(g));
  const y = r * Math.sin(rad(g));
  return `<g transform="translate(${x} ${y}) rotate(${g})">
    <path d="M${largo * 0.9} -9L${largo * 3.4} 0L${largo * 0.9} 9Z" fill="${pluma}" opacity=".5"/>
    <path d="M${largo * 0.9} -34L${largo * 2.3} -30L${largo * 0.9} -28Z" fill="${pluma}" opacity=".35"/>
    <path d="M${largo * 0.9} 34L${largo * 2.6} 30L${largo * 0.9} 28Z" fill="${pluma}" opacity=".35"/></g>
    ${flecha(x, y, g, largo, { grosor: largo * 0.05, pluma, pluma2, punta: true })}`;
}

/** Escena en unidades del emblema, con el (0, 0) en el centro de la zona segura. */
function escena() {
  const L = 6000; // de sobra para llegar a los bordes de cualquier lienzo
  const rayos = rango(36).map((i) => {
    const [a, b] = [rad(i * 10 - 2.5), rad(i * 10 + 2.5)];
    const col = Math.cos(rad(i * 10)) > 0.01 ? '#ff8cc6' : '#a6ff85';
    return `<path d="M0 0L${L * Math.cos(a)} ${L * Math.sin(a)}L${L * Math.cos(b)} ${L * Math.sin(b)}Z" fill="${col}" opacity=".075"/>`;
  }).join('');
  const anillos = [470, 680, 930, 1220, 1560, 1950]
    .map((r, i) => `<circle r="${r}" fill="none" stroke="#fff" stroke-width="3" opacity="${0.16 - i * 0.02}"/>`).join('');
  // Dos andanadas simétricas; las dos últimas flechas solo caben en la universal, que tiene más suelo
  const tiros = [[-18, 1000, 400], [18, 1000, 400], [-41, 880, 360], [41, 880, 360], [57, 1170, 360]];
  const rosas = tiros.map(([g, r, l]) => vuelo(g, r, l, C.rosa, '#ffd1e8')).join('');
  const verdes = tiros.map(([g, r, l]) => vuelo(180 - g, r, l, C.acento, '#ffffff')).join('');
  const mano = (a, b, c) => `${carta(a, -20, -92, 14)}${carta(b, 0, 0, 0)}${carta(c, 20, 92, 14)}`;
  return `<rect x="${-L}" y="${-L}" width="${2 * L}" height="${2 * L}" fill="url(#duelo)"/>
    ${rayos}${anillos}
    <circle r="900" fill="url(#foco)"/>
    ${verdes}${rosas}
    <g transform="translate(-640 10) scale(1.3)">${mano(7, 7, 7)}</g>
    <g transform="translate(640 10) scale(1.3)">${mano(8, 9, 10)}</g>
    <g transform="translate(-512 -500)">${emblema()}</g>`;
}

function dibujo({ ancho, alto, segura: [x, y, w, h] }, guias) {
  const escala = h / 750; // el emblema mide unas 730 unidades de alto
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" style="display:block"><defs>${defsComunes}
    <linearGradient id="duelo" gradientUnits="userSpaceOnUse" x1="-1900" y1="-250" x2="1900" y2="250">
      <stop offset="0" stop-color="#0d3a17"/><stop offset=".36" stop-color="#155c25"/><stop offset=".5" stop-color="#2b2440"/>
      <stop offset=".64" stop-color="#7c1f58"/><stop offset="1" stop-color="#3f0d31"/></linearGradient>
    <radialGradient id="foco"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".45" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="translate(${x + w / 2} ${y + h / 2}) scale(${escala})">${escena()}</g>
    ${guias ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#0ff" stroke-width="8"/>` : ''}</svg>`;
}

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const guias = process.argv.includes('--guias');
const SALIDA = guias ? '/tmp/cabecera-guias' : join(RAIZ, 'docs/app-store/cabecera');
mkdirSync(SALIDA, { recursive: true });

const { chromium } = createRequire(import.meta.url)('playwright');
const navegador = await chromium.launch();
for (const [nombre, imagen] of Object.entries(IMAGENES)) {
  const pagina = await navegador.newPage({ viewport: { width: imagen.ancho, height: imagen.alto }, deviceScaleFactor: 1 });
  await pagina.setContent(`<body style="margin:0">${dibujo(imagen, guias)}</body>`);
  const ruta = join(SALIDA, `${nombre}.png`);
  await pagina.screenshot({ path: ruta });
  // Apple rechaza los PNG con canal alfa
  execFileSync('python3', ['-c', 'import sys; from PIL import Image; i = Image.open(sys.argv[1]).convert("RGB"); i.save(sys.argv[1]); print(sys.argv[1], i.size, i.mode)', ruta], { stdio: 'inherit' });
  await pagina.close();
}
await navegador.close();
