import { crear, mano, resolver, VIDA_INICIAL } from './poker';
import { t } from './prueba';

describe('Poker de Flechas', () => {
  it('clasifica las manos', () => {
    expect(mano(t('7', '7', '7'))).toMatchObject({ tipo: 'TRIO', dano: 25 });
    expect(mano(t('8', '6', '7'))).toMatchObject({ tipo: 'ESCALERA', dano: 20 });
    expect(mano(t('9', '9', '4'))).toMatchObject({ tipo: 'PAREJA', dano: 14 });
    expect(mano(t('4', '9', '9'))).toMatchObject({ tipo: 'PAREJA', dano: 14 });
    expect(mano(t('9', '6', '2'))).toMatchObject({ tipo: 'CARTA_ALTA', dano: 9 });
    expect(mano(t('X', '10', '3'))).toMatchObject({ tipo: 'PAREJA', dano: 13 });
    expect(mano(t('1', '2', '3'))).toMatchObject({ tipo: 'ESCALERA' });
  });

  it('un fallo nunca forma jugada', () => {
    expect(mano(t('M', 'M', '9'))).toMatchObject({ tipo: 'CARTA_ALTA', dano: 9 });
    expect(mano(t('M', 'M', 'M'))).toMatchObject({ tipo: 'CARTA_ALTA', dano: 0 });
    expect(mano(t('9', '9', 'M'))).toMatchObject({ tipo: 'CARTA_ALTA', dano: 9 });
  });

  it('a 2 jugadores cada uno hace su daño al otro', () => {
    const r = resolver(crear({ jugadores: 2 }), [t('7', '7', '7'), t('9', '6', '2')]);
    expect(r.estado.vida).toEqual([VIDA_INICIAL - 9, VIDA_INICIAL - 25]);
  });

  it('a 3 o 4 la mejor mano hace su daño a la peor', () => {
    const r = resolver(crear({ jugadores: 4 }), [t('7', '7', '7'), t('9', '9', '4'), t('6', '2', '1'), t('8', '6', '7')]);
    expect(r.estado.vida).toEqual([100, 100, 75, 100]);
  });

  it('un empate en la mejor mano lo rompe la suma; si sigue, atacan todos los empatados', () => {
    let r = resolver(crear({ jugadores: 3 }), [t('9', '9', '4'), t('9', '9', '2'), t('6', '2', '1')]);
    expect(r.estado.vida).toEqual([100, 100, 100 - 14]);
    r = resolver(crear({ jugadores: 3 }), [t('9', '9', '4'), t('4', '9', '9'), t('6', '2', '1')]);
    expect(r.estado.vida).toEqual([100, 100, 100 - 28]);
  });

  it('si todas las manos empatan nadie recibe daño', () => {
    const r = resolver(crear({ jugadores: 3 }), [t('9', '9', '4'), t('4', '9', '9'), t('9', '4', '9')]);
    expect(r.estado.vida).toEqual([100, 100, 100]);
  });

  it('gana el último con vida; los eliminados ya no tiran', () => {
    let e = crear({ jugadores: 3 });
    e = { ...e, vida: [10, 100, 30] };
    let r = resolver(e, [t('1', '2', '4'), t('7', '7', '7'), t('9', '9', '4')]);
    expect(r.estado.vida[0]).toBeLessThanOrEqual(0);
    expect(r.estado.fase).toBe('JUGANDO');
    r = resolver({ ...r.estado, vida: [-15, 100, 20] }, [null, t('7', '7', '7'), t('2', '4', '6')]);
    expect(r.estado.ganador).toBe(1);
  });

  it('si los dos últimos caen a la vez, desempate', () => {
    const e = { ...crear({ jugadores: 2 }), vida: [10, 10] };
    const r = resolver(e, [t('7', '7', '7'), t('8', '8', '8')]);
    expect(r.estado.fase).toBe('DESEMPATE');
    expect(r.estado.empatados).toEqual([0, 1]);
  });
});
