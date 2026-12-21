/**
 * Arquero simulado: apunta al centro de un anillo y la flecha cae con un error gaussiano en dos
 * dimensiones, medido en anillos (sigma). Lo usan el simulador de partidas y Alicia, el rival virtual.
 */
import type { Azar } from './azar';
import { type Flecha, type TipoDiana, type Valor, anillo, anillosImpresos } from './comun';
import * as cricket from './cricket';
import type { EstadoAsesino } from './asesino';
import type { EstadoBatallaNaval } from './batalla-naval';
import type { EstadoCazador } from './cazador';
import type { EstadoCricket } from './cricket';
import type { EstadoEscalera } from './escalera';
import type { EstadoPoker } from './poker';

type EstadoBot = EstadoCricket | EstadoBatallaNaval | EstadoEscalera | EstadoPoker | EstadoCazador | EstadoAsesino;

/** Una flecha apuntada al centro del anillo {@code objetivo} (10 = centro). */
export function tirar(azar: Azar, sigma: number, objetivo: number, diana: TipoDiana): Flecha {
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

/**
 * Puntos que hace de media por flecha quien apunta al centro con esta sigma: la distancia al centro sigue
 * una Rayleigh, así que la probabilidad de caer dentro del radio r es 1 − e^(−r²/2σ²).
 */
export function mediaConSigma(sigma: number, diana: TipoDiana): number {
  const dentro = (r: number) => 1 - Math.exp(-(r * r) / (2 * sigma * sigma));
  return anillosImpresos(diana).reduce((s, a) => s + a * (dentro(11 - a) - dentro(10 - a)), 0);
}

/** La sigma con la que, apuntando al centro, se hace esa media por flecha (entre 0,2 y 6 anillos). */
export function sigmaParaMedia(media: number, diana: TipoDiana): number {
  let bajo = 0.2;
  let alto = 6;
  if (media >= mediaConSigma(bajo, diana)) return bajo;
  if (media <= mediaConSigma(alto, diana)) return alto;
  for (let i = 0; i < 40; i++) {
    const medio = (bajo + alto) / 2;
    if (mediaConSigma(medio, diana) > media) bajo = medio;
    else alto = medio;
  }
  return (bajo + alto) / 2;
}

/** Lo que el tirador sabe en su móvil y no está en el estado: su secreto y sus pistas de Batalla Naval. */
export interface MemoriaBot {
  /** Asesino: su anillo. */
  anillo?: number;
  /** Batalla Naval: anillos del rival que aún pueden tener barco y anillos tocados sin hundir. */
  candidatos?: Set<number>;
  tocados?: Set<number>;
}

/**
 * A qué anillo apunta el jugador {@code j}: Cricket, el primero que le falta abrir (o donde puntuar);
 * Escalera, su escalón; Cazador, lo que le falta repartido entre las flechas que quedan; Batalla Naval,
 * un barco tocado o un anillo aún posible; Asesino, un anillo ajeno; Poker y desempate, el centro.
 * {@code suma} y {@code quedan}: lo que lleva en la tanda y las flechas que le quedan.
 */
export function apuntar(e: EstadoBot, j: number, m: MemoriaBot, azar: Azar, suma = 0, quedan = 3): number {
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
      return Math.max(1, Math.min(10, Math.round(falta / Math.max(1, quedan))));
    }
    case 'BATALLA_NAVAL': {
      const t = [...(m.tocados ?? [])];
      if (t.length) return t[0] as number;
      const c = [...(m.candidatos ?? e.anillos)];
      return c.length ? azar.elegir(c) : 10;
    }
    case 'ASESINO': {
      const libres = e.anillos.filter((a) => a !== m.anillo && !e.revelados.includes(a));
      return libres.length ? azar.elegir(libres) : 10;
    }
  }
}

/** La tanda del jugador {@code j}: cada flecha apuntada según lo que lleva en la tanda. */
export function tandaBot(e: EstadoBot, j: number, m: MemoriaBot, azar: Azar, sigma: number, diana: TipoDiana, flechas: number): Flecha[] {
  const out: Flecha[] = [];
  let suma = 0;
  for (let k = 0; k < flechas; k++) {
    const f = tirar(azar, sigma, apuntar(e, j, m, azar, suma, flechas - k), diana);
    suma += anillo(f.valor);
    out.push(f);
  }
  return out;
}
