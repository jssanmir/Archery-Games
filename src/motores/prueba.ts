import type { Flecha, Tanda, Valor } from './comun';

/** Tanda a partir de valores: t('10', '9', 'M'). */
export function t(...valores: Valor[]): Tanda {
  return valores.map((valor): Flecha => ({ valor }));
}
