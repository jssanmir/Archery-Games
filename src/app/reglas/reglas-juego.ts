import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { Juego } from '../../motores';
import { I18n } from '../i18n/i18n.service';
import { TPipe } from '../i18n/t.pipe';
import { DURACIONES, etiquetaDuracion } from './reglas';

/** Las reglas de un modo y su duración estimada. */
@Component({
  selector: 'app-reglas-juego',
  imports: [TPipe],
  template: `
    @if (reglas(); as r) {
      <p class="objetivo">{{ r.objetivo }}</p>
      <h3>{{ 'reglas.preparacion' | t }}</h3>
      <ul>
        @for (l of r.preparacion; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>{{ 'reglas.ronda' | t }}</h3>
      <ul>
        @for (l of r.ronda; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>{{ 'reglas.victoria' | t }}</h3>
      <ul>
        @for (l of r.victoria; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>{{ 'reglas.aclaraciones' | t }}</h3>
      <ul>
        @for (l of r.aclaraciones; track $index) {
          <li>{{ l }}</li>
        }
        @for (l of i18n.textos.reglas.generales; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>{{ 'reglas.duracion' | t }}</h3>
      <p class="secundario pequeno">{{ 'reglas.duracionAyuda' | t }}</p>
      <div class="tabla">
        <table>
          <thead>
            <tr>
              <th scope="col"></th>
              @for (n of i18n.textos.reglas.niveles; track n) {
                <th scope="col">{{ n }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (f of duraciones(); track f.etiqueta) {
              <tr>
                <th scope="row">{{ f.etiqueta }}</th>
                @for (n of f.niveles; track $index) {
                  <td>
                    {{ n.mediana }} <span class="secundario">({{ n.p90 }})</span>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    h3 {
      font-size: 1rem;
      margin: 14px 0 4px;
    }
    ul {
      padding-left: 20px;
      margin: 0;
    }
    li {
      margin-bottom: 4px;
    }
    .objetivo {
      font-weight: 600;
      margin-top: 0;
    }
    .tabla {
      overflow-x: auto;
    }
    table {
      border-collapse: collapse;
      width: 100%;
      font-size: 0.9rem;
    }
    th,
    td {
      padding: 4px 6px;
      text-align: right;
      white-space: nowrap;
    }
    th[scope='row'] {
      text-align: left;
      font-weight: 600;
    }
    thead th {
      color: var(--texto-2);
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReglasJuego {
  readonly juego = input.required<string>();
  protected readonly i18n = inject(I18n);
  protected readonly reglas = computed(() => (this.juego() in DURACIONES ? this.i18n.textos.reglas[this.juego() as Juego] : null));
  protected readonly duraciones = computed(() =>
    DURACIONES[this.juego() as Juego].map((f) => ({ etiqueta: etiquetaDuracion(this.i18n, this.juego() as Juego, f), niveles: f.niveles })),
  );
}
