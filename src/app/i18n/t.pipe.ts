import { Pipe, type PipeTransform, inject } from '@angular/core';
import { I18n } from './i18n.service';
import type { Clave, Params } from './traductor';

/** `{{ 'clave' | t }}` o `{{ 'clave' | t: { n: 3 } }}`. No es pura: el texto cambia con el idioma. */
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(clave: Clave, params?: Params): string {
    return this.i18n.t(clave, params);
  }
}
