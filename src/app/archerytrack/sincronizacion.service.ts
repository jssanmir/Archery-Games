import { Injectable, computed, inject, signal } from '@angular/core';
import { almacenLocal } from '../almacen';
import { ColaSincronizacion, type Pendiente, type Subida } from './cola';
import { Cuenta } from './cuenta.service';

/**
 * Partidas pendientes de subir a ArcheryTrack; se reintentan solas al volver la red. Las jugadas sin
 * cuenta se quedan guardadas en el móvil hasta que se entra con una cuenta, y entonces se suben a ella.
 */
@Injectable({ providedIn: 'root' })
export class Sincronizacion {
  private readonly cuenta = inject(Cuenta);
  private readonly cola = new ColaSincronizacion(almacenLocal('ag.pendientes'), (c) => this.cuenta.api.sincronizar(c));
  /** Todas las del móvil, de cualquier cuenta. */
  readonly pendientes = signal<Pendiente[]>(this.cola.pendientes());
  /** Las de quien juega ahora: con cuenta, las suyas y las jugadas sin cuenta; sin cuenta, estas últimas. */
  readonly mias = computed(() => {
    const id = this.cuenta.usuario()?.id ?? null;
    return this.pendientes().filter((p) => p.usuarioId == null || p.usuarioId === id);
  });
  /** Jugadas sin cuenta, guardadas solo en el móvil. */
  readonly sinCuenta = computed(() => this.pendientes().filter((p) => p.usuarioId == null));
  /** Tiradas ya subidas en esta sesión, por clienteId. */
  readonly subidas = signal<Record<string, number>>({});

  constructor() {
    if (typeof window !== 'undefined') window.addEventListener('online', () => void this.procesar());
  }

  poner(clienteId: string, cuerpo: unknown): void {
    this.cola.poner(clienteId, cuerpo, this.cuenta.usuario()?.id ?? null);
    this.pendientes.set(this.cola.pendientes());
  }

  descartar(clienteId: string): void {
    this.cola.quitar(clienteId);
    this.pendientes.set(this.cola.pendientes());
  }

  async procesar(): Promise<Subida[]> {
    const usuario = this.cuenta.usuario();
    if (!usuario) return [];
    const hechas = await this.cola.procesar(usuario.id);
    this.pendientes.set(this.cola.pendientes());
    if (hechas.length) {
      this.subidas.update((s) => ({ ...s, ...Object.fromEntries(hechas.map((h) => [h.clienteId, h.tiradaId])) }));
    }
    return hechas;
  }
}
