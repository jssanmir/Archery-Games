import { TestBed } from '@angular/core/testing';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Apple, PLUGIN_APPLE, type PluginApple } from './apple';

const credencial = { idToken: 'tok', nombre: 'Ana García' };

function crear(plugin: Partial<PluginApple>): Apple {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [{ provide: PLUGIN_APPLE, useValue: { disponible: () => true, iniciar: vi.fn().mockResolvedValue(undefined), entrar: vi.fn().mockResolvedValue(credencial), ...plugin } }],
  });
  return TestBed.inject(Apple);
}

describe('Apple', () => {
  afterEach(() => vi.restoreAllMocks());

  it('inicia el plugin una vez y da la credencial', async () => {
    const iniciar = vi.fn().mockResolvedValue(undefined);
    const a = crear({ iniciar });
    expect(await a.credencial()).toEqual(credencial);
    expect(await a.credencial()).toEqual(credencial);
    expect(iniciar).toHaveBeenCalledTimes(1);
  });

  it('fuera del iPhone no se ofrece', async () => {
    const entrar = vi.fn();
    const a = crear({ disponible: () => false, entrar });
    expect(a.disponible()).toBe(false);
    expect(await a.credencial()).toBeNull();
    expect(entrar).not.toHaveBeenCalled();
  });

  it('si se cierra la hoja de Apple devuelve null; otros errores se lanzan', async () => {
    const cierre = new Error('The operation couldn’t be completed. (com.apple.AuthenticationServices.AuthorizationError error 1001.)');
    expect(await crear({ entrar: vi.fn().mockRejectedValue(cierre) }).credencial()).toBeNull();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(crear({ entrar: vi.fn().mockRejectedValue(new Error('error 1000')) }).credencial()).rejects.toThrow('1000');
  });

  it('el plugin real pide nombre y email, y une nombre y apellidos', async () => {
    TestBed.resetTestingModule();
    const login = vi.spyOn(SocialLogin, 'login');
    const responder = (givenName: string | null, familyName: string | null) =>
      login.mockResolvedValue({
        provider: 'apple',
        result: { idToken: 'tok', accessToken: null, profile: { user: 'u', email: null, givenName, familyName } },
      } as Awaited<ReturnType<typeof SocialLogin.login>>);
    const plugin = TestBed.inject(PLUGIN_APPLE);
    responder('Ana', 'García');
    expect(await plugin.entrar()).toEqual(credencial);
    expect(login).toHaveBeenCalledWith({ provider: 'apple', options: { scopes: ['name', 'email'] } });
    // Las siguientes veces Apple no da el nombre
    responder(null, null);
    expect(await plugin.entrar()).toEqual({ idToken: 'tok', nombre: null });
  });
});
