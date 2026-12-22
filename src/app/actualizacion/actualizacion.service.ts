import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { almacenLocal } from '../almacen';
import { AvisoActualizacion, type ResultadoActualizar } from './actualizacion';
import { tiendaDeLaPlataforma } from './tienda-play';

/**
 * Comprueba si hay versión nueva al abrir la app y al volver a ella, y la ofrece: en Google Play si se
 * instaló desde ahí y, si se instaló el APK a mano, en las versiones publicadas en GitHub.
 * Durante una partida no interrumpe: el aviso espera a que se salga de la pantalla de partida.
 */
@Injectable({ providedIn: 'root' })
export class Actualizacion {
  private readonly router = inject(Router);
  private readonly aviso = new AvisoActualizacion(tiendaDeLaPlataforma(), almacenLocal('ag.actualizacion'));
  /** Versión nueva por la que hay que preguntar, o null. */
  private readonly disponible = signal<string | null>(null);
  readonly actualizando = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  private readonly enPartida = computed(() => this.url().startsWith('/reto'));

  /** Mostrar el aviso ahora. */
  readonly preguntar = computed(() => this.disponible() !== null && !this.enPartida());

  constructor() {
    if (typeof document === 'undefined') return;
    const alVolver = () => {
      if (document.visibilityState === 'visible') void this.comprobar();
    };
    document.addEventListener('visibilitychange', alVolver);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', alVolver));
  }

  async comprobar(forzar = false): Promise<void> {
    const v = await this.aviso.comprobar(forzar);
    if (v) this.disponible.set(v);
  }

  async actualizar(): Promise<void> {
    this.actualizando.set(true);
    let r: ResultadoActualizar = 'fallo';
    try {
      r = await this.aviso.actualizar();
    } finally {
      this.actualizando.set(false);
      // Aceptada: el sistema instala y reinicia la app. Cancelada o abierta la ficha: no insistir ahora.
      // Falta el permiso de instalar: el aviso sigue para volver a pulsar Actualizar al permitirlo.
      if (r !== 'permiso') this.disponible.set(null);
    }
  }

  masTarde(): void {
    this.aviso.aplazar();
    this.disponible.set(null);
  }
}
