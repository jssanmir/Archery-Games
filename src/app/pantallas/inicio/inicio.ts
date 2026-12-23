import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type Juego, JUEGOS } from '../../../motores';
import { duracionResumen } from '../../reglas/reglas';
import { environment } from '../../../environments/environment';
import { I18n } from '../../i18n/i18n.service';
import { SelectorIdioma } from '../../i18n/selector-idioma';
import { TPipe } from '../../i18n/t.pipe';
import { RetoEnCurso } from '../../reto/reto.service';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, SelectorIdioma, TPipe],
  template: `
    @if (abiertos().length; as n) {
      <section class="tarjeta aviso">
        <p>{{ 'inicio.retoAbierto' | t: { n } }}</p>
        @for (c of abiertos(); track c) {
          <a class="boton principal grande abierto" [routerLink]="['/reto', c]">{{ 'inicio.volverAlReto' | t: { codigo: c } }}</a>
        }
      </section>
    }
    <section class="tarjeta">
      <h1>{{ 'inicio.teHanRetado' | t }}</h1>
      <p class="secundario">{{ 'inicio.escanea' | t }}</p>
      <a class="boton principal grande" routerLink="/unirse">{{ 'inicio.unirme' | t }}</a>
    </section>
    <h2>{{ 'inicio.retar' | t }}</h2>
    <p class="secundario pequeno">{{ 'inicio.retarAyuda' | t }}</p>
    <ul class="modos">
      @for (j of juegos; track j.juego) {
        <li>
          <div class="tarjeta modo">
            <a class="retar" [routerLink]="['/nuevo', j.juego]">
              <img class="grafico" [src]="grafico(j.juego)" alt="" width="1080" height="420" />
              <strong>{{ i18n.textos.juegos[j.juego].nombre }}</strong>
              <span class="secundario pequeno">{{ i18n.textos.juegos[j.juego].descripcion }}</span>
              <span class="pequeno jugadores">{{ jugadores(j.jugadores) }} · {{ duracion(j.juego) }}</span>
            </a>
            <a class="pequeno" [routerLink]="['/reglas', j.juego]">{{ 'comun.verReglas' | t }}</a>
          </div>
        </li>
      }
    </ul>
    <app-selector-idioma />
    <p class="pequeno secundario centrado">
      <a [href]="eliminarCuenta" target="_blank" rel="noopener">{{ 'inicio.eliminarCuenta' | t }}</a>
    </p>
  `,
  styles: `
    .abierto + .abierto {
      margin-top: 8px;
    }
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
  protected readonly i18n = inject(I18n);
  protected readonly juegos = JUEGOS;
  /** Apple y Google piden poder iniciar el borrado de la cuenta desde la app. */
  protected readonly eliminarCuenta = `${environment.webArcheryTrack}/eliminar-cuenta`;
  private readonly retos = inject(RetoEnCurso);
  protected readonly abiertos = signal(this.retos.abiertos());

  constructor() {
    void this.retos.comprobarAbiertos().then((c) => this.abiertos.set(c));
  }

  /** Gráfico de la tarjeta (public/modos, dibujado en scripts/modos). */
  protected grafico(j: Juego): string {
    return `modos/${j.toLowerCase().replace('_', '-')}.webp`;
  }

  protected duracion(j: Juego): string {
    return duracionResumen(this.i18n, j);
  }

  protected jugadores(n: readonly number[]): string {
    if (n.length === 1 && n[0] === 2) return this.i18n.t('comun.unoContraUno');
    return this.i18n.t('comun.jugadores', { n: this.i18n.lista(n, 'o') });
  }
}
