/**
 * «Continuar con Google», como en ArcheryTrack: en la app Android, con la cuenta de Google del móvil
 * (Credential Manager, plugin @capgo/capacitor-social-login). Google da un ID token para el client ID
 * «Aplicación web» de ArcheryTrack, que es el que comprueba su servidor en /api/auth/google.
 *
 * Para que Google lo dé en esta app, el proyecto de Google Cloud de ArcheryTrack necesita además un
 * client ID «Android» con el paquete com.archerytrack.games y las huellas SHA-1 de su firma
 * (la de firma de apps de Google Play y la de subida). Ese no va aquí.
 */
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';

/** Client ID «Aplicación web» de ArcheryTrack (público; el mismo que usa su app). */
export const GOOGLE_WEB_CLIENT_ID = '1007476871587-srio6ls4jumu4qin1832qgq9v23u5gbe.apps.googleusercontent.com';

/** Paquete y SHA-1 de la firma de la app instalada (plugin propio, `FirmaPlugin.java`). */
export interface FirmaApp {
  paquete: string;
  sha1: string;
}
const Firma = registerPlugin<{ leer(): Promise<FirmaApp> }>('Firma');

/** Lo que se usa del plugin (aparte para poder sustituirlo en los tests). */
export interface PluginGoogle {
  /** Solo en la app Android: en la web haría falta autorizar su dirección en Google Cloud. */
  disponible(): boolean;
  iniciar(webClientId: string): Promise<void>;
  /** ID token de la cuenta elegida; null si no lo devuelve. */
  entrar(): Promise<string | null>;
  /** Firma de la app instalada; null si no se puede leer. */
  firma(): Promise<FirmaApp | null>;
}

export const PLUGIN_GOOGLE = new InjectionToken<PluginGoogle>('PLUGIN_GOOGLE', {
  providedIn: 'root',
  factory: () => ({
    disponible: () => Capacitor.getPlatform() === 'android',
    iniciar: (webClientId) => SocialLogin.initialize({ google: { webClientId, mode: 'online' } }),
    entrar: async () => {
      // Sin «scopes»: los de por defecto (email, perfil, openid) bastan, y en Android pasarlos obliga
      // a cambiar MainActivity (así lo hace también ArcheryTrack)
      // Sin reintentos: si Credential Manager falla (p. ej. [16]), se entra por el navegador
      const r = await SocialLogin.login({ provider: 'google', options: {} });
      return (r.result as { idToken?: string | null }).idToken ?? null;
    },
    firma: () => Firma.leer().catch(() => null),
  }),
});

@Injectable({ providedIn: 'root' })
export class Google {
  private readonly plugin = inject(PLUGIN_GOOGLE);
  private iniciado: Promise<void> | null = null;

  disponible(): boolean {
    return this.plugin.disponible();
  }

  /** Paquete y SHA-1 con los que está instalada la app, para comprobarlos en Google Cloud. */
  firma(): Promise<FirmaApp | null> {
    return this.disponible() ? this.plugin.firma() : Promise.resolve(null);
  }

  /** ID token de Google; null si se cierra la ventana o no se elige cuenta. */
  async idToken(): Promise<string | null> {
    if (!this.disponible()) return null;
    try {
      this.iniciado ??= this.plugin.iniciar(GOOGLE_WEB_CLIENT_ID);
      await this.iniciado;
      return await this.plugin.entrar();
    } catch (e) {
      this.iniciado = null;
      if (cancelado(e)) return null;
      console.error('Entrar con Google', e);
      throw e;
    }
  }
}

export function cancelado(e: unknown): boolean {
  const texto = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /cancel|closed|abort/i.test(texto);
}

/** Error [16] de Google: «Account reauth failed». */
export function reautenticacionFallida(e: unknown): boolean {
  const texto = e instanceof Error ? e.message : String(e);
  return /\[16\]|reauth/i.test(texto);
}
