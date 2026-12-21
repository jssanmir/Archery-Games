import { crear, resolver, todoCerrado } from './cricket';
import { t } from './prueba';

describe('Cricket', () => {
  it('solo juegan los anillos del 5 al 10 impresos', () => {
    expect(crear({ diana: 'COMPLETA_40' }).anillos).toEqual([10, 9, 8, 7, 6, 5]);
    expect(crear({ diana: 'TRIPLE_40' }).anillos).toEqual([10, 9, 8, 7, 6]);
  });

  it('abre con 3 impactos y las flechas que sobran ya puntúan', () => {
    let e = crear({ diana: 'COMPLETA_40' });
    e = resolver(e, [t('8', '8', '4'), t('M', 'M', 'M')]).estado;
    const r = resolver(e, [t('8', '8', '8'), t('M', 'M', 'M')]);
    expect(r.estado.marcas[0]?.['8']).toBe(3);
    expect(r.estado.puntos[0]).toBe(16);
    expect(r.eventos.filter((x) => x.tipo === 'PUNTOS')).toHaveLength(2);
  });

  it('la X cuenta como 10', () => {
    const e = resolver(crear({ diana: 'COMPLETA_40' }), [t('X', '10', 'X'), t('M', 'M', 'M')]).estado;
    expect(e.marcas[0]?.['10']).toBe(3);
  });

  it('un anillo cerrado por los dos ya no puntúa', () => {
    let e = crear({ diana: 'COMPLETA_40' });
    e = resolver(e, [t('9', '9', '9'), t('9', '9', '9')]).estado;
    const r = resolver(e, [t('9', '9', '9'), t('M', 'M', 'M')]);
    expect(r.estado.puntos).toEqual([0, 0]);
  });

  it('las dos tandas son simultáneas: si el rival cierra en la misma ronda, aún puntúa', () => {
    let e = crear({ diana: 'COMPLETA_40' });
    e = resolver(e, [t('7', '7', '7'), t('7', '7', 'M')]).estado;
    const r = resolver(e, [t('7', 'M', 'M'), t('7', 'M', 'M')]);
    expect(r.estado.puntos[0]).toBe(7);
    expect(r.estado.marcas[1]?.['7']).toBe(3);
  });

  it('gana quien cierra todo con al menos los puntos del rival', () => {
    let e = crear({ diana: 'TRIPLE_40' });
    for (const a of ['10', '9', '8', '7', '6'] as const) e = resolver(e, [t(a, a, a), t('M', 'M', 'M')]).estado;
    expect(todoCerrado(e, 0)).toBe(true);
    expect(e.fase).toBe('TERMINADA');
    expect(e.ganador).toBe(0);
  });

  it('cerrarlo todo con menos puntos no basta', () => {
    let e = crear({ diana: 'TRIPLE_40' });
    e = { ...e, puntos: [0, 50] };
    for (const a of ['10', '9', '8', '7', '6'] as const) e = resolver(e, [t(a, a, a), t('M', 'M', 'M')]).estado;
    expect(e.fase).toBe('JUGANDO');
  });

  it('al límite de rondas gana quien más puntos tenga, y si empatan hay desempate', () => {
    let e = crear({ diana: 'COMPLETA_40', limiteRondas: 2 });
    e = resolver(e, [t('M', 'M', 'M'), t('M', 'M', 'M')]).estado;
    const r = resolver(e, [t('M', 'M', 'M'), t('M', 'M', 'M')]);
    expect(r.estado.fase).toBe('DESEMPATE');
    expect(r.estado.empatados).toEqual([0, 1]);
    let f = crear({ diana: 'COMPLETA_40', limiteRondas: 1 });
    f = { ...f, puntos: [3, 9] };
    expect(resolver(f, [t('M', 'M', 'M'), t('M', 'M', 'M')]).estado.ganador).toBe(1);
  });
});
