import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { type Juego, type Valor, anillosImpresos, esValor } from '../../../motores';
import { Cuenta } from '../../archerytrack/cuenta.service';
import { Sincronizacion } from '../../archerytrack/sincronizacion.service';
import { Diana, type Impacto } from '../../componentes/diana/diana';
import { Marcador } from '../../componentes/marcador/marcador';
import { environment } from '../../../environments/environment';
import type { Posicion } from '../../componentes/diana/geometria';
import { I18n } from '../../i18n/i18n.service';
import { TPipe } from '../../i18n/t.pipe';
import { ReglasJuego } from '../../reglas/reglas-juego';
import { duracionResumen } from '../../reglas/reglas';
import { consigna, describirEvento } from '../../reto/marcador';
import type { FlechaReto } from '../../reto/partida-reto';
import { clienteId } from '../../reto/registro';
import { RetoEnCurso } from '../../reto/reto.service';
import { fraseAlicia } from '../../alicia/alicia';

function suma(t: readonly { valor: string }[]): number {
  return t.reduce((s, f) => s + (f.valor === 'X' ? 10 : f.valor === 'M' ? 0 : Number(f.valor)), 0);
}

const DISPARO = {
  AGUA: { icono: '💧', texto: 'reto.agua' },
  TOCADO: { icono: '💥', texto: 'reto.tocado' },
  HUNDIDO: { icono: '🔥', texto: 'reto.hundido' },
} as const;

@Component({
  selector: 'app-reto',
  imports: [RouterLink, Diana, ReglasJuego, Marcador, TPipe],
  templateUrl: './reto.html',
  styleUrl: './reto.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RetoPantalla {
  readonly codigo = input.required<string>();
  protected readonly retos = inject(RetoEnCurso);
  private readonly sincronizacion = inject(Sincronizacion);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);

  private readonly cuenta = inject(Cuenta);

  protected readonly reto = this.retos.reto;
  protected readonly partida = this.retos.partida;
  /** Ha pulsado abandonar y falta que lo confirme. */
  protected readonly confirmando = signal(false);
  protected readonly qr = signal<string | null>(null);
  private readonly paso = computed(() => this.partida()?.paso ?? 0);
  /** Flechas de la tanda que estoy apuntando. */
  protected readonly flechas = signal<FlechaReto[]>([]);

  protected readonly nombreJuego = computed(() => {
    const juego = this.reto()?.juego ?? '';
    return this.i18n.textos.juegos[juego as Juego]?.nombre ?? juego;
  });
  protected readonly duracion = computed(() => {
    const r = this.reto();
    const c = this.retos.config();
    if (!r || !c) return '';
    const jugadores = r.minJugadores === r.maxJugadores ? r.minJugadores : r.estado === 'ESPERANDO' ? undefined : r.jugadores.length;
    return duracionResumen(this.i18n, r.juego as Juego, jugadores, c.modoEscalera);
  });
  protected readonly jugadores = computed(() => this.i18n.lista(this.retos.nombres(), 'y'));
  /** Con el email: la misma persona puede tener dos cuentas con el mismo nombre. */
  protected readonly miCuenta = computed(() => {
    const u = this.cuenta.usuario();
    return u ? `${u.nombre} (${u.email})` : '';
  });
  protected readonly soyCreador = computed(() => this.reto()?.miOrden === 1);
  protected readonly faltan = computed(() => {
    const r = this.reto();
    return r ? Math.max(0, r.minJugadores - r.jugadores.length) : 0;
  });
  protected readonly consigna = computed(() => {
    const p = this.partida();
    const yo = this.retos.yo();
    return p && yo !== null ? consigna(this.i18n, p.estado, yo) : '';
  });
  protected readonly flechasPorTanda = computed(() => (this.partida()?.estado.fase === 'DESEMPATE' ? 1 : 3));
  protected readonly valorMinimo = computed(() => Math.min(...anillosImpresos(this.retos.config()?.diana ?? 'COMPLETA_40')));
  protected readonly triple = computed(() => this.retos.config()?.diana === 'TRIPLE_40');
  protected readonly impactos = computed<Impacto[]>(() =>
    this.flechas().flatMap((f, i) => (typeof f.x === 'number' && typeof f.y === 'number' ? [{ x: f.x, y: f.y, spot: f.spot, etiqueta: String(i + 1) }] : [])),
  );
  protected readonly esperandoA = computed(() => {
    const p = this.partida();
    if (!p) return '';
    const n = this.retos.nombres();
    const yo = this.retos.yo();
    const otros = p.faltanTandas.filter((j) => j !== yo).map((j) => n[j] ?? this.i18n.t('comun.jugador', { n: j + 1 }));
    return otros.join(', ');
  });
  /** Lo que pasó en la última ronda resuelta. */
  protected readonly ultimaRonda = computed(() => {
    const p = this.partida();
    const ultimo = p?.pasos.at(-1);
    if (!p || !ultimo) return [];
    const n = this.retos.nombres();
    const e = p.estado;
    const disparos = e.juego === 'BATALLA_NAVAL' && !ultimo.desempate ? e.historial[ultimo.antes.ronda - 1] : undefined;
    const tandas = ultimo.tandas.flatMap((t, j) => {
      if (!t) return [];
      const d = disparos?.[j];
      const flechas = t.map((f, k) => (d?.[k] ? `${f.valor} ${DISPARO[d[k]].icono} ${this.i18n.t(DISPARO[d[k]].texto)}` : f.valor)).join(d ? ', ' : ' ');
      return [`${n[j] ?? j + 1}: ${flechas}`];
    });
    const eventos = ultimo.eventos.map((e) => describirEvento(this.i18n, e, n)).filter((x): x is string => !!x);
    return [...tandas, ...eventos];
  });
  /** Lo que dice Alicia en un duelo contra ella, según cómo va la partida. */
  protected readonly fraseAlicia = computed(() => {
    const p = this.partida();
    const nivel = this.retos.alicia();
    const c = this.retos.config();
    return p && nivel && c ? fraseAlicia(this.i18n.textos.alicia, p, nivel, c.semilla) : null;
  });

  protected readonly ganador = computed(() => {
    const p = this.partida();
    if (!p || p.estado.fase !== 'TERMINADA' || p.estado.ganador === null) return null;
    const n = this.retos.nombres();
    const e = p.estado;
    if (e.juego === 'ESCALERA' && e.jugadores === 4) {
      const eq = e.equipos.find((x) => x.includes(e.ganador as number)) ?? [];
      return this.i18n.lista(eq.map((j) => n[j] ?? ''), 'y');
    }
    return n[e.ganador as number] ?? this.i18n.t('comun.jugador', { n: (e.ganador as number) + 1 });
  });
  /** Mis barcos (Batalla Naval) o mi anillo (Asesino). */
  protected readonly miSecreto = computed(() => {
    const r = this.reto();
    const s = r?.miSecreto;
    if (s == null) return null;
    if (r?.juego === 'ASESINO') return this.i18n.t('reto.tuAnillo', { anillo: String(s) });
    if (r?.juego === 'BATALLA_NAVAL') {
      const barcos = (s as { barcos?: { anillo: number; tamano: number }[] }).barcos ?? [];
      return this.i18n.t('reto.tusBarcos', { barcos: barcos.map((b) => `${b.anillo} (${b.tamano})`).join(', ') });
    }
    return null;
  });
  /** Todas las rondas, para el resumen final: las flechas de cada uno y su suma. */
  protected readonly resumen = computed(() => {
    const p = this.partida();
    if (!p) return [];
    let ronda = 0;
    return p.pasos.map((paso) => {
      if (!paso.desempate) ronda++;
      return {
        numero: paso.numero,
        ronda,
        desempate: paso.desempate,
        objetivo: paso.antes.juego === 'CAZADOR' && !paso.desempate ? paso.antes.objetivo : null,
        celdas: paso.tandas.map((t) => (t ? t.map((f) => f.valor).join(' ') + (t.length > 1 ? ` (${suma(t)})` : '') : '–')),
      };
    });
  });
  protected readonly desempates = computed(() => this.partida()?.pasos.filter((p) => p.desempate).length ?? 0);
  protected readonly enlaceTirada = computed(() => {
    const r = this.reto();
    if (!r?.miOrden) return null;
    const id = this.sincronizacion.subidas()[clienteId(r.codigo, r.miOrden)];
    return id ? `${environment.webArcheryTrack}/tirada/${id}` : null;
  });
  protected readonly guardada = computed(() => {
    const r = this.reto();
    if (!r?.miOrden) return null;
    const id = clienteId(r.codigo, r.miOrden);
    if (this.sincronizacion.subidas()[id]) return this.i18n.t('reto.guardada');
    const p = this.sincronizacion.pendientes().find((x) => x.clienteId === id);
    if (p) return p.error ? this.i18n.t('reto.pendiente', { error: p.error }) : this.i18n.t('reto.guardando');
    return null;
  });

  constructor() {
    effect(() => {
      // Solo al cambiar de código: si dependiera del reto, cada cambio (también cancelarlo) lo volvería a abrir
      const codigo = this.codigo();
      untracked(() => void this.retos.abrir(codigo));
    });
    // El QR lleva solo el código: el otro móvil lo lee con la app
    effect(() => {
      const r = this.reto();
      if (r?.estado === 'ESPERANDO' && !this.qr()) {
        void QRCode.toDataURL(r.codigo, { margin: 1, width: 240 }).then((u) => this.qr.set(u));
      }
    });
    // Cada paso nuevo empieza con la tanda vacía
    effect(() => {
      this.paso();
      this.flechas.set([]);
    });
    inject(DestroyRef).onDestroy(() => this.retos.cerrar());
  }

  protected marcar(m: { posicion: Posicion; valor: string }): void {
    if (this.flechas().length >= this.flechasPorTanda() || !esValor(m.valor)) return;
    const { x, y, spot } = m.posicion;
    const f: FlechaReto = { valor: m.valor, distancia: Math.round(Math.hypot(x, y) * 100) / 100, x, y, ...(spot !== undefined && { spot }) };
    this.flechas.update((l) => [...l, f]);
  }

  protected teclear(v: Valor): void {
    if (this.flechas().length >= this.flechasPorTanda()) return;
    this.flechas.update((l) => [...l, { valor: v, distancia: null }]);
  }

  protected deshacer(): void {
    this.flechas.update((l) => l.slice(0, -1));
  }

  /** Elimina el reto sin empezar o el duelo a medias contra Alicia (no se guarda ni cuenta para la revancha). */
  protected async cancelar(): Promise<void> {
    if (await this.retos.cancelar()) await this.router.navigate(['/']);
  }

  /** Deja la partida entre móviles: se acaba para todos. */
  protected async abandonar(): Promise<void> {
    if (await this.retos.abandonar()) await this.router.navigate(['/']);
    else this.confirmando.set(false);
  }

  protected async enviar(): Promise<void> {
    if (this.flechas().length !== this.flechasPorTanda()) return;
    await this.retos.enviarTanda(this.flechas());
  }
}
