import { Injectable, computed, inject, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { almacenLocal, leerJson } from '../almacen';
import { I18n } from '../i18n/i18n.service';
import { ArcheryTrackApi, type Autenticacion, ErrorApi } from './api';
import type { CredencialApple } from './apple';
import { CopiaSesion } from './copia-sesion';
import { fetchDeLaPlataforma } from './fetch-nativo';

/**
 * Renovar el token cuando le quede menos de esto. La sesión no caduca: ArcheryTrack la da por 10 años. Las
 * recién iniciadas y las de versiones anteriores de la app son de 30 días y se cambian por una de esas.
 */
const RENOVAR_ANTES_MS = 365 * 24 * 3600 * 1000;

/**
 * Con quién se juega: con una cuenta de ArcheryTrack (email y contraseña, Google o Apple) o sin cuenta. Sin
 * cuenta las partidas se guardan solo en el móvil y se suben al entrar después con una cuenta.
 */
@Injectable({ providedIn: 'root' })
export class Cuenta {
  private readonly almacen = almacenLocal('ag.cuenta');
  private readonly copia = inject(CopiaSesion);
  private readonly almacenInvitado = almacenLocal('ag.invitado');
  private readonly auth = signal<Autenticacion | null>(this.inicial());
  readonly usuario = computed(() => this.auth()?.usuario ?? null);
  /** Ha elegido jugar sin cuenta (y no ha entrado con ninguna). */
  readonly invitado = signal(!this.auth() && this.almacenInvitado.leer() === 'si');
  /** Puede jugar: con cuenta o sin ella. */
  readonly puedeJugar = computed(() => !!this.usuario() || this.invitado());
  readonly api = new ArcheryTrackApi(environment.apiUrl, fetchDeLaPlataforma(), () => this.auth()?.token ?? null, inject(I18n));

  /** Al arrancar: si el sistema vació el localStorage, recupera la sesión de la copia nativa. */
  async restaurar(): Promise<void> {
    const a = this.auth();
    if (a) return this.copia.guardar(a); // sesiones de versiones sin copia
    // '' es que se cerró la sesión a mano; null, que no hay nada guardado
    if (this.almacen.leer() !== null) return;
    const guardada = await this.copia.leer();
    if (guardada && !this.auth()) this.guardar(guardada);
  }

  async entrar(email: string, password: string): Promise<void> {
    this.iniciar(await this.api.login(email.trim(), password, true));
  }

  /** Entra con el ID token que da Google en el móvil. */
  async entrarConGoogle(idToken: string): Promise<void> {
    this.iniciar(await this.api.google(idToken, true));
  }

  /** Entra con el código que da Google por el navegador. */
  async entrarConGoogleCodigo(codigo: string, verificador: string): Promise<void> {
    this.iniciar(await this.api.googleCodigo(codigo, verificador, true));
  }

  /** Entra con la cuenta de Apple del iPhone. */
  async entrarConApple(c: CredencialApple): Promise<void> {
    this.iniciar(await this.api.apple(c.idToken, c.nombre, true));
  }

  jugarSinCuenta(): void {
    this.invitado.set(true);
    this.almacenInvitado.escribir('si');
  }

  /** Cierra la sesión (o deja de jugar sin cuenta) y vuelve a la pantalla de entrar. */
  salir(): void {
    this.guardar(null);
    this.invitado.set(false);
    this.almacenInvitado.escribir('');
  }

  /**
   * Cambia el token por uno que no caduca si aún no lo es. Solo se cierra la sesión si ArcheryTrack la
   * rechaza (contraseña cambiada, cuenta eliminada); sin conexión se sigue dentro y se reintenta al abrir.
   */
  async comprobar(): Promise<void> {
    const a = this.auth();
    if (!a || Date.parse(a.expira) - Date.now() > RENOVAR_ANTES_MS) return;
    // Mientras tanto ha podido salir o entrar con otra cuenta: entonces la respuesta ya no cuenta
    const sigue = () => this.auth()?.token === a.token;
    try {
      const nueva = await this.api.renovar();
      if (sigue()) this.guardar(nueva);
    } catch (e) {
      if (e instanceof ErrorApi && e.estado === 401 && sigue()) this.salir();
    }
  }

  private inicial(): Autenticacion | null {
    // Aunque parezca caducada (o el reloj del móvil esté mal), decide ArcheryTrack en `comprobar`
    return leerJson<Autenticacion>(this.almacen);
  }

  private iniciar(a: Autenticacion): void {
    this.guardar(a);
    void this.comprobar();
  }

  private guardar(a: Autenticacion | null): void {
    this.auth.set(a);
    this.almacen.escribir(a ? JSON.stringify(a) : '');
    this.copia.guardar(a);
    if (a) {
      this.invitado.set(false);
      this.almacenInvitado.escribir('');
    }
  }
}
