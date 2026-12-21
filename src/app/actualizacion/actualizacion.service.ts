import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { almacenLocal } from '../almacen';
import { AvisoActualizacion } from './actualizacion';
import { tiendaDeLaPlataforma } from './tienda-play';

/**
 * Comprueba en Google Play si hay versión nueva al abrir la app y al volver a ella, y la ofrece.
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
  private readonly enPartida = computed(() => this.url().startsWith('/partida'));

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
    try {
      await this.aviso.actualizar();
    } finally {
      this.actualizando.set(false);
      // Aceptada: Google Play reinicia la app. Cancelada o abierta la ficha: no insistir ahora.
      this.disponible.set(null);
    }
  }

  masTarde(): void {
    this.aviso.aplazar();
    this.disponible.set(null);
  }
}
