/**
 * Reglas de cada modo para consultarlas en la app (resumen del README, con las aclaraciones decididas el
 * 21-12-2026) y duración estimada en rondas de 3 flechas.
 *
 * Las duraciones salen del simulador (`npm run simular -- --partidas 1000`, diana completa de 122 cm):
 * mediana y percentil 90 por nivel. Si cambian las reglas de un motor, vuelve a simular y actualízalas.
 */
import type { Juego } from '../../motores';

export const NIVELES = ['Principiante', 'Club', 'Avanzado', 'Élite'] as const;

/** Rondas de una partida: la mediana y hasta dónde llega 9 de cada 10. */
export interface Duracion {
  mediana: number;
  p90: number;
}

/** Duración por nivel (en el orden de NIVELES) para un número de jugadores o una variante. */
export interface FilaDuracion {
  etiqueta: string;
  /** Jugadores a los que se refiere (para elegir la fila al crear un reto). */
  jugadores?: number;
  variante?: string;
  niveles: [Duracion, Duracion, Duracion, Duracion];
}

export interface Reglas {
  juego: Juego;
  objetivo: string;
  preparacion: string[];
  ronda: string[];
  victoria: string[];
  /** Casos especiales decididos. */
  aclaraciones: string[];
  duracion: FilaDuracion[];
}

const d = (...n: number[]): [Duracion, Duracion, Duracion, Duracion] => [
  { mediana: n[0] as number, p90: n[1] as number },
  { mediana: n[2] as number, p90: n[3] as number },
  { mediana: n[4] as number, p90: n[5] as number },
  { mediana: n[6] as number, p90: n[7] as number },
];

/** Reglas comunes a todos los modos. */
export const GENERALES: string[] = [
  'Cada arquero apunta sus propias flechas en su móvil. La ronda se resuelve cuando han tirado todos.',
  'La X vale 10 en todos los modos y un fallo (M) vale 0.',
  'Con diana reducida (triple de 40 cm: 6 a 10; reducida de 80 cm: 5 a 10) el modo usa solo los anillos impresos.',
  'Si dos jugadores ganan o caen en la misma ronda, cada uno tira una flecha de desempate: gana la de más valor y, si valen lo mismo, la más cercana al centro. Si siguen empatados, otra flecha.',
];

export const REGLAS: Record<Juego, Reglas> = {
  CRICKET: {
    juego: 'CRICKET',
    objetivo: 'Cerrar los anillos del 10 al 5 antes que tu rival y con al menos tantos puntos como él.',
    preparacion: ['1 contra 1. Cuentan los anillos del 5 al 10; del 1 al 4 y los fallos no hacen nada.'],
    ronda: [
      'Con 3 impactos en un anillo (en una o varias rondas) lo abres.',
      'Cada impacto más en un anillo que tienes abierto y tu rival aún no ha cerrado suma su valor (un 8 suma 8 puntos).',
      'Cuando tu rival también hace sus 3 impactos en ese anillo, queda cerrado para los dos y ya no puntúa.',
    ],
    victoria: [
      'Gana el primero que tiene todos los anillos cerrados y una puntuación igual o mayor que la del rival.',
      'Hay un límite de rondas (20 si no se cambia al crear el reto). Al llegar, gana quien más puntos tenga.',
    ],
    aclaraciones: [
      'En la tanda que abre un anillo, las flechas que sobran ya puntúan: con 2 impactos en el 8, un 8-8-8 lo abre y suma 16.',
      'Los dos tiráis a la vez: una flecha puntúa si tu rival no tenía ese anillo cerrado al empezar la ronda.',
    ],
    duracion: [{ etiqueta: '1 contra 1', jugadores: 2, niveles: d(15, 20, 11, 15, 10, 12, 9, 10) }],
  },
  BATALLA_NAVAL: {
    juego: 'BATALLA_NAVAL',
    objetivo: 'Hundir los 3 barcos que tu rival tiene escondidos en los anillos de su diana.',
    preparacion: [
      '1 contra 1. Tu móvil esconde 3 barcos en anillos distintos de tu diana: portaaviones (3 impactos), submarino (2) y lancha (1). Solo tú los ves.',
      'Por defecto van del 1 al 10. Con «diana amable», solo del 5 al 10.',
      'Cada tablero tiene su sorteo, pero equilibrado: la suma de los anillos de los barcos es parecida en los dos.',
    ],
    ronda: [
      'Tiras 3 flechas a tu diana: cada anillo que tocas es un disparo al tablero del rival.',
      'Cada flecha es agua, tocado o hundido. Un impacto en un barco ya hundido es agua.',
    ],
    victoria: ['Gana el primero que hunde los 3 barcos del rival.'],
    aclaraciones: ['Si los dos hundís el último barco en la misma ronda, flecha de desempate.'],
    duracion: [{ etiqueta: '1 contra 1', jugadores: 2, niveles: d(8, 13, 7, 10, 6, 9, 6, 8) }],
  },
  ESCALERA: {
    juego: 'ESCALERA',
    objetivo: 'Bajar la escalera, del 10 al 5 (rápida) o al 1 (larga), antes que tu rival.',
    preparacion: ['1 contra 1, o 2 contra 2 por equipos que comparten escalera.'],
    ronda: [
      'Para pasar un escalón necesitas 3 impactos en ese anillo (6 en 2 contra 2).',
      'La app mira tus 3 flechas en el orden en que las apuntas.',
      'Racha: si cierras tu escalón y en la misma tanda das en el siguiente, quitas 1 impacto al escalón actual del rival.',
    ],
    victoria: ['Gana quien completa primero el último escalón.'],
    aclaraciones: [
      'Las flechas que sobran al cerrar un escalón cuentan para el siguiente y además activan la racha.',
      'Si el rival tiene 0 impactos en su escalón, el ataque se pierde: nunca se baja de escalón.',
      'En 2 contra 2 los compañeros tiran a la vez y la app usa el orden (uno u otro primero) que más avanza al equipo.',
      'En 2 contra 2, el desempate lo tira el primer jugador de cada equipo.',
    ],
    duracion: [
      { etiqueta: 'Rápida, 1 contra 1', jugadores: 2, variante: 'RAPIDO', niveles: d(35, 45, 23, 29, 16, 20, 12, 14) },
      { etiqueta: 'Rápida, 2 contra 2', jugadores: 4, variante: 'RAPIDO', niveles: d(37, 44, 24, 28, 17, 19, 13, 14) },
      { etiqueta: 'Larga, 1 contra 1', jugadores: 2, variante: 'LARGO', niveles: d(59, 71, 39, 46, 28, 33, 21, 24) },
      { etiqueta: 'Larga, 2 contra 2', jugadores: 4, variante: 'LARGO', niveles: d(61, 69, 40, 45, 28, 32, 21, 24) },
    ],
  },
  POKER: {
    juego: 'POKER',
    objetivo: 'Ser el último con vida. Cada tanda es una mano de poker que quita vida a los demás.',
    preparacion: ['De 2 a 4 jugadores. Todos empezáis con 100 de vida.'],
    ronda: [
      'Trío (7-7-7): 25 de daño.',
      'Escalera (tres anillos seguidos en cualquier orden, como 8-6-7): 20 de daño.',
      'Pareja (9-9-4): 10 más la flecha suelta (14 en el ejemplo).',
      'Carta alta: el valor de la flecha más alta.',
      'A 2 jugadores, cada uno hace su daño al otro. A 3 o 4, la mejor mano hace su daño a la peor.',
    ],
    victoria: ['Gana el último que conserva vida.'],
    aclaraciones: [
      'Un fallo nunca forma jugada: M-M-9 es carta alta (9) y M-M-M no hace daño.',
      'La X es un 10: X-10 es pareja de 10, y 10-9-8 o 1-2-3 son escalera.',
      'Si los dos últimos llegáis a 0 en la misma ronda, flecha de desempate.',
      'A 3 o 4, un empate en la mejor o la peor mano se rompe por la suma de la tanda. Si sigue, atacan o reciben todos los empatados.',
    ],
    duracion: [
      { etiqueta: '2 jugadores', jugadores: 2, niveles: d(7, 8, 6, 7, 6, 7, 6, 6) },
      { etiqueta: '3 jugadores', jugadores: 3, niveles: d(13, 15, 11, 13, 9, 12, 9, 11) },
      { etiqueta: '4 jugadores', jugadores: 4, niveles: d(18, 20, 15, 17, 12, 14, 10, 12) },
    ],
  },
  CAZADOR: {
    juego: 'CAZADOR',
    objetivo: 'Sumar con tus 3 flechas el número exacto de cada ronda, sin pasarte.',
    preparacion: ['De 2 a 4 jugadores. Cada ronda la app saca un número objetivo entre 15 y 27.'],
    ronda: [
      'Tiras 3 flechas y se suman.',
      'A 2 jugadores: clavar el número da 3 puntos. Si no lo clavas pero no te pasas, ganas 1 punto si eres el más cercano, o si el otro lo ha clavado. Si te pasas, nada.',
      'A 3 o 4 jugadores: empezáis con 3 vidas. Si alguien se pasa, pierden una vida solo los que se pasan. Si nadie se pasa, la pierde el más lejano.',
    ],
    victoria: ['A 2 jugadores gana el primero que llega a 10 puntos. A 3 o 4, el último con vidas.'],
    aclaraciones: [
      'Si los dos clavan el número, 3 puntos cada uno. Si empatan como más cercanos sin pasarse, 1 punto cada uno.',
      'A 3 o 4, si hay varios igual de lejos, pierden vida todos ellos.',
    ],
    duracion: [
      { etiqueta: '2 jugadores', jugadores: 2, niveles: d(10, 14, 8, 11, 6, 8, 5, 7) },
      { etiqueta: '3 jugadores', jugadores: 3, niveles: d(7, 8, 7, 8, 7, 9, 8, 11) },
      { etiqueta: '4 jugadores', jugadores: 4, niveles: d(9, 11, 8, 10, 8, 11, 9, 12) },
    ],
  },
  ASESINO: {
    juego: 'ASESINO',
    objetivo: 'Ser el último con vidas acertando los anillos secretos de los demás y evitando el tuyo.',
    preparacion: [
      '4 jugadores. ArcheryTrack reparte a cada uno un anillo secreto distinto entre el 5 y el 10 (sobran dos libres). Solo tú ves el tuyo.',
      'Todos empezáis con 3 vidas.',
    ],
    ronda: [
      'Cada flecha que da en el anillo de otro jugador le quita 1 vida, sin decir de quién es.',
      'Si das en tu propio anillo, pierdes tú 1 vida.',
      'Los impactos se aplican todos a la vez al final de la ronda.',
    ],
    victoria: ['Gana el último que mantiene al menos 1 vida.'],
    aclaraciones: [
      'Quien pierde sus 3 vidas queda fuera y ya no tira. Su anillo se revela y queda libre: ya no quita vidas.',
      'Si los últimos caéis en la misma ronda, flecha de desempate.',
    ],
    duracion: [{ etiqueta: '4 jugadores', jugadores: 4, niveles: d(3, 6, 3, 5, 3, 5, 3, 4) }],
  },
};

/** Duración en una frase para un reto concreto: de la mediana del nivel más alto a la del más bajo. */
export function duracionResumen(juego: Juego, jugadores?: number, variante?: string): string {
  const filas = REGLAS[juego].duracion.filter(
    (f) => (jugadores === undefined || f.jugadores === jugadores) && (variante === undefined || !f.variante || f.variante === variante),
  );
  const fila = filas[0] ?? REGLAS[juego].duracion[0];
  if (!fila) return '';
  const medianas = fila.niveles.map((n) => n.mediana);
  const min = Math.min(...medianas);
  const max = Math.max(...medianas);
  return min === max ? `unas ${min} rondas` : `de ${min} a ${max} rondas según el nivel`;
}
