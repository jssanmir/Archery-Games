import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { type Juego, type TipoDiana, JUEGOS, anillosImpresos } from '../../../motores';
import { I18n } from '../../i18n/i18n.service';
import { TPipe } from '../../i18n/t.pipe';
import { duracionResumen } from '../../reglas/reglas';
import type { ConfigReto } from '../../reto/partida-reto';
import { RetoEnCurso } from '../../reto/reto.service';

interface OpcionDiana {
  tipo: TipoDiana;
  distancia: number;
}

const DIANAS: OpcionDiana[] = [
  { tipo: 'COMPLETA_40', distancia: 18 },
  { tipo: 'TRIPLE_40', distancia: 18 },
  { tipo: 'COMPLETA_122', distancia: 70 },
  { tipo: 'REDUCIDA_80', distancia: 50 },
];

@Component({
  selector: 'app-nuevo',
  imports: [FormsModule, RouterLink, TPipe],
  template: `
    @if (info(); as j) {
      <section class="tarjeta">
        <h1>{{ i18n.textos.juegos[j.juego].nombre }}</h1>
        <p class="secundario">{{ i18n.textos.juegos[j.juego].descripcion }}</p>
        <p class="pequeno">⏱️ {{ 'comun.duracionEstimada' | t: { duracion: duracion() } }} <a [routerLink]="['/reglas', j.juego]">{{ 'comun.verReglas' | t }}</a></p>
        <form class="formulario" (ngSubmit)="crear()">
          <label>
            {{ 'nuevo.diana' | t }}
            <select name="diana" [ngModel]="diana()" (ngModelChange)="cambiarDiana($event)">
              @for (d of dianas; track d.tipo) {
                <option [value]="d.tipo">{{ i18n.textos.nuevo.dianas[d.tipo] }}</option>
              }
            </select>
          </label>
          <label>
            {{ 'nuevo.distancia' | t }}
            <input type="number" name="distancia" min="5" max="90" [(ngModel)]="distancia" />
          </label>
          @if (j.juego === 'ESCALERA') {
            <label>
              {{ 'nuevo.jugadores' | t }}
              <select name="jugadores" [ngModel]="jugadoresEscalera()" (ngModelChange)="jugadoresEscalera.set($event)">
                <option [ngValue]="2">{{ 'comun.unoContraUno' | t }}</option>
                <option [ngValue]="4">{{ 'comun.dosContraDos' | t }}</option>
              </select>
            </label>
            <label>
              {{ 'nuevo.escalera' | t }}
              <select name="modo" [ngModel]="modoEscalera()" (ngModelChange)="modoEscalera.set($event)">
                <option value="RAPIDO">{{ 'nuevo.escaleraRapida' | t }}</option>
                <option value="LARGO">{{ 'nuevo.escaleraLarga' | t }}</option>
              </select>
            </label>
          }
          @if (j.juego === 'CRICKET') {
            <label>
              {{ 'nuevo.limiteRondas' | t }}
              <input type="number" name="limite" min="0" max="99" [(ngModel)]="limiteRondas" />
            </label>
          }
          @if (j.juego === 'BATALLA_NAVAL' && !reducida()) {
            <label class="casilla">
              <input type="checkbox" name="amable" [(ngModel)]="dianaAmable" />
              {{ 'nuevo.dianaAmable' | t }}
            </label>
          }
          <button type="submit" class="principal grande" [disabled]="creando()">{{ (creando() ? 'nuevo.creando' : 'nuevo.crear') | t }}</button>
          @if (contraAlicia()) {
            <button type="button" class="grande" [disabled]="creando()" (click)="crear(true)">🏹 {{ 'nuevo.contraAlicia' | t }}</button>
            <p class="pequeno secundario">{{ 'nuevo.contraAliciaAyuda' | t }}</p>
          }
        </form>
        @if (error(); as e) {
          <p class="error" role="alert">{{ e }}</p>
        }
      </section>
      <a routerLink="/" class="boton enlace">{{ 'comun.volver' | t }}</a>
    }
  `,
  styles: `
    .casilla {
      display: flex;
      gap: 8px;
      align-items: center;
      input {
        width: auto;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Nuevo {
  readonly juego = input.required<string>();
  protected readonly i18n = inject(I18n);
  private readonly retos = inject(RetoEnCurso);
  private readonly router = inject(Router);

  protected readonly dianas = DIANAS;
  protected readonly info = computed(() => JUEGOS.find((j) => j.juego === this.juego()) ?? null);
  protected readonly diana = signal<TipoDiana>('COMPLETA_40');
  protected readonly reducida = computed(() => Math.min(...anillosImpresos(this.diana())) >= 5);
  protected distancia = 18;
  protected limiteRondas = 20;
  protected dianaAmable = false;
  protected readonly modoEscalera = signal<'RAPIDO' | 'LARGO'>('RAPIDO');
  protected readonly jugadoresEscalera = signal(2);
  protected readonly duracion = computed(() => {
    const j = this.juego() as Juego;
    return j === 'ESCALERA' ? duracionResumen(this.i18n, j, this.jugadoresEscalera(), this.modoEscalera()) : duracionResumen(this.i18n, j);
  });
  /** Alicia juega los modos de 1 contra 1 (Escalera, solo si es 1 contra 1). */
  protected readonly contraAlicia = computed(() => {
    const j = this.info();
    if (!j || !j.jugadores.includes(2)) return false;
    return j.juego !== 'ESCALERA' || this.jugadoresEscalera() === 2;
  });
  protected readonly creando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected cambiarDiana(t: TipoDiana): void {
    this.diana.set(t);
    this.distancia = DIANAS.find((d) => d.tipo === t)?.distancia ?? this.distancia;
  }

  protected async crear(contraAlicia = false): Promise<void> {
    const juego = this.juego() as Juego;
    const c: ConfigReto = {
      juego,
      diana: this.diana(),
      distancia: Math.round(Number(this.distancia)) || 18,
      semilla: (Math.random() * 2 ** 32) >>> 0,
      ...(juego === 'CRICKET' && { limiteRondas: Math.max(0, Math.round(Number(this.limiteRondas)) || 0) }),
      ...(juego === 'BATALLA_NAVAL' && { dianaAmable: this.dianaAmable && !this.reducida() }),
      ...(juego === 'ESCALERA' && { modoEscalera: this.modoEscalera() }),
    };
    this.creando.set(true);
    this.error.set(null);
    try {
      const codigo = contraAlicia
        ? await this.retos.crearContraAlicia(c)
        : await this.retos.crear(c, juego === 'ESCALERA' ? this.jugadoresEscalera() : undefined);
      await this.router.navigate(['/reto', codigo]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.creando.set(false);
    }
  }
}
