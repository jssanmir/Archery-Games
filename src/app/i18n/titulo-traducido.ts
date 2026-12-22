import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18n } from './i18n.service';
import type { Clave } from './traductor';

/** Los `title` de las rutas son claves de traducción; se vuelven a traducir al cambiar de idioma. */
@Injectable({ providedIn: 'root' })
export class TituloTraducido extends TitleStrategy {
  private readonly clave = signal<Clave | undefined>(undefined);

  constructor() {
    super();
    const title = inject(Title);
    const i18n = inject(I18n);
    effect(() => {
      const clave = this.clave();
      title.setTitle(clave ? `${i18n.t(clave)} · Archery Games` : 'Archery Games');
    });
  }

  override updateTitle(ruta: RouterStateSnapshot): void {
    this.clave.set(this.buildTitle(ruta) as Clave | undefined);
  }
}
