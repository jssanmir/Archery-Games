/**
 * Simulador de partidas: juega miles de partidas con arqueros simulados y cuenta cuántas rondas duran,
 * para ajustar límites y comprobar que ningún modo se eterniza.
 *
 *   npm run simular                       (todas las combinaciones, 2000 partidas cada una)
 *   npm run simular -- --partidas 500 --diana TRIPLE_40 --escalera LARGO
 *
 * El arquero apunta al centro de un anillo y la flecha cae con un error gaussiano en dos dimensiones,
 * medido en anillos (sigma). Cada modo tiene un bot sencillo que elige a qué anillo apuntar.
 */
import { Azar } from '../src/motores/azar';
import {
  type ConfigPartida,
  type Estado,
  type Flecha,
  type Juego,
  type Tanda,
  type TipoDiana,
  type Valor,
  anillosImpresos,
  asesino,
  batalla,
  cricket,
  crearPartida,
  flechasDeLaRonda,
  necesitaRespuesta,
  resolverRonda,
  responder,
  tiran,
} from '../src/motores';

const PERFILES = { principiante: 2.4, club: 1.6, avanzado: 1.1, elite: 0.75 } as const;
type Perfil = keyof typeof PERFILES;

const MAX_RONDAS = 300;

/** Una flecha apuntada al centro del anillo {@code objetivo} (10 = centro). */
function tirar(azar: Azar, sigma: number, objetivo: number, diana: TipoDiana): Flecha {
  const radio = objetivo >= 10 ? 0 : 10.5 - objetivo;
  const angulo = azar.siguiente() * 2 * Math.PI;
  const [gx, gy] = gauss(azar);
  const x = radio * Math.cos(angulo) + gx * sigma;
  const y = radio * Math.sin(angulo) + gy * sigma;
  const d = Math.hypot(x, y);
  const minimo = Math.min(...anillosImpresos(diana));
  const a = 10 - Math.floor(d);
  if (a < minimo) return { valor: 'M', distancia: null };
  const valor: Valor = d < 0.5 ? 'X' : (String(a) as Valor);
  return { valor, distancia: Math.round(d * 100) / 100 };
}

function gauss(azar: Azar): [number, number] {
  const u = Math.max(azar.siguiente(), 1e-12);
  const v = azar.siguiente();
  const r = Math.sqrt(-2 * Math.log(u));
  return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)];
}

function valorNum(f: Flecha): number {
  return f.valor === 'M' ? 0 : f.valor === 'X' ? 10 : Number(f.valor);
}

/** Lo que cada jugador sabe en su móvil: secretos y pistas de Batalla Naval. */
interface Memoria {
  secretos: unknown[];
  /** Batalla Naval: anillos que aún pueden tener barco y anillos tocados sin hundir, por tirador. */
  candidatos: Set<number>[];
  tocados: Set<number>[];
}

function apuntar(e: Estado, j: number, m: Memoria, azar: Azar, suma: number, quedan: number): number {
  if (e.fase === 'DESEMPATE') return 10;
  switch (e.juego) {
    case 'CRICKET': {
      const mio = e.anillos.find((a) => !cricket.abierto(e, j, a));
      return mio ?? e.anillos.find((a) => !cricket.abierto(e, 1 - j, a)) ?? 10;
    }
    case 'ESCALERA': {
      const lado = e.lados[e.equipos.findIndex((eq) => eq.includes(j))];
      return e.escalones[Math.min(lado?.escalon ?? 0, e.escalones.length - 1)] ?? 10;
    }
    case 'POKER':
      return 10;
    case 'CAZADOR': {
      const falta = e.objetivo - suma;
      return Math.max(1, Math.min(10, Math.round(falta / quedan)));
    }
    case 'BATALLA_NAVAL': {
      const t = [...(m.tocados[j] ?? [])];
      if (t.length) return t[0] as number;
      const c = [...(m.candidatos[j] ?? [])];
      return c.length ? azar.elegir(c) : 10;
    }
    case 'ASESINO': {
      const mio = m.secretos[j] as number;
      const libres = e.anillos.filter((a) => a !== mio && !e.revelados.includes(a));
      return libres.length ? azar.elegir(libres) : 10;
    }
  }
}

function jugar(config: ConfigPartida, sigmas: number[]): number {
  const azar = new Azar(config.semilla ^ 0x9e3779b9);
  let e = crearPartida(config);
  const m: Memoria = { secretos: [], candidatos: [], tocados: [] };
  if (e.juego === 'BATALLA_NAVAL') {
    const eb = e;
    m.secretos = [0, 1].map((j) => batalla.crearSecreto(eb, config.semilla + 1000 * (j + 1)));
    m.candidatos = [0, 1].map(() => new Set(eb.anillos));
    m.tocados = [0, 1].map(() => new Set<number>());
  }
  if (e.juego === 'ASESINO') {
    const bolsa = [...asesino.anillosParaRepartir(config.diana)];
    for (let j = 0; j < config.jugadores; j++) m.secretos.push(bolsa.splice(azar.entero(bolsa.length), 1)[0]);
  }
  let rondas = 0;
  while (e.fase !== 'TERMINADA' && rondas < MAX_RONDAS) {
    rondas++;
    const quien = tiran(e);
    const n = flechasDeLaRonda(e);
    const tandas: (Tanda | null)[] = quien.map((t, j) => {
      if (!t) return null;
      const flechas: Flecha[] = [];
      let suma = 0;
      for (let k = 0; k < n; k++) {
        const f = tirar(azar, sigmas[j] as number, apuntar(e, j, m, azar, suma, n - k), config.diana);
        suma += valorNum(f);
        flechas.push(f);
      }
      return flechas;
    });
    const respuestas = quien.map((_, j) => (necesitaRespuesta(e, j) ? responder(e, m.secretos[j], j, tandas) : null));
    if (e.juego === 'BATALLA_NAVAL' && e.fase === 'JUGANDO') {
      // Cada tirador aprende de la respuesta del rival a su tanda.
      for (const j of [0, 1]) {
        const r = respuestas[1 - j] as batalla.RespuestaBatallaNaval;
        (tandas[j] ?? []).forEach((f, k) => {
          const a = valorNum(f);
          const d = r.disparos[k];
          if (d === 'AGUA') m.candidatos[j]?.delete(a);
          if (d === 'TOCADO') m.tocados[j]?.add(a);
          if (d === 'HUNDIDO') {
            m.tocados[j]?.delete(a);
            m.candidatos[j]?.delete(a);
          }
        });
      }
    }
    e = resolverRonda(e, tandas, respuestas).estado;
  }
  return rondas;
}

function percentil(xs: number[], p: number): number {
  const o = [...xs].sort((a, b) => a - b);
  return o[Math.min(o.length - 1, Math.floor((p / 100) * o.length))] as number;
}

function argumento(nombre: string, porDefecto: string): string {
  const i = process.argv.indexOf(`--${nombre}`);
  return i >= 0 && process.argv[i + 1] ? (process.argv[i + 1] as string) : porDefecto;
}

const partidas = Number(argumento('partidas', '2000'));
const diana = argumento('diana', 'COMPLETA_122') as TipoDiana;
const modoEscalera = argumento('escalera', 'RAPIDO') as 'RAPIDO' | 'LARGO';
const casos: [Juego, number][] = [
  ['CRICKET', 2],
  ['BATALLA_NAVAL', 2],
  ['ESCALERA', 2],
  ['ESCALERA', 4],
  ['POKER', 2],
  ['POKER', 3],
  ['POKER', 4],
  ['CAZADOR', 2],
  ['CAZADOR', 3],
  ['CAZADOR', 4],
  ['ASESINO', 4],
];

console.log(`Diana ${diana}, Escalera ${modoEscalera}, ${partidas} partidas por caso. Rondas de 3 flechas: mediana / p90 / máximo.\n`);
console.log(['Modo'.padEnd(18), ...Object.keys(PERFILES).map((p) => p.padStart(16))].join(''));
for (const [juego, jugadores] of casos) {
  const fila = [`${juego} ${jugadores}p`.padEnd(18)];
  for (const perfil of Object.keys(PERFILES) as Perfil[]) {
    const sigma = PERFILES[perfil];
    const rondas: number[] = [];
    let atascadas = 0;
    for (let i = 0; i < partidas; i++) {
      const r = jugar({ juego, diana, jugadores, modoEscalera, semilla: 7919 * (i + 1) }, Array(jugadores).fill(sigma));
      if (r >= MAX_RONDAS) atascadas++;
      rondas.push(r);
    }
    const txt = `${percentil(rondas, 50)}/${percentil(rondas, 90)}/${Math.max(...rondas)}${atascadas ? '!' : ''}`;
    fila.push(txt.padStart(16));
  }
  console.log(fila.join(''));
}
console.log(`\n«!» = alguna partida llegó a ${MAX_RONDAS} rondas sin terminar.`);
