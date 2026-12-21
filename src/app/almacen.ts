import type { Almacen } from './archerytrack/cola';

/** Una clave de localStorage; si no se puede usar (modo privado), vive solo en memoria. */
export function almacenLocal(clave: string): Almacen {
  let memoria: string | null = null;
  return {
    leer() {
      try {
        return localStorage.getItem(clave) ?? memoria;
      } catch {
        return memoria;
      }
    },
    escribir(valor: string) {
      memoria = valor;
      try {
        localStorage.setItem(clave, valor);
      } catch {
        // Sin almacenamiento: se queda en memoria
      }
    },
  };
}

export function leerJson<T>(a: Almacen): T | null {
  try {
    const v = a.leer();
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
