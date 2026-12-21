/**
 * El Cazador (2 a 4). Cada ronda tiene un número objetivo entre 15 y 27 y cada jugador intenta sumarlo exacto
 * con sus 3 flechas.
 * - 2 jugadores: clavarlo da 3 puntos; quien no se pasa y no lo clava gana 1 si es el más cercano de los que no
 *   lo han clavado (aunque el otro lo haya clavado). Gana el primero en llegar a 10 (si llegan los dos, el que
 *   más tenga).
 * - 3 o 4 jugadores: 3 vidas. Si alguien se pasa, pierden vida solo los que se pasan; si nadie se pasa, pierde
 *   vida el más lejano (todos los empatados; si todos están igual de cerca, nadie). Gana el último con vida.
 */
import { Azar } from './azar';
import { anillo, cerrar, comprobarTandas, type EstadoBase, type Evento, type Resultado, type Tanda } from './comun';

export const OBJETIVO_MINIMO = 15;
export const OBJETIVO_MAXIMO = 27;
export const PUNTOS_PARA_GANAR = 10;
export const VIDAS = 3;

export interface ConfigCazador {
  jugadores: number;
  semilla: number;
}

export interface EstadoCazador extends EstadoBase {
  juego: 'CAZADOR';
  /** Número que hay que sumar en la ronda que se va a jugar. */
  objetivo: number;
  /** Estado del azar para el siguiente objetivo. */
  azar: number;
  /** Puntos (2 jugadores) o vidas (3 o 4). */
  marcador: number[];
  porVidas: boolean;
}

function siguienteObjetivo(semilla: number): { objetivo: number; azar: number } {
  const a = new Azar(semilla);
  const objetivo = OBJETIVO_MINIMO + a.entero(OBJETIVO_MAXIMO - OBJETIVO_MINIMO + 1);
  return { objetivo, azar: a.semilla };
}

export function crear(config: ConfigCazador): EstadoCazador {
  if (config.jugadores < 2 || config.jugadores > 4) throw new Error('El Cazador es de 2 a 4 jugadores');
  const porVidas = config.jugadores > 2;
  const { objetivo, azar } = siguienteObjetivo(config.semilla);
  return {
    juego: 'CAZADOR',
    ronda: 1,
    fase: 'JUGANDO',
    empatados: [],
    ganador: null,
    jugadores: config.jugadores,
    objetivo,
    azar,
    marcador: Array.from({ length: config.jugadores }, () => (porVidas ? VIDAS : 0)),
    porVidas,
  };
}

export function suma(t: Tanda): number {
  return t.reduce((s, f) => s + anillo(f.valor), 0);
}

export function vivos(e: EstadoCazador): number[] {
  return e.marcador.map((v, i) => (!e.porVidas || v > 0 ? i : -1)).filter((i) => i >= 0);
}

export function resolver(e: EstadoCazador, tandas: readonly (Tanda | null)[]): Resultado<EstadoCazador> {
  if (e.fase !== 'JUGANDO') throw new Error('La partida no está en juego');
  const enJuego = vivos(e);
  comprobarTandas(tandas, e.marcador.map((_, i) => enJuego.includes(i)));
  const eventos: Evento[] = [];
  const sumas = new Map(enJuego.map((j) => [j, suma(tandas[j] as Tanda)]));
  sumas.forEach((s, j) => eventos.push({ tipo: 'SUMA', jugador: j, suma: s, objetivo: e.objetivo }));
  const marcador = [...e.marcador];
  const pasados = enJuego.filter((j) => (sumas.get(j) as number) > e.objetivo);
  if (!e.porVidas) {
    const exactos = enJuego.filter((j) => sumas.get(j) === e.objetivo);
    for (const j of exactos) marcador[j] = (marcador[j] as number) + 3;
    const resto = enJuego.filter((j) => !exactos.includes(j) && !pasados.includes(j));
    if (resto.length) {
      const cerca = Math.max(...resto.map((j) => sumas.get(j) as number));
      for (const j of resto.filter((x) => sumas.get(x) === cerca)) marcador[j] = (marcador[j] as number) + 1;
    }
    enJuego.forEach((j) => {
      const gana = (marcador[j] as number) - (e.marcador[j] as number);
      if (gana) eventos.push({ tipo: 'PUNTOS', jugador: j, puntos: gana });
    });
  } else {
    let pierden = pasados;
    if (!pierden.length) {
      const lejos = (j: number) => e.objetivo - (sumas.get(j) as number);
      const max = Math.max(...enJuego.map(lejos));
      pierden = enJuego.every((j) => lejos(j) === max) ? [] : enJuego.filter((j) => lejos(j) === max);
    }
    for (const j of pierden) {
      marcador[j] = (marcador[j] as number) - 1;
      eventos.push({ tipo: 'PIERDE_VIDA', jugador: j, vidas: marcador[j], pasado: pasados.includes(j) });
      if ((marcador[j] as number) <= 0) eventos.push({ tipo: 'ELIMINADO', jugador: j });
    }
  }
  const { objetivo, azar } = siguienteObjetivo(e.azar);
  let estado: EstadoCazador = { ...e, marcador, objetivo, azar, ronda: e.ronda + 1 };
  if (!e.porVidas) {
    const llegan = enJuego.filter((j) => (marcador[j] as number) >= PUNTOS_PARA_GANAR);
    if (llegan.length) {
      const max = Math.max(...llegan.map((j) => marcador[j] as number));
      estado = cerrar(estado, llegan.filter((j) => marcador[j] === max), eventos);
    }
  } else {
    const quedan = vivos(estado);
    if (quedan.length === 1) estado = cerrar(estado, quedan, eventos);
    else if (quedan.length === 0) estado = cerrar(estado, enJuego, eventos);
  }
  return { estado, eventos };
}
