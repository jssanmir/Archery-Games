/**
 * Cricket de Diana (1 vs 1). Se abre un anillo con 3 impactos; con él abierto, cada flecha más en él suma su
 * valor mientras el rival no lo haya cerrado. Gana quien cierra todos los anillos con al menos los puntos del
 * rival. Límite de rondas (20 por defecto): al llegar, gana quien más puntos tenga.
 *
 * Las dos tandas de una ronda son simultáneas: una flecha puntúa si su jugador tiene el anillo abierto (con
 * las flechas anteriores de su tanda incluidas) y el rival no lo tenía cerrado al empezar la ronda.
 */
import { anillo, anillosImpresos, cerrar, comprobarTandas, type EstadoBase, type Evento, type Resultado, type Tanda, type TipoDiana } from './comun';

export const IMPACTOS_PARA_ABRIR = 3;
export const RONDAS_POR_DEFECTO = 20;

export interface ConfigCricket {
  diana: TipoDiana;
  /** 0 = sin límite. */
  limiteRondas?: number;
}

export interface EstadoCricket extends EstadoBase {
  juego: 'CRICKET';
  /** Anillos en juego, de mayor a menor: del 10 al 5 que estén impresos en la diana. */
  anillos: number[];
  /** Impactos de cada jugador en cada anillo (como mucho 3: abierto). marcas[jugador][anillo]. */
  marcas: Record<string, number>[];
  puntos: number[];
  limiteRondas: number;
}

export function crear(config: ConfigCricket): EstadoCricket {
  const anillos = anillosImpresos(config.diana).filter((a) => a >= 5);
  const vacio = () => Object.fromEntries(anillos.map((a) => [String(a), 0]));
  return {
    juego: 'CRICKET',
    ronda: 1,
    fase: 'JUGANDO',
    empatados: [],
    ganador: null,
    jugadores: 2,
    anillos,
    marcas: [vacio(), vacio()],
    puntos: [0, 0],
    limiteRondas: config.limiteRondas ?? RONDAS_POR_DEFECTO,
  };
}

export function abierto(e: EstadoCricket, jugador: number, a: number): boolean {
  return (e.marcas[jugador]?.[String(a)] ?? 0) >= IMPACTOS_PARA_ABRIR;
}

/** Ha cerrado (abierto con 3 impactos) todos los anillos en juego. */
export function todoCerrado(e: EstadoCricket, jugador: number): boolean {
  return e.anillos.every((a) => abierto(e, jugador, a));
}

export function resolver(e: EstadoCricket, tandas: readonly Tanda[]): Resultado<EstadoCricket> {
  if (e.fase !== 'JUGANDO') throw new Error('La partida no está en juego');
  comprobarTandas(tandas, [true, true]);
  const eventos: Evento[] = [];
  const marcas = e.marcas.map((m) => ({ ...m }));
  const puntos = [...e.puntos];
  tandas.forEach((tanda, j) => {
    const rival = 1 - j;
    for (const f of tanda) {
      const a = anillo(f.valor);
      const clave = String(a);
      if (!e.anillos.includes(a)) continue;
      const mias = marcas[j] as Record<string, number>;
      if ((mias[clave] ?? 0) < IMPACTOS_PARA_ABRIR) {
        mias[clave] = (mias[clave] ?? 0) + 1;
        if (mias[clave] === IMPACTOS_PARA_ABRIR) {
          eventos.push({ tipo: abierto(e, rival, a) ? 'CIERRA' : 'ABRE', jugador: j, anillo: a });
        } else {
          eventos.push({ tipo: 'MARCA', jugador: j, anillo: a, marcas: mias[clave] });
        }
      } else if (!abierto(e, rival, a)) {
        puntos[j] = (puntos[j] as number) + a;
        eventos.push({ tipo: 'PUNTOS', jugador: j, anillo: a, puntos: a });
      }
    }
  });
  let estado: EstadoCricket = { ...e, marcas, puntos, ronda: e.ronda + 1 };
  const p = puntos as [number, number];
  const ganan = [0, 1].filter((j) => todoCerrado(estado, j) && (p[j] as number) >= (p[1 - j] as number));
  if (ganan.length > 0) {
    estado = cerrar(estado, ganan, eventos);
  } else if (estado.limiteRondas > 0 && e.ronda >= estado.limiteRondas) {
    eventos.push({ tipo: 'LIMITE_RONDAS' });
    estado = cerrar(estado, p[0] === p[1] ? [0, 1] : [p[0] > p[1] ? 0 : 1], eventos);
  }
  return { estado, eventos };
}
