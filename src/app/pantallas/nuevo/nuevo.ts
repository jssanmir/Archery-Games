import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { type Juego, type TipoDiana, JUEGOS, anillosImpresos } from '../../../motores';
import { duracionResumen } from '../../reglas/reglas';
import type { ConfigReto } from '../../reto/partida-reto';
import { RetoEnCurso } from '../../reto/reto.service';

interface OpcionDiana {
  tipo: TipoDiana;
  nombre: string;
  distancia: number;
}

const DIANAS: OpcionDiana[] = [
  { tipo: 'COMPLETA_40', nombre: 'Sala · completa de 40 cm', distancia: 18 },
  { tipo: 'TRIPLE_40', nombre: 'Sala · triple vertical (6 al 10)', distancia: 18 },
  { tipo: 'COMPLETA_122', nombre: 'Aire libre · completa de 122 cm', distancia: 70 },
  { tipo: 'REDUCIDA_80', nombre: 'Aire libre · reducida de 80 cm (5 al 10)', distancia: 50 },
];

@Component({
  selector: 'app-nuevo',
  imports: [FormsModule, RouterLink],
  template: `
    @if (info(); as j) {
      <section class="tarjeta">
        <h1>{{ j.nombre }}</h1>
        <p class="secundario">{{ j.descripcion }}</p>
        <p class="pequeno">⏱️ Duración estimada: {{ duracion() }}. <a [routerLink]="['/reglas', j.juego]">Ver reglas</a></p>
        <form class="formulario" (ngSubmit)="crear()">
          <label>
            Diana
            <select name="diana" [ngModel]="diana()" (ngModelChange)="cambiarDiana($event)">
              @for (d of dianas; track d.tipo) {
                <option [value]="d.tipo">{{ d.nombre }}</option>
              }
            </select>
          </label>
          <label>
            Distancia (m)
            <input type="number" name="distancia" min="5" max="90" [(ngModel)]="distancia" />
          </label>
          @if (j.juego === 'ESCALERA') {
            <label>
              Jugadores
              <select name="jugadores" [ngModel]="jugadoresEscalera()" (ngModelChange)="jugadoresEscalera.set($event)">
                <option [ngValue]="2">1 contra 1</option>
                <option [ngValue]="4">2 contra 2</option>
              </select>
            </label>
            <label>
              Escalera
              <select name="modo" [ngModel]="modoEscalera()" (ngModelChange)="modoEscalera.set($event)">
                <option value="RAPIDO">Rápida: del 10 al 5</option>
                <option value="LARGO">Larga: del 10 al 1</option>
              </select>
            </label>
          }
          @if (j.juego === 'CRICKET') {
            <label>
              Límite de rondas (0 = sin límite)
              <input type="number" name="limite" min="0" max="99" [(ngModel)]="limiteRondas" />
            </label>
          }
          @if (j.juego === 'BATALLA_NAVAL' && !reducida()) {
            <label class="casilla">
              <input type="checkbox" name="amable" [(ngModel)]="dianaAmable" />
              Diana amable: barcos solo del 5 al 10
            </label>
          }
          <button type="submit" class="principal grande" [disabled]="creando()">{{ creando() ? 'Creando…' : 'Crear reto' }}</button>
          @if (contraAlicia()) {
            <button type="button" class="grande" [disabled]="creando()" (click)="crear(true)">🏹 Jugar contra Alicia</button>
            <p class="pequeno secundario">
              ¿Sin nadie con quien jugar? Alicia, la rival virtual de ArcheryTrack, tira como tú en tus últimas tiradas con esta
              diana, un poco mejor, y no se calla. Tú tiras en tu diana y ella en la suya.
            </p>
          }
        </form>
        @if (error(); as e) {
          <p class="error" role="alert">{{ e }}</p>
        }
      </section>
      <a routerLink="/" class="boton enlace">Volver</a>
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
    return j === 'ESCALERA' ? duracionResumen(j, this.jugadoresEscalera(), this.modoEscalera()) : duracionResumen(j);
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
