import { crearPartida, JUEGOS, necesitaRespuesta, resolverRonda, responder, tiran } from './index';
import { t } from './prueba';

describe('interfaz común de los modos', () => {
  it('hay seis modos', () => {
    expect(JUEGOS.map((j) => j.juego)).toEqual(['CRICKET', 'BATALLA_NAVAL', 'ESCALERA', 'POKER', 'CAZADOR', 'ASESINO']);
  });

  it('el mismo reto da la misma partida en todos los móviles', () => {
    const c = { juego: 'CAZADOR', diana: 'COMPLETA_40', jugadores: 3, semilla: 99 } as const;
    expect(crearPartida(c)).toEqual(crearPartida(c));
  });

  it('una ronda de Batalla Naval necesita la respuesta de cada uno', () => {
    let e = crearPartida({ juego: 'BATALLA_NAVAL', diana: 'COMPLETA_40', jugadores: 2, semilla: 3 });
    expect(necesitaRespuesta(e, 0)).toBe(true);
    const secretos = [
      { barcos: [{ anillo: 10, tamano: 3 }, { anillo: 9, tamano: 2 }, { anillo: 8, tamano: 1 }] },
      { barcos: [{ anillo: 1, tamano: 3 }, { anillo: 2, tamano: 2 }, { anillo: 3, tamano: 1 }] },
    ];
    const tandas = [t('1', '2', '3'), t('X', 'M', 'M')];
    const respuestas = [0, 1].map((j) => responder(e, secretos[j], j, tandas));
    e = resolverRonda(e, tandas, respuestas).estado;
    expect(e.ronda).toBe(2);
  });

  it('en el desempate solo tiran los empatados, una flecha', () => {
    let e = crearPartida({ juego: 'POKER', diana: 'COMPLETA_40', jugadores: 2, semilla: 1 });
    e = resolverRonda({ ...e, vida: [5, 5] } as typeof e, [t('7', '7', '7'), t('7', '7', '7')]).estado;
    expect(e.fase).toBe('DESEMPATE');
    expect(tiran(e)).toEqual([true, true]);
    e = resolverRonda(e, [t('9'), t('X')]).estado;
    expect(e.ganador).toBe(1);
  });
});
