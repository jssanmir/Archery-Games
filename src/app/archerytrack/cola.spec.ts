import { describe, expect, it, vi } from 'vitest';
import { ErrorApi } from './api';
import { type Almacen, ColaSincronizacion } from './cola';

const memoria = (): Almacen => {
  let v: string | null = null;
  return { leer: () => v, escribir: (x) => (v = x) };
};

describe('ColaSincronizacion', () => {
  it('sube las pendientes y las quita', async () => {
    const enviar = vi.fn().mockResolvedValue({ id: 7 });
    const cola = new ColaSincronizacion(memoria(), enviar);
    cola.poner('partida-1', { n: 1 });
    expect(await cola.procesar(1)).toEqual([{ clienteId: 'partida-1', tiradaId: 7 }]);
    expect(cola.pendientes()).toEqual([]);
  });

  it('poner la misma partida otra vez la sustituye', () => {
    const cola = new ColaSincronizacion(memoria(), vi.fn());
    cola.poner('partida-1', { v: 1 });
    cola.poner('partida-1', { v: 2 });
    expect(cola.pendientes().map((p) => p.cuerpo)).toEqual([{ v: 2 }]);
  });

  it('sin red se queda y no sigue con las demás', async () => {
    const enviar = vi.fn().mockRejectedValue(new ErrorApi(0, 'Sin conexión'));
    const cola = new ColaSincronizacion(memoria(), enviar);
    cola.poner('a', 1);
    cola.poner('b', 2);
    await cola.procesar(1);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(cola.pendientes().map((p) => [p.clienteId, p.intentos, p.error, p.rechazada])).toEqual([
      ['a', 1, 'Sin conexión', false],
      ['b', 0, null, false],
    ]);
  });

  it('un rechazo del servidor se marca pero la partida no se pierde', async () => {
    const enviar = vi.fn().mockRejectedValueOnce(new ErrorApi(400, 'No válido')).mockResolvedValueOnce({ id: 9 });
    const cola = new ColaSincronizacion(memoria(), enviar);
    cola.poner('a', 1);
    cola.poner('b', 2);
    expect(await cola.procesar(1)).toEqual([{ clienteId: 'b', tiradaId: 9 }]);
    expect(cola.pendientes()).toMatchObject([{ clienteId: 'a', rechazada: true, error: 'No válido' }]);
  });

  it('dos procesar a la vez comparten el mismo envío', async () => {
    const enviar = vi.fn().mockResolvedValue({ id: 1 });
    const cola = new ColaSincronizacion(memoria(), enviar);
    cola.poner('a', 1);
    await Promise.all([cola.procesar(1), cola.procesar(1)]);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('un almacén estropeado se lee como vacío', () => {
    const cola = new ColaSincronizacion({ leer: () => '{no json', escribir: () => undefined }, vi.fn());
    expect(cola.pendientes()).toEqual([]);
  });

  it('las jugadas sin cuenta se suben a la cuenta con la que se entra; las de otra cuenta esperan', async () => {
    const enviar = vi.fn().mockResolvedValue({ id: 3 });
    const cola = new ColaSincronizacion(memoria(), enviar);
    cola.poner('sin-cuenta', 1);
    cola.poner('de-ana', 2, 10);
    cola.poner('de-luis', 3, 20);
    expect(cola.de(10).map((p) => p.clienteId)).toEqual(['sin-cuenta', 'de-ana']);
    expect((await cola.procesar(10)).map((s) => s.clienteId)).toEqual(['sin-cuenta', 'de-ana']);
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(cola.pendientes().map((p) => p.clienteId)).toEqual(['de-luis']);
  });
});
