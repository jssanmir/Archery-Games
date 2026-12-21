import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type Juego, JUEGOS } from '../../../motores';
import { duracionResumen } from '../../reglas/reglas';
import { RetoEnCurso } from '../../reto/reto.service';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  template: `
    @if (pendiente; as c) {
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
    <ul class="modos">
      @for (j of juegos; track j.juego) {
        <li>
          <div class="tarjeta modo">
            <a class="retar" [routerLink]="['/nuevo', j.juego]">
              <strong>{{ j.nombre }}</strong>
              <span class="secundario pequeno">{{ j.descripcion }}</span>
              <span class="pequeno jugadores">{{ jugadores(j.jugadores) }} · {{ duracion(j.juego) }}</span>
            </a>
            <a class="pequeno" [routerLink]="['/reglas', j.juego]">Ver reglas</a>
          </div>
        </li>
      }
    </ul>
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
  protected readonly pendiente = inject(RetoEnCurso).ultimoCodigo();

  protected duracion(j: Juego): string {
    return duracionResumen(j);
  }

  protected jugadores(n: readonly number[]): string {
    if (n.length === 1) return n[0] === 2 ? '1 contra 1' : `${n[0]} jugadores`;
    return n.join(', ').replace(/, (\d+)$/, ' o $1') + ' jugadores';
  }
}
