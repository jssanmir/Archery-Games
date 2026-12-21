import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { GOOGLE_WEB_CLIENT_ID, Google, PLUGIN_GOOGLE, type PluginGoogle, reautenticacionFallida } from './google';

function crear(plugin: Partial<PluginGoogle>): Google {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [{ provide: PLUGIN_GOOGLE, useValue: { disponible: () => true, iniciar: vi.fn().mockResolvedValue(undefined), entrar: vi.fn(), firma: vi.fn().mockResolvedValue({ paquete: 'p', sha1: 'AA' }), ...plugin } }],
  });
  return TestBed.inject(Google);
}

describe('Google', () => {
  it('da el ID token con el client ID web de ArcheryTrack', async () => {
    const iniciar = vi.fn().mockResolvedValue(undefined);
    const g = crear({ iniciar, entrar: vi.fn().mockResolvedValue('tok') });
    expect(await g.idToken()).toBe('tok');
    expect(iniciar).toHaveBeenCalledWith(GOOGLE_WEB_CLIENT_ID);
  });

  it('fuera de la app Android no se ofrece', async () => {
    const entrar = vi.fn();
    const g = crear({ disponible: () => false, entrar });
    expect(g.disponible()).toBe(false);
    expect(await g.idToken()).toBeNull();
    expect(entrar).not.toHaveBeenCalled();
  });

  it('si se cierra la ventana de Google devuelve null; otros errores se lanzan', async () => {
    expect(await crear({ entrar: vi.fn().mockRejectedValue(new Error('User cancelled')) }).idToken()).toBeNull();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(crear({ entrar: vi.fn().mockRejectedValue(new Error('Developer console is not set up')) }).idToken()).rejects.toThrow();
  });

  it('da la firma de la app solo en Android', async () => {
    expect(await crear({}).firma()).toEqual({ paquete: 'p', sha1: 'AA' });
    expect(await crear({ disponible: () => false }).firma()).toBeNull();
  });

  it('reconoce el error [16] de Google', () => {
    expect(reautenticacionFallida(new Error('Google Sign-In failed: [16] Account reauth failed.'))).toBe(true);
    expect(reautenticacionFallida(new Error('User cancelled'))).toBe(false);
  });
});
