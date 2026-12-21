/**
 * Poker de Flechas (2 a 4, todos contra todos). Cada tanda es una mano: Trío (25 de daño), Escalera (20),
 * Pareja (10 + la flecha suelta) o Carta Alta (la flecha más alta). Un fallo nunca forma jugada.
 * A 2 jugadores cada uno hace su daño al otro; a 3 o 4, la mejor mano hace su daño a la peor (un empate se
 * rompe por la suma de la tanda; si sigue, atacan o reciben todos los empatados). Gana el último con vida.
 */
import { anillo, cerrar, comprobarTandas, type EstadoBase, type Evento, type Resultado, type Tanda } from './comun';

export const VIDA_INICIAL = 100;

export type TipoMano = 'TRIO' | 'ESCALERA' | 'PAREJA' | 'CARTA_ALTA';

const RANGO: Record<TipoMano, number> = { TRIO: 4, ESCALERA: 3, PAREJA: 2, CARTA_ALTA: 1 };

export interface Mano {
  tipo: TipoMano;
  dano: number;
  /** Suma de la tanda: desempata dos manos del mismo tipo. */
  suma: number;
}

export interface ConfigPoker {
  jugadores: number;
}

export interface EstadoPoker extends EstadoBase {
  juego: 'POKER';
  vida: number[];
}

export function crear(config: ConfigPoker): EstadoPoker {
  if (config.jugadores < 2 || config.jugadores > 4) throw new Error('Poker es de 2 a 4 jugadores');
  return {
    juego: 'POKER',
    ronda: 1,
    fase: 'JUGANDO',
    empatados: [],
    ganador: null,
    jugadores: config.jugadores,
    vida: Array.from({ length: config.jugadores }, () => VIDA_INICIAL),
  };
}

/** Clasifica una tanda de 3 flechas. */
export function mano(tanda: Tanda): Mano {
  const anillos = tanda.map((f) => anillo(f.valor));
  const suma = anillos.reduce((s, a) => s + a, 0);
  const buenas = anillos.filter((a) => a > 0);
  const alta = buenas.length ? Math.max(...buenas) : 0;
  if (buenas.length === 3) {
    const [a, b, c] = [...buenas].sort((x, y) => x - y) as [number, number, number];
    if (a === b && b === c) return { tipo: 'TRIO', dano: 25, suma };
    if (b === a + 1 && c === b + 1) return { tipo: 'ESCALERA', dano: 20, suma };
    if (a === b || b === c) return { tipo: 'PAREJA', dano: 10 + (a === b ? c : a), suma };
  }
  return { tipo: 'CARTA_ALTA', dano: alta, suma };
}

/** Positivo si la mano a es mejor que la b; 0 si empatan (mismo tipo y misma suma). */
export function comparar(a: Mano, b: Mano): number {
  return RANGO[a.tipo] - RANGO[b.tipo] || a.suma - b.suma;
}

export function vivos(e: EstadoPoker): number[] {
  return e.vida.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0);
}

/** {@code tandas[j]}: la de cada jugador; null en los eliminados. */
export function resolver(e: EstadoPoker, tandas: readonly (Tanda | null)[]): Resultado<EstadoPoker> {
  if (e.fase !== 'JUGANDO') throw new Error('La partida no está en juego');
  const enJuego = vivos(e);
  comprobarTandas(tandas, e.vida.map((v) => v > 0));
  const eventos: Evento[] = [];
  const manos = new Map<number, Mano>(enJuego.map((j) => [j, mano(tandas[j] as Tanda)]));
  manos.forEach((m, j) => eventos.push({ tipo: 'MANO', jugador: j, mano: m.tipo, dano: m.dano }));
  const vida = [...e.vida];
  const golpe = (de: number, a: number) => {
    const d = (manos.get(de) as Mano).dano;
    if (d <= 0) return;
    vida[a] = (vida[a] as number) - d;
    eventos.push({ tipo: 'DANO', jugador: de, a, dano: d });
  };
  if (enJuego.length === 2) {
    const [a, b] = enJuego as [number, number];
    golpe(a, b);
    golpe(b, a);
  } else {
    const lista = [...manos.entries()];
    const mejor = lista.reduce((m, [, x]) => (comparar(x, m) > 0 ? x : m), (lista[0] as [number, Mano])[1]);
    const peor = lista.reduce((m, [, x]) => (comparar(x, m) < 0 ? x : m), (lista[0] as [number, Mano])[1]);
    if (comparar(mejor, peor) !== 0) {
      const atacan = lista.filter(([, x]) => comparar(x, mejor) === 0).map(([j]) => j);
      const reciben = lista.filter(([, x]) => comparar(x, peor) === 0).map(([j]) => j);
      for (const de of atacan) for (const a of reciben) golpe(de, a);
    } else {
      eventos.push({ tipo: 'SIN_DANO' });
    }
  }
  let estado: EstadoPoker = { ...e, vida, ronda: e.ronda + 1 };
  for (const j of enJuego) if ((vida[j] as number) <= 0) eventos.push({ tipo: 'ELIMINADO', jugador: j });
  const quedan = vivos(estado);
  if (quedan.length === 1) estado = cerrar(estado, quedan, eventos);
  else if (quedan.length === 0) estado = cerrar(estado, enJuego, eventos);
  return { estado, eventos };
}
