import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ErrorApi } from '../../archerytrack/api';
import { Apple, type CredencialApple } from '../../archerytrack/apple';
import { Cuenta } from '../../archerytrack/cuenta.service';
import { Google } from '../../archerytrack/google';
import { GoogleNavegador } from '../../archerytrack/google-navegador';
import { Sincronizacion } from '../../archerytrack/sincronizacion.service';
import { I18n } from '../../i18n/i18n.service';
import { SelectorIdioma } from '../../i18n/selector-idioma';
import { TPipe } from '../../i18n/t.pipe';

/** Clave de localStorage: el selector de Android falló una vez y se entra por el navegador. */
const PREFERIR_NAVEGADOR = 'ag.googleNavegador';

function leerPreferencia(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function guardarPreferencia(clave: string, valor: string): void {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // Sin almacenamiento, se vuelve a probar el selector la próxima vez
  }
}

@Component({
  selector: 'app-entrar',
  imports: [FormsModule, SelectorIdioma, TPipe],
  templateUrl: './entrar.html',
  styleUrl: './entrar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Entrar {
  protected readonly cuenta = inject(Cuenta);
  protected readonly google = inject(Google);
  protected readonly apple = inject(Apple);
  private readonly googleNavegador = inject(GoogleNavegador);
  protected readonly sincronizacion = inject(Sincronizacion);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  protected readonly web = environment.webArcheryTrack;
  protected email = '';
  protected password = '';
  /** Con qué está entrando ahora (null: con nada). */
  protected readonly enviando = signal<'email' | 'google' | 'apple' | null>(null);
  protected readonly error = signal<string | null>(null);
  /** Si falla Google: paquete y huella de la app instalada, para compararlos con Google Cloud. */
  protected readonly firmaApp = signal<string | null>(null);

  protected async entrar(): Promise<void> {
    if (!this.email || !this.password || this.enviando()) return;
    await this.intentar('email', () => this.cuenta.entrar(this.email, this.password));
  }

  protected async entrarConGoogle(): Promise<void> {
    if (this.enviando()) return;
    this.firmaApp.set(null);
    await this.intentar('google', async () => {
      // Si el selector de Android ya falló en este móvil, se va directo al navegador
      if (leerPreferencia(PREFERIR_NAVEGADOR) === '1') return this.entrarPorNavegador(null);
      let idToken: string | null;
      try {
        idToken = await this.google.idToken();
      } catch (e) {
        // El selector de cuentas de Android ha fallado (p. ej. [16] mientras la app no es pública en
        // Google Play): plan B, entrar con Google en el navegador, y la próxima vez directamente
        guardarPreferencia(PREFERIR_NAVEGADOR, '1');
        return this.entrarPorNavegador(e);
      }
      if (!idToken) return false; // cerró la ventana o no eligió cuenta
      await this.cuenta.entrarConGoogle(idToken);
      return true;
    });
  }

  protected async entrarConApple(): Promise<void> {
    if (this.enviando()) return;
    await this.intentar('apple', async () => {
      let credencial: CredencialApple | null;
      try {
        credencial = await this.apple.credencial();
      } catch {
        throw new Error(this.i18n.t('entrar.errorApple'));
      }
      if (!credencial) return false; // cerró la hoja de Apple
      await this.cuenta.entrarConApple(credencial);
      return true;
    });
  }

  /** Entra con Google en el navegador. [fallo]: el error del selector de Android, si lo hubo. */
  private async entrarPorNavegador(fallo: unknown): Promise<boolean> {
    let codigo;
    try {
      codigo = await this.googleNavegador.codigo();
    } catch (e2) {
      // Tampoco por el navegador: se enseñan los motivos y la firma de la app para diagnosticarlo
      const motivos = [fallo, e2]
        .filter((e) => e != null)
        .map((e) => (e instanceof Error ? e.message : String(e)).slice(0, 80))
        .join(' · ');
      const f = await this.google.firma();
      this.firmaApp.set(f ? this.i18n.t('entrar.firma', { ...f }) : null);
      throw new Error(this.i18n.t('entrar.errorGoogle', { motivos }));
    }
    if (!codigo) return false; // cerró el navegador sin entrar
    await this.cuenta.entrarConGoogleCodigo(codigo.codigo, codigo.verificador);
    return true;
  }


  /** Ya jugaba sin cuenta y ha venido a entrar: vuelve atrás sin entrar. */

  private async intentar(con: 'email' | 'google' | 'apple', f: () => Promise<boolean | void>): Promise<void> {
    this.enviando.set(con);
    this.error.set(null);
    try {
      if ((await f()) === false) return;
      // Las partidas jugadas sin cuenta pasan ahora a su historial
      void this.sincronizacion.procesar();
      await this.router.navigateByUrl('/');
    } catch (e) {
      this.error.set(
        e instanceof ErrorApi && e.estado === 0
          ? this.i18n.t('entrar.errorConexion')
          : con === 'email' && e instanceof ErrorApi && (e.estado === 401 || e.estado === 400)
            ? this.i18n.t('entrar.errorCredenciales')
            : e instanceof Error
              ? e.message
              : this.i18n.t('entrar.error'),
      );
    } finally {
      this.enviando.set(null);
    }
  }
}
