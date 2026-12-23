/**
 * Una partida de reto reconstruida desde los mensajes de ArcheryTrack. Todos los móviles leen los mismos
 * mensajes y pasan por el mismo motor, así que todos ven el mismo marcador sin que el servidor sepa las
 * reglas.
 *
 * Cada «paso» es una llamada a `resolverRonda`: una ronda de 3 flechas o una flecha de desempate. En cada
 * paso cada jugador que tira manda un mensaje TANDA y, en los modos con secreto (Batalla Naval, Asesino),
 * cuando ya están todas las tandas, cada uno manda su RESPUESTA calculada con su secreto.
 */
import type { AvisoReto, MensajeReto } from '../archerytrack/api';
import {
  type ConfigPartida,
  type Estado,
  type Evento,
  type Flecha,
  type Juego,
  type TipoDiana,
  JUEGOS,
  asesino,
  crearPartida,
  esValor,
  flechasDeLaRonda,
  necesitaRespuesta,
  resolverRonda,
  responder,
  tiran,
} from '../../motores';

export const TANDA = 'TANDA';
export const RESPUESTA = 'RESPUESTA';
/** Quien lo manda deja la partida, que se acaba para todos. */
export const ABANDONO = 'ABANDONO';

/** Lo que guarda el reto en ArcheryTrack como `config`: la configuración del modo y dónde se tira. */
export interface ConfigReto {
  juego: Juego;
  diana: TipoDiana;
  /** Metros. */
  distancia: number;
  semilla: number;
  limiteRondas?: number;
  dianaAmable?: boolean;
  modoEscalera?: 'LARGO' | 'RAPIDO';
}

/** Una flecha tal como se manda: valor, distancia al centro y, si se marcó en la diana, dónde. */
export interface FlechaReto extends Flecha {
  x?: number;
  y?: number;
  spot?: number;
}

export interface DatosTanda {
  flechas: FlechaReto[];
}

export interface Paso {
  numero: number;
  desempate: boolean;
  /** Estado antes de resolverlo (a qué se tiraba). */
  antes: Estado;
  tandas: (FlechaReto[] | null)[];
  eventos: Evento[];
}

export interface PartidaReto {
  estado: Estado;
  /** Número del paso que se está jugando (desde 1). */
  paso: number;
  /** Pasos ya resueltos, en orden. */
  pasos: Paso[];
  /** Tandas recibidas del paso en curso (null: aún no). */
  tandas: (FlechaReto[] | null)[];
  /** Jugadores (desde 0) que tienen que mandar su tanda en este paso. */
  faltanTandas: number[];
  /** Jugadores que tienen que mandar su respuesta (cuando ya están todas las tandas). */
  faltanRespuestas: number[];
}

export function configPartida(c: ConfigReto, jugadores: number): ConfigPartida {
  return {
    juego: c.juego,
    diana: c.diana,
    jugadores,
    semilla: c.semilla,
    limiteRondas: c.limiteRondas,
    dianaAmable: c.dianaAmable,
    modoEscalera: c.modoEscalera,
  };
}

/** Jugadores mínimos y máximos de un reto del modo. */
export function jugadoresDelModo(juego: Juego): { min: number; max: number } {
  const j = JUEGOS.find((x) => x.juego === juego)?.jugadores ?? [2];
  return { min: Math.min(...j), max: Math.max(...j) };
}

/** Lo que ArcheryTrack reparte en secreto al empezar: en Asesino, un anillo a cada uno. */
export function repartoDelModo(c: ConfigReto): string[] | undefined {
  return c.juego === 'ASESINO' ? asesino.anillosParaRepartir(c.diana).map(String) : undefined;
}

/** Tanda bien formada (de 1 a 3 flechas con valores válidos) o null. */
export function leerTanda(datos: unknown): FlechaReto[] | null {
  const flechas = (datos as DatosTanda | null)?.flechas;
  if (!Array.isArray(flechas) || flechas.length === 0 || flechas.length > 3) return null;
  const out: FlechaReto[] = [];
  for (const f of flechas as FlechaReto[]) {
    if (!f || !esValor(f.valor)) return null;
    out.push({
      valor: f.valor,
      distancia: typeof f.distancia === 'number' ? f.distancia : null,
      ...(typeof f.x === 'number' && typeof f.y === 'number' && { x: f.x, y: f.y }),
      ...(typeof f.spot === 'number' && { spot: f.spot }),
    });
  }
  return out;
}

/**
 * Reconstruye la partida con los mensajes recibidos (de cualquier orden). Se para en el primer paso al que
 * le falta algo. `jugadores`: los del reto.
 */
export function reconstruir(c: ConfigReto, jugadores: number, mensajes: readonly MensajeReto[]): PartidaReto {
  const porClave = new Map<string, unknown>();
  for (const m of mensajes) porClave.set(`${m.ronda}|${m.tipo}|${m.orden - 1}`, m.datos);

  let estado = crearPartida(configPartida(c, jugadores));
  const pasos: Paso[] = [];
  for (let paso = 1; ; paso++) {
    const quien = tiran(estado);
    const n = flechasDeLaRonda(estado);
    const tandas = quien.map((t, j) => {
      if (!t) return null;
      const tanda = leerTanda(porClave.get(`${paso}|${TANDA}|${j}`));
      return tanda && tanda.length === n ? tanda : null;
    });
    const faltanTandas = quien.flatMap((t, j) => (t && !tandas[j] ? [j] : []));
    const faltanRespuestas =
      faltanTandas.length > 0
        ? []
        : quien.flatMap((_, j) => (necesitaRespuesta(estado, j) && !porClave.has(`${paso}|${RESPUESTA}|${j}`) ? [j] : []));
    if (estado.fase === 'TERMINADA' || faltanTandas.length > 0 || faltanRespuestas.length > 0) {
      return { estado, paso, pasos, tandas, faltanTandas, faltanRespuestas };
    }
    const respuestas = quien.map((_, j) => porClave.get(`${paso}|${RESPUESTA}|${j}`) ?? null);
    const desempate = estado.fase === 'DESEMPATE';
    let r;
    try {
      r = resolverRonda(estado, tandas, respuestas);
    } catch {
      // Un mensaje que el motor no acepta: la partida no puede seguir (no debería pasar)
      return { estado, paso, pasos, tandas, faltanTandas: [], faltanRespuestas: [] };
    }
    pasos.push({ numero: paso, desempate, antes: estado, tandas, eventos: r.eventos });
    estado = r.estado;
  }
}

/**
 * A quién avisar por push al mandar `nuevo` (un mensaje de `yo`, desde 0): a los que, con ese mensaje, les
 * toca tirar o responder. Undefined si a nadie (la partida se acaba o falta algo de `yo`).
 */
export function avisoTras(
  c: ConfigReto,
  jugadores: number,
  mensajes: readonly MensajeReto[],
  nuevo: Pick<MensajeReto, 'ronda' | 'tipo' | 'datos'>,
  yo: number,
): AvisoReto | undefined {
  const otros = (js: number[]) => js.filter((j) => j !== yo).map((j) => j + 1);
  if (nuevo.tipo === ABANDONO) {
    const avisar = otros(Array.from({ length: jugadores }, (_, j) => j));
    return avisar.length ? { aviso: 'ABANDONO', avisar } : undefined;
  }
  const antes = reconstruir(c, jugadores, mensajes);
  const despues = reconstruir(c, jugadores, [...mensajes, { id: 0, orden: yo + 1, creado: '', ...nuevo }]);
  if (despues.estado.fase === 'TERMINADA') return undefined;
  let aviso: AvisoReto['aviso'];
  let avisar: number[];
  if (despues.paso > antes.paso) [aviso, avisar] = ['SIGUIENTE', otros(despues.faltanTandas)];
  else if (despues.faltanTandas.length > 0) [aviso, avisar] = ['TURNO', otros(despues.faltanTandas)];
  else [aviso, avisar] = ['RESPUESTA', otros(despues.faltanRespuestas)];
  return avisar.length ? { aviso, avisar } : undefined;
}

/** Lo que tiene que contestar `yo` en el paso en curso, o undefined si no le toca. */
export function respuestaPendiente(p: PartidaReto, yo: number, secreto: unknown): unknown {
  if (!p.faltanRespuestas.includes(yo) || secreto == null) return undefined;
  return responder(p.estado, secreto, yo, p.tandas);
}

/** El secreto que guarda ArcheryTrack, como lo usa el motor (Asesino: el número del anillo). */
export function leerSecreto(juego: Juego, miSecreto: unknown): unknown {
  if (miSecreto == null) return null;
  return juego === 'ASESINO' ? Number(miSecreto) : miSecreto;
}
