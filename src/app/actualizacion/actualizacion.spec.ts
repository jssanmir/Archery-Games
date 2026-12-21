import { describe, expect, it, vi } from 'vitest';
import type { Almacen } from '../archerytrack/cola';
import { APLAZAR_MS, AvisoActualizacion, ENTRE_COMPROBACIONES_MS, type InfoTienda, type Tienda } from './actualizacion';

const memoria = (): Almacen => {
  let v: string | null = null;
  return { leer: () => v, escribir: (x) => (v = x) };
};

const info = (cambios: Partial<InfoTienda> = {}): InfoTienda => ({
  disponible: true,
  enCurso: false,
  version: '112',
  inmediataPermitida: true,
  ...cambios,
});

const tienda = (i: InfoTienda | null, cambios: Partial<Tienda> = {}): Tienda => ({
  info: vi.fn().mockResolvedValue(i),
  actualizarDentro: vi.fn().mockResolvedValue('aceptada'),
  abrirFicha: vi.fn().mockResolvedValue(undefined),
  ...cambios,
});

describe('aviso de versión nueva', () => {
  it('pregunta cuando Google Play tiene una versión nueva', async () => {
    const aviso = new AvisoActualizacion(tienda(info()), memoria(), () => 0);
    expect(await aviso.comprobar()).toBe('112');
  });

  it('no pregunta si está al día, sin tienda o si la tienda falla', async () => {
    expect(await new AvisoActualizacion(tienda(info({ disponible: false })), memoria()).comprobar()).toBeNull();
    expect(await new AvisoActualizacion(tienda(null), memoria()).comprobar()).toBeNull();
    const rota = tienda(null, { info: vi.fn().mockRejectedValue(new Error('Sin Play Store')) });
    expect(await new AvisoActualizacion(rota, memoria()).comprobar()).toBeNull();
  });

  it('«Actualizar» lanza la actualización de Google Play dentro de la app', async () => {
    const t = tienda(info());
    const aviso = new AvisoActualizacion(t, memoria());
    await aviso.comprobar();
    expect(await aviso.actualizar()).toBe('aceptada');
    expect(t.actualizarDentro).toHaveBeenCalledOnce();
    expect(t.abrirFicha).not.toHaveBeenCalled();
  });

  it('si no se puede dentro de la app, abre la ficha de Google Play', async () => {
    const sinPermiso = tienda(info({ inmediataPermitida: false }));
    const a1 = new AvisoActualizacion(sinPermiso, memoria());
    await a1.comprobar();
    await a1.actualizar();
    expect(sinPermiso.actualizarDentro).not.toHaveBeenCalled();
    expect(sinPermiso.abrirFicha).toHaveBeenCalledOnce();

    const falla = tienda(info(), { actualizarDentro: vi.fn().mockResolvedValue('fallo') });
    const a2 = new AvisoActualizacion(falla, memoria());
    await a2.comprobar();
    await a2.actualizar();
    expect(falla.abrirFicha).toHaveBeenCalledOnce();
  });

  it('«Más tarde» no vuelve a preguntar por esa versión hasta el día siguiente', async () => {
    let t = 0;
    const almacen = memoria();
    const aviso = new AvisoActualizacion(tienda(info()), almacen, () => t);
    expect(await aviso.comprobar()).toBe('112');
    aviso.aplazar();
    t = ENTRE_COMPROBACIONES_MS;
    expect(await aviso.comprobar()).toBeNull();
    t = APLAZAR_MS;
    expect(await aviso.comprobar()).toBe('112');
  });

  it('una versión aún más nueva se pregunta aunque se aplazara la anterior', async () => {
    const almacen = memoria();
    const a1 = new AvisoActualizacion(tienda(info({ version: '112' })), almacen, () => 0);
    await a1.comprobar();
    a1.aplazar();
    const a2 = new AvisoActualizacion(tienda(info({ version: '113' })), almacen, () => 1000);
    expect(await a2.comprobar()).toBe('113');
  });

  it('cancelar la pantalla de Google Play cuenta como «Más tarde»', async () => {
    const almacen = memoria();
    const t = tienda(info(), { actualizarDentro: vi.fn().mockResolvedValue('cancelada') });
    const aviso = new AvisoActualizacion(t, almacen, () => 0);
    await aviso.comprobar();
    expect(await aviso.actualizar()).toBe('cancelada');
    expect(t.abrirFicha).not.toHaveBeenCalled();
    expect(await aviso.comprobar(true)).toBeNull();
  });

  it('al volver a la app no consulta la tienda a cada momento', async () => {
    let t = 0;
    const tt = tienda(info({ disponible: false }));
    const aviso = new AvisoActualizacion(tt, memoria(), () => t);
    await aviso.comprobar();
    t = 60_000;
    await aviso.comprobar();
    expect(tt.info).toHaveBeenCalledOnce();
    t = ENTRE_COMPROBACIONES_MS;
    await aviso.comprobar();
    expect(tt.info).toHaveBeenCalledTimes(2);
  });

  it('retoma sin preguntar una actualización ya aceptada que quedó a medias', async () => {
    const t = tienda(info({ disponible: false, enCurso: true }));
    const aviso = new AvisoActualizacion(t, memoria());
    expect(await aviso.comprobar()).toBeNull();
    expect(t.actualizarDentro).toHaveBeenCalledOnce();
  });
});
