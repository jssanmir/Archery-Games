import { crear, resolver, responder } from './asesino';
import { t } from './prueba';
import type { Tanda } from './comun';

const anillos = [5, 7, 9, 10];

function ronda(e: ReturnType<typeof crear>, tandas: (Tanda | null)[]) {
  const respuestas = anillos.map((a, j) => (e.vidas[j]! > 0 ? responder(e, a, j, tandas) : null));
  return resolver(e, tandas, respuestas);
}

describe('Asesino', () => {
  it('cada flecha en el anillo de alguien le quita una vida, también si es el suyo', () => {
    const e = crear({ diana: 'COMPLETA_40', jugadores: 4 });
    const r = ronda(e, [t('7', '7', '5'), t('9', '1', 'M'), t('M', 'M', 'M'), t('X', '8', '8')]);
    expect(r.estado.vidas).toEqual([2, 1, 2, 2]);
  });

  it('el eliminado revela su anillo y deja de tirar; gana el último con vida', () => {
    let e = crear({ diana: 'COMPLETA_40', jugadores: 4 });
    let r = ronda(e, [t('7', '7', '7'), t('M', 'M', 'M'), t('M', 'M', 'M'), t('M', 'M', 'M')]);
    expect(r.estado.vidas[1]).toBe(0);
    expect(r.estado.revelados[1]).toBe(7);
    e = { ...r.estado, vidas: [3, 0, 1, 1] };
    r = ronda(e, [t('9', '10', '7'), null, t('M', 'M', 'M'), t('M', 'M', 'M')]);
    expect(r.estado.ganador).toBe(0);
  });

  it('la diana triple tiene anillos para 4 (del 6 al 10)', () => {
    expect(crear({ diana: 'TRIPLE_40', jugadores: 4 }).anillos).toEqual([10, 9, 8, 7, 6]);
  });
});
