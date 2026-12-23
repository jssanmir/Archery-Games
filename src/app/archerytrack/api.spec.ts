import { describe, expect, it, vi } from 'vitest';
import { ArcheryTrackApi, ESPERA_MS, ErrorApi } from './api';

const respuesta = (estado: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });

describe('ArcheryTrackApi', () => {
  it('entra con email y contraseña sin mandar token', async () => {
    const f = vi.fn().mockResolvedValue(respuesta(200, { token: 't', expira: '2030-01-01T00:00:00Z', usuario: { id: 1 } }));
    const api = new ArcheryTrackApi('https://at', f, () => 'viejo');
    const a = await api.login('a@b.c', 'x');
    expect(a.token).toBe('t');
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe('https://at/api/auth/login');
    expect(JSON.parse(init.body)).toEqual({ email: 'a@b.c', password: 'x', recordar: true });
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('entra con el ID token de Google como arquero, sin mandar token', async () => {
    const f = vi.fn().mockResolvedValue(respuesta(200, { token: 'g', expira: '2030-01-01T00:00:00Z', usuario: { id: 2 } }));
    const api = new ArcheryTrackApi('https://at', f, () => 'viejo');
    expect((await api.google('id-token')).token).toBe('g');
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe('https://at/api/auth/google');
    expect(JSON.parse(init.body)).toEqual({ idToken: 'id-token', rol: 'ARQUERO', recordar: true });
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('entra con el ID token de Apple y el nombre que da, sin mandar token', async () => {
    const f = vi.fn().mockImplementation(async () => respuesta(200, { token: 'p', expira: '2030-01-01T00:00:00Z', usuario: { id: 3 } }));
    const api = new ArcheryTrackApi('https://at', f, () => 'viejo');
    expect((await api.apple('id-token', 'Ana García')).token).toBe('p');
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe('https://at/api/auth/apple');
    expect(JSON.parse(init.body)).toEqual({ idToken: 'id-token', nombre: 'Ana García', rol: 'ARQUERO', recordar: true });
    expect(init.headers.Authorization).toBeUndefined();
    await api.apple('id-token', null);
    expect(JSON.parse(f.mock.calls[1]![1].body).nombre).toBeNull();
  });

  it('manda el token en el resto de peticiones', async () => {
    const f = vi.fn().mockResolvedValue(respuesta(200, { id: 33 }));
    const api = new ArcheryTrackApi('', f, () => 'tok');
    expect(await api.sincronizar({ a: 1 })).toEqual({ id: 33 });
    expect(f.mock.calls[0]![1].headers.Authorization).toBe('Bearer tok');
  });

  it('lee el resumen de estadísticas con la diana oficial desde una fecha', async () => {
    const f = vi.fn().mockResolvedValue(respuesta(200, { resumen: { flechas: 120, mediaFlecha: 8.4, otros: 1 } }));
    const api = new ArcheryTrackApi('', f, () => 'tok');
    expect(await api.resumen('SALA', '2026-09-01')).toEqual({ flechas: 120, mediaFlecha: 8.4 });
    expect(f.mock.calls[0]![0]).toBe('/api/estadisticas?disciplina=SALA&desde=2026-09-01&oficiales=true');
  });

  it('un error del servidor lleva su código y el detalle del ProblemDetail', async () => {
    const api = new ArcheryTrackApi('', vi.fn().mockResolvedValue(respuesta(400, { detail: 'Tipo de sesión no válido' })), () => null);
    const e = await api.sincronizar({}).catch((x) => x);
    expect(e).toBeInstanceOf(ErrorApi);
    expect(e.estado).toBe(400);
    expect(e.message).toBe('Tipo de sesión no válido');
    expect(e.temporal).toBe(false);
  });

  it('sin red es un error temporal con código 0', async () => {
    const api = new ArcheryTrackApi('', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')), () => null);
    const e = await api.yo().catch((x) => x);
    expect(e.estado).toBe(0);
    expect(e.temporal).toBe(true);
  });

  it('una petición que no contesta nunca acaba como sin conexión', async () => {
    vi.useFakeTimers();
    try {
      const f = vi.fn().mockReturnValue(new Promise(() => {}));
      const error = new ArcheryTrackApi('', f, () => 'tok').verReto('ABC234').catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(ESPERA_MS);
      expect(await error).toMatchObject({ estado: 0 });
      expect(f.mock.calls[0]![1].signal.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
