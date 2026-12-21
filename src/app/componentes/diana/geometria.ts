/**
 * Geometría de la diana WA, copiada de ArcheryTrack (frontend/src/app/models/desviacion.ts) para
 * que las posiciones que se suben sean las mismas: en anchos de zona (1/10 del radio), X a la
 * derecha, Y hacia arriba.
 */
/** Dónde cayó una flecha, en anillos desde el centro (el borde exterior del 1 está a 10). */
export interface Posicion {
  x: number;
  y: number;
  /** Diana triple: 0 arriba, 1 en medio, 2 abajo. */
  spot?: number;
}

/** Máximo que admite el backend de ArcheryTrack. */
export const DESVIACION_MAXIMA = 15;

/** Radio del círculo con el que se marca una flecha (en zonas): si toca la línea, cuenta la mayor. */
export const RADIO_MARCA = 0.2;

/** Triple vertical: centros de los spots separados 11 zonas. */
export const SEPARACION_TRIPLE = 11;
export const SPOTS_TRIPLE = 3;

/**
 * Valor según la distancia al centro: X dentro de media zona, 10 hasta 1… 1 hasta 10 y M fuera; en
 * las reducidas (`minimo` > 1), fuera de la última zona impresa es fallo.
 */
export function valorPorPosicion({ x, y }: Posicion, radio = 0, minimo = 1): string {
  const r = Math.max(0, Math.hypot(x, y) - radio);
  if (r <= 0.5) return 'X';
  if (r > 11 - minimo) return 'M';
  return String(10 - Math.max(0, Math.ceil(r) - 1));
}

/** Radio de la última zona impresa. */
export function radioImpreso(minimo = 1): number {
  return 11 - minimo;
}

export function centroSpot(spot: number | null | undefined): number {
  return (1 - (spot ?? 1)) * SEPARACION_TRIPLE;
}

export function spotMasCercano(y: number): number {
  return Math.max(0, Math.min(SPOTS_TRIPLE - 1, Math.round(1 - y / SEPARACION_TRIPLE)));
}
