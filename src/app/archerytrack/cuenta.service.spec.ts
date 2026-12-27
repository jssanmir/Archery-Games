import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Autenticacion, ErrorApi } from './api';
import { CopiaSesion } from './copia-sesion';
import { Cuenta } from './cuenta.service';

const DIA = 24 * 3600 * 1000;
const sesion = (token: string, dias: number): Autenticacion => ({
  token,
  expira: new Date(Date.now() + dias * DIA).toISOString(),
  usuario: { id: 1, nombre: 'Ana', email: 'ana@test.local', arcoPreferido: null },
});

describe('Cuenta: la sesión no caduca', () => {
  let nativa: Autenticacion | null;

  beforeEach(() => {
    localStorage.clear();
    nativa = null;
    TestBed.configureTestingModule({
      providers: [
        { provide: CopiaSesion, useValue: { leer: async () => nativa, guardar: (a: Autenticacion | null) => (nativa = a) } },
      ],
    });
  });

  const abrir = (guardada?: Autenticacion): Cuenta => {
    if (guardada) localStorage.setItem('ag.cuenta', JSON.stringify(guardada));
    return TestBed.inject(Cuenta);
  };
  const token = (): string | undefined => JSON.parse(localStorage.getItem('ag.cuenta') || 'null')?.token;

  it('al entrar cambia la sesión de 30 días por una permanente', async () => {
    const c = abrir();
    vi.spyOn(c.api, 'login').mockResolvedValue(sesion('corto', 30));
    const renovar = vi.spyOn(c.api, 'renovar').mockResolvedValue(sesion('largo', 3650));
    await c.entrar('ana@test.local', 'secreta123');
    await vi.waitFor(() => expect(token()).toBe('largo'));
    expect(nativa?.token).toBe('largo');
    await c.comprobar();
    expect(renovar).toHaveBeenCalledTimes(1);
  });

  it('sin conexión sigue dentro aunque el token parezca caducado', async () => {
    const c = abrir(sesion('viejo', -5));
    vi.spyOn(c.api, 'renovar').mockRejectedValue(new ErrorApi(0, 'sin red'));
    await c.comprobar();
    expect(c.usuario()?.nombre).toBe('Ana');
  });

  it('se cierra solo si ArcheryTrack la rechaza', async () => {
    const c = abrir(sesion('viejo', 5));
    const renovar = vi.spyOn(c.api, 'renovar').mockRejectedValue(new ErrorApi(403, 'no'));
    await c.comprobar();
    expect(c.usuario()).not.toBeNull();
    renovar.mockRejectedValue(new ErrorApi(401, 'no'));
    await c.comprobar();
    expect(c.usuario()).toBeNull();
    expect(nativa).toBeNull();
  });

  it('salir mientras se renueva no vuelve a abrir la sesión', async () => {
    const c = abrir(sesion('viejo', 5));
    let responder!: (a: Autenticacion) => void;
    vi.spyOn(c.api, 'renovar').mockReturnValue(new Promise((r) => (responder = r)));
    const espera = c.comprobar();
    c.salir();
    responder(sesion('largo', 3650));
    await espera;
    expect(c.usuario()).toBeNull();
  });

  it('recupera la sesión de la copia nativa si se vació el localStorage', async () => {
    nativa = sesion('largo', 3650);
    const c = abrir();
    await c.restaurar();
    expect(c.usuario()?.nombre).toBe('Ana');
    expect(token()).toBe('largo');
  });

  it('no la recupera si se cerró a mano', async () => {
    const c = abrir(sesion('largo', 3650));
    c.salir();
    nativa = sesion('largo', 3650);
    await c.restaurar();
    expect(c.usuario()).toBeNull();
  });
});
