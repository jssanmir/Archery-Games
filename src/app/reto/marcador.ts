/** Textos del marcador de cada modo, para enseñar la partida igual en todos los móviles. */
import { type Estado, type Evento, cricket } from '../../motores';

export interface FilaMarcador {
  jugador: number;
  nombre: string;
  /** Lo principal (puntos, vidas, escalón…). */
  valor: string;
  /** Detalle (marcas de Cricket, progreso…). */
  detalle: string;
  eliminado: boolean;
}

export function filasMarcador(e: Estado, nombres: readonly string[]): FilaMarcador[] {
  const nombre = (j: number) => nombres[j] ?? `Jugador ${j + 1}`;
  const filas: FilaMarcador[] = [];
  for (let j = 0; j < e.jugadores; j++) {
    let valor = '';
    let detalle = '';
    let eliminado = false;
    switch (e.juego) {
      case 'CRICKET':
        valor = `${e.puntos[j]} puntos`;
        detalle = e.anillos.map((a) => `${a}${marcas(e.marcas[j]?.[String(a)] ?? 0)}`).join(' ');
        break;
      case 'BATALLA_NAVAL':
        valor = `${e.hundidos[j]} de 3 barcos hundidos`;
        detalle = tocadosEn(e.tocados[j] ?? {});
        break;
      case 'ESCALERA': {
        const lado = e.equipos.findIndex((eq) => eq.includes(j));
        const l = e.lados[lado];
        const escalon = l ? e.escalones[l.escalon] : undefined;
        valor = escalon === undefined ? 'Ha bajado toda la escalera' : `Escalón ${escalon}`;
        detalle = l && escalon !== undefined ? `${l.progreso} de ${e.porEscalon} impactos` : '';
        if (e.equipos.length > 1 && e.jugadores === 4) detalle += ` · equipo ${lado + 1}`;
        break;
      }
      case 'POKER':
        valor = `${Math.max(0, e.vida[j] ?? 0)} de vida`;
        eliminado = (e.vida[j] ?? 0) <= 0;
        break;
      case 'CAZADOR':
        valor = e.porVidas ? `${e.marcador[j]} vidas` : `${e.marcador[j]} puntos`;
        eliminado = e.porVidas && (e.marcador[j] ?? 0) <= 0;
        break;
      case 'ASESINO':
        valor = `${e.vidas[j]} vidas`;
        eliminado = (e.vidas[j] ?? 0) <= 0;
        detalle = e.revelados[j] != null ? `Su anillo era el ${e.revelados[j]}` : '';
        break;
    }
    filas.push({ jugador: j, nombre: nombre(j), valor, detalle: detalle.trim(), eliminado });
  }
  return filas;
}

function marcas(n: number): string {
  return n >= cricket.IMPACTOS_PARA_ABRIR ? '✓' : '·'.repeat(n) || '–';
}

function tocadosEn(t: Record<string, number>): string {
  const a = Object.entries(t)
    .filter(([, n]) => n > 0)
    .map(([anillo]) => anillo);
  return a.length ? `Tocado en su diana: ${a.join(', ')}` : '';
}

/** A qué tiene que tirar `yo` en esta ronda, en una frase. */
export function consigna(e: Estado, yo: number): string {
  if (e.fase === 'DESEMPATE') return 'Flecha de desempate: gana la de más valor y, si empatan, la más cerca del centro.';
  switch (e.juego) {
    case 'CRICKET': {
      const abrir = e.anillos.find((a) => !cricket.abierto(e, yo, a));
      return abrir !== undefined
        ? `Abre tus anillos: te falta el ${abrir}${e.limiteRondas ? ` · ronda ${e.ronda} de ${e.limiteRondas}` : ''}.`
        : 'Lo tienes todo cerrado: puntúa donde tu rival aún no ha cerrado.';
    }
    case 'BATALLA_NAVAL':
      return 'Dispara a los anillos donde creas que están sus barcos.';
    case 'ESCALERA': {
      const l = e.lados[e.equipos.findIndex((eq) => eq.includes(yo))];
      const a = l ? e.escalones[l.escalon] : undefined;
      return a === undefined ? 'Espera al resto.' : `Tira al ${a}.`;
    }
    case 'POKER':
      return 'Tu tanda es tu mano: trío, escalera, pareja o carta alta.';
    case 'CAZADOR':
      return `Suma exacta: ${e.objetivo} con tus 3 flechas, sin pasarte.`;
    case 'ASESINO':
      return 'Acierta los anillos de los demás y evita el tuyo.';
  }
}

/** Un evento del motor en una frase. */
export function describirEvento(ev: Evento, nombres: readonly string[]): string | null {
  const n = (j: unknown) => (typeof j === 'number' ? (nombres[j] ?? `Jugador ${j + 1}`) : '');
  switch (ev.tipo) {
    case 'GANA':
      return `🏆 Gana ${n(ev.jugador)}`;
    case 'DESEMPATE':
      return `Empate: ${(ev['empatados'] as number[]).map(n).join(' y ')} tiran una flecha de desempate.`;
    case 'ELIMINADO':
      return `${n(ev.jugador)} queda eliminado${ev['anillo'] != null ? ` (su anillo era el ${String(ev['anillo'])})` : ''}.`;
    case 'PUNTOS':
      return `${n(ev.jugador)} +${String(ev['puntos'])}${ev['anillo'] != null ? ` en el ${String(ev['anillo'])}` : ''}.`;
    case 'MARCA':
      return Number(ev['marcas']) >= 3 ? `${n(ev.jugador)} cierra el ${String(ev['anillo'])}.` : null;
    case 'CIERRA_ESCALON':
      return `${n(ev.jugador)} cierra el escalón ${String(ev['anillo'])}.`;
    case 'ATAQUE':
      return `${n(ev.jugador)} ataca: resta un impacto al rival.`;
    case 'ATAQUE_PERDIDO':
      return `El ataque de ${n(ev.jugador)} se pierde: el rival no tenía impactos.`;
    case 'MANO':
      return `${n(ev.jugador)}: ${nombreMano(String(ev['mano']))} (${String(ev['dano'])}).`;
    case 'DANO':
      return `${n(ev.jugador)} quita ${String(ev['dano'])} a ${n(ev['a'])}.`;
    case 'SIN_DANO':
      return 'Todos empatan: nadie pierde vida.';
    case 'SUMA':
      return `${n(ev.jugador)} suma ${String(ev['suma'])} (objetivo ${String(ev['objetivo'])}).`;
    case 'PIERDE_VIDA':
      return `${n(ev.jugador)} pierde una vida.`;
    case 'LIMITE_RONDAS':
      return 'Se acabaron las rondas: gana quien más puntos tenga.';
    case 'FLECHAS_DESEMPATE':
      return `Desempate: ${(ev['valores'] as string[]).join(' – ')}.`;
    default:
      return null;
  }
}

function nombreMano(m: string): string {
  return { TRIO: 'trío', ESCALERA: 'escalera', PAREJA: 'pareja', CARTA_ALTA: 'carta alta' }[m] ?? m.toLowerCase();
}
