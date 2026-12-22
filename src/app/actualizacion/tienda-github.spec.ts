import { describe, expect, it, vi } from 'vitest';
import { AvisoActualizacion } from './actualizacion';
import { type Instalador, tiendaGithub, ultimoApk } from './tienda-github';

const release = {
  assets: [
    { name: 'archery-games-play-v7.aab', browser_download_url: 'https://github.com/x/archery-games-play-v7.aab' },
    { name: 'archery-games-debug-v6.apk', browser_download_url: 'https://github.com/x/archery-games-debug-v6.apk' },
    { name: 'archery-games-debug-v7.apk', browser_download_url: 'https://github.com/x/archery-games-debug-v7.apk' },
  ],
};

const memoria = () => {
  let v: string | null = null;
  return { leer: () => v, escribir: (x: string) => void (v = x) };
};

function instalador(instalada: number | null, cambios: Partial<Instalador> = {}): Instalador {
  return {
    versionInstalada: vi.fn().mockResolvedValue(instalada),
    instalar: vi.fn().mockResolvedValue(undefined),
    abrir: vi.fn().mockResolvedValue(undefined),
    ...cambios,
  };
}

describe('versiones del APK en GitHub', () => {
  it('elige el APK con el versionCode más alto e ignora el AAB', () => {
    expect(ultimoApk(release)).toEqual({ version: 7, url: 'https://github.com/x/archery-games-debug-v7.apk' });
    expect(ultimoApk({ assets: [] })).toBeNull();
    expect(ultimoApk({})).toBeNull();
  });

  it('hay versión nueva si el APK publicado es más nuevo que el instalado', async () => {
    const leer = vi.fn().mockResolvedValue(release);
    expect(await tiendaGithub(instalador(5), leer).info()).toMatchObject({ disponible: true, version: '7', inmediataPermitida: true });
    expect(await tiendaGithub(instalador(7), leer).info()).toMatchObject({ disponible: false });
    expect(await tiendaGithub(instalador(null), leer).info()).toBeNull();
  });

  it('«Actualizar» descarga e instala el APK nuevo', async () => {
    const i = instalador(5);
    const aviso = new AvisoActualizacion(tiendaGithub(i, vi.fn().mockResolvedValue(release)), memoria());
    expect(await aviso.comprobar(true)).toBe('7');
    expect(await aviso.actualizar()).toBe('aceptada');
    expect(i.instalar).toHaveBeenCalledWith('https://github.com/x/archery-games-debug-v7.apk');
  });

  it('sin permiso para instalar, lo dice para volver a intentarlo sin aplazar', async () => {
    const i = instalador(5, { instalar: vi.fn().mockRejectedValue(Object.assign(new Error('x'), { code: 'PERMISO' })) });
    const almacen = memoria();
    const aviso = new AvisoActualizacion(tiendaGithub(i, vi.fn().mockResolvedValue(release)), almacen);
    await aviso.comprobar(true);
    expect(await aviso.actualizar()).toBe('permiso');
    expect(almacen.leer()).toBeNull();
  });

  it('si la descarga falla, abre el APK en el navegador', async () => {
    const i = instalador(5, { instalar: vi.fn().mockRejectedValue(new Error('sin red')) });
    const aviso = new AvisoActualizacion(tiendaGithub(i, vi.fn().mockResolvedValue(release)), memoria());
    await aviso.comprobar(true);
    expect(await aviso.actualizar()).toBe('aceptada');
    expect(i.abrir).toHaveBeenCalledWith('https://github.com/x/archery-games-debug-v7.apk');
  });
});
