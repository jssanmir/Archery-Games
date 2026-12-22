/** Textos del marcador de cada modo, para enseñar la partida igual en todos los móviles. */
import { type Estado, type Evento, cricket } from '../../motores';
import type { Traductor } from '../i18n/traductor';

export interface FilaMarcador {
  jugador: number;
  nombre: string;
  /** Lo principal (puntos, vidas, escalón…). */
  valor: string;
  /** Detalle (marcas de Cricket, progreso…). */
  detalle: string;
  eliminado: boolean;
}

export function filasMarcador(i18n: Traductor, e: Estado, nombres: readonly string[]): FilaMarcador[] {
  const nombre = (j: number) => nombres[j] ?? i18n.t('comun.jugador', { n: j + 1 });
  const filas: FilaMarcador[] = [];
  for (let j = 0; j < e.jugadores; j++) {
    let valor = '';
    let detalle = '';
    let eliminado = false;
    switch (e.juego) {
      case 'CRICKET':
        valor = i18n.t('marcador.puntos', { n: e.puntos[j] ?? 0 });
        detalle = e.anillos.map((a) => `${a}${marcas(e.marcas[j]?.[String(a)] ?? 0)}`).join(' ');
        break;
      case 'BATALLA_NAVAL':
        valor = i18n.t('marcador.barcosHundidos', { n: e.hundidos[j] ?? 0 });
        detalle = tocadosEn(i18n, e.tocados[j] ?? {});
        break;
      case 'ESCALERA': {
        const lado = e.equipos.findIndex((eq) => eq.includes(j));
        const l = e.lados[lado];
        const escalon = l ? e.escalones[l.escalon] : undefined;
        valor = escalon === undefined ? i18n.t('marcador.escaleraAcabada') : i18n.t('marcador.escalon', { anillo: escalon });
        detalle = l && escalon !== undefined ? i18n.t('marcador.impactos', { n: l.progreso, total: e.porEscalon }) : '';
        if (e.equipos.length > 1 && e.jugadores === 4) detalle += ' · ' + i18n.t('marcador.equipo', { n: lado + 1 });
        break;
      }
      case 'POKER':
        valor = i18n.t('marcador.vida', { n: Math.max(0, e.vida[j] ?? 0) });
        eliminado = (e.vida[j] ?? 0) <= 0;
        break;
      case 'CAZADOR':
        valor = i18n.t(e.porVidas ? 'marcador.vidas' : 'marcador.puntos', { n: e.marcador[j] ?? 0 });
        eliminado = e.porVidas && (e.marcador[j] ?? 0) <= 0;
        break;
      case 'ASESINO': {
        const anillo = e.revelados[j];
        valor = i18n.t('marcador.vidas', { n: e.vidas[j] ?? 0 });
        eliminado = (e.vidas[j] ?? 0) <= 0;
        detalle = anillo != null ? i18n.t('marcador.suAnillo', { anillo }) : '';
        break;
      }
    }
    filas.push({ jugador: j, nombre: nombre(j), valor, detalle: detalle.trim(), eliminado });
  }
  return filas;
}

function marcas(n: number): string {
  return n >= cricket.IMPACTOS_PARA_ABRIR ? '✓' : '·'.repeat(n) || '–';
}

function tocadosEn(i18n: Traductor, t: Record<string, number>): string {
  const a = Object.entries(t)
    .filter(([, n]) => n > 0)
    .map(([anillo]) => anillo);
  return a.length ? i18n.t('marcador.tocadoEn', { anillos: a.join(', ') }) : '';
}

/** A qué tiene que tirar `yo` en esta ronda, en una frase. */
export function consigna(i18n: Traductor, e: Estado, yo: number): string {
  if (e.fase === 'DESEMPATE') return i18n.t('consigna.desempate');
  switch (e.juego) {
    case 'CRICKET': {
      const anillo = e.anillos.find((a) => !cricket.abierto(e, yo, a));
      if (anillo === undefined) return i18n.t('consigna.puntua');
      return e.limiteRondas
        ? i18n.t('consigna.abreConLimite', { anillo, ronda: e.ronda, max: e.limiteRondas })
        : i18n.t('consigna.abre', { anillo });
    }
    case 'BATALLA_NAVAL':
      return i18n.t('consigna.BATALLA_NAVAL');
    case 'ESCALERA': {
      const l = e.lados[e.equipos.findIndex((eq) => eq.includes(yo))];
      const anillo = l ? e.escalones[l.escalon] : undefined;
      return anillo === undefined ? i18n.t('consigna.espera') : i18n.t('consigna.escalon', { anillo });
    }
    case 'POKER':
      return i18n.t('consigna.POKER');
    case 'CAZADOR':
      return i18n.t('consigna.CAZADOR', { objetivo: e.objetivo });
    case 'ASESINO':
      return i18n.t('consigna.ASESINO');
  }
}

/** Un evento del motor en una frase. */
export function describirEvento(i18n: Traductor, ev: Evento, nombres: readonly string[]): string | null {
  const n = (j: unknown) => (typeof j === 'number' ? (nombres[j] ?? i18n.t('comun.jugador', { n: j + 1 })) : '');
  const nombre = n(ev.jugador);
  const anillo = ev['anillo'] != null ? String(ev['anillo']) : null;
  const dato = (clave: string) => String(ev[clave]);
  switch (ev.tipo) {
    case 'GANA':
      return `🏆 ${i18n.t('reto.gana', { nombre })}`;
    case 'DESEMPATE':
      return i18n.t('eventos.empate', { nombres: i18n.lista((ev['empatados'] as number[]).map(n), 'y') });
    case 'ELIMINADO':
      return anillo ? i18n.t('eventos.eliminadoConAnillo', { nombre, anillo }) : i18n.t('eventos.eliminado', { nombre });
    case 'PUNTOS':
      return anillo
        ? i18n.t('eventos.puntosEnAnillo', { nombre, puntos: dato('puntos'), anillo })
        : i18n.t('eventos.puntos', { nombre, puntos: dato('puntos') });
    case 'MARCA':
      return Number(ev['marcas']) >= 3 ? i18n.t('eventos.cierraAnillo', { nombre, anillo: anillo ?? '' }) : null;
    case 'CIERRA_ESCALON':
      return i18n.t('eventos.cierraEscalon', { nombre, anillo: anillo ?? '' });
    case 'ATAQUE':
      return i18n.t('eventos.ataque', { nombre });
    case 'ATAQUE_PERDIDO':
      return i18n.t('eventos.ataquePerdido', { nombre });
    case 'MANO':
      return i18n.t('eventos.mano', { nombre, mano: nombreMano(i18n, dato('mano')), dano: dato('dano') });
    case 'DANO':
      return i18n.t('eventos.dano', { nombre, dano: dato('dano'), rival: n(ev['a']) });
    case 'SIN_DANO':
      return i18n.t('eventos.sinDano');
    case 'SUMA':
      return i18n.t('eventos.suma', { nombre, suma: dato('suma'), objetivo: dato('objetivo') });
    case 'PIERDE_VIDA':
      return i18n.t('eventos.pierdeVida', { nombre });
    case 'LIMITE_RONDAS':
      return i18n.t('eventos.limiteRondas');
    case 'FLECHAS_DESEMPATE':
      return i18n.t('eventos.flechasDesempate', { valores: (ev['valores'] as string[]).join(' – ') });
    default:
      return null;
  }
}

function nombreMano(i18n: Traductor, m: string): string {
  return (i18n.textos.manos as Record<string, string>)[m] ?? m.toLowerCase();
}
