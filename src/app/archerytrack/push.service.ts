import { InjectionToken, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor, type PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { almacenLocal } from '../almacen';
import { I18n } from '../i18n/i18n.service';
import { Cuenta } from './cuenta.service';

/** Lo que usa del plugin (para sustituirlo en las pruebas). */
export interface PluginPush {
  /** App Android o iPhone (en la web no hay avisos push). */
  esApp(): boolean;
  esIos(): boolean;
  /** En Android, la app se compiló con google-services.json (sin él, pedir el token cerraría la app). */
  disponible(): Promise<boolean>;
  /** Estado del permiso de notificaciones: concedido, denegado o sin preguntar aún. */
  permiso(): Promise<'granted' | 'denied' | 'prompt'>;
  pedirPermiso(): Promise<boolean>;
  /** Pide el token del móvil a Firebase (Android) o APNs (iPhone). */
  registrar(): Promise<string>;
  crearCanal(nombre: string, descripcion: string): Promise<void>;
  /** La ha tocado: los datos que mandó ArcheryTrack. */
  alTocar(accion: (datos: Record<string, unknown>) => void): void;
}

/** Plugin propio de la app Android (MainActivity): dice si la compilación lleva Firebase. */
const PushNativo = registerPlugin<{ disponible(): Promise<{ disponible: boolean }> }>('PushNativo');

export const PLUGIN_PUSH = new InjectionToken<PluginPush>('PLUGIN_PUSH', {
  providedIn: 'root',
  factory: () => ({
    esApp: () => Capacitor.isNativePlatform(),
    esIos: () => Capacitor.getPlatform() === 'ios',
    disponible: async () => (Capacitor.getPlatform() === 'android' ? (await PushNativo.disponible()).disponible : true),
    permiso: async () => {
      const r = (await PushNotifications.checkPermissions()).receive;
      return r === 'granted' || r === 'denied' ? r : 'prompt';
    },
    pedirPermiso: async () => (await PushNotifications.requestPermissions()).receive === 'granted',
    registrar: async () => {
      const escuchas: Promise<PluginListenerHandle>[] = [];
      try {
        return await new Promise<string>((resolver, rechazar) => {
          setTimeout(() => rechazar(new Error('sin token')), 20_000);
          escuchas.push(PushNotifications.addListener('registration', (t) => resolver(t.value)));
          escuchas.push(PushNotifications.addListener('registrationError', (e) => rechazar(new Error(e.error))));
          PushNotifications.register().catch(rechazar);
        });
      } finally {
        for (const e of escuchas) void e.then((h) => h.remove());
      }
    },
    crearCanal: async (nombre, descripcion) => {
      // El canal que pone ArcheryTrack en sus notificaciones (PushService.CANAL_ANDROID)
      if (Capacitor.getPlatform() === 'android') {
        await PushNotifications.createChannel({ id: 'avisos', name: nombre, description: descripcion, importance: 4, visibility: 1 });
      }
    },
    alTocar: (accion) => {
      void PushNotifications.addListener('pushNotificationActionPerformed', (a) => accion(a.notification.data ?? {}));
    },
  }),
});

/**
 * Avisos push de los retos entre móviles: cuando a uno le toca tirar (o responder, o el rival deja la partida)
 * con la app cerrada, ArcheryTrack se lo dice. El permiso se pide la primera vez que se crea o se une a un
 * reto; después, cada vez que se abre la app se vuelve a registrar el token (puede cambiar). Con la app
 * abierta no se muestran: la pantalla del reto ya se pone al día sola.
 */
@Injectable({ providedIn: 'root' })
export class Push {
  private readonly plugin = inject(PLUGIN_PUSH);
  private readonly cuenta = inject(Cuenta);
  private readonly i18n = inject(I18n);
  private readonly router = inject(Router);
  private readonly guardado = almacenLocal('ag.pushToken');
  private escuchando = false;

  /** Al abrir la app con sesión: registra el móvil si ya tiene permiso (sin preguntar). */
  iniciar(): Promise<void> {
    return this.registrar(false);
  }

  /** Al crear un reto o unirse: pide permiso si aún no se ha preguntado y registra el móvil. */
  activar(): Promise<void> {
    return this.registrar(true);
  }

  /** Al cerrar sesión: este móvil deja de recibir los avisos de esa cuenta (antes de olvidar la sesión). */
  darDeBaja(): void {
    const token = this.guardado.leer();
    this.guardado.escribir('');
    if (!token || !this.plugin.esApp() || !this.cuenta.usuario()) return;
    this.cuenta.api.bajaPush(token).catch(() => undefined);
  }

  private async registrar(preguntar: boolean): Promise<void> {
    if (!this.plugin.esApp() || !this.cuenta.usuario()) return;
    try {
      if (!(await this.plugin.disponible())) return;
      const permiso = await this.plugin.permiso();
      if (permiso === 'denied' || (permiso === 'prompt' && !(preguntar && (await this.plugin.pedirPermiso())))) return;
      this.escuchar();
      await this.plugin.crearCanal(this.i18n.t('push.canal'), this.i18n.t('push.canalAyuda'));
      const token = await this.plugin.registrar();
      await this.cuenta.api.registrarPush({
        token,
        plataforma: this.plugin.esIos() ? 'IOS' : 'ANDROID',
        idioma: this.i18n.idioma,
        zona: zonaHoraria(),
      });
      this.guardado.escribir(token);
    } catch {
      // Sin Firebase o APNs, o sin conexión: el reto sigue funcionando, solo sin avisos con la app cerrada
    }
  }

  private escuchar(): void {
    if (this.escuchando) return;
    this.escuchando = true;
    this.plugin.alTocar((d) => {
      if (d['tipo'] === 'RETO_JUEGO' && typeof d['codigo'] === 'string' && /^[A-Z0-9]{1,12}$/.test(d['codigo'])) {
        void this.router.navigateByUrl(`/reto/${d['codigo']}`);
      }
    });
  }
}

function zonaHoraria(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
}
