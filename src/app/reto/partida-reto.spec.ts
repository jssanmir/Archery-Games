import { describe, expect, it } from 'vitest';
import type { MensajeReto } from '../archerytrack/api';
import { batalla } from '../../motores';
import { type ConfigReto, RESPUESTA, TANDA, leerSecreto, leerTanda, reconstruir, repartoDelModo, respuestaPendiente } from './partida-reto';
import { cuerpoSincronizar } from './registro';
import { ESPANOL } from '../i18n/traductor';
import { filasMarcador } from './marcador';
import { normalizarCodigo } from './reto.service';

let id = 0;
function msg(orden: number, ronda: number, tipo: string, datos: unknown): MensajeReto {
  return { id: ++id, orden, ronda, tipo, datos, creado: '' };
}
const tanda = (...v: string[]) => ({ flechas: v.map((valor) => ({ valor, distancia: 1 })) });

describe('partida de reto', () => {
  it('espera a las tandas que faltan y resuelve cuando están todas', () => {
    const c: ConfigReto = { juego: 'POKER', diana: 'COMPLETA_40', distancia: 18, semilla: 1 };
    const m = [msg(1, 1, TANDA, tanda('10', '10', '10'))];
    let p = reconstruir(c, 2, m);
    expect(p.paso).toBe(1);
    expect(p.faltanTandas).toEqual([1]);
    m.push(msg(2, 1, TANDA, tanda('9', '7', '5')));
    p = reconstruir(c, 2, m);
    expect(p.paso).toBe(2);
    expect(p.pasos).toHaveLength(1);
    expect(p.faltanTandas).toEqual([0, 1]);
    const filas = filasMarcador(ESPANOL, p.estado, ['Ana', 'Luis']);
    expect(filas[1]?.valor).toContain('de vida');
  });

  it('no acepta tandas mal formadas', () => {
    expect(leerTanda({ flechas: [{ valor: '11' }] })).toBeNull();
    expect(leerTanda({ flechas: [] })).toBeNull();
    expect(leerTanda({ flechas: [{ valor: 'X', distancia: 0.2, x: 0.1, y: 0.1 }] })).toEqual([{ valor: 'X', distancia: 0.2, x: 0.1, y: 0.1 }]);
  });

  it('Batalla Naval: cada uno contesta con sus barcos antes de resolver', () => {
    const c: ConfigReto = { juego: 'BATALLA_NAVAL', diana: 'COMPLETA_122', distancia: 70, semilla: 5 };
    const p0 = reconstruir(c, 2, []);
    if (p0.estado.juego !== 'BATALLA_NAVAL') throw new Error();
    const secretos = [batalla.crearSecreto(p0.estado, 11), batalla.crearSecreto(p0.estado, 22)];
    const m = [msg(1, 1, TANDA, tanda('10', '9', '8')), msg(2, 1, TANDA, tanda('7', '6', '5'))];
    let p = reconstruir(c, 2, m);
    expect(p.faltanRespuestas).toEqual([0, 1]);
    for (const j of [0, 1]) m.push(msg(j + 1, 1, RESPUESTA, respuestaPendiente(p, j, secretos[j])));
    p = reconstruir(c, 2, m);
    expect(p.paso).toBe(2);
    expect(p.faltanRespuestas).toEqual([]);
  });

  it('Asesino: ArcheryTrack reparte los anillos y el secreto llega como texto', () => {
    const c: ConfigReto = { juego: 'ASESINO', diana: 'COMPLETA_122', distancia: 70, semilla: 1 };
    expect(repartoDelModo(c)).toEqual(['10', '9', '8', '7', '6', '5']);
    expect(leerSecreto('ASESINO', '7')).toBe(7);
  });

  it('cada jugador sube solo sus tandas de 3', () => {
    const c: ConfigReto = { juego: 'ESCALERA', diana: 'COMPLETA_40', distancia: 18, semilla: 1, modoEscalera: 'RAPIDO' };
    const m = [msg(1, 1, TANDA, tanda('10', '10', '9')), msg(2, 1, TANDA, tanda('M', '8', '10'))];
    const p = reconstruir(c, 2, m);
    const cuerpo = cuerpoSincronizar({ codigo: 'ABC234', config: c, orden: 2, partida: p, creadaEn: '2026-12-21T10:00:00Z', ahora: new Date(2026, 11, 21) }, true);
    expect(cuerpo.tirada).toMatchObject({ disciplina: 'SALA', tipoSesion: 'JUEGO', juego: 'ESCALERA', flechasPorTanda: 3, clienteId: 'ag-ABC234-2', fecha: '2026-12-21' });
    expect(cuerpo.entradas).toEqual([{ numero: 1, participantes: [{ orden: 1, flechas: ['M', '8', '10'], desviaciones: null, anillosObjetivo: ['10', '10', '10'] }] }]);
  });

  it('lee el código escrito o escaneado', () => {
    expect(normalizarCodigo(' abc234 ')).toBe('ABC234');
    expect(normalizarCodigo('archerygames://reto/XYZ987')).toBe('XYZ987');
  });
});
