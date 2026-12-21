/**
 * Asesino (Killer), 4 jugadores. Cada uno recibe en secreto un anillo distinto del 5 al 10 (lo reparte
 * ArcheryTrack al empezar el reto) y tiene 3 vidas. Cada flecha en el anillo de alguien le quita 1 vida, también
 * si es el suyo. Solo el dueño sabe cuál es su anillo, así que su móvil contesta cuántos impactos recibió.
 * Quien se queda sin vidas deja de tirar y su anillo se revela y queda libre. Gana el último con vida.
 */
import { anillo, anillosImpresos, cerrar, comprobarTandas, type EstadoBase, type Evento, type Resultado, type Tanda, type TipoDiana } from './comun';

export const VIDAS = 3;

export interface ConfigAsesino {
  diana: TipoDiana;
  jugadores: number;
}

export interface RespuestaAsesino {
  impactos: number;
  /** El anillo, solo cuando su dueño queda eliminado. */
  anillo?: number;
}

export interface EstadoAsesino extends EstadoBase {
  juego: 'ASESINO';
  /** Anillos de los que se reparten en secreto. */
  anillos: number[];
  vidas: number[];
  /** Anillo revelado de cada jugador eliminado (null si sigue vivo). */
  revelados: (number | null)[];
}

/** Anillos que ArcheryTrack reparte (del 5 al 10 impresos en la diana). */
export function anillosParaRepartir(diana: TipoDiana): number[] {
  return anillosImpresos(diana).filter((a) => a >= 5);
}

export function crear(config: ConfigAsesino): EstadoAsesino {
  const anillos = anillosParaRepartir(config.diana);
  if (config.jugadores < 3 || config.jugadores > 4) throw new Error('Asesino es de 4 jugadores');
  if (anillos.length < config.jugadores) throw new Error('La diana no tiene anillos para todos');
  return {
    juego: 'ASESINO',
    ronda: 1,
    fase: 'JUGANDO',
    empatados: [],
    ganador: null,
    jugadores: config.jugadores,
    anillos,
    vidas: Array.from({ length: config.jugadores }, () => VIDAS),
    revelados: Array.from({ length: config.jugadores }, () => null),
  };
}

export function vivos(e: EstadoAsesino): number[] {
  return e.vidas.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0);
}

/** Lo que contesta el jugador {@code yo}, dueño de {@code miAnillo}, a las tandas de la ronda. */
export function responder(e: EstadoAsesino, miAnillo: number, yo: number, tandas: readonly (Tanda | null)[]): RespuestaAsesino {
  const impactos = tandas.reduce((n, t) => n + (t ?? []).filter((f) => anillo(f.valor) === miAnillo).length, 0);
  const quedan = (e.vidas[yo] as number) - impactos;
  return quedan <= 0 ? { impactos, anillo: miAnillo } : { impactos };
}

/** {@code respuestas[j]}: la del jugador j (null en los eliminados). */
export function resolver(
  e: EstadoAsesino,
  tandas: readonly (Tanda | null)[],
  respuestas: readonly (RespuestaAsesino | null)[],
): Resultado<EstadoAsesino> {
  if (e.fase !== 'JUGANDO') throw new Error('La partida no está en juego');
  const enJuego = vivos(e);
  comprobarTandas(tandas, e.vidas.map((v) => v > 0));
  const eventos: Evento[] = [];
  const vidas = [...e.vidas];
  const revelados = [...e.revelados];
  for (const j of enJuego) {
    const r = respuestas[j];
    if (!r) throw new Error('Falta la respuesta de un jugador');
    if (r.impactos > 0) {
      vidas[j] = Math.max(0, (vidas[j] as number) - r.impactos);
      eventos.push({ tipo: 'PIERDE_VIDA', jugador: j, impactos: r.impactos, vidas: vidas[j] });
    }
    if ((vidas[j] as number) <= 0) {
      revelados[j] = r.anillo ?? null;
      eventos.push({ tipo: 'ELIMINADO', jugador: j, anillo: r.anillo ?? null });
    }
  }
  let estado: EstadoAsesino = { ...e, vidas, revelados, ronda: e.ronda + 1 };
  const quedan = vivos(estado);
  if (quedan.length === 1) estado = cerrar(estado, quedan, eventos);
  else if (quedan.length === 0) estado = cerrar(estado, enJuego, eventos);
  return { estado, eventos };
}
