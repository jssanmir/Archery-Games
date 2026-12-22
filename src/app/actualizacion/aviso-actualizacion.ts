import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TPipe } from '../i18n/t.pipe';
import { Actualizacion } from './actualizacion.service';

/** Ventana «Hay una versión nueva. ¿Actualizar?» encima de cualquier pantalla menos la partida. */
@Component({
  selector: 'app-aviso-actualizacion',
  imports: [TPipe],
  template: `
    @if (actualizacion.preguntar()) {
      <div class="fondo">
        <section class="aviso" role="alertdialog" aria-modal="true" aria-labelledby="aviso-titulo" aria-describedby="aviso-texto">
          <div class="icono" aria-hidden="true">🏹✨</div>
          <h2 id="aviso-titulo">{{ 'actualizacion.titulo' | t }}</h2>
          <p id="aviso-texto">{{ 'actualizacion.texto' | t }}</p>
          <div class="botones">
            <button type="button" class="secundario" (click)="actualizacion.masTarde()" [disabled]="actualizacion.actualizando()">
              {{ 'actualizacion.masTarde' | t }}
            </button>
            <button type="button" class="primario" (click)="actualizacion.actualizar()" [disabled]="actualizacion.actualizando()">
              {{ (actualizacion.actualizando() ? 'actualizacion.abriendo' : 'actualizacion.actualizar') | t }}
            </button>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .fondo,
    .aviso {
      box-sizing: border-box;
    }
    .fondo {
      position: fixed;
      inset: 0;
      z-index: 50;
      display: grid;
      place-items: center;
      background: rgb(0 0 0 / 0.6);
      /* Zonas seguras de Android (barra de estado y de navegación) */
      padding: calc(16px + var(--zona-segura-arriba, 0px)) calc(16px + var(--zona-segura-derecha, 0px))
        calc(16px + var(--zona-segura-abajo, 0px)) calc(16px + var(--zona-segura-izquierda, 0px));
    }
    .aviso {
      width: min(100%, 380px);
      background: var(--superficie);
      border: 1px solid var(--borde);
      border-radius: 16px;
      padding: 20px;
      text-align: center;
      box-shadow: 0 12px 40px rgb(0 0 0 / 0.5);
    }
    .icono {
      font-size: 2.2rem;
    }
    h2 {
      margin: 8px 0;
      color: var(--acento);
      font-size: 1.3rem;
    }
    p {
      margin: 0 0 18px;
      color: var(--texto-2);
    }
    .botones {
      display: flex;
      gap: 10px;
    }
    button {
      flex: 1;
      min-height: 44px;
      border-radius: 10px;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.6;
    }
    .primario {
      background: var(--acento);
      color: #102010;
      border: none;
    }
    .secundario {
      background: transparent;
      color: var(--texto);
      border: 1px solid var(--borde);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisoActualizacionComponente {
  protected readonly actualizacion = inject(Actualizacion);
}
