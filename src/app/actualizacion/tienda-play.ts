import { AppUpdate, AppUpdateAvailability, AppUpdateResultCode } from '@capawesome/capacitor-app-update';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { environment } from '../../environments/environment';
import { tiendaGithub } from './tienda-github';
import type { InfoTienda, ResultadoActualizar, Tienda } from './actualizacion';

/** Google Play In-App Updates (plugin @capawesome/capacitor-app-update). Solo en la app Android. */
export const tiendaPlay: Tienda = {
  async info(): Promise<InfoTienda | null> {
    const i = await AppUpdate.getAppUpdateInfo();
    if (i.updateAvailability === AppUpdateAvailability.UNKNOWN) return null;
    return {
      disponible: i.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE,
      enCurso: i.updateAvailability === AppUpdateAvailability.UPDATE_IN_PROGRESS,
      version: i.availableVersionCode ?? i.availableVersionName ?? null,
      inmediataPermitida: !!i.immediateUpdateAllowed,
    };
  },
  async actualizarDentro(): Promise<ResultadoActualizar> {
    const { code } = await AppUpdate.performImmediateUpdate();
    if (code === AppUpdateResultCode.OK) return 'aceptada';
    if (code === AppUpdateResultCode.CANCELED) return 'cancelada';
    return 'fallo';
  },
  abrirFicha: () => AppUpdate.openAppStore(),
};

/**
 * App Store (mismo plugin): compara la versión instalada con la publicada. iOS no permite
 * actualizar dentro de la app, así que «Actualizar» abre la ficha del App Store.
 */
export const tiendaApple = (appStoreId: string): Tienda => ({
  async info(): Promise<InfoTienda | null> {
    const i = await AppUpdate.getAppUpdateInfo();
    return {
      disponible: i.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE,
      enCurso: false,
      version: i.availableVersionName ?? null,
      inmediataPermitida: false,
    };
  },
  actualizarDentro: async () => 'fallo',
  abrirFicha: () => AppUpdate.openAppStore({ appId: appStoreId }),
});

/** La web y el navegador no tienen tienda: siempre al día. */
export const sinTienda: Tienda = {
  info: async () => null,
  actualizarDentro: async () => 'fallo',
  abrirFicha: async () => undefined,
};

/** Plugin nativo de la app Android (InstaladorPlugin.java). */
const Instalador = registerPlugin<{
  origen(): Promise<{ instalador: string | null }>;
  instalar(o: { url: string }): Promise<void>;
}>('Instalador');

/** APK instalado a mano: versiones de GitHub, descarga e instalación desde la app. */
export const tiendaApk: Tienda = tiendaGithub({
  async versionInstalada() {
    const n = Number((await App.getInfo()).build);
    return Number.isFinite(n) ? n : null;
  },
  instalar: (url) => Instalador.instalar({ url }),
  abrir: (url) => Browser.open({ url }),
});

/** En Android: Google Play si se instaló desde Play; si no (APK de GitHub), las versiones de GitHub. */
export const tiendaAndroid: Tienda = (() => {
  let elegida: Promise<Tienda> | null = null;
  const elegir = () =>
    (elegida ??= Instalador.origen()
      .then(({ instalador }) => (instalador === 'com.android.vending' ? tiendaPlay : tiendaApk))
      .catch(() => tiendaPlay));
  return {
    info: async () => (await elegir()).info(),
    actualizarDentro: async () => (await elegir()).actualizarDentro(),
    abrirFicha: async () => (await elegir()).abrirFicha(),
  };
})();

export function tiendaDeLaPlataforma(): Tienda {
  const plataforma = Capacitor.getPlatform();
  if (plataforma === 'android') return tiendaAndroid;
  if (plataforma === 'ios' && environment.appStoreId) return tiendaApple(environment.appStoreId);
  return sinTienda;
}
