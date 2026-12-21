/**
 * Los seis modos con una misma interfaz, para que la app y el simulador los traten igual:
 * crear la partida, saber quién tira, contestar con el secreto propio (Batalla Naval, Asesino) y resolver la
 * ronda o la flecha de desempate.
 */
import * as asesino from './asesino';
import * as batalla from './batalla-naval';
import * as bot from './bot';
import * as cazador from './cazador';
import * as cricket from './cricket';
import * as escalera from './escalera';
import * as poker from './poker';
import { type EstadoBase, type Flecha, type Juego, type Resultado, type Tanda, type TipoDiana, resolverDesempate } from './comun';

export * from './comun';
export { asesino, batalla, bot, cazador, cricket, escalera, poker };

export type Estado =
  | cricket.EstadoCricket
  | batalla.EstadoBatallaNaval
  | escalera.EstadoEscalera
  | poker.EstadoPoker
  | cazador.EstadoCazador
  | asesino.EstadoAsesino;

/** Configuración de un reto: la misma en todos los móviles. */
export interface ConfigPartida {
  juego: Juego;
  diana: TipoDiana;
  jugadores: number;
  semilla: number;
  /** Cricket: 0 = sin límite. */
  limiteRondas?: number;
  /** Batalla Naval: barcos solo del 5 al 10. */
  dianaAmable?: boolean;
  /** Escalera. */
  modoEscalera?: escalera.ModoEscalera;
}

export interface InfoJuego {
  juego: Juego;
  nombre: string;
  descripcion: string;
  jugadores: readonly number[];
  /** Cada móvil contesta a las tandas con su secreto antes de resolver la ronda. */
  conRespuestas: boolean;
}

export const JUEGOS: readonly InfoJuego[] = [
  { juego: 'CRICKET', nombre: 'Cricket de Diana', descripcion: 'Abre y cierra los anillos del 5 al 10 y puntúa en los que el rival aún no ha cerrado.', jugadores: [2], conRespuestas: false },
  { juego: 'BATALLA_NAVAL', nombre: 'Batalla Naval', descripcion: 'Encuentra y hunde los 3 barcos escondidos en los anillos del rival.', jugadores: [2], conRespuestas: true },
  { juego: 'ESCALERA', nombre: 'Escalera Inteligente', descripcion: 'Baja del 10 al 1 (o al 5) con 3 flechas por escalón; la racha resta al rival.', jugadores: [2, 4], conRespuestas: false },
  { juego: 'POKER', nombre: 'Poker de Flechas', descripcion: 'Cada tanda es una mano: trío, escalera, pareja o carta alta. Quita vida a los demás.', jugadores: [2, 3, 4], conRespuestas: false },
  { juego: 'CAZADOR', nombre: 'El Cazador', descripcion: 'Suma exacta: clava el número objetivo de cada ronda sin pasarte.', jugadores: [2, 3, 4], conRespuestas: false },
  { juego: 'ASESINO', nombre: 'Asesino', descripcion: 'Cada uno tiene un anillo secreto: acierta el de los demás y no el tuyo.', jugadores: [4], conRespuestas: true },
];

export function info(juego: Juego): InfoJuego {
  const i = JUEGOS.find((x) => x.juego === juego);
  if (!i) throw new Error(`Juego desconocido: ${juego}`);
  return i;
}

export function crearPartida(c: ConfigPartida): Estado {
  switch (c.juego) {
    case 'CRICKET':
      return cricket.crear({ diana: c.diana, limiteRondas: c.limiteRondas });
    case 'BATALLA_NAVAL':
      return batalla.crear({ diana: c.diana, dianaAmable: c.dianaAmable, semilla: c.semilla });
    case 'ESCALERA':
      return escalera.crear({ diana: c.diana, modo: c.modoEscalera ?? 'RAPIDO', jugadores: c.jugadores as 2 | 4 });
    case 'POKER':
      return poker.crear({ jugadores: c.jugadores });
    case 'CAZADOR':
      return cazador.crear({ jugadores: c.jugadores, semilla: c.semilla });
    case 'ASESINO':
      return asesino.crear({ diana: c.diana, jugadores: c.jugadores });
  }
}

/** Quién tira en la ronda: todos menos los eliminados; en desempate, solo los empatados. */
export function tiran(e: Estado): boolean[] {
  const todos = Array.from({ length: e.jugadores }, (_, j) => j);
  if (e.fase === 'TERMINADA') return todos.map(() => false);
  if (e.fase === 'DESEMPATE') return todos.map((j) => e.empatados.includes(j));
  switch (e.juego) {
    case 'POKER':
      return e.vida.map((v) => v > 0);
    case 'ASESINO':
      return e.vidas.map((v) => v > 0);
    case 'CAZADOR':
      return e.marcador.map((v) => !e.porVidas || v > 0);
    default:
      return todos.map(() => true);
  }
}

/** Flechas que tira cada jugador esta ronda: 1 en el desempate, 3 si no. */
export function flechasDeLaRonda(e: Estado): number {
  return e.fase === 'DESEMPATE' ? 1 : 3;
}

/** La ronda necesita que el jugador conteste con su secreto antes de resolverse. */
export function necesitaRespuesta(e: Estado, jugador: number): boolean {
  if (e.fase !== 'JUGANDO' || !info(e.juego).conRespuestas) return false;
  return tiran(e)[jugador] === true;
}

/**
 * La respuesta del jugador {@code yo} a las tandas de la ronda, con su secreto (Batalla Naval: sus barcos;
 * Asesino: su anillo, como número).
 */
export function responder(e: Estado, secreto: unknown, yo: number, tandas: readonly (Tanda | null)[]): unknown {
  if (e.juego === 'BATALLA_NAVAL') {
    return batalla.responder(e, secreto as batalla.SecretoBatallaNaval, yo, tandas[1 - yo] as Tanda);
  }
  if (e.juego === 'ASESINO') return asesino.responder(e, Number(secreto), yo, tandas);
  return null;
}

/**
 * Resuelve la ronda con las tandas de todos ({@code null} en los que no tiran) y, si hacen falta, sus
 * respuestas. En desempate, cada tanda es la flecha de un empatado.
 */
export function resolverRonda(e: Estado, tandas: readonly (Tanda | null)[], respuestas: readonly unknown[] = []): Resultado<Estado> {
  if (e.fase === 'DESEMPATE') {
    const flechas = e.empatados.map((j) => {
      const f = tandas[j]?.[0];
      if (!f) throw new Error('Falta la flecha de desempate');
      return f;
    });
    return resolverDesempate<EstadoBase>(e, flechas) as Resultado<Estado>;
  }
  switch (e.juego) {
    case 'CRICKET':
      return cricket.resolver(e, tandas as Tanda[]);
    case 'BATALLA_NAVAL':
      return batalla.resolver(e, tandas as Tanda[], respuestas as batalla.RespuestaBatallaNaval[]);
    case 'ESCALERA':
      return escalera.resolver(e, tandas as Tanda[]);
    case 'POKER':
      return poker.resolver(e, tandas);
    case 'CAZADOR':
      return cazador.resolver(e, tandas);
    case 'ASESINO':
      return asesino.resolver(e, tandas, respuestas as (asesino.RespuestaAsesino | null)[]);
  }
}

/** Una flecha de desempate como tanda de una flecha. */
export function tandaDeDesempate(f: Flecha): Tanda {
  return [f];
}
