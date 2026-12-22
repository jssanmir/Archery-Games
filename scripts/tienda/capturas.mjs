// Capturas de la app para las tiendas, en los 7 idiomas: dos arqueros inventados juegan retos de verdad
// contra un ArcheryTrack local, cada uno en su navegador, y se guardan 6 pantallas de 1170 x 2532 por idioma.
//
//   1. ArcheryTrack en local (backend en :8080, base de datos en memoria). Con los siete idiomas hay que
//      subir los límites: java -jar backend.jar --archerytrack.limites.altas-por-ip-y-hora=1000
//      --archerytrack.limites.fallos-login-por-ip=1000
//      y admitir el origen de la app: CORS_ORIGENES=http://localhost:4300
//   2. npx ng serve --port 4300 con un proxy de /api a http://localhost:8080 (nunca al de producción: el
//      script crea cuentas de prueba)
//   3. node scripts/tienda/capturas.mjs [es ko …]   → docs/tienda/capturas-app/<idioma>/*.png
//   4. python3 scripts/tienda/arte.py               → capturas con titular (icono y gráfico: arte.mjs)
//
// Fuentes: Inter y Noto Sans CJK (fonts-inter, fonts-noto-cjk), parecidas a las del iPhone.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SALIDA = resolve(RAIZ, 'docs/tienda/capturas-app');
const URL = process.env.URL_APP ?? 'http://localhost:4300';
const API = process.env.URL_API ?? 'http://localhost:8080';
if (![URL, API].every((u) => /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u))) throw new Error('Solo contra un ArcheryTrack local');

/** Idioma de la app → idioma del navegador y nombres de quien reta y de su rival. */
const IDIOMAS = {
  es: ['es-ES', 'Lucía', 'Marcos'],
  en: ['en-US', 'Emma', 'Jack'],
  ca: ['ca-ES', 'Laia', 'Marc'],
  fr: ['fr-FR', 'Léa', 'Hugo'],
  it: ['it-IT', 'Giulia', 'Marco'],
  de: ['de-DE', 'Lena', 'Paul'],
  ko: ['ko-KR', '서연', '민준'],
};
const CLAVE = 'secreto123';

const navegador = await chromium.launch();

async function pedir(ruta, cuerpo, token) {
  const r = await fetch(API + ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(`${ruta}: ${r.status} ${await r.text()}`);
  return r.json();
}

/** Cuenta nueva con una tirada previa (de ahí salen el arco y la categoría con los que se guarda la partida). */
async function alta(nombre, idioma, papel) {
  const email = `${papel}.${idioma}.${Date.now()}@prueba.test`;
  const { token } = await pedir('/api/auth/registro', { nombre, email, password: CLAVE });
  await pedir('/api/sesiones', { disciplina: 'SALA', tipoArco: 'RECURVO', categoria: 'SENIOR', tipoSesion: 'ENTRENAMIENTO', distancia: 18 }, token);
  return email;
}

async function entrar(email, locale) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale });
  await ctx.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const estilo = document.createElement('style');
      estilo.textContent = `html, body, button, input, select { font-family: Inter, 'Noto Sans CJK KR', sans-serif !important }`;
      document.head.append(estilo);
    });
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERROR', email, e.message));
  await p.goto(URL + '/entrar');
  await p.fill('input[type=email]', email);
  await p.fill('input[type=password]', CLAVE);
  await p.click('form button[type=submit]');
  await p.waitForURL(URL + '/');
  return p;
}

const TROFEO = 'h2:has-text("🏆")';
const LLENA = () => {
  const f = [...document.querySelectorAll('.tanda .flecha')];
  return f.length > 0 && f.every((x) => x.textContent.trim() !== '·');
};

async function capturar(idioma) {
  const [locale, nombreA, nombreB] = IDIOMAS[idioma];
  const salida = resolve(SALIDA, idioma);
  mkdirSync(salida, { recursive: true });

  // Azar con semilla fija: las flechas caen igual cada vez
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);

  /** `selector`: lo que queda arriba en la foto; sin él, el principio de la pantalla. */
  async function foto(p, nombre, selector, margen = 64) {
    if (selector) {
      await p.locator(selector).first().evaluate((el, m) => {
        window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - m));
      }, margen);
    } else await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForLoadState('networkidle').catch(() => {});
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${salida}/${nombre}.png` });
    console.log(idioma, nombre);
  }

  /** Crea el reto y devuelve su código. */
  async function retar(p, juego) {
    await p.goto(`${URL}/nuevo/${juego}`);
    await p.click('form button[type=submit]');
    return (await p.textContent('.codigo')).trim();
  }

  async function empezar(anfitrion, invitado, juego) {
    const codigo = await retar(anfitrion, juego);
    await invitado.goto(`${URL}/unirse`);
    await invitado.fill('input[name=codigo]', codigo.toLowerCase());
    await invitado.click('form button[type=submit]');
    await invitado.waitForURL(/\/reto\//);
    // Los retos de 2 empiezan solos al llenarse; en los que admiten más, lo decide quien lo creó
    if (juego === 'POKER' || juego === 'CAZADOR') {
      await anfitrion.waitForSelector('ul.jugadores li:nth-child(2)');
      await anfitrion.click('.botones button.principal:not([disabled])');
    }
    for (const p of [anfitrion, invitado]) await p.waitForSelector('app-diana');
  }

  /** Marca las flechas de la tanda (dispersión `abertura`, 0 = centro) sin enviarla. */
  async function marcar(p, abertura) {
    await p.waitForSelector('app-diana');
    await p.locator('app-diana svg').scrollIntoViewIfNeeded();
    const caja = await p.locator('app-diana svg').boundingBox();
    const n = await p.locator('.tanda .flecha').count();
    for (let k = 0; k < n; k++) {
      const ang = azar() * Math.PI * 2;
      const r = abertura * Math.sqrt(azar());
      await p.mouse.click(caja.x + caja.width * (0.5 + Math.cos(ang) * r), caja.y + caja.height * (0.5 + Math.sin(ang) * r));
    }
  }

  /** Juega `rondas` rondas (o hasta el final). Quien reta tira algo mejor que su rival. */
  async function jugar(a, b, rondas, aberturas = [0.2, 0.3]) {
    for (let ronda = 0; ronda < rondas; ronda++) {
      for (const [p, abertura] of [[a, aberturas[0]], [b, aberturas[1]]]) {
        await p.waitForSelector(`app-diana, ${TROFEO}`);
        if (await p.locator(TROFEO).count()) return;
        await marcar(p, abertura);
        // La tanda del rival tiene que haber llegado antes de enviar la propia
        await p.waitForResponse((r) => r.url().includes('desde='));
        await p.click('.tanda + .botones button.principal');
        await p.waitForFunction(`!(${LLENA})()`);
      }
    }
  }

  const a = await entrar(await alta(nombreA, idioma, 'a'), locale);
  const b = await entrar(await alta(nombreB, idioma, 'b'), locale);

  await foto(a, '1-modos', 'h2');
  await retar(a, 'CRICKET');
  await a.waitForSelector('img.qr');
  await foto(a, '2-qr');

  // Tres partidas a medias, con la tanda marcada y sin enviar
  for (const [nombre, juego, rondas, abertura] of [['3-cricket', 'CRICKET', 4, 0.2], ['4-poker', 'POKER', 3, 0.25], ['5-cazador', 'CAZADOR', 4, 0.2]]) {
    await empezar(a, b, juego);
    await jugar(a, b, rondas);
    await marcar(a, abertura);
    await foto(a, nombre, 'app-marcador');
  }

  // Batalla Naval hasta el final: resumen de la partida, desde el móvil de quien gana
  await empezar(a, b, 'BATALLA_NAVAL');
  await jugar(a, b, 80, [0.45, 0.45]);
  for (const p of [a, b]) await p.waitForSelector(TROFEO);
  const ganador = (await a.textContent(TROFEO)).includes(nombreB) ? b : a;
  await foto(ganador, '6-final');
  await a.context().close();
  await b.context().close();
}

const pedidos = process.argv.slice(2);
for (const i of pedidos) if (!(i in IDIOMAS)) throw new Error(`Idioma desconocido: ${i}`);
const cola = pedidos.length ? pedidos : Object.keys(IDIOMAS);
// De tres en tres: casi todo es esperar a que lleguen las tandas
await Promise.all([0, 1, 2].map(async () => {
  for (let i = cola.shift(); i; i = cola.shift()) await capturar(i);
}));
await navegador.close();
