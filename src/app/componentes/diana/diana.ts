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
/**
 * Con la lupa, la vista acompaña al dedo según lo deprisa que va (px/ms): por debajo de la primera
 * velocidad está quieta, para afinar; a partir de la segunda recorre la diana entera con el dedo.
 */
const VELOCIDAD_AFINAR = 0.03;
const VELOCIDAD_RECORRER = 0.3;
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
 * valor (ampliado como con una lupa) y se anota al levantar el dedo. Ampliada, la vista se desplaza
 * por la diana con el dedo (más cuanto más deprisa va) y sigue avanzando si se deja cerca de un borde.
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
  /** Velocidad suavizada del dedo (px/ms) y cuándo se movió por última vez. */
  private velocidad = 0;
  private instante = 0;
  private fotograma: number | null = null;

  protected empezar(e: PointerEvent): void {
    if (!this.interactiva()) return;
    this.desplazamiento = e.pointerType === 'touch' ? DESPLAZAMIENTO_DEDO : 0;
    this.inicio = this.dedo = { x: e.clientX, y: e.clientY };
    this.paneoActivo = false;
    this.velocidad = 0;
    this.instante = e.timeStamp;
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
    if (e.type === 'pointermove') this.seguirDedo(e);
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
   * Con la diana ampliada, desplaza la vista en el sentido del dedo. Deprisa, el punto avanza por la
   * diana lo mismo que sin ampliar, así que se llega a cualquier anillo sin levantar el dedo; despacio,
   * la vista no se mueve y se afina con toda la ampliación.
   */
  private seguirDedo(e: PointerEvent): void {
    const vista = this.vista();
    const completa = this.vistaCompleta();
    const escala = this.pxPorZona(completa);
    if (!this.dedo || !escala || vista.ancho >= completa.ancho) return;
    const dx = e.clientX - this.dedo.x;
    const dy = e.clientY - this.dedo.y;
    const ms = Math.max(1, e.timeStamp - this.instante);
    this.instante = e.timeStamp;
    this.velocidad = (this.velocidad + Math.hypot(dx, dy) / ms) / 2;
    const ritmo = Math.max(0, Math.min(1, (this.velocidad - VELOCIDAD_AFINAR) / (VELOCIDAD_RECORRER - VELOCIDAD_AFINAR)));
    const avance = (ritmo * (1 - vista.ancho / completa.ancho)) / escala;
    this.desplazarVista(dx * avance, dy * avance);
  }

  /** Mueve la vista ampliada sin salirse de la diana completa; dice si se ha movido. */
  private desplazarVista(dx: number, dy: number): boolean {
    const vista = this.vista();
    const completa = this.vistaCompleta();
    const limitar = (v: number, min: number, sobra: number) => Math.max(min, Math.min(min + sobra, v));
    const x = limitar(vista.x + dx, completa.x, completa.ancho - vista.ancho);
    const y = limitar(vista.y + dy, completa.y, completa.alto - vista.alto);
    if (x === vista.x && y === vista.y) return false;
    this.vista.set({ ...vista, x, y });
    return true;
  }

  /** Píxeles de pantalla por zona con esa vista (el SVG la encaja entera y centrada en su caja). */
  private pxPorZona(vista: Vista): number {
    const caja = this.svg().nativeElement.getBoundingClientRect();
    return Math.min(caja.width / vista.ancho, caja.height / vista.alto);
  }

  /**
   * Con la diana ampliada y el dedo cerca de un borde, desplaza la vista hacia ese lado (más
   * deprisa cuanto más cerca) mientras siga ahí. El dedo queda quieto en la pantalla, así que el
   * punto marcado avanza con la vista.
   */
  private panear(): void {
    this.fotograma = null;
    const dedo = this.dedo;
    const vista = this.vista();
    const completa = this.vistaCompleta();
    if (!this.provisional() || !dedo || vista.ancho >= completa.ancho) return;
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
    if (!this.desplazarVista(empuje(dedo.x, caja.left, caja.width) * paso, empuje(dedo.y, caja.top, caja.height) * paso)) return;
    const punto = this.aZonas(dedo.x, dedo.y);
    if (punto) this.fijar(punto);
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

  /**
   * De la pantalla a la diana. Se calcula con la vista actual y no con la matriz del SVG, que entre dos
   * movimientos del dedo aún puede ser la de la vista anterior.
   */
  aZonas(clienteX: number, clienteY: number): Posicion | null {
    const vista = this.vista();
    const escala = this.pxPorZona(vista);
    if (!escala) return null;
    const caja = this.svg().nativeElement.getBoundingClientRect();
    const punto = {
      x: vista.x + vista.ancho / 2 + (clienteX - caja.left - caja.width / 2) / escala,
      y: vista.y + vista.alto / 2 + (clienteY - caja.top - caja.height / 2) / escala,
    };
    const maximo = DESVIACION_MAXIMA + (this.triple() ? SEPARACION_TRIPLE : 0);
    const limitar = (v: number, m: number) => Math.round(Math.max(-m, Math.min(m, v)) * 100) / 100;
    return { x: limitar(punto.x, DESVIACION_MAXIMA), y: limitar(-punto.y + this.desplazamiento, maximo) };
  }
}
