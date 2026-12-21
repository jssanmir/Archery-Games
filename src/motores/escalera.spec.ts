import { avanzar, crear, resolver } from './escalera';
import { t } from './prueba';

describe('Escalera Inteligente', () => {
  it('los escalones se adaptan a la diana', () => {
    expect(crear({ diana: 'COMPLETA_40', modo: 'LARGO', jugadores: 2 }).escalones).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(crear({ diana: 'COMPLETA_40', modo: 'RAPIDO', jugadores: 2 }).escalones).toEqual([10, 9, 8, 7, 6, 5]);
    expect(crear({ diana: 'TRIPLE_40', modo: 'LARGO', jugadores: 2 }).escalones).toEqual([10, 9, 8, 7, 6]);
  });

  it('las flechas que sobran al cerrar cuentan para el siguiente escalón y atacan', () => {
    let e = crear({ diana: 'COMPLETA_40', modo: 'RAPIDO', jugadores: 2 });
    e = resolver(e, [t('X', '10', 'M'), t('10', '10', 'M')]).estado;
    // Ana cierra el 10 y clava dos 9; Luis tenía 2 en el 10
    const r = resolver(e, [t('10', '9', '9'), t('M', 'M', 'M')]);
    expect(r.estado.lados[0]).toEqual({ escalon: 1, progreso: 2 });
    expect(r.estado.lados[1]).toEqual({ escalon: 0, progreso: 1 });
    expect(r.eventos.some((x) => x.tipo === 'ATAQUE')).toBe(true);
  });

  it('el orden importa: un 9 antes de cerrar el 10 no cuenta', () => {
    const e = crear({ diana: 'COMPLETA_40', modo: 'RAPIDO', jugadores: 2 });
    expect(avanzar(e, { escalon: 0, progreso: 2 }, t('9', '10', '9')).lado).toEqual({ escalon: 1, progreso: 1 });
  });

  it('un ataque a quien tiene 0 en su escalón se pierde', () => {
    let e = crear({ diana: 'COMPLETA_40', modo: 'RAPIDO', jugadores: 2 });
    e = { ...e, lados: [{ escalon: 0, progreso: 2 }, { escalon: 3, progreso: 0 }] };
    const r = resolver(e, [t('10', '9', 'M'), t('M', 'M', 'M')]);
    expect(r.estado.lados[1]).toEqual({ escalon: 3, progreso: 0 });
    expect(r.eventos.some((x) => x.tipo === 'ATAQUE_PERDIDO')).toBe(true);
  });

  it('2 vs 2: 6 flechas por escalón y el orden de compañeros que más avanza', () => {
    let e = crear({ diana: 'COMPLETA_40', modo: 'RAPIDO', jugadores: 4 });
    e = { ...e, lados: [{ escalon: 1, progreso: 5 }, { escalon: 0, progreso: 0 }] };
    // Al equipo le falta un 9: Ana tira 8-8-8 y Luis 9-9-9. Mejor primero Luis.
    const r = resolver(e, [t('8', '8', '8'), t('9', '9', '9'), t('M', 'M', 'M'), t('M', 'M', 'M')]);
    expect(r.estado.lados[0]).toEqual({ escalon: 2, progreso: 3 });
  });

  it('gana quien completa el último escalón; si los dos a la vez, desempate', () => {
    let e = crear({ diana: 'TRIPLE_40', modo: 'RAPIDO', jugadores: 2 });
    e = { ...e, lados: [{ escalon: 4, progreso: 2 }, { escalon: 4, progreso: 2 }] };
    expect(resolver(e, [t('6', 'M', 'M'), t('M', 'M', 'M')]).estado.ganador).toBe(0);
    expect(resolver(e, [t('6', 'M', 'M'), t('6', '6', 'M')]).estado.fase).toBe('DESEMPATE');
  });
});
