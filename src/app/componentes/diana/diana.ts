import { ChangeDetectionStrategy, Component, ElementRef, computed, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { TPipe } from '../../i18n/t.pipe';
import type { Posicion } from './geometria';
import {
  DESVIACION_MAXIMA,
  RADIO_MARCA,
  SEPARACION_TRIPLE,
  centroSpot,
  radioImpreso,
  spotMasCercano,
  valorPorPosicion,
} from './geometria';

/** Anillos de la diana WA de fuera a dentro. */
const ANILLOS = [
  { r: 10, clase: 'blanco' },
  { r: 9, clase: 'blanco' },
  { r: 8, clase: 'negro' },
  { r: 7, clase: 'negro' },
  { r: 6, clase: 'azul' },
  { r: 5, clase: 'azul' },
  { r: 4, clase: 'rojo' },
  { r: 3, clase: 'rojo' },
  { r: 2, clase: 'oro' },
  { r: 1, clase: 'oro' },
  { r: 0.5, clase: 'oro' },
];

/** Con el dedo, el punto se marca un poco por encima para que el dedo no lo tape (en zonas). */
const DESPLAZAMIENTO_DEDO = 2.5;
/** Con la lupa, franja de cada borde (fracción del ancho) en la que la vista se desplaza sola. */
const MARGEN_PANEO = 0.15;
/** Desplazamiento por fotograma con el dedo pegado al borde (fracción de lo que se ve). */
const VELOCIDAD_PANEO = 0.025;
/** El paneo empieza cuando el dedo se ha movido; así no salta solo al tocar cerca del borde (px). */
const UMBRAL_PANEO = 10;
const LADO_COMPLETO = 22;

interface Vista {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export interface Impacto extends Posicion {
  etiqueta?: string;
}

type Provisional = Posicion & { valor: string };

/**
 * Diana WA en SVG (completa, reducida o triple vertical), versión simplificada de la de
 * ArcheryTrack. Se marca una flecha tocando donde entró: mientras se arrastra se ve el punto y su
 * valor (ampliado como con una lupa) y se anota al levantar el dedo. Ampliada, si se arrastra el
 * dedo hasta cerca de un borde la vista se desplaza hacia ese lado, como en ArcheryTrack.
 */
@Component({
  selector: 'app-diana',
  imports: [TPipe],
  templateUrl: './diana.html',
  styleUrl: './diana.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Diana {
  readonly impactos = input<readonly Impacto[]>([]);
  readonly interactiva = input(false);
  readonly ampliacion = input(2.5);
  readonly valorMinimo = input(1);
  readonly triple = input(false);
  readonly marcar = output<{ posicion: Posicion; valor: string }>();

  protected readonly radio = RADIO_MARCA;
  protected readonly anillos = computed(() => ANILLOS.filter((a) => a.r <= radioImpreso(this.valorMinimo())));
  protected readonly centros = computed(() => (this.triple() ? [centroSpot(0), centroSpot(1), centroSpot(2)] : [0]));
  private readonly vistaCompleta = computed<Vista>(() => {
    const borde = radioImpreso(this.valorMinimo());
    const ancho = borde < 10 ? 2 * (borde + 1) : LADO_COMPLETO;
    const alto = this.triple() ? ancho + 2 * SEPARACION_TRIPLE : ancho;
    return { x: -ancho / 2, y: -alto / 2, ancho, alto };
  });
  protected readonly fondo = computed(() => this.vistaCompleta());
  readonly provisional = signal<Provisional | null>(null);
  protected readonly provisionalVista = computed(() => {
    const p = this.provisional();
    return p ? { x: p.x, y: -this.alturaAbsoluta(p), valor: p.valor } : null;
  });
  readonly vista = linkedSignal<Vista>(() => this.vistaCompleta());
  protected readonly viewBox = computed(() => {
    const v = this.vista();
    return `${v.x} ${v.y} ${v.ancho} ${v.alto}`;
  });
  protected readonly escala = computed(() => this.vista().ancho / (this.triple() ? this.vistaCompleta().ancho : LADO_COMPLETO));
  protected readonly impactosVista = computed(() => this.impactos().map((f) => ({ ...f, vy: -this.alturaAbsoluta(f) })));
  private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private desplazamiento = 0;
  /** Dónde empezó y dónde está el dedo (px de pantalla), para el paneo en los bordes. */
  private inicio: { x: number; y: number } | null = null;
  private dedo: { x: number; y: number } | null = null;
  private paneoActivo = false;
  private fotograma: number | null = null;

  protected empezar(e: PointerEvent): void {
    if (!this.interactiva()) return;
    this.desplazamiento = e.pointerType === 'touch' ? DESPLAZAMIENTO_DEDO : 0;
    this.inicio = this.dedo = { x: e.clientX, y: e.clientY };
    this.paneoActivo = false;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    this.mover(e);
    const p = this.provisional();
    const aumento = this.ampliacion();
    if (p && aumento > 1) {
      const completa = this.vistaCompleta();
      const px = p.x;
      const py = -this.alturaAbsoluta(p);
      this.vista.set({
        x: px - (px - completa.x) / aumento,
        y: py - (py - completa.y) / aumento,
        ancho: completa.ancho / aumento,
        alto: completa.alto / aumento,
      });
      this.desplazamiento /= aumento;
    }
  }

  protected mover(e: PointerEvent): void {
    if (!this.interactiva() || (e.type === 'pointermove' && !this.provisional())) return;
    const p = this.aZonas(e.clientX, e.clientY);
    if (p) this.fijar(p);
    if (e.type !== 'pointermove' || !this.inicio) return;
    this.dedo = { x: e.clientX, y: e.clientY };
    if (Math.hypot(e.clientX - this.inicio.x, e.clientY - this.inicio.y) > UMBRAL_PANEO) this.paneoActivo = true;
    if (this.paneoActivo && this.fotograma === null) this.panear();
  }

  protected soltar(): void {
    const p = this.provisional();
    this.terminar();
    if (p) {
      const posicion: Posicion = this.triple() ? { x: p.x, y: p.y, spot: p.spot } : { x: p.x, y: p.y };
      this.marcar.emit({ posicion, valor: p.valor });
    }
  }

  protected cancelar(): void {
    this.terminar();
  }

  private terminar(): void {
    this.provisional.set(null);
    this.vista.set(this.vistaCompleta());
    this.inicio = this.dedo = null;
    if (this.fotograma !== null) cancelAnimationFrame(this.fotograma);
    this.fotograma = null;
  }

  /**
   * Con la diana ampliada y el dedo cerca de un borde, desplaza la vista hacia ese lado (más
   * deprisa cuanto más cerca) mientras siga ahí. El dedo queda quieto en la pantalla, así que el
   * punto marcado avanza con la vista.
   */
  private panear(): void {
    this.fotograma = null;
    const p = this.provisional();
    const dedo = this.dedo;
    const vista = this.vista();
    const completa = this.vistaCompleta();
    if (!p || !dedo || vista.ancho >= completa.ancho) return;
    const caja = this.svg().nativeElement.getBoundingClientRect();
    if (!caja.width || !caja.height) return;
    // Hacia dónde y cuánto: -1..1 en cada eje según lo que se ha metido el dedo en el margen
    const empuje = (pos: number, desde: number, tam: number) => {
      const margen = tam * MARGEN_PANEO;
      const t = (pos - desde) / margen;
      const fin = (desde + tam - pos) / margen;
      return t < 1 ? -Math.min(1, 1 - t) : fin < 1 ? Math.min(1, 1 - fin) : 0;
    };
    const paso = vista.ancho * VELOCIDAD_PANEO;
    const limitar = (v: number, min: number, sobra: number) => Math.max(min, Math.min(min + sobra, v));
    const x = limitar(vista.x + empuje(dedo.x, caja.left, caja.width) * paso, completa.x, completa.ancho - vista.ancho);
    const y = limitar(vista.y + empuje(dedo.y, caja.top, caja.height) * paso, completa.y, completa.alto - vista.alto);
    const dx = x - vista.x;
    const dy = y - vista.y;
    if (!dx && !dy) return;
    this.vista.set({ ...vista, x, y });
    // La Y de la vista crece hacia abajo; la de las zonas, hacia arriba
    this.fijar({ x: p.x + dx, y: this.alturaAbsoluta(p) - dy });
    this.fotograma = requestAnimationFrame(() => this.panear());
  }

  private fijar(absoluto: Posicion): void {
    const spot = this.triple() ? spotMasCercano(absoluto.y) : undefined;
    const limitar = (v: number) => Math.round(Math.max(-DESVIACION_MAXIMA, Math.min(DESVIACION_MAXIMA, v)) * 100) / 100;
    const p: Posicion = { x: limitar(absoluto.x), y: limitar(absoluto.y - (this.triple() ? centroSpot(spot) : 0)) };
    if (spot !== undefined) p.spot = spot;
    this.provisional.set({ ...p, valor: valorPorPosicion(p, RADIO_MARCA, this.valorMinimo()) });
  }

  private alturaAbsoluta(p: Posicion): number {
    return p.y + (this.triple() ? centroSpot(p.spot) : 0);
  }

  aZonas(clienteX: number, clienteY: number): Posicion | null {
    const matriz = this.svg().nativeElement.getScreenCTM?.();
    if (!matriz) return null;
    const punto = new DOMPoint(clienteX, clienteY).matrixTransform(matriz.inverse());
    const maximo = DESVIACION_MAXIMA + (this.triple() ? SEPARACION_TRIPLE : 0);
    const limitar = (v: number, m: number) => Math.round(Math.max(-m, Math.min(m, v)) * 100) / 100;
    return { x: limitar(punto.x, DESVIACION_MAXIMA), y: limitar(-punto.y + this.desplazamiento, maximo) };
  }
}
