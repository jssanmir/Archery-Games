import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { Autenticacion } from './api';

const CLAVE = 'ag.cuenta';
/** Si el almacén nativo no contesta, la app arranca igual. */
const ESPERA_MS = 2_000;

/**
 * Copia de la sesión en el almacén nativo del móvil. El sistema puede vaciar el localStorage de la app
 * (iOS lo hace cuando falta espacio), y sin esta copia habría que volver a entrar. Fuera de las apps no hace nada.
 */
@Injectable({ providedIn: 'root' })
export class CopiaSesion {
  /** En orden: un borrado nunca se adelanta a un guardado anterior. */
  private cola: Promise<unknown> = Promise.resolve();

  async leer(): Promise<Autenticacion | null> {
    if (!Capacitor.isNativePlatform()) return null;
    try {
      const espera = new Promise<null>((r) => setTimeout(() => r(null), ESPERA_MS));
      const guardada = await Promise.race([Preferences.get({ key: CLAVE }), espera]);
      const a = guardada?.value ? (JSON.parse(guardada.value) as Autenticacion) : null;
      return a?.token && a.usuario ? a : null;
    } catch {
      return null;
    }
  }

  guardar(a: Autenticacion | null): void {
    if (!Capacitor.isNativePlatform()) return;
    this.cola = this.cola
      .then(() => (a ? Preferences.set({ key: CLAVE, value: JSON.stringify(a) }) : Preferences.remove({ key: CLAVE })))
      .catch(() => undefined);
  }
}
