import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JUEGOS } from '../../motores';
import { ReglasJuego } from './reglas-juego';

@Component({
  selector: 'app-reglas-pantalla',
  imports: [RouterLink, ReglasJuego],
  template: `
    @if (info(); as j) {
      <h1>{{ j.nombre }}: reglas</h1>
      <section class="tarjeta">
        <app-reglas-juego [juego]="j.juego" />
      </section>
      <div class="botones">
        <a class="boton principal" [routerLink]="['/nuevo', j.juego]">Retar con este modo</a>
        <a class="boton" routerLink="/">Volver</a>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReglasPantalla {
  readonly juego = input.required<string>();
  protected readonly info = computed(() => JUEGOS.find((j) => j.juego === this.juego()) ?? null);
}
