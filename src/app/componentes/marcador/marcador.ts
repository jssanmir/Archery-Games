import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { type Estado, cazador, cricket, poker } from '../../../motores';
import { I18n } from '../../i18n/i18n.service';
import { TPipe } from '../../i18n/t.pipe';
import { filasMarcador } from '../../reto/marcador';

/**
 * Marcador de la partida, propio de cada modo: tabla de anillos en Cricket, barras de vida en Poker y
 * número objetivo en El Cazador. Los demás modos usan las filas comunes.
 */
@Component({
  selector: 'app-marcador',
  imports: [TPipe],
  templateUrl: './marcador.html',
  styleUrl: './marcador.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Marcador {
  private readonly i18n = inject(I18n);
  readonly estado = input.required<Estado>();
  readonly nombres = input.required<readonly string[]>();
  /** Mi índice (desde 0), para resaltarme. */
  readonly yo = input<number | null>(null);

  protected readonly jugadores = computed(() => Array.from({ length: this.estado().jugadores }, (_, j) => j));
  protected readonly filas = computed(() => filasMarcador(this.i18n, this.estado(), this.nombres()));
  protected readonly vidaInicial = poker.VIDA_INICIAL;
  protected readonly puntosParaGanar = cazador.PUNTOS_PARA_GANAR;
  protected readonly vidasCazador = cazador.VIDAS;

  protected nombre(j: number): string {
    return this.nombres()[j] ?? this.i18n.t('comun.jugador', { n: j + 1 });
  }

  /** Marcas de un jugador en un anillo de Cricket: 0 a 3 (3 = abierto). */
  protected marcas(j: number, a: number): number {
    const e = this.estado();
    return e.juego === 'CRICKET' ? Math.min(3, e.marcas[j]?.[String(a)] ?? 0) : 0;
  }

  /** El anillo ya no puntúa: los dos lo tienen abierto. */
  protected cerrado(a: number): boolean {
    const e = this.estado();
    return e.juego === 'CRICKET' && [0, 1].every((j) => cricket.abierto(e, j, a));
  }

  protected simbolo(n: number): string {
    return ['', '╱', '✕', 'Ⓧ'][n] ?? '';
  }

  protected porcentaje(v: number, max: number): number {
    return Math.max(0, Math.min(100, (v / max) * 100));
  }

  protected vidas(n: number): string {
    return '❤️'.repeat(Math.max(0, n)) + '🤍'.repeat(Math.max(0, this.vidasCazador - n));
  }
}
