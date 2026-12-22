import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LectorQr, hayCamara } from '../../componentes/lector-qr/lector-qr';
import { TPipe } from '../../i18n/t.pipe';
import { RetoEnCurso, normalizarCodigo } from '../../reto/reto.service';

@Component({
  selector: 'app-unirse',
  imports: [FormsModule, RouterLink, LectorQr, TPipe],
  template: `
    <section class="tarjeta">
      <h1>{{ 'unirse.titulo' | t }}</h1>
      @if (escaner) {
        <button type="button" class="principal grande" [disabled]="enviando()" (click)="leyendo.set(true)">📷 {{ 'unirse.escanear' | t }}</button>
        <div class="separador" aria-hidden="true"><span>{{ 'unirse.oEscribe' | t }}</span></div>
      }
      <form class="formulario" (ngSubmit)="unirse(codigo)">
        <label>
          {{ 'unirse.codigo' | t }}
          <input name="codigo" autocomplete="off" autocapitalize="characters" maxlength="6" placeholder="ABC234" [(ngModel)]="codigo" />
        </label>
        <button type="submit" class="grande" [class.principal]="!escaner" [disabled]="enviando() || codigo.trim().length < 6">
          {{ (enviando() ? 'unirse.uniendome' : 'unirse.unirme') | t }}
        </button>
      </form>
      @if (error(); as e) {
        <p class="error" role="alert">{{ e }}</p>
      }
    </section>
    <a routerLink="/" class="boton enlace">{{ 'comun.volver' | t }}</a>
    @if (leyendo()) {
      <app-lector-qr (leido)="leido($event)" (cerrar)="leyendo.set(false)" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Unirse {
  private readonly retos = inject(RetoEnCurso);
  private readonly router = inject(Router);
  protected readonly escaner = hayCamara();
  protected readonly leyendo = signal(false);
  protected codigo = '';
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async leido(texto: string): Promise<void> {
    this.leyendo.set(false);
    await this.unirse(texto);
  }

  protected async unirse(texto: string): Promise<void> {
    this.enviando.set(true);
    this.error.set(null);
    try {
      const codigo = await this.retos.unirse(normalizarCodigo(texto));
      await this.router.navigate(['/reto', codigo]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
