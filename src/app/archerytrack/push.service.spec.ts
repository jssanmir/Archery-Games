import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Cuenta } from './cuenta.service';
import { PLUGIN_PUSH, type PluginPush, Push } from './push.service';

let alTocar: (d: Record<string, unknown>) => void = () => undefined;
const api = { registrarPush: vi.fn(), bajaPush: vi.fn() };
const navegar = vi.fn();

function crear(plugin: Partial<PluginPush> = {}, conCuenta = true): { push: Push; plugin: PluginPush } {
  const p: PluginPush = {
    esApp: () => true,
    esIos: () => false,
    disponible: vi.fn().mockResolvedValue(true),
    permiso: vi.fn().mockResolvedValue('granted'),
    pedirPermiso: vi.fn().mockResolvedValue(true),
    registrar: vi.fn().mockResolvedValue('tok-1'),
    crearCanal: vi.fn().mockResolvedValue(undefined),
    alTocar: (a) => (alTocar = a),
    ...plugin,
  };
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: PLUGIN_PUSH, useValue: p },
      { provide: Cuenta, useValue: { usuario: signal(conCuenta ? { id: 1, nombre: 'Ana' } : null), api } },
      { provide: Router, useValue: { navigateByUrl: navegar } },
    ],
  });
  return { push: TestBed.inject(Push), plugin: p };
}

describe('Push', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    api.registrarPush.mockResolvedValue({ activo: true });
    api.bajaPush.mockResolvedValue(undefined);
  });

  it('al abrir la app con permiso registra el móvil como Archery Games', async () => {
    const { push } = crear();
    await push.iniciar();
    expect(api.registrarPush).toHaveBeenCalledWith(expect.objectContaining({ token: 'tok-1', plataforma: 'ANDROID' }));
  });

  it('al abrir la app no pregunta: el permiso se pide al crear o unirse a un reto', async () => {
    const { push, plugin } = crear({ permiso: vi.fn().mockResolvedValue('prompt') });
    await push.iniciar();
    expect(plugin.pedirPermiso).not.toHaveBeenCalled();
    expect(api.registrarPush).not.toHaveBeenCalled();
    await push.activar();
    expect(plugin.pedirPermiso).toHaveBeenCalledTimes(1);
    expect(api.registrarPush).toHaveBeenCalledTimes(1);
  });

  it('con el permiso denegado, sin Firebase en Android o sin cuenta no hace nada', async () => {
    const denegado = crear({ permiso: vi.fn().mockResolvedValue('denied') });
    await denegado.push.activar();
    expect(denegado.plugin.pedirPermiso).not.toHaveBeenCalled();

    const sinFirebase = crear({ disponible: vi.fn().mockResolvedValue(false) });
    await sinFirebase.push.activar();
    expect(sinFirebase.plugin.registrar).not.toHaveBeenCalled();

    await crear({}, false).push.activar();
    expect(api.registrarPush).not.toHaveBeenCalled();
  });

  it('un fallo al registrar no rompe nada', async () => {
    const { push } = crear({ registrar: vi.fn().mockRejectedValue(new Error('sin token')) });
    await expect(push.activar()).resolves.toBeUndefined();
  });

  it('al tocar el aviso de un reto lo abre', async () => {
    const { push } = crear();
    await push.iniciar();
    alTocar({ tipo: 'RETO_JUEGO', codigo: 'ABC234' });
    expect(navegar).toHaveBeenCalledWith('/reto/ABC234');
    alTocar({ tipo: 'APLAUSO', codigo: 'X' });
    alTocar({ tipo: 'RETO_JUEGO', codigo: '../entrar' });
    expect(navegar).toHaveBeenCalledTimes(1);
  });

  it('al cerrar sesión da de baja el móvil una vez', async () => {
    const { push } = crear();
    await push.iniciar();
    push.darDeBaja();
    push.darDeBaja();
    expect(api.bajaPush).toHaveBeenCalledTimes(1);
    expect(api.bajaPush).toHaveBeenCalledWith('tok-1');
  });
});
