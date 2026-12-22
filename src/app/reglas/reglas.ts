/**
 * Duración estimada de cada modo, en rondas de 3 flechas. Los textos de las reglas (resumen del README, con
 * las aclaraciones decididas el 21-12-2026) están en los diccionarios (`i18n/es.ts`, `reglas`).
 *
 * Las duraciones salen del simulador (`npm run simular -- --partidas 1000`, diana completa de 122 cm):
 * mediana y percentil 90 por nivel. Si cambian las reglas de un motor, vuelve a simular y actualízalas.
 */
import type { Juego } from '../../motores';
import type { Traductor } from '../i18n/traductor';

/** Rondas de una partida: la mediana y hasta dónde llega 9 de cada 10. */
export interface Duracion {
  mediana: number;
  p90: number;
}

/** Duración por nivel (principiante, club, avanzado y élite) para un número de jugadores o una variante. */
export interface FilaDuracion {
  /** Jugadores a los que se refiere (para elegir la fila al crear un reto). */
  jugadores: number;
  variante?: 'RAPIDO' | 'LARGO';
  niveles: [Duracion, Duracion, Duracion, Duracion];
}

const d = (...n: number[]): [Duracion, Duracion, Duracion, Duracion] => [
  { mediana: n[0] as number, p90: n[1] as number },
  { mediana: n[2] as number, p90: n[3] as number },
  { mediana: n[4] as number, p90: n[5] as number },
  { mediana: n[6] as number, p90: n[7] as number },
];

export const DURACIONES: Record<Juego, FilaDuracion[]> = {
  CRICKET: [
    { jugadores: 2, niveles: d(15, 20, 11, 15, 10, 12, 9, 10) },
  ],
  BATALLA_NAVAL: [
    { jugadores: 2, niveles: d(8, 13, 7, 10, 6, 9, 6, 8) },
  ],
  ESCALERA: [
    { jugadores: 2, variante: 'RAPIDO', niveles: d(35, 45, 23, 29, 16, 20, 12, 14) },
    { jugadores: 4, variante: 'RAPIDO', niveles: d(37, 44, 24, 28, 17, 19, 13, 14) },
    { jugadores: 2, variante: 'LARGO', niveles: d(59, 71, 39, 46, 28, 33, 21, 24) },
    { jugadores: 4, variante: 'LARGO', niveles: d(61, 69, 40, 45, 28, 32, 21, 24) },
  ],
  POKER: [
    { jugadores: 2, niveles: d(7, 8, 6, 7, 6, 7, 6, 6) },
    { jugadores: 3, niveles: d(13, 15, 11, 13, 9, 12, 9, 11) },
    { jugadores: 4, niveles: d(18, 20, 15, 17, 12, 14, 10, 12) },
  ],
  CAZADOR: [
    { jugadores: 2, niveles: d(10, 14, 8, 11, 6, 8, 5, 7) },
    { jugadores: 3, niveles: d(7, 8, 7, 8, 7, 9, 8, 11) },
    { jugadores: 4, niveles: d(9, 11, 8, 10, 8, 11, 9, 12) },
  ],
  ASESINO: [
    { jugadores: 4, niveles: d(3, 6, 3, 5, 3, 5, 3, 4) },
  ],
};

/** «1 contra 1», «3 jugadores», «Rápida, 2 contra 2»… */
export function etiquetaDuracion(i18n: Traductor, juego: Juego, f: FilaDuracion): string {
  const enfrentados = juego === 'CRICKET' || juego === 'BATALLA_NAVAL' || juego === 'ESCALERA';
  const jugadores = enfrentados
    ? i18n.t(f.jugadores === 4 ? 'comun.dosContraDos' : 'comun.unoContraUno')
    : i18n.t('comun.jugadores', { n: f.jugadores });
  return f.variante ? i18n.t(f.variante === 'RAPIDO' ? 'reglas.rapida' : 'reglas.larga', { jugadores }) : jugadores;
}

/** Duración en una frase para un reto concreto: de la mediana del nivel más alto a la del más bajo. */
export function duracionResumen(i18n: Traductor, juego: Juego, jugadores?: number, variante?: string): string {
  const filas = DURACIONES[juego].filter(
    (f) => (jugadores === undefined || f.jugadores === jugadores) && (variante === undefined || !f.variante || f.variante === variante),
  );
  const fila = filas[0] ?? DURACIONES[juego][0];
  if (!fila) return '';
  const medianas = fila.niveles.map((n) => n.mediana);
  const min = Math.min(...medianas);
  const max = Math.max(...medianas);
  return min === max ? i18n.t('reglas.unasRondas', { n: min }) : i18n.t('reglas.entreRondas', { min, max });
}
