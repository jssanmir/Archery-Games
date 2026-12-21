/**
 * Batalla Naval (1 vs 1). Cada jugador esconde 3 barcos en anillos distintos: Portaaviones (3 impactos),
 * Submarino (2) y Lancha (1). Cada uno tira a los barcos del rival; solo el dueño conoce sus barcos, así que
 * su móvil contesta a cada flecha del rival con Agua, Tocado o Hundido. Gana quien hunde los 3 barcos rivales.
 *
 * Sorteo equilibrado: la partida fija una suma de anillos y cada jugador sortea sus barcos (en su móvil, en
 * secreto) con una suma de anillos a 1 como mucho de ella, así los tableros son de dificultad parecida.
 */
import { Azar } from './azar';
import { anillo, anillosImpresos, cerrar, type EstadoBase, type Evento, type Resultado, type Tanda, type TipoDiana, validarTanda } from './comun';

export const BARCOS = [
  { nombre: 'PORTAAVIONES', tamano: 3 },
  { nombre: 'SUBMARINO', tamano: 2 },
  { nombre: 'LANCHA', tamano: 1 },
] as const;

export type Disparo = 'AGUA' | 'TOCADO' | 'HUNDIDO';

export interface ConfigBatallaNaval {
  diana: TipoDiana;
  /** Barcos solo del 5 al 10. */
  dianaAmable?: boolean;
  semilla: number;
}

export interface Barco {
  anillo: number;
  tamano: number;
}

/** Lo que solo ve el dueño del tablero. */
export interface SecretoBatallaNaval {
  barcos: Barco[];
}

/** La respuesta de un jugador a la tanda del rival: un resultado por flecha. */
export interface RespuestaBatallaNaval {
  disparos: Disparo[];
}

export interface EstadoBatallaNaval extends EstadoBase {
  juego: 'BATALLA_NAVAL';
  /** Anillos donde puede haber barcos. */
  anillos: number[];
  /** Suma de anillos de referencia para el sorteo equilibrado. */
  suma: number;
  /** Impactos recibidos en cada anillo del tablero de cada jugador: tocados[dueño][anillo]. */
  tocados: Record<string, number>[];
  /** Barcos hundidos de cada jugador. */
  hundidos: number[];
  /** Resultados de cada ronda: disparos[ronda-1][tirador]. */
  historial: Disparo[][][];
}

export function anillosPosibles(config: ConfigBatallaNaval): number[] {
  return anillosImpresos(config.diana).filter((a) => !config.dianaAmable || a >= 5);
}

function sortear(anillos: number[], azar: Azar): Barco[] {
  const elegidos = azar.muestra(anillos, BARCOS.length);
  return BARCOS.map((b, i) => ({ anillo: elegidos[i] as number, tamano: b.tamano }));
}

const sumaDe = (barcos: Barco[]) => barcos.reduce((s, b) => s + b.anillo, 0);

export function crear(config: ConfigBatallaNaval): EstadoBatallaNaval {
  const anillos = anillosPosibles(config);
  if (anillos.length < BARCOS.length) throw new Error('La diana no tiene anillos para 3 barcos');
  return {
    juego: 'BATALLA_NAVAL',
    ronda: 1,
    fase: 'JUGANDO',
    empatados: [],
    ganador: null,
    jugadores: 2,
    anillos,
    suma: sumaDe(sortear(anillos, new Azar(config.semilla))),
    tocados: [{}, {}],
    hundidos: [0, 0],
    historial: [],
  };
}

/**
 * Sortea los barcos de un jugador con su propio azar (que no conoce el rival), con una suma de anillos a 1
 * como mucho de la de la partida.
 */
export function crearSecreto(e: EstadoBatallaNaval, semillaPropia: number): SecretoBatallaNaval {
  const azar = new Azar(semillaPropia);
  for (let i = 0; i < 500; i++) {
    const barcos = sortear(e.anillos, azar);
    if (Math.abs(sumaDe(barcos) - e.suma) <= 1) return { barcos };
  }
  return { barcos: sortear(e.anillos, azar) };
}

export function validarSecreto(e: EstadoBatallaNaval, s: SecretoBatallaNaval): boolean {
  const anillos = s.barcos.map((b) => b.anillo);
  return (
    s.barcos.length === BARCOS.length &&
    new Set(anillos).size === BARCOS.length &&
    anillos.every((a) => e.anillos.includes(a)) &&
    BARCOS.every((b, i) => s.barcos[i]?.tamano === b.tamano)
  );
}

/** Lo que contesta el dueño de {@code secreto} (jugador {@code yo}) a la tanda del rival. */
export function responder(e: EstadoBatallaNaval, secreto: SecretoBatallaNaval, yo: number, tandaRival: Tanda): RespuestaBatallaNaval {
  validarTanda(tandaRival);
  const tocados = { ...(e.tocados[yo] ?? {}) };
  const disparos = tandaRival.map((f): Disparo => {
    const a = anillo(f.valor);
    const barco = secreto.barcos.find((b) => b.anillo === a);
    const antes = tocados[String(a)] ?? 0;
    if (!barco || antes >= barco.tamano) return 'AGUA';
    tocados[String(a)] = antes + 1;
    return antes + 1 === barco.tamano ? 'HUNDIDO' : 'TOCADO';
  });
  return { disparos };
}

/**
 * Aplica la ronda: {@code respuestas[j]} es lo que contestó el jugador j a la tanda de su rival.
 */
export function resolver(
  e: EstadoBatallaNaval,
  tandas: readonly Tanda[],
  respuestas: readonly RespuestaBatallaNaval[],
): Resultado<EstadoBatallaNaval> {
  if (e.fase !== 'JUGANDO') throw new Error('La partida no está en juego');
  if (tandas.length !== 2 || respuestas.length !== 2) throw new Error('Faltan tandas o respuestas');
  const eventos: Evento[] = [];
  const tocados = e.tocados.map((t) => ({ ...t }));
  const hundidos = [...e.hundidos];
  const ronda: Disparo[][] = [[], []];
  for (const tirador of [0, 1]) {
    const dueno = 1 - tirador;
    const tanda = tandas[tirador] as Tanda;
    validarTanda(tanda);
    const disparos = (respuestas[dueno] as RespuestaBatallaNaval).disparos;
    if (disparos.length !== tanda.length) throw new Error('La respuesta no cuadra con la tanda');
    tanda.forEach((f, i) => {
      const d = disparos[i] as Disparo;
      const a = anillo(f.valor);
      if (d !== 'AGUA') tocados[dueno]![String(a)] = (tocados[dueno]![String(a)] ?? 0) + 1;
      if (d === 'HUNDIDO') hundidos[dueno] = (hundidos[dueno] as number) + 1;
      ronda[tirador]!.push(d);
      eventos.push({ tipo: d, jugador: tirador, anillo: a });
    });
  }
  let estado: EstadoBatallaNaval = { ...e, tocados, hundidos, ronda: e.ronda + 1, historial: [...e.historial, ronda] };
  const ganan = [0, 1].filter((j) => (hundidos[1 - j] as number) >= BARCOS.length);
  if (ganan.length) estado = cerrar(estado, ganan, eventos);
  return { estado, eventos };
}
