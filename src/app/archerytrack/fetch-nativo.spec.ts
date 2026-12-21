import { describe, expect, it } from 'vitest';
import type { HttpOptions, HttpResponse } from '@capacitor/core';
import { fetchNativo } from './fetch-nativo';

function falso(respuesta: Partial<HttpResponse>) {
  const llamadas: HttpOptions[] = [];
  const f = fetchNativo(async (o) => {
    llamadas.push(o);
    return { status: 200, headers: {}, url: o.url, data: '', ...respuesta };
  });
  return { f, llamadas };
}

describe('fetchNativo (iOS)', () => {
  it('manda método, cabeceras y el cuerpo JSON como objeto', async () => {
    const { f, llamadas } = falso({ data: { ok: true }, headers: { 'Content-Type': 'application/json' } });
    const r = await f('https://api/x', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer t' },
      body: JSON.stringify({ a: 1 }),
    });
    expect(llamadas[0]).toMatchObject({
      url: 'https://api/x',
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer t' },
      data: { a: 1 },
    });
    expect(r.ok).toBe(true);
    expect(await r.json()).toEqual({ ok: true });
  });

  it('GET sin cuerpo y respuesta de error con su estado', async () => {
    const { f, llamadas } = falso({ status: 401, data: '{"mensaje":"No"}' });
    const r = await f('https://api/y');
    expect(llamadas[0]?.method).toBe('GET');
    expect(llamadas[0]?.data).toBeUndefined();
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ mensaje: 'No' });
  });

  it('204 sin cuerpo', async () => {
    const { f } = falso({ status: 204, data: '' });
    const r = await f('https://api/z', { method: 'DELETE' });
    expect(r.status).toBe(204);
  });

  it('sin red: el error llega a quien llama', async () => {
    const f = fetchNativo(async () => {
      throw new Error('offline');
    });
    await expect(f('https://api/x')).rejects.toThrow('offline');
  });
});
