import { anillo, anillosImpresos, type EstadoBase, resolverDesempate } from './comun';

const empate = (empatados: number[]): EstadoBase => ({
  juego: 'POKER', ronda: 5, fase: 'DESEMPATE', empatados, ganador: null, jugadores: 4,
});

describe('reglas comunes', () => {
  it('la X vale 10 y el fallo 0', () => {
    expect(anillo('X')).toBe(10);
    expect(anillo('10')).toBe(10);
    expect(anillo('M')).toBe(0);
    expect(anillo('3')).toBe(3);
  });

  it('cada diana tiene sus anillos impresos', () => {
    expect(anillosImpresos('COMPLETA_40')).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(anillosImpresos('TRIPLE_40')).toEqual([10, 9, 8, 7, 6]);
    expect(anillosImpresos('REDUCIDA_80')).toEqual([10, 9, 8, 7, 6, 5]);
  });

  it('la flecha de desempate de más valor gana', () => {
    const r = resolverDesempate(empate([1, 3]), [{ valor: '8' }, { valor: 'X' }]);
    expect(r.estado.fase).toBe('TERMINADA');
    expect(r.estado.ganador).toBe(3);
  });

  it('con el mismo valor gana la más cercana al centro', () => {
    const r = resolverDesempate(empate([0, 2]), [{ valor: '9', distancia: 1.4 }, { valor: '9', distancia: 1.1 }]);
    expect(r.estado.ganador).toBe(2);
  });

  it('si siguen empatados se tira otra flecha', () => {
    const r = resolverDesempate(empate([0, 1, 2]), [{ valor: '9' }, { valor: '9' }, { valor: '7' }]);
    expect(r.estado.fase).toBe('DESEMPATE');
    expect(r.estado.empatados).toEqual([0, 1]);
  });

  it('la X y el 10 empatan (la X no desempata)', () => {
    const r = resolverDesempate(empate([0, 1]), [{ valor: 'X' }, { valor: '10' }]);
    expect(r.estado.fase).toBe('DESEMPATE');
  });
});
