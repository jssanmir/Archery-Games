/**
 * Cola de partidas pendientes de subir a ArcheryTrack. Se guarda en el móvil y se reintenta al
 * abrir la app, al volver la red y tras cada partida. Como `sincronizar` no duplica nada, una
 * partida se puede enviar tantas veces como haga falta.
 */
import { ErrorApi } from './api';

export interface Pendiente {
  clienteId: string;
  cuerpo: unknown;
  /** Intentos hechos. */
  intentos: number;
  /** Último error, para enseñarlo (null si aún no se ha intentado). */
  error: string | null;
  /** El último error fue definitivo (el servidor rechazó la partida): se reintenta, pero se avisa. */
  rechazada: boolean;
  /**
   * Cuenta de ArcheryTrack con la que se jugó. Null (o sin el campo, en las guardadas antes): se
   * jugó sin cuenta y se sube a la primera cuenta con la que se entre.
   */
  usuarioId?: number | null;
}

export interface Almacen {
  leer(): string | null;
  escribir(valor: string): void;
}

export type Enviar = (cuerpo: unknown) => Promise<{ id: number }>;

export interface Subida {
  clienteId: string;
  tiradaId: number;
}

export class ColaSincronizacion {
  private enCurso: Promise<Subida[]> | null = null;

  constructor(
    private readonly almacen: Almacen,
    private readonly enviar: Enviar,
  ) {}

  pendientes(): Pendiente[] {
    try {
      const v = this.almacen.leer();
      return v ? (JSON.parse(v) as Pendiente[]) : [];
    } catch {
      return [];
    }
  }

  /**
   * Añade una partida o la sustituye por su versión más reciente (mismo `clienteId`). `usuarioId`:
   * la cuenta con la que se jugó (null sin cuenta).
   */
  poner(clienteId: string, cuerpo: unknown, usuarioId: number | null = null): void {
    const resto = this.pendientes().filter((p) => p.clienteId !== clienteId);
    this.guardar([...resto, { clienteId, cuerpo, intentos: 0, error: null, rechazada: false, usuarioId }]);
  }

  /** Las que puede subir la cuenta `usuarioId`: las suyas y las jugadas sin cuenta. */
  de(usuarioId: number): Pendiente[] {
    return this.pendientes().filter((p) => esDe(p, usuarioId));
  }

  quitar(clienteId: string): void {
    this.guardar(this.pendientes().filter((p) => p.clienteId !== clienteId));
  }

  /**
   * Envía las pendientes de la cuenta `usuarioId` (las suyas y las jugadas sin cuenta), una detrás
   * de otra. Las que suben se quitan; las demás se quedan con su error. Las de otra cuenta esperan a
   * que se vuelva a entrar con ella. Si ya hay un envío en marcha, devuelve ese.
   */
  procesar(usuarioId: number): Promise<Subida[]> {
    this.enCurso ??= this.enviarTodas(usuarioId).finally(() => (this.enCurso = null));
    return this.enCurso;
  }

  private async enviarTodas(usuarioId: number): Promise<Subida[]> {
    const subidas: Subida[] = [];
    for (const p of this.de(usuarioId)) {
      try {
        const { id } = await this.enviar(p.cuerpo);
        this.quitar(p.clienteId);
        subidas.push({ clienteId: p.clienteId, tiradaId: id });
      } catch (e) {
        const temporal = !(e instanceof ErrorApi) || e.temporal;
        this.actualizar(p.clienteId, {
          intentos: p.intentos + 1,
          error: e instanceof Error ? e.message : String(e),
          rechazada: !temporal,
        });
        // Sin red no tiene sentido seguir con las demás
        if (e instanceof ErrorApi && e.estado === 0) break;
      }
    }
    return subidas;
  }

  private actualizar(clienteId: string, cambios: Partial<Pendiente>): void {
    this.guardar(this.pendientes().map((p) => (p.clienteId === clienteId ? { ...p, ...cambios } : p)));
  }

  private guardar(lista: Pendiente[]): void {
    this.almacen.escribir(JSON.stringify(lista));
  }
}

function esDe(p: Pendiente, usuarioId: number): boolean {
  return p.usuarioId == null || p.usuarioId === usuarioId;
}
