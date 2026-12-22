/**
 * Gráficos de las tarjetas de los seis modos, en SVG de 720 x 280. Tres opciones por modo (a, b y c), todas con
 * el mismo trazo que el icono (scripts/tienda/dibujos.mjs) para que se puedan combinar entre sí.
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

function cricketA() {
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

function cricketB() {
  const xs = rango(6).map((i) => 178 + i * 84);
  const anillos = [10, 9, 8, 7, 6, 5];
  const marca = (x, y, n, col) => {
    const r = 17;
    let g = '';
    if (n > 0) g += `<path d="M${x - r} ${y + r}L${x + r} ${y - r}"/>`;
    if (n > 1) g += `<path d="M${x - r} ${y - r}L${x + r} ${y + r}"/>`;
    if (n > 2) g += `<circle cx="${x}" cy="${y}" r="${r + 9}"/>`;
    return `<g fill="none" stroke="${col}" stroke-width="6.5" stroke-linecap="round" filter="url(#tiza)">${g}</g>`;
  };
  let s = `<rect width="720" height="280" fill="#8a5a2c"/><rect width="720" height="280" fill="url(#veta)"/>
    <rect x="16" y="16" width="688" height="248" rx="10" fill="#1d2b24" stroke="#4a2d12" stroke-width="5"/>
    <ellipse cx="300" cy="150" rx="260" ry="70" fill="#fff" opacity=".05" filter="url(#difuso)"/>
    <g stroke="#e9f1e6" stroke-opacity=".35" stroke-width="3" filter="url(#tiza)"><path d="M40 100H680M40 176H680"/></g>`;
  anillos.forEach((n, i) => {
    s += `<g filter="url(#sombra)"><circle cx="${xs[i]}" cy="60" r="27" fill="${ANILLO[n]}" stroke="${T}" stroke-width="3"/></g>${texto(xs[i], 61, n, 30, SOBRE[n])}`;
    s += marca(xs[i], 138, [3, 3, 3, 2, 1, 0][i], C.acento) + marca(xs[i], 217, [3, 1, 2, 3, 0, 1][i], '#ff7dbb');
  });
  const pluma = (y, col, c2) => `<g transform="translate(76 ${y})">${flecha(-22, 20, -42, 58, { grosor: 7, pluma: col, pluma2: c2, punta: true })}</g>`;
  s += pluma(138, C.acento, '#fff') + pluma(217, C.rosa, '#ffd1e8');
  return lienzo('#333', '#222', s, `<filter id="tiza" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="r"/><feDisplacementMap in="SourceGraphic" in2="r" scale="5"/></filter>
    <linearGradient id="veta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>`);
}

function cricketC() {
  const arco = (x, y, w, h, giro = 0) =>
    `<g transform="rotate(${giro} ${x + w} ${y})"><path d="M${x - w} ${y + 8}V${y - h + w}a${w} ${w} 0 0 1 ${2 * w} 0V${y + 8}" fill="none" stroke="${T}" stroke-width="${w * 0.62}"/>
     <path d="M${x - w} ${y + 8}V${y - h + w}a${w} ${w} 0 0 1 ${2 * w} 0V${y + 8}" fill="none" stroke="url(#acero)" stroke-width="${w * 0.42}"/></g>`;
  const cerrado = (x, y, n, col) => `<g filter="url(#sombra)">${arco(x, y - 38, 30, 62)}
    <circle cx="${x}" cy="${y}" r="58" fill="${col}" stroke="${T}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="44" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="3"/>
    <circle cx="${x}" cy="${y}" r="58" fill="url(#lustre)"/></g>${texto(x, y + 2, n, 60, '#fff', { borde: 8 })}`;
  const s = `${rayos(360, 160, 18, C.acento, 0.06)}${halo(360, 150, 130, C.acento, 0.35)}
    ${cerrado(128, 176, 7, C.rojo)}${cerrado(592, 176, 6, C.azul)}
    <g filter="url(#sombra)">${arco(360, 96, 40, 74, 20)}</g>
    ${diana(360, 172, 92)}
    ${flecha(360, 172, -28, 200, { grosor: 11 })}`;
  return lienzo('#1c4021', '#070d07', s, `<linearGradient id="acero" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f7f8"/><stop offset="1" stop-color="#8b999f"/></linearGradient>`);
}

// ---------- Batalla Naval ----------

const ola = (y, amp, largo, fase, col, op = 1) => {
  let d = `M${-largo + fase} ${y}`;
  for (let x = -largo + fase; x < W + largo; x += largo) d += `q${largo / 4} ${-amp} ${largo / 2} 0t${largo / 2} 0`;
  return `<path d="${d}V${H}H${-largo}Z" fill="${col}" opacity="${op}"/>`;
};

function navalA() {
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

function navalB() {
  const [cx, cy] = [360, 140];
  const v = '#45f0b0';
  const nave = {
    porta: `<path d="M-40 -5H-2V-20H16V-5H42L34 14H-32Z"/>`,
    sub: `<path d="M-32 4Q-32 -9 -14 -9H-6V-20H8V-9H14Q34 -9 34 4Q34 14 14 14H-14Q-32 14 -32 4Z"/>`,
    lancha: `<path d="M-22 0H-8L-2 -12H10V0H24L14 13H-16Z"/>`,
  };
  const eco = (x, y, n, col) => `<g transform="translate(${x} ${y})" filter="url(#neon)" fill="${col}">${nave[n]}</g>`;
  const [bx, by] = polar(cx, cy, 380, -52);
  const [ax, ay] = polar(cx, cy, 380, -112);
  let s = `<g stroke="${v}" stroke-opacity=".13" stroke-width="1.5">${rango(19).map((i) => `<path d="M${i * 40} 0V280"/>`).join('')}${rango(8).map((i) => `<path d="M0 ${i * 40}H720"/>`).join('')}</g>
    <path d="M${cx} ${cy}L${ax} ${ay}A380 380 0 0 1 ${bx} ${by}Z" fill="url(#barrido)"/>
    ${[320, 256, 192, 128, 64].map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${[C.blanco, '#8aa39a', C.azul, C.rojo, C.oro][i]}" stroke-width="5" opacity="${[0.55, 0.7, 1, 1, 1][i]}"/>`).join('')}
    <path d="M0 ${cy}H720M${cx} 0V280" stroke="${v}" stroke-opacity=".35" stroke-width="2"/>
    <path d="M${cx} ${cy}L${bx} ${by}" stroke="${v}" stroke-width="5" filter="url(#neon)"/>
    <circle cx="${cx}" cy="${cy}" r="8" fill="${v}" filter="url(#neon)"/>
    ${eco(134, 92, 'porta', '#eafff6')}${eco(588, 206, 'sub', '#eafff6')}${eco(488, 66, 'lancha', '#ff9a90')}
    <g filter="url(#neon)" fill="none" stroke="${C.rojo}" stroke-width="5"><circle cx="488" cy="62" r="40"/></g>
    ${flecha(488, 62, -8, 205, { grosor: 9 })}`;
  for (const [x, y] of [[250, 222], [214, 172]]) s += `<path d="M${x - 9} ${y - 9}l18 18m0 -18l-18 18" stroke="#9fd8ff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`;
  return lienzo('#0c3b36', '#03110f', s, `<linearGradient id="barrido" gradientUnits="userSpaceOnUse" x1="250" y1="20" x2="470" y2="20"><stop offset="0" stop-color="${v}" stop-opacity="0"/><stop offset="1" stop-color="${v}" stop-opacity=".5"/></linearGradient>`);
}

function navalC() {
  const burbuja = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#bfeaff" fill-opacity=".18" stroke="#d8f3ff" stroke-opacity=".8" stroke-width="2.5"/>`;
  const s = `<rect width="720" height="280" fill="#ffc27a"/><rect width="720" height="60" fill="url(#alba)"/>
    ${ola(52, 7, 96, 0, '#3aa7dc')}<rect y="62" width="720" height="218" fill="url(#mar)"/>
    <g fill="#bfeaff" opacity=".12"><path d="M120 50L210 50L120 280H-10Z"/><path d="M300 50H350L330 280H210Z"/><path d="M520 50H640L720 240V280H600Z"/></g>
    <path d="M0 280V250Q70 226 150 250T330 254T520 246T720 252V280Z" fill="#07283f"/>
    <g fill="#0b3b52"><path d="M60 256q-14 -34 4 -60q2 26 10 32q6 -20 18 -26q-6 26 -8 54Z"/><path d="M640 256q-12 -26 2 -50q4 20 10 26q6 -14 16 -20q-4 24 -8 44Z"/></g>
    <g filter="url(#sombra)" stroke="${T}" stroke-width="5" stroke-linejoin="round">
      <path d="M362 110V38H390" fill="none" stroke-width="16"/><path d="M362 110V38H390" fill="none" stroke="#e8b01f" stroke-width="8"/>
      <path d="M318 126L328 88H408L420 126Z" fill="#e8b01f"/>
      <path d="M560 170L616 132V208Z" fill="#e8b01f"/>
      <path d="M176 170Q176 116 262 116H472Q540 122 584 170Q540 220 472 224H262Q176 224 176 170Z" fill="${C.oro}"/>
      <path d="M190 192Q216 224 262 224H472Q530 220 566 188Q520 204 472 204H262Q214 204 190 192Z" fill="#d99b12" stroke="none"/></g>
    <g>${[454, 512].map((x) => `<circle cx="${x}" cy="164" r="17" fill="#9fe0ff" stroke="${T}" stroke-width="5"/><path d="M${x - 9} 160a10 10 0 0 1 8 -7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}</g>
    ${diana(300, 170, 44)}
    ${flecha(296, 168, -152, 210, { grosor: 9 })}
    ${[[640, 150, 9], [662, 118, 6], [650, 92, 12], [686, 170, 5], [236, 98, 6], [220, 82, 4], [96, 170, 6], [70, 140, 9]].map((b) => burbuja(...b)).join('')}`;
  return lienzo('#123', '#012', s, `<linearGradient id="mar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b94cb"/><stop offset="1" stop-color="#0a3a5c"/></linearGradient><linearGradient id="alba" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8f6b"/><stop offset="1" stop-color="#ffd08a"/></linearGradient>`);
}

// ---------- Escalera ----------

function escaleraA() {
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

function escaleraB() {
  const escala = (x, p, hechos, madera) => {
    let g = `<g filter="url(#sombra)" stroke="${T}" stroke-width="4"><rect x="${x - 60}" y="-20" width="16" height="320" fill="${madera}"/><rect x="${x + 44}" y="-20" width="16" height="320" fill="${madera}"/></g>`;
    [10, 9, 8, 7, 6].forEach((n, i) => {
      const y = 30 + i * 56;
      const activo = i < hechos;
      g += `<g opacity="${activo ? 1 : 0.42}">${flecha(x - 78, y, 0, 210, { grosor: 9, punta: true, ...p })}</g>
        <circle cx="${x}" cy="${y}" r="20" fill="${ANILLO[n]}" stroke="${T}" stroke-width="4"/>${texto(x, y + 1, n, 22, SOBRE[n])}`;
    });
    return g;
  };
  const s = `${halo(170, 120, 120, C.acento, 0.28)}${halo(550, 150, 120, C.rosa, 0.3)}
    ${escala(140, {}, 4, '#c98a4b')}<g transform="rotate(4 550 140)">${escala(550, ROSA, 2, '#a86f38')}</g>
    <g filter="url(#neon)"><path d="M318 40L416 22L390 88L456 82L336 246L360 158L290 166Z" fill="${C.oro}" stroke="${T}" stroke-width="5" stroke-linejoin="round"/></g>
    ${texto(364, 124, '−1', 46, '#fff', { borde: 10 })}`;
  return lienzo('#3a2168', '#120a26', s);
}

function escaleraC() {
  const [cx] = [360];
  const pisos = [[5, 330, 262], [6, 272, 226], [7, 214, 190], [8, 158, 154], [9, 102, 118], [10, 50, 84]];
  const osc = { [C.azul]: '#1b79a8', [C.rojo]: '#b32825', [C.oro]: '#d9a514' };
  let s = `${rayos(360, 84, 20, C.oro, 0.07)}${halo(360, 70, 120, C.oro, 0.4)}`;
  for (const [n, r, y] of pisos) {
    const ry = r * 0.17;
    const col = ANILLO[n];
    s += `<path d="M${cx - r} ${y}v34a${r} ${ry} 0 0 0 ${2 * r} 0v-34Z" fill="${osc[col]}" stroke="${T}" stroke-width="4"/>
      <ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${ry}" fill="${col}" stroke="${T}" stroke-width="4"/>
      <path d="M${cx - r * 0.93} ${y - 1}a${r * 0.93} ${ry * 0.9} 0 0 1 ${r * 0.9} ${-ry * 0.86}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>`;
  }
  for (const [n, r, y] of pisos) if (n < 10) s += texto(cx - r + 30, y + 19 + r * 0.055, n, 27, SOBRE[n], n < 9 ? { borde: 5 } : {});
  s += texto(cx, 84 + 28, 10, 28, T);
  s += flecha(352, 82, -62, 96, { grosor: 8 }) + flecha(372, 84, -28, 105, { grosor: 8 }) + flecha(338, 84, -112, 90, { grosor: 8 });
  s += flecha(480, 157, -48, 105, { grosor: 8, ...ROSA }) + flecha(600, 232, -56, 105, { grosor: 8, ...ROSA });
  return lienzo('#4a2a80', '#140b29', s);
}

// ---------- Poker ----------

function carta(n, giro, x, y, { alto = 210, atras = false, col } = {}) {
  const h = alto;
  const w = h * 0.7;
  const c = col ?? (n >= 9 ? '#c98a00' : n >= 7 ? C.rojo : C.azul);
  const punta = (px, py, e) => `<path transform="translate(${px} ${py}) scale(${e})" d="M0 -12L9 6L0 2L-9 6Z" fill="${c}"/>`;
  const dentro = atras
    ? `<rect x="${-w / 2 + 9}" y="${-h / 2 + 9}" width="${w - 18}" height="${h - 18}" rx="9" fill="${c}"/>${[0.34, 0.24, 0.14].map((k) => `<circle r="${w * k}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="5"/>`).join('')}<circle r="${w * 0.05}" fill="#fff"/>`
    : `${texto(-w / 2 + 25, -h / 2 + 28, n, 34, c, { extra: n === 10 ? 'letter-spacing="-3"' : '' })}${punta(-w / 2 + 25, -h / 2 + 62, 1.05)}
       <g transform="rotate(180)">${texto(-w / 2 + 25, -h / 2 + 28, n, 34, c, { extra: n === 10 ? 'letter-spacing="-3"' : '' })}${punta(-w / 2 + 25, -h / 2 + 62, 1.05)}</g>
       ${[C.blanco, C.negro, C.azul, C.rojo, C.oro].map((k, i) => `<circle r="${w * 0.3 * (1 - i / 5)}" fill="${k}" ${i ? '' : `stroke="${T}" stroke-width="2.5"`}/>`).join('')}`;
  return `<g transform="translate(${x} ${y}) rotate(${giro})" filter="url(#sombra)"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="15" fill="#fbf8ef" stroke="${T}" stroke-width="4"/>${dentro}</g>`;
}

function pokerA() {
  const s = `${rayos(360, 150, 20, '#fff', 0.04)}${halo(360, 150, 170, '#ff6a5e', 0.3)}
    ${carta(7, -17, 246, 158, { alto: 218 })}${carta(7, 0, 360, 146, { alto: 218 })}${carta(7, 17, 474, 158, { alto: 218 })}
    ${flecha(360, 146, -24, 300, { grosor: 12, ...ORO })}`;
  return lienzo('#8c1f2b', '#2a070d', s);
}

function ficha(x, y, r, col) {
  return `<g transform="translate(${x} ${y})" filter="url(#sombra)"><circle r="${r}" fill="${col}" stroke="${T}" stroke-width="4"/>
    ${rango(8).map((i) => `<path d="M${-r * 0.13} ${-r * 0.97}h${r * 0.26}l${-r * 0.04} ${r * 0.22}h${-r * 0.18}Z" fill="#fff" transform="rotate(${i * 45})"/>`).join('')}
    <circle r="${r * 0.7}" fill="#fff" stroke="${T}" stroke-width="3"/>${[C.negro, C.azul, C.rojo, C.oro].map((c, i) => `<circle r="${r * 0.6 * (1 - i / 4)}" fill="${c}"/>`).join('')}<circle r="${r}" fill="url(#lustre)"/></g>`;
}

function pokerB() {
  const pila = (x, base, n, col, claro) =>
    rango(n).map((i) => {
      const y = base - i * 21;
      return `<path d="M${x - 66} ${y}v21a66 22 0 0 0 132 0v-21Z" fill="${col}" stroke="${T}" stroke-width="3.5"/>${[-46, -9, 28].map((d) => `<path d="M${x + d} ${y + 20 - Math.abs(d + 9) * 0.09}h20v17h-20Z" fill="#fff" opacity=".92"/>`).join('')}<ellipse cx="${x}" cy="${y}" rx="66" ry="22" fill="${claro}" stroke="${T}" stroke-width="3.5"/>`;
    }).join('') + (() => {
      const y = base - (n - 1) * 21;
      return `<g transform="translate(${x} ${y}) scale(1 .333)">${[C.blanco, C.negro, C.azul, C.rojo, C.oro].map((c, i) => `<circle r="${52 * (1 - i / 5)}" fill="${c}"/>`).join('')}</g>`;
    })();
  const s = `<ellipse cx="360" cy="300" rx="520" ry="150" fill="#14693f"/><ellipse cx="360" cy="300" rx="480" ry="128" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="4"/>
    ${halo(360, 120, 150, C.oro, 0.22)}
    <g filter="url(#sombra)">${pila(196, 214, 5, C.azul, '#7fd0f5')}${pila(524, 214, 4, C.rosa, '#ff9ccb')}${pila(360, 226, 7, C.rojo, '#ff8a80')}</g>
    ${flecha(356, 98, -52, 130, { grosor: 9 })}${flecha(366, 101, -20, 150, { grosor: 9, ...ORO })}
    ${ficha(90, 92, 44, C.rojo)}${ficha(636, 92, 40, C.azul)}`;
  return lienzo('#125c37', '#05200f', s);
}

function pokerC() {
  const vida = (x, pv, col, inv) => `<g filter="url(#sombra)"><rect x="${x}" y="18" width="236" height="26" rx="13" fill="#160408" stroke="${T}" stroke-width="4"/><rect x="${inv ? x + 236 - 2.28 * pv - 4 : x + 4}" y="22" width="${2.28 * pv}" height="18" rx="9" fill="${col}"/></g>`;
  const s = `<path d="M0 0H400L320 280H0Z" fill="#175c33"/><path d="M400 0H720V280H320Z" fill="#7a1746"/><path d="M400 -4L320 284" stroke="#fff" stroke-width="7"/>
    ${carta(8, -16, 88, 176, { alto: 166 })}${carta(9, -3, 164, 166, { alto: 166 })}${carta(10, 10, 240, 174, { alto: 166 })}
    ${carta(4, -10, 482, 174, { alto: 166 })}${carta(4, 3, 558, 166, { alto: 166 })}${carta(9, 16, 632, 176, { alto: 166 })}
    ${vida(26, 90, C.acento)}${vida(458, 45, C.rosa, true)}
    <g filter="url(#sombra)"><path d="${rango(20).map((i) => polar(360, 142, i % 2 ? 50 : 76, i * 18).join(' ')).map((p, i) => (i ? 'L' : 'M') + p).join('')}Z" fill="${C.oro}" stroke="${T}" stroke-width="5" stroke-linejoin="round"/></g>
    ${texto(358, 144, '−20', 46, C.rojo, { borde: 8, colBorde: '#fff' })}`;
  return lienzo('#222', '#111', s);
}

// ---------- El Cazador ----------

function cazadorA() {
  const [cx, cy, r] = [360, 140, 122];
  const s = `<g opacity=".5">${pinos('#0d2b22', 230, 90, 13, 3)}</g>
    ${halo(cx, cy, 130, '#ff7a3d', 0.35)}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#0a1713"/>
    ${[C.blanco, '#6b7a72', C.azul, C.rojo].map((c, i) => `<circle cx="${cx}" cy="${cy}" r="${r - 8 - i * 16}" fill="none" stroke="${c}" stroke-width="9" opacity="${0.35 + i * 0.2}"/>`).join('')}
    <g filter="url(#neon)" stroke="#ff7a3d" fill="none" stroke-width="7"><circle cx="${cx}" cy="${cy}" r="${r}"/><path d="M${cx} -10V52M${cx} 228V290M150 ${cy}H272M448 ${cy}H570"/></g>
    <circle cx="${cx}" cy="${cy}" r="58" fill="${C.oro}" stroke="${T}" stroke-width="5"/>${texto(cx, cy + 3, 24, 72, T, { extra: 'letter-spacing="-3"' })}
    ${[[92, 58, 9], [92, 140, 8], [92, 222, 7]].map(([x, y, n]) => `${flecha(x + 26, y, 180, 104, { grosor: 6.5, punta: true })}<circle cx="${x + 62}" cy="${y}" r="24" fill="${ANILLO[n]}" stroke="${T}" stroke-width="4"/>${texto(x + 62, y + 1, n, 30, SOBRE[n])}`).join('')}
    ${texto(640, cy, '+3', 84, C.acento, { borde: 10 })}`;
  return lienzo('#1d5241', '#071812', s);
}

function pinos(col, base, alto, n, semilla) {
  let z = semilla;
  const azar = () => ((z = (z * 9301 + 49297) % 233280) / 233280);
  return `<g fill="${col}">${rango(n).map((i) => {
    const x = (i + azar() * 0.7) * (W / (n - 1)) - 20;
    const h = alto * (0.7 + azar() * 0.6);
    const w = h * 0.42;
    return `<path d="M${x} ${base - h}l${w * 0.5} ${h * 0.36}h${-w * 0.2}l${w * 0.42} ${h * 0.32}h${-w * 0.22}l${w * 0.5} ${h * 0.34}H${x - w}l${w * 0.5} ${-h * 0.34}h${-w * 0.22}l${w * 0.42} ${-h * 0.32}h${-w * 0.2}Z"/>`;
  }).join('')}<rect y="${base - 3}" width="720" height="${H - base + 5}"/></g>`;
}

function cazadorB() {
  const lado = `<g fill="none" stroke="#08120f" stroke-linecap="round" stroke-linejoin="round"><path d="M14 -52C30 -74 66 -78 76 -110C80 -126 76 -140 70 -152" stroke-width="10"/><path d="M34 -70C34 -90 28 -104 22 -116" stroke-width="8"/><path d="M62 -84C62 -104 54 -120 48 -134" stroke-width="8"/><path d="M74 -104C86 -112 96 -122 100 -138" stroke-width="7"/></g>
    <path d="M16 -40Q36 -56 60 -48Q46 -28 20 -26Z" fill="#08120f"/>`;
  const s = `<rect width="720" height="280" fill="url(#noche)"/>
    ${[[70, 40], [150, 84], [40, 120], [610, 36], [680, 92], [560, 88], [220, 28], [500, 24]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${2 + (i % 3)}" fill="#e6fff4" opacity=".8"/>`).join('')}
    ${halo(360, 128, 160, '#ffe9a0', 0.4)}${diana(360, 132, 122)}
    ${pinos('#1c5a4b', 240, 80, 14, 5)}${pinos('#113d33', 262, 70, 17, 11)}
    <g transform="translate(360 206) scale(1.12)">${lado}<g transform="scale(-1 1)">${lado}</g>
      <path d="M-20 -34C-26 0 -40 30 -78 80H78C40 30 26 0 20 -34Z" fill="#08120f"/>
      <path d="M0 -60C18 -60 28 -46 25 -28C22 -8 15 4 13 18C11 28 -11 28 -13 18C-15 4 -22 -8 -25 -28C-28 -46 -18 -60 0 -60Z" fill="#1b332c" stroke="#08120f" stroke-width="4"/><path d="M-7 14Q0 10 7 14Q5 22 0 23Q-5 22 -7 14Z" fill="#08120f"/>
      <path d="M-17 -27l11 5M17 -27l-11 5" stroke="${C.oro}" stroke-width="5" stroke-linecap="round" filter="url(#neon)"/></g>
    ${flecha(120, 262, -72, 120, { grosor: 8 })}${flecha(150, 264, -58, 120, { grosor: 8, ...ORO })}${flecha(590, 264, -108, 120, { grosor: 8, ...ROSA })}`;
  return lienzo('#123', '#012', s, `<linearGradient id="noche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2a3c"/><stop offset="1" stop-color="#2f8a72"/></linearGradient>`);
}

function cazadorC() {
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

function asesinoA() {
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

function asesinoB() {
  const naipe = (x, y, giro, col, { n = '?', caido = false } = {}) => `<g transform="translate(${x} ${y}) rotate(${giro})" filter="url(#sombra)">
    <rect x="-66" y="-92" width="132" height="184" rx="14" fill="${caido ? '#5c5054' : '#f7f1e4'}" stroke="${T}" stroke-width="4"/>
    <clipPath id="c${x}"><rect x="-54" y="-80" width="108" height="106" rx="8"/></clipPath>
    <g clip-path="url(#c${x})"><rect x="-54" y="-80" width="108" height="106" fill="${caido ? '#3d3336' : col}"/><circle cy="-34" r="25" fill="${T}"/><path d="M-46 32C-44 2 -22 -8 0 -8S44 2 46 32Z" fill="${T}"/>
      <path d="M-20 -38H20V-28Q10 -20 4 -29H-4Q-10 -20 -20 -28Z" fill="${caido ? '#8a7d80' : '#fff'}"/></g>
    <circle cy="58" r="25" fill="${caido ? C.rojo : T}"/>${texto(0, 59, n, 34, '#fff')}</g>`;
  const s = `${halo(360, 140, 200, '#ff2d3d', 0.3)}
    ${naipe(112, 146, -7, C.acento)}${naipe(278, 138, -2, C.azul)}${naipe(444, 142, 3, C.rosa, { n: 8, caido: true })}${naipe(608, 146, 8, C.oro)}
    <g filter="url(#sombra)"><path d="M396 72L492 160M492 72L396 160" stroke="${C.rojo}" stroke-width="13" stroke-linecap="round"/></g>
    ${flecha(444, 116, -34, 190, { grosor: 10 })}`;
  return lienzo('#5a0f1d', '#170307', s);
}

function asesinoC() {
  const cor = 'M0 74C-30 48 -84 14 -84 -30C-84 -58 -64 -76 -40 -76C-22 -76 -8 -66 0 -50C8 -66 22 -76 40 -76C64 -76 84 -58 84 -30C84 14 30 48 0 74Z';
  const brillo = `<path d="M-62 -32C-62 -46 -52 -55 -40 -55" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="10" stroke-linecap="round"/>`;
  const corazon = (x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})"><g filter="url(#sombra)"><path d="${cor}" fill="#ff3b4e" stroke="${T}" stroke-width="7" stroke-linejoin="round"/></g>${brillo}</g>`;
  const s = `${halo(360, 140, 180, '#ff2d3d', 0.45)}
    ${corazon(120, 146, 0.98)}${corazon(600, 146, 0.98)}
    <g filter="url(#sombra)" stroke="${T}" stroke-width="6" stroke-linejoin="round">
      <g transform="translate(346 146) rotate(-7) scale(1.3)"><path d="M0 74C-30 48 -84 14 -84 -30C-84 -58 -64 -76 -40 -76C-22 -76 -8 -66 0 -50L-14 -26L10 -4L-12 22L6 44Z" fill="#c01f33"/>${brillo}</g>
      <g transform="translate(374 146) rotate(7) scale(1.3)"><path d="M0 74C30 48 84 14 84 -30C84 -58 64 -76 40 -76C22 -76 8 -66 0 -50L-14 -26L10 -4L-12 22L6 44Z" fill="#ff3b4e"/></g></g>
    ${flecha(352, 150, -30, 260, { grosor: 13 })}
    ${[[330, 40, 7], [300, 246, 6], [424, 240, 8], [250, 50, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff3b4e" stroke="${T}" stroke-width="3"/>`).join('')}`;
  return lienzo('#4a0c19', '#170307', s);
}

export const DIBUJOS = {
  cricket: { a: cricketA, b: cricketB, c: cricketC },
  'batalla-naval': { a: navalA, b: navalB, c: navalC },
  escalera: { a: escaleraA, b: escaleraB, c: escaleraC },
  poker: { a: pokerA, b: pokerB, c: pokerC },
  cazador: { a: cazadorA, b: cazadorB, c: cazadorC },
  asesino: { a: asesinoA, b: asesinoB, c: asesinoC },
};
