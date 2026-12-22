import { Injectable, computed, effect, signal } from '@angular/core';
import { almacenLocal } from '../almacen';
import { type Idioma, esIdioma, idiomaDelDispositivo } from './idiomas';
import { type Clave, type Diccionario, ESPANOL, type Params, type Traductor, crearTraductor } from './traductor';

/** Solo se carga el idioma elegido. Van dentro de la app, así que funcionan sin red. */
export const CARGADORES: Record<Exclude<Idioma, 'es'>, () => Promise<Diccionario>> = {
  en: () => import('./en').then((m) => m.en),
  ca: () => import('./ca').then((m) => m.ca),
  fr: () => import('./fr').then((m) => m.fr),
  it: () => import('./it').then((m) => m.it),
  de: () => import('./de').then((m) => m.de),
  ko: () => import('./ko').then((m) => m.ko),
};

/**
 * El idioma de la app: el del dispositivo hasta que se elige otro. Todo lee una señal, así que al cambiarlo
 * la pantalla se traduce al momento.
 *
 * En plantillas: `{{ 'reto.empezar' | t }}`; en código: `i18n.t('reto.empezar')`.
 */
@Injectable({ providedIn: 'root' })
export class I18n implements Traductor {
  private readonly almacen = almacenLocal('ag.idioma');
  private readonly traductor = signal<Traductor>(ESPANOL);
  private readonly actual = computed(() => this.traductor().idioma);
  /** El último pedido, por si se cambia otra vez antes de que termine de cargarse. */
  private pedido: Idioma = 'es';

  constructor() {
    effect(() => (document.documentElement.lang = this.actual()));
  }

  get idioma(): Idioma {
    return this.actual();
  }

  get textos(): Diccionario {
    return this.traductor().textos;
  }

  t(clave: Clave, params?: Params): string {
    return this.traductor().t(clave, params);
  }

  lista(elementos: readonly (string | number)[], union: 'y' | 'o'): string {
    return this.traductor().lista(elementos, union);
  }

  /** Al arrancar, antes de pintar nada: el idioma elegido o, si no, el del dispositivo. */
  iniciar(): Promise<void> {
    const guardado = this.almacen.leer();
    return this.poner(esIdioma(guardado) ? guardado : idiomaDelDispositivo(navigator.languages ?? [navigator.language]));
  }

  /** Cambia de idioma y lo recuerda en este dispositivo. */
  cambiar(idioma: Idioma): Promise<void> {
    this.almacen.escribir(idioma);
    return this.poner(idioma);
  }

  private async poner(idioma: Idioma): Promise<void> {
    this.pedido = idioma;
    try {
      const traductor = idioma === 'es' ? ESPANOL : crearTraductor(await CARGADORES[idioma](), idioma);
      if (this.pedido === idioma) this.traductor.set(traductor);
    } catch (e) {
      // No se ha podido leer el fichero: se sigue con el idioma que había
      console.error('Idioma', idioma, e);
    }
  }
}
