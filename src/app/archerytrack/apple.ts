/**
 * «Continuar con Apple», como en ArcheryTrack: solo en la app del iPhone, con la hoja nativa de Apple
 * (plugin @capgo/capacitor-social-login, que ahí usa el sistema, sin SDK). Apple da un ID token
 * dirigido a com.archerytrack.games, que comprueba el servidor de ArcheryTrack en /api/auth/apple.
 *
 * Necesita «Sign In with Apple» en el identificador de la app (developer.apple.com) y en
 * ios/App/App/App.entitlements.
 */
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { cancelado } from './google';

/** Lo que da Apple a la app al iniciar sesión. */
export interface CredencialApple {
  idToken: string;
  /** Nombre y apellidos: Apple solo los da la primera vez (null después). */
  nombre: string | null;
}

/** Lo que se usa del plugin (aparte para poder sustituirlo en los tests). */
export interface PluginApple {
  /** Solo en la app del iPhone. */
  disponible(): boolean;
  iniciar(): Promise<void>;
  /** null si no devuelve token. */
  entrar(): Promise<CredencialApple | null>;
}

export const PLUGIN_APPLE = new InjectionToken<PluginApple>('PLUGIN_APPLE', {
  providedIn: 'root',
  factory: () => ({
    disponible: () => Capacitor.getPlatform() === 'ios',
    // Sin redirectUrl: la app recibe el token directamente (es para Android y la web)
    iniciar: () => SocialLogin.initialize({ apple: { redirectUrl: '', useProperTokenExchange: true } }),
    entrar: async () => {
      const r = await SocialLogin.login({ provider: 'apple', options: { scopes: ['name', 'email'] } });
      const res = r.result as {
        idToken?: string | null;
        profile?: { givenName?: string | null; familyName?: string | null };
      };
      if (!res.idToken) return null;
      const nombre = [res.profile?.givenName, res.profile?.familyName].filter((p) => !!p?.trim()).join(' ').trim();
      return { idToken: res.idToken, nombre: nombre || null };
    },
  }),
});

@Injectable({ providedIn: 'root' })
export class Apple {
  private readonly plugin = inject(PLUGIN_APPLE);
  private iniciado: Promise<void> | null = null;

  disponible(): boolean {
    return this.plugin.disponible();
  }

  /** La cuenta de Apple elegida; null si se cierra la hoja sin entrar. */
  async credencial(): Promise<CredencialApple | null> {
    if (!this.disponible()) return null;
    try {
      this.iniciado ??= this.plugin.iniciar();
      await this.iniciado;
      return await this.plugin.entrar();
    } catch (e) {
      this.iniciado = null;
      if (cancelado(e) || canceladoPorApple(e)) return null;
      console.error('Entrar con Apple', e);
      throw e;
    }
  }
}

/** ASAuthorizationError 1001: ha cerrado la hoja de Apple. */
function canceladoPorApple(e: unknown): boolean {
  return /\b1001\b/.test(e instanceof Error ? e.message : String(e));
}
