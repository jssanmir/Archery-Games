import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { escanearQr, hayEscaner } from '../../reto/escaner';
import { RetoEnCurso, normalizarCodigo } from '../../reto/reto.service';

@Component({
  selector: 'app-unirse',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="tarjeta">
      <h1>Unirme a un reto</h1>
      @if (escaner) {
        <button type="button" class="principal grande" [disabled]="enviando()" (click)="escanear()">📷 Escanear el QR</button>
        <div class="separador" aria-hidden="true"><span>o escribe el código</span></div>
      }
      <form class="formulario" (ngSubmit)="unirse(codigo)">
        <label>
          Código del reto
          <input name="codigo" autocomplete="off" autocapitalize="characters" maxlength="6" placeholder="ABC234" [(ngModel)]="codigo" />
        </label>
        <button type="submit" class="grande" [class.principal]="!escaner" [disabled]="enviando() || codigo.trim().length < 6">
          {{ enviando() ? 'Uniéndome…' : 'Unirme' }}
        </button>
      </form>
      @if (error(); as e) {
        <p class="error" role="alert">{{ e }}</p>
      }
    </section>
    <a routerLink="/" class="boton enlace">Volver</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Unirse {
  private readonly retos = inject(RetoEnCurso);
  private readonly router = inject(Router);
  protected readonly escaner = hayEscaner();
  protected codigo = '';
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async escanear(): Promise<void> {
    try {
      const texto = await escanearQr();
      if (texto) await this.unirse(texto);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    }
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
