import { describe, expect, it } from 'vitest';
import { spotMasCercano, valorPorPosicion } from './geometria';

describe('geometría de la diana', () => {
  it('valor por distancia al centro, contando el círculo de la marca', () => {
    expect(valorPorPosicion({ x: 0.3, y: 0 })).toBe('X');
    expect(valorPorPosicion({ x: 0.8, y: 0 })).toBe('10');
    expect(valorPorPosicion({ x: 2.1, y: 0 }, 0.2)).toBe('9');
    expect(valorPorPosicion({ x: 9.9, y: 0 })).toBe('1');
    expect(valorPorPosicion({ x: 10.3, y: 0 })).toBe('M');
  });

  it('en la reducida, fuera de la última zona impresa es fallo', () => {
    expect(valorPorPosicion({ x: 5.5, y: 0 }, 0, 6)).toBe('M');
    expect(valorPorPosicion({ x: 4.5, y: 0 }, 0, 6)).toBe('6');
  });

  it('spot de la triple más cercano a una altura', () => {
    expect([12, 0, -11, -30].map(spotMasCercano)).toEqual([0, 1, 2, 2]);
  });
});
