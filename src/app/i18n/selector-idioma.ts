import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from './i18n.service';
import { IDIOMAS } from './idiomas';
import { TPipe } from './t.pipe';

/** Desplegable para cambiar el idioma de la app (cada idioma con su propio nombre). */
@Component({
  selector: 'app-selector-idioma',
  imports: [TPipe],
  template: `
    <label>
      <span><span aria-hidden="true">🌐</span> {{ 'comun.idioma' | t }}</span>
      <select name="idioma" (change)="i18n.cambiar($any($event.target).value)">
        @for (i of idiomas; track i.codigo) {
          <option [value]="i.codigo" [lang]="i.codigo" [selected]="i.codigo === i18n.idioma">{{ i.nombre }}</option>
        }
      </select>
    </label>
  `,
  styles: `
    label {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin: 14px 0;
      color: var(--texto-2);
    }
    select {
      width: auto;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectorIdioma {
  protected readonly i18n = inject(I18n);
  protected readonly idiomas = IDIOMAS;
}
