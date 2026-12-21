import { Capacitor } from '@capacitor/core';
import { AppUpdate, AppUpdateAvailability, AppUpdateResultCode } from '@capawesome/capacitor-app-update';
import { environment } from '../../environments/environment';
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

export function tiendaDeLaPlataforma(): Tienda {
  const plataforma = Capacitor.getPlatform();
  if (plataforma === 'android') return tiendaPlay;
  if (plataforma === 'ios' && environment.appStoreId) return tiendaApple(environment.appStoreId);
  return sinTienda;
}
