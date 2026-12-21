/**
 * La partida de reto como tirada de ArcheryTrack: cada jugador sube solo sus flechas desde su móvil
 * (tipo JUEGO, con el id del modo), en tandas de 3. Las flechas de desempate no se suben: son sueltas.
 */
import type { Estado } from '../../motores';
import type { ConfigReto, PartidaReto } from './partida-reto';

export const TIPO_SESION_JUEGO = 'JUEGO';

export function disciplinaDe(c: ConfigReto): 'SALA' | 'AIRE_LIBRE' {
  return c.diana === 'COMPLETA_40' || c.diana === 'TRIPLE_40' ? 'SALA' : 'AIRE_LIBRE';
}

/** Id de la tirada en ArcheryTrack (como mucho 40 caracteres): uno por reto y jugador. */
export function clienteId(codigo: string, orden: number): string {
  return `ag-${codigo}-${orden}`;
}

/** Anillo al que pedía tirar el modo (solo Escalera, que tiene un escalón por tanda). */
function anilloObjetivo(e: Estado, yo: number): string | null {
  if (e.juego !== 'ESCALERA') return null;
  const l = e.lados[e.equipos.findIndex((eq) => eq.includes(yo))];
  const a = l ? e.escalones[l.escalon] : undefined;
  return a === undefined ? null : String(a);
}

export interface DatosSubida {
  codigo: string;
  config: ConfigReto;
  /** Desde 1. */
  orden: number;
  partida: PartidaReto;
  creadaEn: string;
  ahora: Date;
}

/** Cuerpo de `POST /api/sesiones/sincronizar` con las tandas de este jugador. */
export function cuerpoSincronizar(d: DatosSubida, finalizar: boolean) {
  const yo = d.orden - 1;
  const mias = d.partida.pasos.filter((p) => !p.desempate && (p.tandas[yo]?.length ?? 0) === 3);
  return {
    tirada: {
      disciplina: disciplinaDe(d.config),
      tipoSesion: TIPO_SESION_JUEGO,
      juego: d.config.juego,
      distancia: d.config.distancia,
      tipoDiana: d.config.diana,
      flechasPorTanda: 3,
      zonaHoraria: Intl.DateTimeFormat().resolvedOptions().timeZone,
      fecha: fechaLocal(d.ahora),
      clienteId: clienteId(d.codigo, d.orden),
      creadaEn: d.creadaEn,
    },
    entradas: mias.map((p, i) => {
      const flechas = p.tandas[yo] ?? [];
      const posiciones = flechas.map((f) =>
        typeof f.x === 'number' && typeof f.y === 'number' ? { x: f.x, y: f.y, ...(f.spot !== undefined && { spot: f.spot }) } : null,
      );
      const objetivo = anilloObjetivo(p.antes, yo);
      return {
        numero: i + 1,
        participantes: [
          {
            orden: 1,
            flechas: flechas.map((f) => f.valor),
            desviaciones: posiciones.every((x) => x) ? posiciones : null,
            ...(objetivo && { anillosObjetivo: flechas.map(() => objetivo) }),
          },
        ],
      };
    }),
    finalizar,
  };
}

export function fechaLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
