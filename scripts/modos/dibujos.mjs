/**
 * Gráficos de las tarjetas de los seis modos, en SVG de 720 x 280, con el mismo trazo que el icono
 * (scripts/tienda/dibujos.mjs). Elegidos por Juan Carlos el 22-12-2026 entre tres opciones por modo.
 */
import { C, diana, flecha } from '../tienda/dibujos.mjs';

const W = 720;
const H = 280;
const T = C.tinta;
const ROSA = { pluma: C.rosa, pluma2: '#ffd1e8' };
const ORO = { pluma: C.oro, pluma2: '#fff3c0' };
const rango = (n) => [...Array(n).keys()];
const rad = (g) => (g * Math.PI) / 180;
const polar = (cx, cy, r, g) => [cx + r * Math.cos(rad(g)), cy + r * Math.sin(rad(g))];
/** Color de la zona de cada anillo y color del texto que va encima. */
const ANILLO = { 10: C.oro, 9: C.oro, 8: C.rojo, 7: C.rojo, 6: C.azul, 5: C.azul };
const SOBRE = { 10: T, 9: T, 8: '#fff', 7: '#fff', 6: '#fff', 5: '#fff' };

function texto(x, y, s, tam, col = '#fff', { borde = 0, colBorde = T, peso = 900, ancla = 'middle', extra = '' } = {}) {
  return `<text x="${x}" y="${y}" text-anchor="${ancla}" dominant-baseline="central" font-family="Inter Display, Inter, sans-serif" font-weight="${peso}" font-size="${tam}" fill="${col}" ${borde ? `stroke="${colBorde}" stroke-width="${borde}" paint-order="stroke" stroke-linejoin="round"` : ''} ${extra}>${s}</text>`;
}

function lienzo(centro, borde, contenido, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
  <radialGradient id="fondo" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="${centro}"/><stop offset="1" stop-color="${borde}"/></radialGradient>
  <radialGradient id="lustre" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <filter id="sombra" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#000" flood-opacity=".5"/></filter>
  <filter id="sombraFlecha" x="-30%" y="-150%" width="160%" height="400%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#000" flood-opacity=".45"/></filter>
  <filter id="neon" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="difuso" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  ${defs}</defs><rect width="${W}" height="${H}" fill="url(#fondo)"/>${contenido}</svg>`;
}
const halo = (x, y, r, col, op = 0.4) => {
  const id = `h${x}-${y}-${r}`;
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${op}"/><stop offset=".5" stop-color="${col}" stop-opacity="${op * 0.45}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="url(#${id})"/>`;
};
const rayos = (cx, cy, n, col, op) =>
  `<g fill="${col}" opacity="${op}">${rango(n).map((i) => {
    const [x1, y1] = polar(cx, cy, 700, (i * 360) / n);
    const [x2, y2] = polar(cx, cy, 700, ((i + 0.5) * 360) / n);
    return `<path d="M${cx} ${cy}L${x1} ${y1}L${x2} ${y2}Z"/>`;
  }).join('')}</g>`;

// ---------- Cricket ----------

function cricket() {
  const [cx, cy, a] = [360, 262, 43];
  const col = { 5: C.azul, 6: C.azul, 7: C.rojo, 8: C.rojo, 9: C.oro, 10: C.oro };
  let s = `<circle cx="${cx}" cy="${cy}" r="${a * 10}" fill="#20251f"/>`;
  for (const n of [1, 2, 3, 4]) s += `<circle cx="${cx}" cy="${cy}" r="${a * (11 - n)}" fill="none" stroke="#39423a" stroke-width="2"/>`;
  for (const n of [5, 6, 7, 8, 9, 10]) s += `<circle cx="${cx}" cy="${cy}" r="${a * (11 - n)}" fill="${col[n]}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${a * 6}" fill="url(#lustre)"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${a * 2.5}" fill="none" stroke="${C.acento}" stroke-width="${a}" opacity=".3"/>
    <g filter="url(#neon)"><circle cx="${cx}" cy="${cy}" r="${a * 3}" fill="none" stroke="${C.acento}" stroke-width="5"/><circle cx="${cx}" cy="${cy}" r="${a * 2}" fill="none" stroke="${C.acento}" stroke-width="5"/></g>`;
  for (const n of [5, 6, 7, 8, 9, 10]) {
    const [x, y] = n === 10 ? [cx, cy - 12] : polar(cx, cy, a * (10.5 - n), -118);
    s += texto(x, y, n, n === 8 ? 34 : 25, SOBRE[n], { borde: n === 8 ? 6 : 0 });
  }
  for (const [g, d, p] of [[-78, -42, {}], [-52, -33, {}], [-26, -24, {}]]) {
    const [x, y] = polar(cx, cy, a * 2.5, g);
    s += flecha(x, y, d, 215, { grosor: 9, ...p });
  }
  return lienzo('#16301a', '#070d07', s);
}

// ---------- Batalla Naval ----------

const ola = (y, amp, largo, fase, col, op = 1) => {
  let d = `M${-largo + fase} ${y}`;
  for (let x = -largo + fase; x < W + largo; x += largo) d += `q${largo / 4} ${-amp} ${largo / 2} 0t${largo / 2} 0`;
  return `<path d="${d}V${H}H${-largo}Z" fill="${col}" opacity="${op}"/>`;
};

function batallaNaval() {
  const barco = `<g filter="url(#sombra)" stroke="${T}" stroke-width="4" stroke-linejoin="round">
    <path d="M128 158H596L560 232H188Z" fill="#7d8f9b"/><path d="M140 183H584L574 204H156Z" fill="#5f717d" stroke="none"/>
    <path d="M112 144H616V160H112Z" fill="#46555f"/>
    <path d="M400 144V104H424V84H478V104H506V144Z" fill="#93a5b0"/><path d="M430 94H472V103H430Z" fill="#ffe9a0" stroke-width="2.5"/>
    <path d="M414 114H494V124H414Z" fill="#2b3840" stroke="none"/><path d="M448 84V44M432 58H464" fill="none" stroke-width="6"/><path d="M448 44L486 54L448 65Z" fill="${C.rosa}" stroke-width="3"/></g>
    ${rango(3).map((i) => `<g transform="translate(${168 + i * 74} 138)" stroke="${T}" stroke-width="3" stroke-linejoin="round"><path d="M-24 0L-30 -16H-22L-14 -8H14Q28 -7 30 0Z" fill="#cfdae0"/><path d="M-6 -3L-16 6H0L10 -3Z" fill="#9fb0b9"/></g>`).join('')}
    ${rango(7).map((i) => `<circle cx="${222 + i * 44}" cy="194" r="5.5" fill="#ffe9a0" stroke="${T}" stroke-width="2.5"/>`).join('')}`;
  const s = `<rect width="720" height="280" fill="url(#cielo)"/>${halo(360, 170, 190, '#ff9a4d', 0.55)}
    ${diana(360, 178, 164)}${ola(206, 9, 110, 0, '#17618f')}${barco}
    ${ola(226, 10, 120, 40, '#1d79ad')}${ola(248, 9, 100, 10, '#125277')}
    <g transform="translate(300 178)"><path d="M0 -34L10 -12L32 -18L20 2L36 20L12 18L2 38L-10 18L-34 22L-20 2L-34 -18L-10 -12Z" fill="${C.oro}" stroke="${C.rojo}" stroke-width="6" stroke-linejoin="round"/></g>
    ${flecha(300, 180, -142, 200, { grosor: 10 })}`;
  return lienzo('#123', '#012', s, `<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1f52"/><stop offset=".5" stop-color="#8b3f74"/><stop offset=".8" stop-color="#ff9d5c"/></linearGradient>`);
}

// ---------- Escalera ----------

function escalera() {
  let s = `${rayos(700, -20, 26, '#b07cff', 0.1)}`;
  const oscuro = { 10: '#d9a514', 9: '#d9a514', 8: '#b32825', 7: '#b32825', 6: '#1b79a8', 5: '#1b79a8' };
  [10, 9, 8, 7, 6, 5].forEach((n, i) => {
    const x = 24 + i * 112;
    const y = 100 + i * 25;
    s += `<g stroke="${T}" stroke-width="4" stroke-linejoin="round"><path d="M${x} ${y}l22 -20h112l-22 20Z" fill="${i < 2 ? '#fff08a' : i < 4 ? '#ff8a80' : '#8fd8ff'}"/><path d="M${x + 112} ${y}l22 -20V300H${x + 112}Z" fill="${oscuro[n]}"/><rect x="${x}" y="${y}" width="112" height="220" fill="${ANILLO[n]}"/></g>`;
    s += texto(x + 56, y + 45, n, 54, SOBRE[n], i > 1 ? { borde: 7 } : {});
  });
  const clavar = (i, k, p) => flecha(24 + i * 112 + 40 + k * 26, 100 + i * 25 - 10, -82 + k * 8, 80, { grosor: 7, ...p });
  for (const k of [0, 1, 2]) s += clavar(0, k, {}) + clavar(1, k, {});
  s += clavar(2, 0, {}) + clavar(2, 1, {});
  s += flecha(24 + 3 * 112 + 60, 158, -64, 150, { grosor: 9 });
  s += `<g filter="url(#neon)"><rect x="360" y="175" width="112" height="140" fill="none" stroke="${C.acento}" stroke-width="5"/></g>`;
  return lienzo('#3a2168', '#120a26', s);
}

// ---------- Poker ----------

export function carta(n, giro, x, y, { alto = 210 } = {}) {
  const h = alto;
  const w = h * 0.7;
  const c = n >= 9 ? '#c98a00' : n >= 7 ? C.rojo : C.azul;
  const punta = (px, py, e) => `<path transform="translate(${px} ${py}) scale(${e})" d="M0 -12L9 6L0 2L-9 6Z" fill="${c}"/>`;
  const dentro = `${texto(-w / 2 + 25, -h / 2 + 28, n, 34, c, { extra: n === 10 ? 'letter-spacing="-3"' : '' })}${punta(-w / 2 + 25, -h / 2 + 62, 1.05)}
       <g transform="rotate(180)">${texto(-w / 2 + 25, -h / 2 + 28, n, 34, c, { extra: n === 10 ? 'letter-spacing="-3"' : '' })}${punta(-w / 2 + 25, -h / 2 + 62, 1.05)}</g>
       ${[C.blanco, C.negro, C.azul, C.rojo, C.oro].map((k, i) => `<circle r="${w * 0.3 * (1 - i / 5)}" fill="${k}" ${i ? '' : `stroke="${T}" stroke-width="2.5"`}/>`).join('')}`;
  return `<g transform="translate(${x} ${y}) rotate(${giro})" filter="url(#sombra)"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="15" fill="#fbf8ef" stroke="${T}" stroke-width="4"/>${dentro}</g>`;
}

function poker() {
  const s = `${rayos(360, 150, 20, '#fff', 0.04)}${halo(360, 150, 170, '#ff6a5e', 0.3)}
    ${carta(7, -17, 246, 158, { alto: 218 })}${carta(7, 0, 360, 146, { alto: 218 })}${carta(7, 17, 474, 158, { alto: 218 })}
    ${flecha(360, 146, -24, 300, { grosor: 12, ...ORO })}`;
  return lienzo('#8c1f2b', '#2a070d', s);
}

// ---------- El Cazador ----------

function cazador() {
  const [cx, cy, r] = [360, 250, 196];
  const g = (v) => -180 + ((v - 13) / 16) * 180;
  const arco = (a, b, col, ancho = 52) => {
    const [x1, y1] = polar(cx, cy, r, g(a));
    const [x2, y2] = polar(cx, cy, r, g(b));
    return `<path d="M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${ancho}"/>`;
  };
  let s = `${halo(360, 200, 180, '#ff7a3d', 0.25)}<g filter="url(#sombra)">${arco(12.8, 29.2, T, 64)}</g>
    ${arco(13, 17, C.azul)}${arco(17, 21, '#45c66b')}${arco(21, 24.6, C.oro)}${arco(24.6, 29, C.rojo)}`;
  for (const v of [15, 18, 21]) { const [x, y] = polar(cx, cy, r, g(v)); s += texto(x, y, v, 28, T); }
  s += rango(3).map((i) => { const [x, y] = polar(cx, cy, r, g(26 + i)); return `<path d="M${x - 8} ${y - 8}l16 16m0 -16l-16 16" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`; }).join('');
  const [mx, my] = polar(cx, cy, r, g(24));
  s += `<g filter="url(#neon)"><circle cx="${mx}" cy="${my}" r="37" fill="${T}" stroke="${C.oro}" stroke-width="6"/></g>${texto(mx, my + 1, 24, 40, C.oro)}`;
  const ang = g(22.7);
  const [px, py] = polar(cx, cy, 142, ang);
  s += flecha(px, py, ang + 180, 172, { grosor: 12, punta: true });
  s += diana(cx, cy, 44);
  return lienzo('#1d5241', '#071812', s);
}

// ---------- Asesino ----------

function asesino() {
  const s = `${rayos(360, 130, 16, '#ff3b3b', 0.07)}${halo(360, 120, 170, '#ff2d3d', 0.5)}
    ${flecha(232, 262, -128, 270, { grosor: 11, ...ROSA })}${flecha(488, 262, -52, 270, { grosor: 11 })}
    <g filter="url(#sombra)" stroke="${T}" stroke-width="5" stroke-linejoin="round">
      <path d="M150 300C166 226 226 204 268 190L452 190C494 204 554 226 570 300Z" fill="#3a1420"/>
      <path d="M360 14C296 34 254 92 250 160C248 194 262 220 300 236H420C458 220 472 194 470 160C466 92 424 34 360 14Z" fill="#581c2c"/>
      <path d="M360 58C318 76 296 112 296 152C296 192 324 222 360 236C396 222 424 192 424 152C424 112 402 76 360 58Z" fill="#0b0508"/></g>
    <path d="M352 24C300 48 268 98 264 158" fill="none" stroke="#a8455c" stroke-width="7" stroke-linecap="round"/>
    <path d="M302 174Q360 196 418 174C414 206 390 226 360 238C330 226 306 206 302 174Z" fill="#8f1f33" stroke="${T}" stroke-width="4"/>
    <g filter="url(#neon)" fill="${C.oro}"><path d="M308 134Q330 134 350 154Q324 162 308 134Z"/><path d="M412 134Q390 134 370 154Q396 162 412 134Z"/></g>
    ${diana(360, 254, 24)}`;
  return lienzo('#5a0f1d', '#170307', s);
}

export const DIBUJOS = {
  cricket,
  'batalla-naval': batallaNaval,
  escalera,
  poker,
  cazador,
  asesino,
};
