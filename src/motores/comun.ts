/**
 * Tipos y reglas comunes a los seis modos. Los motores son funciones puras sobre un estado JSON plano:
 * con el mismo estado y las mismas tandas dan siempre lo mismo, así todos los móviles de un reto calculan
 * el mismo resultado sin que el servidor conozca las reglas.
 */

/** Valor de una flecha tal como lo apunta ArcheryTrack. La X vale 10 y M es fallo (0). */
export type Valor = 'X' | '10' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2' | '1' | 'M';

export const VALORES: readonly Valor[] = ['X', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', 'M'];

/** Anillo de una flecha: 10 a 1, y 0 si es fallo. La X es un 10 en todos los modos. */
export function anillo(v: Valor): number {
  if (v === 'X') return 10;
  if (v === 'M') return 0;
  return Number(v);
}

export function esValor(v: unknown): v is Valor {
  return typeof v === 'string' && (VALORES as readonly string[]).includes(v);
}

/**
 * Una flecha apuntada. {@code distancia}: distancia al centro en anillos (0 en el centro, 10 en el borde),
 * si se marcó tocando la diana; sirve para desempatar dos flechas del mismo valor.
 */
export interface Flecha {
  valor: Valor;
  distancia?: number | null;
}

/** Las 3 flechas de un jugador en una ronda, en el orden en que se apuntaron. */
export type Tanda = readonly Flecha[];

export const FLECHAS_POR_TANDA = 3;

export type Juego = 'CRICKET' | 'BATALLA_NAVAL' | 'ESCALERA' | 'POKER' | 'CAZADOR' | 'ASESINO';

/** Dianas de ArcheryTrack que se pueden usar y sus anillos impresos. */
export type TipoDiana = 'COMPLETA_40' | 'TRIPLE_40' | 'COMPLETA_122' | 'REDUCIDA_80';

export function anillosImpresos(diana: TipoDiana): number[] {
  const minimo = diana === 'TRIPLE_40' ? 6 : diana === 'REDUCIDA_80' ? 5 : 1;
  const r: number[] = [];
  for (let a = 10; a >= minimo; a--) r.push(a);
  return r;
}

/**
 * Fase de la partida. En DESEMPATE los jugadores de {@code empatados} tiran una flecha cada uno: gana la de
 * más valor y, si valen lo mismo, la más cercana al centro.
 */
export type Fase = 'JUGANDO' | 'DESEMPATE' | 'TERMINADA';

/** Campos que tienen los estados de todos los modos. */
export interface EstadoBase {
  juego: Juego;
  /** Ronda que se va a jugar (empieza en 1). */
  ronda: number;
  fase: Fase;
  /** Jugadores (índices desde 0) empatados que tiran la flecha de desempate. */
  empatados: number[];
  /** Ganador al terminar (índice del jugador o, en Escalera 2 vs 2, del primer jugador del equipo ganador). */
  ganador: number | null;
  /** Número de jugadores. */
  jugadores: number;
}

/** Algo que pasó al resolver una ronda, para enseñarlo y que suene. */
export interface Evento {
  tipo: string;
  jugador?: number;
  [dato: string]: unknown;
}

export interface Resultado<E> {
  estado: E;
  eventos: Evento[];
}

/** Valida una tanda: entre 1 y 3 flechas con valores de ArcheryTrack. */
export function validarTanda(t: Tanda | null | undefined): void {
  if (!t || t.length === 0 || t.length > FLECHAS_POR_TANDA) throw new Error('Una tanda tiene de 1 a 3 flechas');
  for (const f of t) if (!esValor(f.valor)) throw new Error(`Valor no válido: ${String(f.valor)}`);
}

/**
 * Cierra la partida con un ganador o, si hay varios candidatos, pasa a la flecha de desempate entre ellos.
 */
export function cerrar<E extends EstadoBase>(estado: E, candidatos: number[], eventos: Evento[]): E {
  if (candidatos.length === 1) {
    eventos.push({ tipo: 'GANA', jugador: candidatos[0] });
    return { ...estado, fase: 'TERMINADA', ganador: candidatos[0] as number, empatados: [] };
  }
  eventos.push({ tipo: 'DESEMPATE', empatados: candidatos });
  return { ...estado, fase: 'DESEMPATE', empatados: [...candidatos], ganador: null };
}

/**
 * Resuelve una flecha de desempate de cada empatado ({@code flechas[i]} es la de {@code estado.empatados[i]}).
 * Gana la de más valor; con el mismo valor, la más cercana al centro (si se sabe). Si siguen empatados, otra.
 */
export function resolverDesempate<E extends EstadoBase>(estado: E, flechas: readonly Flecha[]): Resultado<E> {
  if (estado.fase !== 'DESEMPATE') throw new Error('No hay desempate en juego');
  if (flechas.length !== estado.empatados.length) throw new Error('Falta la flecha de algún empatado');
  const eventos: Evento[] = [];
  const mejorValor = Math.max(...flechas.map((f) => anillo(f.valor)));
  let quedan = estado.empatados.filter((_, i) => anillo((flechas[i] as Flecha).valor) === mejorValor);
  if (quedan.length > 1) {
    const dist = (j: number) => {
      const d = flechas[estado.empatados.indexOf(j)]?.distancia;
      return d === null || d === undefined ? Number.POSITIVE_INFINITY : d;
    };
    const mejor = Math.min(...quedan.map(dist));
    if (Number.isFinite(mejor)) quedan = quedan.filter((j) => dist(j) === mejor);
  }
  eventos.push({ tipo: 'FLECHAS_DESEMPATE', valores: flechas.map((f) => f.valor) });
  return { estado: cerrar(estado, quedan, eventos), eventos };
}

/** Comprueba que llegan las tandas de todos los jugadores que tiran (null en los que no tiran). */
export function comprobarTandas(tandas: readonly (Tanda | null)[], tiran: readonly boolean[]): void {
  if (tandas.length !== tiran.length) throw new Error('Hace falta una tanda por jugador');
  tandas.forEach((t, i) => {
    if (tiran[i]) validarTanda(t);
  });
}
