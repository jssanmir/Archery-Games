import type { Almacen } from '../archerytrack/cola';

/**
 * Aviso de versión nueva. La lógica no depende de Capacitor ni de Angular para poder probarla:
 * la tienda (Google Play In-App Updates, o GitHub si el APK se instaló a mano) llega como una `Tienda`.
 */

/** Lo que dice la tienda de la versión instalada. */
export interface InfoTienda {
  /** Hay una versión más nueva publicada. */
  disponible: boolean;
  /** Ya se aceptó una actualización inmediata y quedó a medias (p. ej. se cerró la app). */
  enCurso: boolean;
  /** versionCode de la versión nueva (o un texto que la identifique). */
  version: string | null;
  /** Google Play permite la actualización inmediata dentro de la app. */
  inmediataPermitida: boolean;
}

/** `permiso`: Android aún no deja a la app instalar; el jugador lo permite y vuelve a pulsar Actualizar. */
export type ResultadoActualizar = 'aceptada' | 'cancelada' | 'permiso' | 'fallo';

export interface Tienda {
  /** null si no se puede saber (sin Play Store, instalada a mano, sin red…). */
  info(): Promise<InfoTienda | null>;
  /** Actualización inmediata de Google Play: descarga, instala y reinicia la app. */
  actualizarDentro(): Promise<ResultadoActualizar>;
  /** Abre la ficha de la app en la tienda. */
  abrirFicha(): Promise<void>;
}

/** Tras «Más tarde», no se vuelve a preguntar por esa versión hasta pasado este tiempo. */
export const APLAZAR_MS = 24 * 60 * 60 * 1000;
/** Al volver a la app, no se consulta la tienda más a menudo que esto. */
export const ENTRE_COMPROBACIONES_MS = 3 * 60 * 60 * 1000;

interface Aplazada {
  version: string;
  hasta: number;
}

export class AvisoActualizacion {
  private ultimaComprobacion = -Infinity;
  private info: InfoTienda | null = null;

  constructor(
    private readonly tienda: Tienda,
    private readonly almacen: Almacen,
    private readonly ahora: () => number = Date.now,
  ) {}

  /**
   * Consulta la tienda y dice si hay que preguntar al jugador (devuelve la versión nueva) o no (null).
   * Si había una actualización ya aceptada a medias, la retoma sin preguntar otra vez.
   * Sin `forzar`, no repite la consulta si se hizo hace poco.
   */
  async comprobar(forzar = false): Promise<string | null> {
    const t = this.ahora();
    if (!forzar && t - this.ultimaComprobacion < ENTRE_COMPROBACIONES_MS) return null;
    this.ultimaComprobacion = t;
    let info: InfoTienda | null;
    try {
      info = await this.tienda.info();
    } catch {
      info = null;
    }
    this.info = info;
    if (!info) return null;
    if (info.enCurso) {
      if (info.inmediataPermitida) await this.tienda.actualizarDentro().catch(() => 'fallo');
      return null;
    }
    if (!info.disponible) return null;
    const version = info.version ?? 'nueva';
    return this.aplazada(version, t) ? null : version;
  }

  /** El jugador ha dicho que sí. Si no se puede dentro de la app, abre Google Play. */
  async actualizar(): Promise<ResultadoActualizar> {
    if (this.info?.inmediataPermitida) {
      const r = await this.tienda.actualizarDentro().catch((): ResultadoActualizar => 'fallo');
      if (r !== 'fallo') {
        if (r === 'cancelada') this.aplazar();
        return r;
      }
    }
    try {
      await this.tienda.abrirFicha();
      return 'aceptada';
    } catch {
      return 'fallo';
    }
  }

  /** «Más tarde»: no se vuelve a preguntar por esta versión en un día. */
  aplazar(): void {
    const version = this.info?.version ?? 'nueva';
    const a: Aplazada = { version, hasta: this.ahora() + APLAZAR_MS };
    this.almacen.escribir(JSON.stringify(a));
  }

  private aplazada(version: string, t: number): boolean {
    try {
      const a = JSON.parse(this.almacen.leer() ?? '') as Aplazada;
      return a.version === version && t < a.hasta;
    } catch {
      return false;
    }
  }
}
