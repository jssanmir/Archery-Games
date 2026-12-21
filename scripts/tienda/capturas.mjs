// Capturas de la app para las tiendas: dos arqueros inventados (Lucía y Marcos) juegan retos de verdad
// contra un ArcheryTrack local, cada uno en su navegador, y se guardan 6 pantallas de 1170 x 2532.
//
//   1. ArcheryTrack en local (backend en :8080) con las cuentas lucia@prueba.test y marcos@prueba.test
//      (contraseña secreto123), cada una con una tirada previa con arco y categoría.
//   2. npx ng serve --port 4300 con un proxy de /api a http://localhost:8080
//   3. node scripts/tienda/capturas.mjs          → docs/tienda/capturas-app/*.png
//   4. python3 scripts/tienda/arte.py            → capturas con titular (icono y gráfico: arte.mjs)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SALIDA = resolve(RAIZ, 'docs/tienda/capturas-app');
const URL = process.env.URL_APP ?? 'http://localhost:4300';
mkdirSync(SALIDA, { recursive: true });

// Azar con semilla fija: las capturas salen igual cada vez
let semilla = 7;
const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);

const navegador = await chromium.launch();

async function entrar(email) {
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'es-ES' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERROR', email, e.message));
  await p.goto(URL + '/entrar');
  await p.fill('input[type=email]', email);
  await p.fill('input[type=password]', 'secreto123');
  await p.click('button[type=submit]');
  await p.waitForURL(URL + '/');
  return p;
}

async function foto(p, nombre, selector) {
  if (selector) {
    await p.locator(selector).first().evaluate((el) => {
      const y = el.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo(0, Math.max(0, y));
    });
  } else await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${SALIDA}/${nombre}.png` });
  console.log('captura', nombre);
}

async function crearReto(anfitrion, invitado, modo) {
  await anfitrion.goto(URL + '/');
  await invitado.goto(URL + '/');
  await anfitrion.click(`text=${modo}`);
  await anfitrion.click('text=Crear reto');
  await anfitrion.waitForSelector('.codigo');
  const codigo = (await anfitrion.textContent('.codigo')).trim();
  await invitado.click('text=Unirme a un reto');
  await invitado.fill('input[name=codigo]', codigo.toLowerCase());
  await invitado.click('button[type=submit]');
  await invitado.waitForURL(/\/reto\//);
  await anfitrion.waitForSelector('text=Marcos', { timeout: 15000 });
  return codigo;
}

async function empezar(anfitrion, invitado) {
  const boton = anfitrion.locator('button:has-text("Empezar")');
  if (await boton.count()) await boton.click();
  for (const p of [anfitrion, invitado]) await p.waitForSelector('app-diana', { timeout: 15000 });
}

const terminada = async (p) => (await p.locator('h2:has-text("🏆")').count()) > 0;

/** Marca las flechas de la tanda (dispersión `abertura`, 0 = centro) sin enviarla. */
async function marcar(p, abertura) {
  const caja = await p.locator('app-diana svg').boundingBox();
  const n = await p.locator('.tanda .flecha').count();
  for (let k = 0; k < (n || 3); k++) {
    const ang = azar() * Math.PI * 2;
    const r = abertura * Math.sqrt(azar());
    await p.mouse.click(caja.x + caja.width * (0.5 + Math.cos(ang) * r), caja.y + caja.height * (0.5 + Math.sin(ang) * r));
  }
}

/** Juega `rondas` rondas (o hasta el final). Lucía tira algo mejor que Marcos. */
async function jugar(lucia, marcos, rondas, aberturas = [0.2, 0.3]) {
  for (let ronda = 0; ronda < rondas; ronda++) {
    for (const [p, abertura] of [[lucia, aberturas[0]], [marcos, aberturas[1]]]) {
      await p.waitForSelector('app-diana, h2:has-text("🏆")', { timeout: 15000 }).catch(() => {});
      if (await terminada(p)) return;
      await marcar(p, abertura);
      await p.click('text=Enviar tanda');
    }
    await lucia.waitForTimeout(2500);
    if (await terminada(lucia)) return;
  }
}

const lucia = await entrar('lucia@prueba.test');
const marcos = await entrar('marcos@prueba.test');

await foto(lucia, '1-modos');

// Cricket: el QR del reto y la partida a medias, con la tanda marcada
await lucia.click('text=Cricket de Diana');
await lucia.click('text=Crear reto');
await lucia.waitForSelector('.codigo');
await lucia.waitForTimeout(600);
await foto(lucia, '2-qr');
await lucia.goto(URL + '/');
await crearReto(lucia, marcos, 'Cricket de Diana');
await empezar(lucia, marcos);
await jugar(lucia, marcos, 4);
await lucia.waitForSelector('app-diana');
await marcar(lucia, 0.2);
await foto(lucia, '3-cricket', 'app-marcador');

// Poker de Flechas a medias
await crearReto(lucia, marcos, 'Poker de Flechas');
await empezar(lucia, marcos);
await jugar(lucia, marcos, 3);
await lucia.waitForSelector('app-diana');
await marcar(lucia, 0.25);
await foto(lucia, '4-poker', 'app-marcador');

// El Cazador a medias
await crearReto(lucia, marcos, 'El Cazador');
await empezar(lucia, marcos);
await jugar(lucia, marcos, 4);
await lucia.waitForSelector('app-diana');
await marcar(lucia, 0.2);
await foto(lucia, '5-cazador', 'app-marcador');

// Batalla Naval hasta el final: resumen de la partida
await crearReto(lucia, marcos, 'Batalla Naval');
await empezar(lucia, marcos);
await jugar(lucia, marcos, 80, [0.45, 0.45]);
await lucia.waitForSelector('h2:has-text("🏆")', { timeout: 30000 });
// la foto, desde el móvil de quien gana
const ganador = (await lucia.textContent('h2:has-text("🏆")')).includes('Marcos') ? marcos : lucia;
await ganador.waitForSelector('h2:has-text("🏆")', { timeout: 30000 });
await foto(ganador, '6-final');

await navegador.close();
