import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type Juego, JUEGOS } from '../../../motores';
import { duracionResumen } from '../../reglas/reglas';
import { environment } from '../../../environments/environment';
import { RetoEnCurso } from '../../reto/reto.service';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  template: `
    @if (pendiente(); as c) {
      <section class="tarjeta aviso">
        <p>Tienes un reto abierto.</p>
        <a class="boton principal grande" [routerLink]="['/reto', c]">Volver al reto {{ c }}</a>
      </section>
    }
    <section class="tarjeta">
      <h1>¿Te han retado?</h1>
      <p class="secundario">Escanea el QR del móvil de quien te reta o escribe su código.</p>
      <a class="boton principal grande" routerLink="/unirse">Unirme a un reto</a>
    </section>
    <h2>Retar con un modo</h2>
    <p class="secundario pequeno">Elige un modo para retar a otros arqueros o para jugar contra Alicia, la rival virtual.</p>
    <ul class="modos">
      @for (j of juegos; track j.juego) {
        <li>
          <div class="tarjeta modo">
            <a class="retar" [routerLink]="['/nuevo', j.juego]">
              <img class="grafico" [src]="grafico(j.juego)" alt="" width="1080" height="420" />
              <strong>{{ j.nombre }}</strong>
              <span class="secundario pequeno">{{ j.descripcion }}</span>
              <span class="pequeno jugadores">{{ jugadores(j.jugadores) }} · {{ duracion(j.juego) }}</span>
            </a>
            <a class="pequeno" [routerLink]="['/reglas', j.juego]">Ver reglas</a>
          </div>
        </li>
      }
    </ul>
    <p class="pequeno secundario centrado">
      <a [href]="eliminarCuenta" target="_blank" rel="noopener">Eliminar cuenta de ArcheryTrack</a>
    </p>
  `,
  styles: `
    .modos {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .modo {
      display: grid;
      gap: 6px;
      overflow: hidden;
    }
    .grafico {
      display: block;
      width: calc(100% + 32px);
      height: auto;
      margin: -16px -16px 8px;
    }
    .retar {
      display: grid;
      gap: 4px;
      color: inherit;
      text-decoration: none;
    }
    .jugadores {
      color: var(--acento);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Inicio {
  protected readonly juegos = JUEGOS;
  /** Apple y Google piden poder iniciar el borrado de la cuenta desde la app. */
  protected readonly eliminarCuenta = `${environment.webArcheryTrack}/eliminar-cuenta`;
  private readonly retos = inject(RetoEnCurso);
  protected readonly pendiente = signal(this.retos.ultimoCodigo());

  constructor() {
    void this.retos.comprobarUltimo().then((c) => this.pendiente.set(c));
  }

  /** Gráfico de la tarjeta (public/modos, dibujado en scripts/modos). */
  protected grafico(j: Juego): string {
    return `modos/${j.toLowerCase().replace('_', '-')}.webp`;
  }

  protected duracion(j: Juego): string {
    return duracionResumen(j);
  }

  protected jugadores(n: readonly number[]): string {
    if (n.length === 1) return n[0] === 2 ? '1 contra 1' : `${n[0]} jugadores`;
    return n.join(', ').replace(/, (\d+)$/, ' o $1') + ' jugadores';
  }
}
