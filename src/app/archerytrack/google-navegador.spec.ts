import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { GOOGLE_WEB_CLIENT_ID } from './google';
import { GoogleNavegador, leerVuelta, PLUGIN_NAVEGADOR, type PluginNavegador, reto, urlGoogle, VUELTA_GOOGLE } from './google-navegador';

/** Plugin falso: guarda los avisos para dispararlos desde el test. */
function falso() {
  let volver: (url: string) => void = () => undefined;
  let cerrar: () => void = () => undefined;
  const abierta: string[] = [];
  const plugin: PluginNavegador = {
    abrir: vi.fn(async (url: string) => void abierta.push(url)),
    cerrar: vi.fn().mockResolvedValue(undefined),
    alVolver: async (f) => ((volver = f), () => undefined),
    alCerrar: async (f) => ((cerrar = f), () => undefined),
  };
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [{ provide: PLUGIN_NAVEGADOR, useValue: plugin }] });
  const state = () => new URL(abierta[0]!).searchParams.get('state')!;
  return { plugin, abierta, state, volver: (u: string) => volver(u), cerrar: () => cerrar(), servicio: TestBed.inject(GoogleNavegador) };
}

describe('urlGoogle', () => {
  it('pide un código con PKCE y el client ID web de ArcheryTrack', () => {
    const q = new URL(urlGoogle('RETO', 'ag.abc')).searchParams;
    expect(q.get('client_id')).toBe(GOOGLE_WEB_CLIENT_ID);
    expect(q.get('redirect_uri')).toBe(VUELTA_GOOGLE);
    expect(q.get('response_type')).toBe('code');
    expect(q.get('code_challenge')).toBe('RETO');
    expect(q.get('code_challenge_method')).toBe('S256');
    expect(q.get('state')).toBe('ag.abc');
  });
});

describe('reto', () => {
  it('es el SHA-256 en base64url (ejemplo del RFC 7636)', async () => {
    expect(await reto('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});

describe('leerVuelta', () => {
  it('lee el código si el state coincide', () => {
    expect(leerVuelta('com.archerytrack.games://google?code=C1&state=ag.x', 'ag.x')).toEqual({ codigo: 'C1' });
  });
  it('ignora otros enlaces y otros state', () => {
    expect(leerVuelta('https://example.com/?code=C1&state=ag.x', 'ag.x')).toBeNull();
    expect(leerVuelta('com.archerytrack.games://google?code=C1&state=ag.y', 'ag.x')).toBeNull();
  });
  it('da el error de Google', () => {
    expect(leerVuelta('com.archerytrack.games://google?error=access_denied&state=ag.x', 'ag.x')).toEqual({ error: 'access_denied' });
  });
});

describe('GoogleNavegador', () => {
  it('abre Google y devuelve el código con su verificador', async () => {
    const f = falso();
    const p = f.servicio.codigo();
    await vi.waitFor(() => expect(f.abierta.length).toBe(1));
    expect(f.state()).toMatch(/^ag\.[A-Za-z0-9_-]{16,}$/);
    f.volver(`com.archerytrack.games://google?code=C1&state=${f.state()}`);
    const r = await p;
    expect(r?.codigo).toBe('C1');
    expect(r?.verificador.length).toBeGreaterThanOrEqual(43);
    expect(new URL(f.abierta[0]!).searchParams.get('code_challenge')).toBe(await reto(r!.verificador));
    expect(f.plugin.cerrar).toHaveBeenCalled();
  });

  it('si se cierra el navegador sin volver, devuelve null', async () => {
    const f = falso();
    const p = f.servicio.codigo();
    await vi.waitFor(() => expect(f.abierta.length).toBe(1));
    f.cerrar();
    expect(await p).toBeNull();
  });

  it('si Google devuelve un error, lo lanza', async () => {
    const f = falso();
    const p = f.servicio.codigo();
    await vi.waitFor(() => expect(f.abierta.length).toBe(1));
    f.volver(`com.archerytrack.games://google?error=access_denied&state=${f.state()}`);
    await expect(p).rejects.toThrow('access_denied');
  });
});
