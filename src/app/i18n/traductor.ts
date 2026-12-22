/**
 * Traducción de textos sin Angular, para poder usarla en funciones puras y en los tests. Misma sintaxis que
 * ArcheryTrack: `{param}` se sustituye por su valor y los plurales van en ICU,
 * `{n, plural, one {# punto} other {# puntos}}` (`#` es el número).
 */
import { es } from './es';
import type { Idioma } from './idiomas';

/** Estructura de textos: la del español, con las mismas claves en todos los idiomas. */
export type Diccionario = typeof es;

type Rutas<T> = { [K in keyof T & string]: T[K] extends string ? K : T[K] extends readonly string[] ? never : `${K}.${Rutas<T[K]>}` }[keyof T & string];
/** Clave de un texto, con puntos (`reto.empezar`). El compilador comprueba que existe. */
export type Clave = Rutas<Diccionario>;

export type Params = Record<string, string | number>;

export interface Traductor {
  readonly idioma: Idioma;
  /** El diccionario entero, para las listas de textos (reglas y frases de Alicia). */
  readonly textos: Diccionario;
  t(clave: Clave, params?: Params): string;
  /** «Ana, Luis y Eva» o «2, 3 o 4», como se dice en cada idioma. */
  lista(elementos: readonly (string | number)[], union: 'y' | 'o'): string;
}

export function crearTraductor(textos: Diccionario, idioma: Idioma): Traductor {
  return {
    idioma,
    textos,
    t(clave, params) {
      const texto = clave.split('.').reduce<unknown>((nodo, parte) => (nodo as Record<string, unknown>)[parte], textos) as string;
      if (!params) return texto;
      return pluralizar(texto, params, idioma).replace(/\{(\w+)\}/g, (m, p: string) => String(params[p] ?? m));
    },
    lista: (elementos, union) =>
      new Intl.ListFormat(idioma, { type: union === 'y' ? 'conjunction' : 'disjunction' }).format(elementos.map(String)),
  };
}

/** `{n, plural, one {…} other {…}}`: cada forma puede llevar `#` y parámetros simples (`{d}`). */
const PLURAL = /\{(\w+),\s*plural,((?:\s*(?:=\d+|zero|one|two|few|many|other)\s*\{(?:[^{}]|\{\w+\})*\})+)\s*\}/g;
const FORMA = /(=\d+|zero|one|two|few|many|other)\s*\{((?:[^{}]|\{\w+\})*)\}/g;

function pluralizar(texto: string, params: Params, idioma: Idioma): string {
  if (!texto.includes('plural,')) return texto;
  return texto.replace(PLURAL, (m, p: string, opciones: string) => {
    const n = Number(params[p]);
    const formas = new Map([...opciones.matchAll(FORMA)].map((f) => [f[1], f[2]]));
    const forma = formas.get(`=${n}`) ?? formas.get(new Intl.PluralRules(idioma).select(n)) ?? formas.get('other') ?? m;
    return forma.replace(/#/g, String(n));
  });
}

/** El de referencia: el de los tests y el que se usa si no se puede cargar otro. */
export const ESPANOL = crearTraductor(es, 'es');
