import { describe, expect, it } from 'vitest';
import { JUEGOS } from '../../motores';
import { REGLAS, duracionResumen } from './reglas';

describe('reglas', () => {
  it('hay reglas y duración para cada modo y número de jugadores', () => {
    for (const j of JUEGOS) {
      const r = REGLAS[j.juego];
      expect(r.ronda.length).toBeGreaterThan(0);
      for (const n of j.jugadores) expect(r.duracion.some((f) => f.jugadores === n)).toBe(true);
      for (const f of r.duracion) for (const d of f.niveles) expect(d.p90).toBeGreaterThanOrEqual(d.mediana);
    }
  });

  it('resume la duración para el reto que se crea', () => {
    expect(duracionResumen('CRICKET')).toBe('de 9 a 15 rondas según el nivel');
    expect(duracionResumen('ESCALERA', 4, 'LARGO')).toBe('de 21 a 61 rondas según el nivel');
    expect(duracionResumen('POKER', 3)).toBe('de 9 a 13 rondas según el nivel');
    expect(duracionResumen('ASESINO')).toBe('unas 3 rondas');
  });
});
