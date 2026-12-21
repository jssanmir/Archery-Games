import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Juego } from '../../motores';
import { GENERALES, NIVELES, REGLAS } from './reglas';

/** Las reglas de un modo y su duración estimada. */
@Component({
  selector: 'app-reglas-juego',
  template: `
    @if (reglas(); as r) {
      <p class="objetivo">{{ r.objetivo }}</p>
      <h3>Preparación</h3>
      <ul>
        @for (l of r.preparacion; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>Cada ronda</h3>
      <ul>
        @for (l of r.ronda; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>Quién gana</h3>
      <ul>
        @for (l of r.victoria; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>Casos especiales</h3>
      <ul>
        @for (l of r.aclaraciones; track $index) {
          <li>{{ l }}</li>
        }
        @for (l of generales; track $index) {
          <li>{{ l }}</li>
        }
      </ul>
      <h3>Duración estimada</h3>
      <p class="secundario pequeno">Rondas de 3 flechas: lo normal y, entre paréntesis, hasta dónde llegan 9 de cada 10 partidas.</p>
      <div class="tabla">
        <table>
          <thead>
            <tr>
              <th scope="col"></th>
              @for (n of niveles; track n) {
                <th scope="col">{{ n }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (f of r.duracion; track f.etiqueta) {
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
  protected readonly reglas = computed(() => REGLAS[this.juego() as Juego] ?? null);
  protected readonly niveles = NIVELES;
  protected readonly generales = GENERALES;
}
