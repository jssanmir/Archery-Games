import { Injectable, computed, inject, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { almacenLocal, leerJson } from '../almacen';
import { I18n } from '../i18n/i18n.service';
import { ArcheryTrackApi, type Autenticacion, ErrorApi } from './api';
import type { CredencialApple } from './apple';
import { fetchDeLaPlataforma } from './fetch-nativo';

/** Renovar el token cuando le quede menos de esto. */
const RENOVAR_ANTES_MS = 24 * 3600 * 1000;

/**
 * Con quién se juega: con una cuenta de ArcheryTrack (email y contraseña, Google o Apple) o sin cuenta. Sin
 * cuenta las partidas se guardan solo en el móvil y se suben al entrar después con una cuenta.
 */
@Injectable({ providedIn: 'root' })
export class Cuenta {
  private readonly almacen = almacenLocal('ag.cuenta');
  private readonly almacenInvitado = almacenLocal('ag.invitado');
  private readonly auth = signal<Autenticacion | null>(this.inicial());
  readonly usuario = computed(() => this.auth()?.usuario ?? null);
  /** Ha elegido jugar sin cuenta (y no ha entrado con ninguna). */
  readonly invitado = signal(!this.auth() && this.almacenInvitado.leer() === 'si');
  /** Puede jugar: con cuenta o sin ella. */
  readonly puedeJugar = computed(() => !!this.usuario() || this.invitado());
  readonly api = new ArcheryTrackApi(environment.apiUrl, fetchDeLaPlataforma(), () => this.auth()?.token ?? null, inject(I18n));

  async entrar(email: string, password: string): Promise<void> {
    this.guardar(await this.api.login(email.trim(), password, true));
  }

  /** Entra con el ID token que da Google en el móvil. */
  async entrarConGoogle(idToken: string): Promise<void> {
    this.guardar(await this.api.google(idToken, true));
  }

  /** Entra con el código que da Google por el navegador. */
  async entrarConGoogleCodigo(codigo: string, verificador: string): Promise<void> {
    this.guardar(await this.api.googleCodigo(codigo, verificador, true));
  }

  /** Entra con la cuenta de Apple del iPhone. */
  async entrarConApple(c: CredencialApple): Promise<void> {
    this.guardar(await this.api.apple(c.idToken, c.nombre, true));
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

  /** Renueva el token si va a caducar; si ya no vale, cierra la sesión. */
  async comprobar(): Promise<void> {
    const a = this.auth();
    if (!a || Date.parse(a.expira) - Date.now() > RENOVAR_ANTES_MS) return;
    try {
      this.guardar(await this.api.renovar());
    } catch (e) {
      if (e instanceof ErrorApi && (e.estado === 401 || e.estado === 403)) this.salir();
    }
  }

  private inicial(): Autenticacion | null {
    const a = leerJson<Autenticacion>(this.almacen);
    return a && Date.parse(a.expira) > Date.now() ? a : null;
  }

  private guardar(a: Autenticacion | null): void {
    this.auth.set(a);
    this.almacen.escribir(a ? JSON.stringify(a) : '');
    if (a) {
      this.invitado.set(false);
      this.almacenInvitado.escribir('');
    }
  }
}
