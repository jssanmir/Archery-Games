/**
 * Arte de Archery Games dibujado en SVG (diseño B, «Duelo», elegido el 21-12-2026): icono de Android e iOS,
 * icono adaptativo y redondo, pantalla de arranque, favicon, icono de 512 y gráfico destacado de Google Play.
 * Se pasa a PNG con el Chromium de Playwright: `node scripts/tienda/arte.mjs`.
 */
export const C = {
  fondo1: '#1b3a1d',
  fondo2: '#070d07',
  acento: '#7cff4f',
  acentoOsc: '#3fbf1f',
  rosa: '#ff4fa3',
  oro: '#ffd23f',
  oroClaro: '#fff08a',
  rojo: '#f2433f',
  azul: '#2fa8e0',
  negro: '#1b1d1f',
  blanco: '#f6f4ec',
  tinta: '#0b120b',
  madera: '#c98a4b',
};

export const defsComunes = `
  <radialGradient id="fondo" cx="50%" cy="38%" r="75%">
    <stop offset="0" stop-color="${C.fondo1}"/><stop offset="1" stop-color="${C.fondo2}"/>
  </radialGradient>
  <radialGradient id="brillo" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="${C.acento}" stop-opacity=".55"/><stop offset="1" stop-color="${C.acento}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="lustre" cx="38%" cy="30%" r="75%">
    <stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <filter id="sombra" x="-30%" y="-30%" width="160%" height="160%">
    <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#000" flood-opacity=".55"/>
  </filter>
  <filter id="sombraFlecha" x="-30%" y="-30%" width="160%" height="160%">
    <feDropShadow dx="6" dy="10" stdDeviation="5" flood-color="#000" flood-opacity=".45"/>
  </filter>
  <filter id="neon" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`;

/** Diana WA plana con borde, centrada en (cx, cy), radio r. */
export function diana(cx, cy, r, { lustre = true } = {}) {
  const colores = [C.blanco, C.negro, C.azul, C.rojo, C.oro];
  let s = `<g filter="url(#sombra)"><circle cx="${cx}" cy="${cy}" r="${r * 1.04}" fill="#0c0f0c"/>`;
  colores.forEach((col, i) => {
    const ri = r * (1 - i / 5);
    s += `<circle cx="${cx}" cy="${cy}" r="${ri}" fill="${col}"/>`;
    const linea = col === C.negro ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.22)';
    s += `<circle cx="${cx}" cy="${cy}" r="${ri - r / 10}" fill="none" stroke="${linea}" stroke-width="${r * 0.012}"/>`;
  });
  s += `<circle cx="${cx}" cy="${cy}" r="${r * 0.05}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="${r * 0.01}"/>`;
  if (lustre) s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#lustre)"/>`;
  return s + '</g>';
}

/**
 * Flecha clavada con la punta en (x, y); el astil sale hacia `angulo` (grados, 0 = derecha, -45 = arriba a
 * la derecha). Plumas del color dado.
 */
export function flecha(x, y, angulo, largo, { grosor = largo * 0.045, pluma = C.acento, pluma2 = '#ffffff', culata = C.madera, punta = false } = {}) {
  const g = grosor;
  const L = largo;
  const pl = (signo, col) =>
    `<path d="M${L * 0.7} ${(signo * g) / 2} C ${L * 0.76} ${signo * g * 3.2}, ${L * 0.9} ${signo * g * 3.6}, ${L * 0.98} ${signo * g * 3.4} L ${L * 0.95} ${(signo * g) / 2} Z" fill="${col}" stroke="${C.tinta}" stroke-width="${g * 0.22}" stroke-linejoin="round"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${angulo})" filter="url(#sombraFlecha)">
    ${punta
      ? `<path d="M${-g * 3.2} 0 L${g * 0.4} ${-g * 1.5} L${g * 0.4} ${g * 1.5} Z" fill="#c9d2d6" stroke="${C.tinta}" stroke-width="${g * 0.22}" stroke-linejoin="round"/>`
      : `<ellipse cx="0" cy="0" rx="${g * 1.1}" ry="${g * 0.9}" fill="${C.tinta}" opacity=".55"/>`}
    <rect x="0" y="${-g / 2}" width="${L}" height="${g}" rx="${g / 2}" fill="#f1e7d2" stroke="${C.tinta}" stroke-width="${g * 0.22}"/>
    <rect x="${L * 0.3}" y="${-g / 2}" width="${L * 0.05}" height="${g}" fill="${pluma}" opacity=".9"/>
    ${pl(-1, pluma)}${pl(1, pluma2)}
    <rect x="${L * 0.98}" y="${-g * 0.8}" width="${g * 1.4}" height="${g * 1.6}" rx="${g * 0.45}" fill="${culata}" stroke="${C.tinta}" stroke-width="${g * 0.22}"/>
  </g>`;
}

/** El emblema (diseño B, «Duelo»): dos flechas cruzadas detrás de la diana, en un lienzo de 1024. */
export function emblema() {
  return `${flecha(830, 194, 135, 860, { grosor: 30, pluma: C.acento, punta: true })}
     ${flecha(194, 194, 45, 860, { grosor: 30, pluma: C.rosa, pluma2: '#ffd1e8', punta: true })}
     ${diana(512, 540, 300)}`;
}

function svg(ancho, alto, vista, contenido) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="${vista}"><defs>${defsComunes}</defs>${contenido}</svg>`;
}

/** Icono completo (cuadrado, sin redondear: las tiendas y el sistema ponen la máscara). */
export function icono(lado) {
  return svg(lado, lado, '0 0 1024 1024', `<rect width="1024" height="1024" fill="url(#fondo)"/>
    <circle cx="512" cy="512" r="460" fill="url(#brillo)" opacity=".45"/>${emblema()}`);
}

/** Icono redondo de Android. */
export function iconoRedondo(lado) {
  return svg(lado, lado, '0 0 1024 1024', `<clipPath id="redondo"><circle cx="512" cy="512" r="512"/></clipPath>
    <g clip-path="url(#redondo)"><rect width="1024" height="1024" fill="url(#fondo)"/>
    <circle cx="512" cy="512" r="460" fill="url(#brillo)" opacity=".45"/>
    <g transform="translate(512 512) scale(0.86) translate(-512 -512)">${emblema()}</g></g>`);
}

/** Primer plano del icono adaptativo de Android: el emblema dentro de la zona segura (66 %), fondo transparente. */
export function primerPlano(lado) {
  return svg(lado, lado, '0 0 1024 1024', `<g transform="translate(512 512) scale(0.6) translate(-512 -525)">${emblema()}</g>`);
}

/** Pantalla de arranque: el emblema en el centro sobre el fondo oscuro. */
export function arranque(ancho, alto) {
  const lado = Math.min(ancho, alto);
  const escala = (lado * 0.42) / 1024;
  return svg(ancho, alto, `0 0 ${ancho} ${alto}`, `<rect width="${ancho}" height="${alto}" fill="#0b160b"/>
    <g transform="translate(${ancho / 2} ${alto / 2}) scale(${escala}) translate(-512 -512)">${emblema()}</g>`);
}

/** Gráfico destacado (1024 x 500) con el icono elegido. */
export function grafico() {
  const fondo = `
    <linearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#16301a"/><stop offset="1" stop-color="#050905"/>
    </linearGradient>`;
  const emblema_ = `<g transform="translate(790 248) scale(0.58) translate(-512 -540)">${emblema()}</g>`;
  let xChip = 64;
  const chip = (texto, col) => {
    const w = texto.length * 12.5 + 40;
    const g = `<g transform="translate(${xChip} 352)"><rect width="${w}" height="44" rx="22" fill="${col}" fill-opacity=".14" stroke="${col}" stroke-width="2"/>
     <text x="${w / 2}" y="30" text-anchor="middle" font-family="Inter Display" font-weight="700" font-size="22" fill="${col}">${texto}</text></g>`;
    xChip += w + 12;
    return g;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>${defsComunes}${fondo}</defs>
  <rect width="1024" height="500" fill="url(#fg)"/>
  <circle cx="790" cy="250" r="330" fill="url(#brillo)" opacity=".35"/>
  ${emblema_}
  <text x="64" y="168" font-family="Inter Display" font-weight="900" font-size="84" fill="#ffffff" letter-spacing="-2">Archery</text>
  <text x="64" y="254" font-family="Inter Display" font-weight="900" font-size="84" fill="${C.acento}" letter-spacing="-2">Games</text>
  <text x="66" y="314" font-family="Inter" font-weight="600" font-size="30" fill="#d9e6d6">Retos con tus flechas de verdad</text>
  ${chip('Cricket', C.acento)}${chip('Poker', C.oro)}${chip('Batalla Naval', C.azul)}
  </svg>`;
}
