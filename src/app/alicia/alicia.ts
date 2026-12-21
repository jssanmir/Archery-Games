/**
 * Alicia, el rival virtual (la misma de ArcheryTrack): tira como el arquero, un 1 % por encima de su media
 * y oscilando ±5 % de una tanda a otra, y comenta la partida con su tono ácido. Si el arquero le ganó el
 * último duelo, en el siguiente tira su media +6 % (revancha).
 *
 * Su nivel sale de las tiradas recientes del arquero en ArcheryTrack con esa diana (`GET /api/rival`);
 * sin historial tira como un arquero medio (8 por flecha). Cada flecha se simula con el mismo arquero
 * del simulador (error gaussiano en anillos) y apunta según el modo, así que juega con estrategia:
 * abre sus anillos en Cricket, busca la suma en El Cazador y persigue los barcos tocados.
 */
import { Azar } from '../../motores/azar';
import { type Estado, type Flecha, type TipoDiana, anillo, bot } from '../../motores';
import type { PerfilRival } from '../archerytrack/api';
import type { PartidaReto } from '../reto/partida-reto';

export const NOMBRE_ALICIA = 'Alicia';
/** Alicia es siempre el jugador 2 (índice 1); el arquero, el 1. */
export const ALICIA = 1;
export const DIFICULTAD = 1.01;
export const REVANCHA = 1.06;
export const MARGEN = 0.05;
/** Media por flecha cuando el arquero aún no tiene tiradas con esa diana. */
export const MEDIA_SIN_HISTORIAL = 8;

/** Con qué nivel tira Alicia en un duelo: se fija al retarla y no cambia en toda la partida. */
export interface NivelAlicia {
  /** Media por flecha del arquero (o la de un arquero medio). */
  media: number;
  fuente: 'historial' | 'nuevo';
  /** Factor sobre la media: 1,01 o, en la revancha, 1,06. */
  dificultad: number;
  revancha: boolean;
}

/** Media por flecha de un reparto de valores (X = 10, M = 0); null si no hay flechas. */
export function mediaDeValores(valores: Record<string, number>): number | null {
  let flechas = 0;
  let puntos = 0;
  for (const [v, n] of Object.entries(valores)) {
    if (!(n > 0)) continue;
    const a = v === 'X' ? 10 : v === 'M' ? 0 : Number(v);
    if (!Number.isFinite(a)) continue;
    flechas += n;
    puntos += a * n;
  }
  return flechas ? puntos / flechas : null;
}

export function nivelAlicia(perfil: PerfilRival | null, ganoUltimo: boolean): NivelAlicia {
  const propia = perfil && perfil.tiradas > 0 ? mediaDeValores(perfil.valores ?? {}) : null;
  return {
    media: propia ?? MEDIA_SIN_HISTORIAL,
    fuente: propia === null ? 'nuevo' : 'historial',
    dificultad: ganoUltimo ? REVANCHA : DIFICULTAD,
    revancha: ganoUltimo,
  };
}

/** Lo que Alicia sabe de la Batalla Naval por las respuestas del arquero a sus disparos. */
function memoriaNaval(p: PartidaReto): bot.MemoriaBot {
  const e = p.estado;
  if (e.juego !== 'BATALLA_NAVAL') return {};
  const candidatos = new Set(e.anillos);
  const tocados = new Set<number>();
  for (const paso of p.pasos) {
    if (paso.desempate) continue;
    const disparos = e.historial[paso.antes.ronda - 1]?.[ALICIA] ?? [];
    (paso.tandas[ALICIA] ?? []).forEach((f, k) => {
      const a = anillo(f.valor);
      const d = disparos[k];
      if (d === 'AGUA') candidatos.delete(a);
      if (d === 'TOCADO') tocados.add(a);
      if (d === 'HUNDIDO') {
        tocados.delete(a);
        candidatos.delete(a);
      }
    });
  }
  return { candidatos, tocados };
}

/**
 * La tanda de Alicia en el paso en curso. Siempre sale igual para la misma partida y el mismo paso, así que
 * no cambia al recargar.
 */
export function tandaAlicia(p: PartidaReto, nivel: NivelAlicia, diana: TipoDiana, semilla: number, flechas: number): Flecha[] {
  const azar = new Azar((semilla ^ Math.imul(p.paso, 0x9e3779b1) ^ 0xa11c1a) >>> 0);
  const factor = nivel.dificultad * (1 + (azar.siguiente() * 2 - 1) * MARGEN);
  const sigma = bot.sigmaParaMedia(Math.min(10, nivel.media * factor), diana);
  return bot.tandaBot(p.estado, ALICIA, memoriaNaval(p), azar, sigma, diana, flechas);
}

/** Cuánto va por delante el arquero (negativo: va Alicia por delante), en las unidades de cada modo. */
export function ventaja(e: Estado): number {
  const yo = 1 - ALICIA;
  switch (e.juego) {
    case 'CRICKET':
      return (e.puntos[yo] ?? 0) - (e.puntos[ALICIA] ?? 0);
    case 'BATALLA_NAVAL':
      return (e.hundidos[ALICIA] ?? 0) - (e.hundidos[yo] ?? 0);
    case 'ESCALERA': {
      const avance = (j: number) => {
        const l = e.lados[e.equipos.findIndex((eq) => eq.includes(j))];
        return l ? l.escalon * e.porEscalon + l.progreso : 0;
      };
      return avance(yo) - avance(ALICIA);
    }
    case 'POKER':
      return (e.vida[yo] ?? 0) - (e.vida[ALICIA] ?? 0);
    case 'CAZADOR':
      return (e.marcador[yo] ?? 0) - (e.marcador[ALICIA] ?? 0);
    case 'ASESINO':
      return 0;
  }
}

export type MomentoAlicia =
  | 'INICIO'
  | 'REVANCHA'
  | 'VAS_DELANTE'
  | 'TE_ALCANZA'
  | 'IGUALADOS'
  | 'VA_DELANTE'
  | 'REMONTAS'
  | 'GANAS'
  | 'PIERDES'
  | 'DESEMPATE';

export const FRASES: Record<MomentoAlicia, readonly string[]> = {
  INICIO: [
    'Alicia ya ha calentado. ¿Tú vienes a tirar o a mirar?',
    '¿Otra vez tú? Vale, a ver si hoy das al papel.',
    'Alicia ha venido a ganar. Tú, por lo visto, a participar.',
    'Que empiece el espectáculo. Yo pongo los dieces y tú los aplausos.',
    'Venga, empieza. Tengo cosas mejores que hacer que ganarte despacio.',
    'Alicia ha afilado las puntas. Y la lengua.',
  ],
  REVANCHA: [
    'La última vez me ganaste. Hoy no vengo a jugar, vengo a cobrármela.',
    'Revancha. He estado entrenando mientras tú presumías.',
    '¿Te acuerdas de cuando me ganaste? Disfruta el recuerdo, que hoy no se repite.',
  ],
  VAS_DELANTE: [
    'Vas por delante. Qué raro… ¿seguro que lo has apuntado bien?',
    'Me llevas ventaja. No te acostumbres.',
    'Vas ganando. Estoy calentando, no te emociones.',
    'Te dejo soñar un rato, que es gratis.',
  ],
  TE_ALCANZA: [
    'Aún mandas tú, pero ¿notas mi aliento en la nuca?',
    'Se te está acabando el chollo. Tic, tac.',
    '¿Oyes eso? Soy yo, acercándome.',
  ],
  IGUALADOS: [
    'Igualados. Esto se pone interesante… para mí.',
    'Empatados. Es lo más cerca que vas a estar de ganarme.',
    'Ni para ti ni para mí. No te acostumbres a verme tan cerca.',
  ],
  VA_DELANTE: [
    'Voy por delante. ¿Quieres que tire con los ojos cerrados?',
    'La diana no se mueve, por si te lo preguntabas.',
    'Te voy ganando y ni me estoy esforzando.',
    '¿Seguro que el visor está bien puesto?',
    '¿Has probado a apuntar al amarillo?',
  ],
  REMONTAS: [
    'Vale, te acercas. Que no se te suba: aún voy delante.',
    'Remontando, ¿eh? A ver cuánto te dura.',
    'Hasta tú tienes un buen día de vez en cuando.',
  ],
  DESEMPATE: [
    'Desempate. Una flecha. Sin excusas.',
    'Todo a una flecha. Me encanta verte sudar.',
  ],
  GANAS: [
    'Vale, me has ganado. No pienso repetirlo, pero hoy has tirado de verdad.',
    'Me has ganado. Disfrútalo y vuelve mañana a demostrar que no fue suerte.',
    'Hoy has tirado mejor de lo que esperaba. Te odio un poco, pero bien hecho.',
    'Victoria tuya. La próxima vengo con revancha.',
  ],
  PIERDES: [
    'Te he ganado, sí. Pero estás más cerca de lo que crees.',
    'Hoy gano yo. Mañana entrena y quítame la sonrisa.',
    'He ganado. Pero cada tanda que tiras te acerca a ganarme. Vuelve.',
    'Gano yo. Pero he tenido que esforzarme, y eso ya es un cumplido.',
  ],
};

/** En qué momento de la partida está Alicia, según el marcador antes y después de la última ronda. */
export function momentoAlicia(p: PartidaReto, nivel: Pick<NivelAlicia, 'revancha'>): MomentoAlicia {
  const e = p.estado;
  if (e.fase === 'TERMINADA') return e.ganador === ALICIA ? 'PIERDES' : 'GANAS';
  if (e.fase === 'DESEMPATE') return 'DESEMPATE';
  const ultimo = p.pasos.at(-1);
  if (!ultimo) return nivel.revancha ? 'REVANCHA' : 'INICIO';
  const ahora = ventaja(e);
  const antes = ventaja(ultimo.antes);
  if (ahora === 0) return 'IGUALADOS';
  if (ahora > 0) return ahora < antes ? 'TE_ALCANZA' : 'VAS_DELANTE';
  return ahora > antes ? 'REMONTAS' : 'VA_DELANTE';
}

/** La frase de Alicia en este momento: una variante distinta según la partida y la ronda. */
export function fraseAlicia(p: PartidaReto, nivel: Pick<NivelAlicia, 'revancha'>, semilla: number): string {
  const momento = momentoAlicia(p, nivel);
  const frases = FRASES[momento];
  return frases[((semilla >>> 0) + p.pasos.length * 7) % frases.length] as string;
}
