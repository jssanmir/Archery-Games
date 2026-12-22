import type { InfoTienda, ResultadoActualizar, Tienda } from './actualizacion';

/**
 * Versiones para el APK instalado a mano: la última está en la release `android-ultima` del repo de GitHub
 * (la publica el workflow «APK Android») como `archery-games-debug-vN.apk`, donde N es su versionCode.
 * La lógica no depende de Capacitor para poder probarla; el instalador nativo llega como parámetro.
 */
export const RELEASE_GITHUB = 'https://api.github.com/repos/jssanmir/Archery-Games/releases/tags/android-ultima';

export interface ApkPublicado {
  version: number;
  url: string;
}

interface ReleaseGithub {
  assets?: { name?: string; browser_download_url?: string }[];
}

/** El APK más nuevo de la release, o null si no hay ninguno. */
export function ultimoApk(release: ReleaseGithub): ApkPublicado | null {
  let mejor: ApkPublicado | null = null;
  for (const a of release.assets ?? []) {
    const m = /^archery-games-debug-v(\d+)\.apk$/.exec(a.name ?? '');
    const url = a.browser_download_url ?? '';
    if (!m || !url.startsWith('https://')) continue;
    const version = Number(m[1]);
    if (!mejor || version > mejor.version) mejor = { version, url };
  }
  return mejor;
}

export interface Instalador {
  /** versionCode de la app instalada. */
  versionInstalada(): Promise<number | null>;
  /** Descarga e instala el APK; falla con el código PERMISO si Android aún no deja instalar. */
  instalar(url: string): Promise<void>;
  /** Abre el APK en el navegador (si el instalador de la app no puede). */
  abrir(url: string): Promise<void>;
}

export function tiendaGithub(instalador: Instalador, leer: (url: string) => Promise<ReleaseGithub> = leerJson): Tienda {
  let apk: ApkPublicado | null = null;
  return {
    async info(): Promise<InfoTienda | null> {
      const [instalada, release] = await Promise.all([instalador.versionInstalada(), leer(RELEASE_GITHUB)]);
      apk = ultimoApk(release);
      if (instalada === null || !apk) return null;
      return { disponible: apk.version > instalada, enCurso: false, version: String(apk.version), inmediataPermitida: true };
    },
    async actualizarDentro(): Promise<ResultadoActualizar> {
      if (!apk) return 'fallo';
      try {
        await instalador.instalar(apk.url);
        return 'aceptada';
      } catch (e) {
        return (e as { code?: string })?.code === 'PERMISO' ? 'permiso' : 'fallo';
      }
    },
    async abrirFicha(): Promise<void> {
      if (apk) await instalador.abrir(apk.url);
    },
  };
}

async function leerJson(url: string): Promise<ReleaseGithub> {
  const r = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  return (await r.json()) as ReleaseGithub;
}
