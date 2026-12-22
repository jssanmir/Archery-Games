import { describe, expect, it } from 'vitest';
import { JUEGOS } from '../../motores';
import { ESPANOL } from '../i18n/traductor';
import { DURACIONES, duracionResumen, etiquetaDuracion } from './reglas';

describe('reglas', () => {
  it('hay reglas y duración para cada modo y número de jugadores', () => {
    for (const j of JUEGOS) {
      const filas = DURACIONES[j.juego];
      for (const n of j.jugadores) expect(filas.some((f) => f.jugadores === n)).toBe(true);
      for (const f of filas) for (const d of f.niveles) expect(d.p90).toBeGreaterThanOrEqual(d.mediana);
    }
  });

  it('resume la duración para el reto que se crea', () => {
    expect(duracionResumen(ESPANOL, 'CRICKET')).toBe('de 9 a 15 rondas según el nivel');
    expect(duracionResumen(ESPANOL, 'ESCALERA', 4, 'LARGO')).toBe('de 21 a 61 rondas según el nivel');
    expect(duracionResumen(ESPANOL, 'POKER', 3)).toBe('de 9 a 13 rondas según el nivel');
    expect(duracionResumen(ESPANOL, 'ASESINO')).toBe('unas 3 rondas');
  });

  it('nombra cada fila de la tabla de duraciones', () => {
    expect(DURACIONES.ESCALERA.map((f) => etiquetaDuracion(ESPANOL, 'ESCALERA', f))).toEqual([
      'Rápida, 1 contra 1',
      'Rápida, 2 contra 2',
      'Larga, 1 contra 1',
      'Larga, 2 contra 2',
    ]);
    expect(DURACIONES.POKER.map((f) => etiquetaDuracion(ESPANOL, 'POKER', f))).toEqual(['2 jugadores', '3 jugadores', '4 jugadores']);
  });
});
