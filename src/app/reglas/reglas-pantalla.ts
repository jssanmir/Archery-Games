import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JUEGOS } from '../../motores';
import { I18n } from '../i18n/i18n.service';
import { TPipe } from '../i18n/t.pipe';
import { ReglasJuego } from './reglas-juego';

@Component({
  selector: 'app-reglas-pantalla',
  imports: [RouterLink, ReglasJuego, TPipe],
  template: `
    @if (info(); as j) {
      <h1>{{ 'reglas.titulo' | t: { juego: i18n.textos.juegos[j.juego].nombre } }}</h1>
      <section class="tarjeta">
        <app-reglas-juego [juego]="j.juego" />
      </section>
      <div class="botones">
        <a class="boton principal" [routerLink]="['/nuevo', j.juego]">{{ 'reglas.retar' | t }}</a>
        <a class="boton" routerLink="/">{{ 'comun.volver' | t }}</a>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReglasPantalla {
  readonly juego = input.required<string>();
  protected readonly i18n = inject(I18n);
  protected readonly info = computed(() => JUEGOS.find((j) => j.juego === this.juego()) ?? null);
}
