/**
 * Generador pseudoaleatorio con semilla (mulberry32). Su estado es un entero de 32 bits que se
 * guarda en la partida, así una partida se puede reproducir entera desde su semilla y resolverse
 * igual en el móvil y en un servidor.
 */
export class Azar {
  private estado: number;

  constructor(semilla: number) {
    this.estado = semilla >>> 0;
  }

  /** Estado actual, para guardarlo en la partida. */
  get semilla(): number {
    return this.estado;
  }

  /** Número en [0, 1). */
  siguiente(): number {
    this.estado = (this.estado + 0x6d2b79f5) >>> 0;
    let t = this.estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Entero en [0, n). */
  entero(n: number): number {
    return Math.floor(this.siguiente() * n);
  }

  elegir<T>(opciones: readonly T[]): T {
    if (opciones.length === 0) throw new Error('No hay opciones entre las que elegir');
    return opciones[this.entero(opciones.length)] as T;
  }

  /** Elige con pesos (no hace falta que sumen 100). */
  elegirConPeso<T>(opciones: readonly (readonly [T, number])[]): T {
    const total = opciones.reduce((s, [, p]) => s + p, 0);
    let r = this.siguiente() * total;
    for (const [valor, peso] of opciones) {
      r -= peso;
      if (r < 0) return valor;
    }
    const ultima = opciones[opciones.length - 1];
    if (!ultima) throw new Error('No hay opciones entre las que elegir');
    return ultima[0];
  }

  /** Copia barajada (Fisher-Yates). */
  barajar<T>(lista: readonly T[]): T[] {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = this.entero(i + 1);
      [copia[i], copia[j]] = [copia[j] as T, copia[i] as T];
    }
    return copia;
  }

  /** k elementos distintos, en orden aleatorio. */
  muestra<T>(lista: readonly T[], k: number): T[] {
    return this.barajar(lista).slice(0, k);
  }
}
