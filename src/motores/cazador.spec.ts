import { crear, OBJETIVO_MAXIMO, OBJETIVO_MINIMO, resolver } from './cazador';
import { t } from './prueba';
import type { Valor } from './comun';

/** Tanda que suma n (n ≤ 30). */
function suma(n: number) {
  const a = Math.min(10, n);
  const b = Math.min(10, n - a);
  const c = n - a - b;
  const v = (x: number): Valor => (x === 0 ? 'M' : (String(x) as Valor));
  return t(v(a), v(b), v(c));
}

describe('El Cazador', () => {
  it('el objetivo sale entre 15 y 27 y es el mismo con la misma semilla', () => {
    for (let s = 0; s < 200; s++) {
      const o = crear({ jugadores: 2, semilla: s }).objetivo;
      expect(o).toBeGreaterThanOrEqual(OBJETIVO_MINIMO);
      expect(o).toBeLessThanOrEqual(OBJETIVO_MAXIMO);
    }
    expect(crear({ jugadores: 2, semilla: 7 })).toEqual(crear({ jugadores: 2, semilla: 7 }));
  });

  it('a 2: clavar da 3 y el otro, si no se pasa, gana 1', () => {
    const e = crear({ jugadores: 2, semilla: 1 });
    const r = resolver(e, [suma(e.objetivo), suma(e.objetivo - 4)]);
    expect(r.estado.marcador).toEqual([3, 1]);
  });

  it('a 2: si nadie clava, el más cercano sin pasarse gana 1; si los dos se pasan, nadie', () => {
    const e = crear({ jugadores: 2, semilla: 1 });
    expect(resolver(e, [suma(e.objetivo - 1), suma(e.objetivo - 5)]).estado.marcador).toEqual([1, 0]);
    expect(resolver(e, [suma(e.objetivo + 1), suma(e.objetivo + 2)]).estado.marcador).toEqual([0, 0]);
    expect(resolver(e, [suma(e.objetivo + 1), suma(e.objetivo - 9)]).estado.marcador).toEqual([0, 1]);
    expect(resolver(e, [suma(e.objetivo), suma(e.objetivo)]).estado.marcador).toEqual([3, 3]);
  });

  it('a 2 gana quien llega a 10; si llegan los dos, el que más tenga', () => {
    const e = { ...crear({ jugadores: 2, semilla: 3 }), marcador: [8, 9] };
    const r = resolver(e, [suma(e.objetivo), suma(e.objetivo - 1)]);
    expect(r.estado.marcador).toEqual([11, 10]);
    expect(r.estado.ganador).toBe(0);
  });

  it('a 3 o 4: si alguien se pasa, solo pierden vida los que se pasan', () => {
    const e = crear({ jugadores: 3, semilla: 5 });
    const r = resolver(e, [suma(e.objetivo + 3), suma(e.objetivo - 10), suma(e.objetivo - 1)]);
    expect(r.estado.marcador).toEqual([2, 3, 3]);
  });

  it('a 3 o 4: si nadie se pasa, pierde el más lejano (todos los empatados)', () => {
    const e = crear({ jugadores: 4, semilla: 5 });
    const r = resolver(e, [suma(e.objetivo - 6), suma(e.objetivo), suma(e.objetivo - 6), suma(e.objetivo - 2)]);
    expect(r.estado.marcador).toEqual([2, 3, 2, 3]);
    const igual = resolver(e, [suma(e.objetivo), suma(e.objetivo), suma(e.objetivo), suma(e.objetivo)]);
    expect(igual.estado.marcador).toEqual([3, 3, 3, 3]);
  });

  it('gana el último con vidas', () => {
    const e = { ...crear({ jugadores: 3, semilla: 5 }), marcador: [1, 0, 1] };
    const r = resolver(e, [suma(e.objetivo + 1), null, suma(e.objetivo)]);
    expect(r.estado.ganador).toBe(2);
  });
});
