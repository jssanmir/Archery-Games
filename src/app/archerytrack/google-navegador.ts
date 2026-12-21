/**
 * Plan B de «Continuar con Google»: por el navegador (pestaña de Chrome) en vez del selector de
 * cuentas de Android, que falla con [16] mientras la app no es pública en Google Play.
 *
 * 1. Se abre la página de Google con el client ID web de ArcheryTrack y PKCE (S256).
 * 2. Google vuelve a ArcheryTrack (`/api/auth/google/vuelta`), que redirige a la app con su esquema:
 *    `com.archerytrack.games://google?code=…&state=…`.
 * 3. La app manda el código y el verificador a `POST /api/auth/google/codigo`.
 *
 * En Google Cloud, el client ID web tiene que tener autorizada la URI de redirección de abajo, y en
 * Railway tiene que estar GOOGLE_CLIENT_SECRET.
 */
import { InjectionToken, Injectable, inject } from '@angular/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { GOOGLE_WEB_CLIENT_ID } from './google';

export const VUELTA_GOOGLE = 'https://www.archerytrack.com/api/auth/google/vuelta';
/** Esquema con el que ArcheryTrack devuelve el código: el paquete de la app. */
export const ESQUEMA_APP = 'com.archerytrack.games';
/** Prefijo del `state` que ArcheryTrack reconoce como Archery Games. */
const PREFIJO_STATE = 'ag.';
/** Tras cerrar la pestaña, cuánto se espera por si llega el enlace de vuelta. */
const ESPERA_CIERRE_MS = 1500;

export interface CodigoGoogle {
  codigo: string;
  verificador: string;
}

/** Lo que se usa de Capacitor (aparte para poder sustituirlo en los tests). */
export interface PluginNavegador {
  abrir(url: string): Promise<void>;
  cerrar(): Promise<void>;
  /** Avisa con cada enlace que abre la app; devuelve cómo dejar de escuchar. */
  alVolver(f: (url: string) => void): Promise<() => void>;
  /** Avisa cuando el usuario cierra la pestaña. */
  alCerrar(f: () => void): Promise<() => void>;
}

export const PLUGIN_NAVEGADOR = new InjectionToken<PluginNavegador>('PLUGIN_NAVEGADOR', {
  providedIn: 'root',
  factory: () => ({
    abrir: (url) => Browser.open({ url }),
    cerrar: () => Browser.close().catch(() => undefined),
    alVolver: async (f) => {
      const h = await App.addListener('appUrlOpen', (e) => f(e.url));
      return () => void h.remove();
    },
    alCerrar: async (f) => {
      const h = await Browser.addListener('browserFinished', f);
      return () => void h.remove();
    },
  }),
});

@Injectable({ providedIn: 'root' })
export class GoogleNavegador {
  private readonly plugin = inject(PLUGIN_NAVEGADOR);

  /** Código de Google y su verificador; null si se cierra la pestaña sin entrar. */
  async codigo(): Promise<CodigoGoogle | null> {
    const verificador = aleatorio(32);
    const state = PREFIJO_STATE + aleatorio(16);
    const url = urlGoogle(await reto(verificador), state);
    const quitar: (() => void)[] = [];
    try {
      return await new Promise<CodigoGoogle | null>((resolver, rechazar) => {
        let terminado = false;
        const fin = (f: () => void) => {
          if (terminado) return;
          terminado = true;
          f();
        };
        void this.plugin
          .alVolver((enlace) => {
            const r = leerVuelta(enlace, state);
            if (!r) return;
            void this.plugin.cerrar();
            fin(() => ('error' in r ? rechazar(new Error(`Google: ${r.error}`)) : resolver({ codigo: r.codigo, verificador })));
          })
          .then((q) => quitar.push(q));
        void this.plugin
          .alCerrar(() => setTimeout(() => fin(() => resolver(null)), ESPERA_CIERRE_MS))
          .then((q) => quitar.push(q));
        this.plugin.abrir(url).catch((e) => fin(() => rechazar(e)));
      });
    } finally {
      quitar.forEach((q) => q());
    }
  }
}

export function urlGoogle(retoPkce: string, state: string): string {
  const q = new URLSearchParams({
    client_id: GOOGLE_WEB_CLIENT_ID,
    redirect_uri: VUELTA_GOOGLE,
    response_type: 'code',
    scope: 'openid email profile',
    code_challenge: retoPkce,
    code_challenge_method: 'S256',
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/** Lee el enlace de vuelta; null si no es el nuestro (otro enlace u otro `state`). */
export function leerVuelta(enlace: string, state: string): { codigo: string } | { error: string } | null {
  const prefijo = `${ESQUEMA_APP}://google`;
  if (!enlace.startsWith(prefijo)) return null;
  const q = new URLSearchParams(enlace.slice(prefijo.length).replace(/^\/?\?/, ''));
  if (q.get('state') !== state) return null;
  const codigo = q.get('code');
  return codigo ? { codigo } : { error: q.get('error') ?? 'sin código' };
}

/** `code_challenge` S256: SHA-256 del verificador en base64url. */
export async function reto(verificador: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador));
  return base64url(new Uint8Array(hash));
}

function aleatorio(bytes: number): string {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

function base64url(b: Uint8Array): string {
  let s = '';
  b.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
