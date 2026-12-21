import { anillosPosibles, crear, crearSecreto, resolver, responder, validarSecreto } from './batalla-naval';
import { t } from './prueba';

const barcos = { barcos: [{ anillo: 7, tamano: 3 }, { anillo: 9, tamano: 2 }, { anillo: 5, tamano: 1 }] };

describe('Batalla Naval', () => {
  it('los barcos van en anillos impresos, y con diana amable del 5 al 10', () => {
    expect(anillosPosibles({ diana: 'COMPLETA_40', semilla: 1 })).toHaveLength(10);
    expect(anillosPosibles({ diana: 'COMPLETA_40', dianaAmable: true, semilla: 1 })).toEqual([10, 9, 8, 7, 6, 5]);
    expect(anillosPosibles({ diana: 'TRIPLE_40', semilla: 1 })).toEqual([10, 9, 8, 7, 6]);
  });

  it('cada jugador sortea sus barcos con una suma parecida a la de la partida', () => {
    for (let s = 0; s < 50; s++) {
      const e = crear({ diana: 'COMPLETA_40', semilla: s });
      const a = crearSecreto(e, 1000 + s);
      const b = crearSecreto(e, 2000 + s);
      expect(validarSecreto(e, a)).toBe(true);
      const suma = (x: typeof a) => x.barcos.reduce((n, y) => n + y.anillo, 0);
      expect(Math.abs(suma(a) - suma(b))).toBeLessThanOrEqual(2);
    }
  });

  it('el dueño contesta agua, tocado o hundido; lo ya hundido es agua', () => {
    const e = crear({ diana: 'COMPLETA_40', semilla: 1 });
    expect(responder(e, barcos, 1, t('7', '5', '5')).disparos).toEqual(['TOCADO', 'HUNDIDO', 'AGUA']);
    expect(responder(e, barcos, 1, t('9', '9', '9')).disparos).toEqual(['TOCADO', 'HUNDIDO', 'AGUA']);
    expect(responder(e, barcos, 1, t('M', '1', 'X')).disparos).toEqual(['AGUA', 'AGUA', 'AGUA']);
  });

  it('gana quien hunde los 3 barcos del rival', () => {
    let e = crear({ diana: 'COMPLETA_40', semilla: 1 });
    const otros = { barcos: [{ anillo: 2, tamano: 3 }, { anillo: 3, tamano: 2 }, { anillo: 4, tamano: 1 }] };
    const ronda = (a: ReturnType<typeof t>, b: ReturnType<typeof t>) => {
      const r = resolver(e, [a, b], [responder(e, otros, 0, b), responder(e, barcos, 1, a)]);
      e = r.estado;
      return r;
    };
    ronda(t('7', '7', '7'), t('M', 'M', 'M'));
    expect(e.hundidos).toEqual([0, 1]);
    ronda(t('9', '9', '5'), t('2', 'M', 'M'));
    expect(e.fase).toBe('TERMINADA');
    expect(e.ganador).toBe(0);
    expect(e.historial[1]?.[0]).toEqual(['TOCADO', 'HUNDIDO', 'HUNDIDO']);
  });
});
