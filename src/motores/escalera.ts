/**
 * Escalera Inteligente (1 vs 1, o 2 vs 2 por equipos). Se bajan escalones del 10 al 1 (largo) o al 5 (rápido),
 * solo por anillos impresos en la diana, clavando 3 flechas en cada uno (6 por equipo en 2 vs 2). Las flechas
 * se evalúan en el orden en que se apuntaron; las que sobran al cerrar un escalón cuentan para el siguiente.
 * Bonus de racha: cerrar un escalón y en la misma tanda acertar el siguiente resta 1 impacto al rival (nunca
 * por debajo de 0 ni de escalón). En 2 vs 2 se usa el orden de compañeros que más avanza al equipo.
 */
import { anillo, anillosImpresos, cerrar, comprobarTandas, type EstadoBase, type Evento, type Resultado, type Tanda, type TipoDiana } from './comun';

export type ModoEscalera = 'LARGO' | 'RAPIDO';

export interface ConfigEscalera {
  diana: TipoDiana;
  modo: ModoEscalera;
  /** 2 (1 vs 1) o 4 (2 vs 2). En 2 vs 2 los equipos son {0, 1} y {2, 3}. */
  jugadores: 2 | 4;
}

export interface Lado {
  /** Índice del escalón actual en {@code escalones}; igual a su longitud cuando ha terminado. */
  escalon: number;
  /** Impactos en el escalón actual. */
  progreso: number;
}

export interface EstadoEscalera extends EstadoBase {
  juego: 'ESCALERA';
  escalones: number[];
  porEscalon: number;
  /** Jugadores de cada lado (equipo o jugador). */
  equipos: number[][];
  lados: Lado[];
}

export function crear(config: ConfigEscalera): EstadoEscalera {
  if (config.jugadores !== 2 && config.jugadores !== 4) throw new Error('Escalera es 1 vs 1 o 2 vs 2');
  const ultimo = config.modo === 'RAPIDO' ? 5 : 1;
  const escalones = anillosImpresos(config.diana).filter((a) => a >= ultimo);
  const equipos = config.jugadores === 4 ? [[0, 1], [2, 3]] : [[0], [1]];
  return {
    juego: 'ESCALERA',
    ronda: 1,
    fase: 'JUGANDO',
    empatados: [],
    ganador: null,
    jugadores: config.jugadores,
    escalones,
    porEscalon: config.jugadores === 4 ? 6 : 3,
    equipos,
    lados: equipos.map(() => ({ escalon: 0, progreso: 0 })),
  };
}

interface Avance {
  lado: Lado;
  ataque: boolean;
  cerrados: number[];
}

/** Avance de un lado con sus flechas en este orden. */
export function avanzar(e: EstadoEscalera, desde: Lado, flechas: Tanda): Avance {
  let { escalon, progreso } = desde;
  let ataque = false;
  let cerroEnTanda = false;
  const cerrados: number[] = [];
  for (const f of flechas) {
    if (escalon >= e.escalones.length) break;
    if (anillo(f.valor) !== e.escalones[escalon]) continue;
    if (cerroEnTanda) ataque = true;
    progreso++;
    if (progreso >= e.porEscalon) {
      cerrados.push(e.escalones[escalon] as number);
      escalon++;
      progreso = 0;
      cerroEnTanda = true;
    }
  }
  return { lado: { escalon, progreso }, ataque, cerrados };
}

function unidades(e: EstadoEscalera, l: Lado): number {
  return l.escalon * e.porEscalon + l.progreso;
}

export function resolver(e: EstadoEscalera, tandas: readonly Tanda[]): Resultado<EstadoEscalera> {
  if (e.fase !== 'JUGANDO') throw new Error('La partida no está en juego');
  comprobarTandas(tandas, tandas.map(() => true));
  if (tandas.length !== e.jugadores) throw new Error('Hace falta una tanda por jugador');
  const eventos: Evento[] = [];
  const avances = e.equipos.map((jugadores, i) => {
    const desde = e.lados[i] as Lado;
    if (jugadores.length === 1) return avanzar(e, desde, tandas[jugadores[0] as number] as Tanda);
    const [a, b] = jugadores as [number, number];
    const ab = avanzar(e, desde, [...(tandas[a] as Tanda), ...(tandas[b] as Tanda)]);
    const ba = avanzar(e, desde, [...(tandas[b] as Tanda), ...(tandas[a] as Tanda)]);
    const d = unidades(e, ba.lado) - unidades(e, ab.lado);
    return d > 0 || (d === 0 && ba.ataque && !ab.ataque) ? ba : ab;
  });
  const lados = avances.map((a) => ({ ...a.lado }));
  avances.forEach((a, i) => {
    const jugador = (e.equipos[i] as number[])[0] as number;
    for (const c of a.cerrados) eventos.push({ tipo: 'CIERRA_ESCALON', jugador, lado: i, anillo: c });
  });
  avances.forEach((a, i) => {
    if (!a.ataque) return;
    const rival = 1 - i;
    const l = lados[rival] as Lado;
    const jugador = (e.equipos[i] as number[])[0] as number;
    if (l.progreso > 0 && l.escalon < e.escalones.length) {
      l.progreso--;
      eventos.push({ tipo: 'ATAQUE', jugador, lado: i, a: rival });
    } else {
      eventos.push({ tipo: 'ATAQUE_PERDIDO', jugador, lado: i, a: rival });
    }
  });
  let estado: EstadoEscalera = { ...e, lados, ronda: e.ronda + 1 };
  const terminan = lados.map((l, i) => (l.escalon >= e.escalones.length ? i : -1)).filter((i) => i >= 0);
  if (terminan.length) {
    // El ganador se da por el primer jugador de cada lado
    estado = cerrar(estado, terminan.map((i) => (e.equipos[i] as number[])[0] as number), eventos);
  }
  return { estado, eventos };
}
