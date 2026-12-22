/**
 * Idiomas de la app: los mismos que las fichas de las tiendas (docs/google-play). Para añadir uno: su
 * diccionario (como `en.ts`), una línea aquí, su cargador en `i18n.service.ts` y su código en
 * `android/app/src/main/res/xml/locales_config.xml` y en `ios/App/App/Info.plist` (con su `InfoPlist.strings`).
 */
export const IDIOMAS = [
  { codigo: 'es', nombre: 'Español' },
  { codigo: 'en', nombre: 'English' },
  { codigo: 'ca', nombre: 'Català' },
  { codigo: 'fr', nombre: 'Français' },
  { codigo: 'it', nombre: 'Italiano' },
  { codigo: 'de', nombre: 'Deutsch' },
  { codigo: 'ko', nombre: '한국어' },
] as const;

export type Idioma = (typeof IDIOMAS)[number]['codigo'];

/** Para quien tiene el móvil en un idioma que la app no tiene. */
export const IDIOMA_POR_DEFECTO: Idioma = 'en';

export function esIdioma(valor: unknown): valor is Idioma {
  return IDIOMAS.some((i) => i.codigo === valor);
}

/** El primero de los idiomas del dispositivo que tiene la app («fr-CA» vale para «fr»). */
export function idiomaDelDispositivo(preferidos: readonly string[]): Idioma {
  return preferidos.map((l) => l.toLowerCase().split('-')[0]).find(esIdioma) ?? IDIOMA_POR_DEFECTO;
}
