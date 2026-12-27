/**
 * Cliente del API de ArcheryTrack: solo lo que usa el juego. Es una clase sin Angular (recibe
 * `fetch` y el token) para poder probarla sin navegador.
 */

import { ESPANOL, type Traductor } from '../i18n/traductor';

export interface UsuarioArcheryTrack {
  id: number;
  nombre: string;
  email: string;
  arcoPreferido: string | null;
  /** ARQUERO o ENTRENADOR. */
  rol?: string;
}

/** Amigo de ArcheryTrack (le sigue o le sigue a él): se le puede añadir a la patrulla. */
export interface AmigoArcheryTrack {
  id: number;
  nombre: string;
}

/** Media de un alumno en una disciplina en los últimos 90 días (lo que le comparte al entrenador). */
export interface DisciplinaAlumno {
  disciplina: string;
  tiradas: number;
  /** Por flecha; null sin flechas. */
  media: number | null;
  /** Null: la puntuación de la disciplina (dianas WA de anillos). */
  tipoDiana: string | null;
}

export interface AlumnoArcheryTrack {
  id: number;
  nombre: string;
  /** Datos del alumno sin cuenta (sus tiradas las apunta el entrenador); null si tiene cuenta. */
  sinCuenta: unknown | null;
  disciplinas: DisciplinaAlumno[];
}

/** Compañero de tiradas anteriores: con cuenta (`usuarioId`) o invitado (solo nombre). */
export interface CompaneroArcheryTrack {
  nombre: string;
  usuarioId: number | null;
}

export interface Autenticacion {
  token: string;
  /** ISO-8601. */
  expira: string;
  usuario: UsuarioArcheryTrack;
}

export interface ResumenEstadisticas {
  flechas: number;
  mediaFlecha: number;
}

/** Estado de un reto entre móviles en ArcheryTrack (`/api/retos-juego`). */
export type EstadoReto = 'ESPERANDO' | 'EN_JUEGO' | 'TERMINADO' | 'CANCELADO' | 'CADUCADO';

export interface JugadorReto {
  /** Desde 1 (el creador). */
  orden: number;
  nombre: string;
  usuarioId: number | null;
  yo: boolean;
}

/**
 * Notificación que pide la app al mandar un mensaje. `avisar`: órdenes de los jugadores (desde 1).
 * TURNO: les falta su tanda de esta ronda; SIGUIENTE: la de la ronda siguiente (esta ya se resolvió);
 * RESPUESTA: les falta responder con su secreto; ABANDONO: quien lo manda deja la partida.
 */
export interface AvisoReto {
  aviso: 'TURNO' | 'SIGUIENTE' | 'RESPUESTA' | 'ABANDONO';
  avisar: number[];
}

export interface MensajeReto {
  id: number;
  orden: number;
  ronda: number;
  tipo: string;
  datos: unknown;
  creado: string;
}

export interface Reto {
  codigo: string;
  juego: string;
  estado: EstadoReto;
  config: unknown;
  minJugadores: number;
  maxJugadores: number;
  creador: string | null;
  jugadores: JugadorReto[];
  miOrden: number | null;
  miSecreto: unknown;
  mensajes: MensajeReto[];
  actualizado: string;
}

/** Lo que devuelve `GET /api/rival`: el reparto de valores de las tiradas recientes del arquero. */
export interface PerfilRival {
  tiradas: number;
  flechas: number;
  mediaFlecha: number | null;
  mismaDistancia: boolean;
  valores: Record<string, number>;
}

export interface NuevoReto {
  juego: string;
  config: unknown;
  minJugadores: number;
  maxJugadores: number;
  /** Valores que ArcheryTrack reparte en secreto al empezar (Asesino: los anillos). */
  reparto?: string[];
}

/** Error del API con su código HTTP (0 si no hubo respuesta: sin red). */
export class ErrorApi extends Error {
  constructor(
    readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = 'ErrorApi';
  }

  /** Sin red o error del servidor: vale la pena reintentar más tarde. */
  get temporal(): boolean {
    return this.estado === 0 || this.estado === 429 || this.estado >= 500;
  }
}

/** Lo que se espera una respuesta: sin límite, una petición perdida (sin cobertura, móvil bloqueado) no acaba nunca. */
export const ESPERA_MS = 15_000;

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export class ArcheryTrackApi {
  constructor(
    private readonly base: string,
    private readonly fetchFn: Fetch,
    private readonly token: () => string | null,
    /** Idioma de la app: ArcheryTrack contesta los errores en él. */
    private readonly i18n: Pick<Traductor, 'idioma' | 't'> = ESPANOL,
  ) {}

  login(email: string, password: string, recordar = true): Promise<Autenticacion> {
    return this.peticion('POST', '/api/auth/login', { email, password, recordar }, false);
  }

  /**
   * Entra con el ID token de Google (como «Continuar con Google» en ArcheryTrack). Si no hay cuenta
   * con ese email, ArcheryTrack la crea (arquero).
   */
  google(idToken: string, recordar = true): Promise<Autenticacion> {
    return this.peticion('POST', '/api/auth/google', { idToken, rol: 'ARQUERO', recordar }, false);
  }

  /** Entra con el código que Google da por el navegador y su verificador PKCE (plan B). */
  googleCodigo(codigo: string, verificador: string, recordar = true): Promise<Autenticacion> {
    return this.peticion('POST', '/api/auth/google/codigo', { codigo, verificador, rol: 'ARQUERO', recordar }, false);
  }

  /**
   * Entra con el ID token de Apple (en el iPhone). Si no hay cuenta de Apple vinculada ni con ese
   * email, ArcheryTrack la crea (arquero) con el nombre que da Apple la primera vez.
   */
  apple(idToken: string, nombre: string | null, recordar = true): Promise<Autenticacion> {
    return this.peticion('POST', '/api/auth/apple', { idToken, nombre: nombre?.slice(0, 100) ?? null, rol: 'ARQUERO', recordar }, false);
  }

  /** Cambia el token por uno que no caduca (10 años): la sesión sigue hasta que se cierra a mano. */
  renovar(): Promise<Autenticacion> {
    return this.peticion('POST', '/api/auth/renovar?permanente=true');
  }

  yo(): Promise<UsuarioArcheryTrack> {
    return this.peticion('GET', '/api/auth/yo');
  }

  /** Resumen de estadísticas de una disciplina con la diana oficial desde una fecha (AAAA-MM-DD). */
  async resumen(disciplina: 'SALA' | 'AIRE_LIBRE', desde: string): Promise<ResumenEstadisticas> {
    const q = new URLSearchParams({ disciplina, desde, oficiales: 'true' });
    const r = await this.peticion<{ resumen: ResumenEstadisticas }>('GET', `/api/estadisticas?${q}`);
    return { flechas: r.resumen.flechas, mediaFlecha: r.resumen.mediaFlecha };
  }

  amigos(): Promise<AmigoArcheryTrack[]> {
    return this.peticion<AmigoArcheryTrack[]>('GET', '/api/amigos').then((l) => l.map((a) => ({ id: a.id, nombre: a.nombre })));
  }

  /** Alumnos del entrenador, con cuenta o sin ella (403 si no es entrenador). */
  alumnos(): Promise<AlumnoArcheryTrack[]> {
    return this.peticion<AlumnoArcheryTrack[]>('GET', '/api/entrenador/alumnos').then((l) =>
      l.map((a) => ({ id: a.id, nombre: a.nombre, sinCuenta: a.sinCuenta ?? null, disciplinas: a.disciplinas ?? [] })),
    );
  }

  /** Compañeros de tiradas anteriores, del más reciente al más antiguo. */
  companeros(): Promise<CompaneroArcheryTrack[]> {
    return this.peticion<CompaneroArcheryTrack[]>('GET', '/api/sesiones/companeros').then((l) =>
      l.map((c) => ({ nombre: c.nombre, usuarioId: c.usuarioId ?? null })),
    );
  }

  /** Sube una partida entera; repetirla no duplica nada (por su `clienteId`). Devuelve el id de la tirada. */
  async sincronizar(cuerpo: unknown): Promise<{ id: number }> {
    const r = await this.peticion<{ id: number }>('POST', '/api/sesiones/sincronizar', cuerpo);
    return { id: r.id };
  }

  /**
   * Cuántas flechas de cada valor tiene el arquero en sus tiradas recientes con esa diana: con eso tira el
   * rival virtual. `rival` y `sesionId` solo sirven para contar el duelo en el panel de uso de ArcheryTrack.
   */
  rival(q: { disciplina: string; tipoDiana: string; distancia: number; rival: string }): Promise<PerfilRival> {
    const p = new URLSearchParams({ disciplina: q.disciplina, tipoDiana: q.tipoDiana, distancia: String(q.distancia), rival: q.rival });
    return this.peticion<PerfilRival>('GET', `/api/rival?${p}`);
  }

  /** Da de alta (o actualiza) este móvil para recibir los avisos de los retos con la app cerrada. */
  registrarPush(d: { token: string; plataforma: 'ANDROID' | 'IOS'; idioma: string; zona: string | null }): Promise<{ activo: boolean }> {
    return this.peticion('POST', '/api/push/dispositivos', { ...d, app: 'ARCHERY_GAMES' });
  }

  /** Al cerrar sesión: este móvil deja de recibir los avisos de la cuenta. */
  bajaPush(token: string): Promise<void> {
    return this.peticion('POST', '/api/push/dispositivos/baja', { token });
  }

  crearReto(r: NuevoReto): Promise<Reto> {
    return this.peticion('POST', '/api/retos-juego', r);
  }

  /** El reto con los mensajes posteriores a `desde` (id del último que se tiene). */
  verReto(codigo: string, desde = 0): Promise<Reto> {
    return this.peticion('GET', `/api/retos-juego/${encodeURIComponent(codigo)}?desde=${desde}`);
  }

  unirseAReto(codigo: string): Promise<Reto> {
    return this.peticion('POST', `/api/retos-juego/${encodeURIComponent(codigo)}/unirse`);
  }

  empezarReto(codigo: string): Promise<Reto> {
    return this.peticion('POST', `/api/retos-juego/${encodeURIComponent(codigo)}/empezar`);
  }

  /** Guarda lo que solo ve este jugador (Batalla Naval: sus barcos). Solo se puede una vez. */
  guardarSecreto(codigo: string, secreto: unknown): Promise<Reto> {
    return this.peticion('PUT', `/api/retos-juego/${encodeURIComponent(codigo)}/secreto`, { secreto });
  }

  /**
   * Envía un mensaje de la ronda; repetirlo igual no duplica nada. `aviso`: notificación push para los
   * jugadores a los que ahora les toca hacer algo (ArcheryTrack solo la manda si el mensaje es nuevo).
   */
  enviarMensaje(codigo: string, ronda: number, tipo: string, datos: unknown, aviso?: AvisoReto): Promise<MensajeReto> {
    return this.peticion('POST', `/api/retos-juego/${encodeURIComponent(codigo)}/mensajes`, { ronda, tipo, datos, ...aviso });
  }

  /** Termina el reto (o lo cancela su creador si aún no había empezado). */
  terminarReto(codigo: string): Promise<Reto> {
    return this.peticion('POST', `/api/retos-juego/${encodeURIComponent(codigo)}/terminar`);
  }

  private async peticion<T>(metodo: string, ruta: string, cuerpo?: unknown, conToken = true): Promise<T> {
    const cabeceras: Record<string, string> = { Accept: 'application/json', 'Accept-Language': this.i18n.idioma };
    if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
    const token = conToken ? this.token() : null;
    if (token) cabeceras['Authorization'] = `Bearer ${token}`;
    const corte = new AbortController();
    const pedir = async (): Promise<T> => {
      let respuesta: Response;
      try {
        respuesta = await this.fetchFn(this.base + ruta, {
          method: metodo,
          headers: cabeceras,
          body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
          signal: corte.signal,
        });
      } catch {
        throw this.sinConexion();
      }
      if (!respuesta.ok) {
        throw new ErrorApi(respuesta.status, (await mensajeDeError(respuesta)) ?? this.i18n.t('api.error', { codigo: respuesta.status }));
      }
      if (respuesta.status === 204) return undefined as T;
      return (await respuesta.json()) as T;
    };
    let reloj: ReturnType<typeof setTimeout> | undefined;
    // El HTTP nativo de iOS no hace caso de `signal`: por eso además se deja de esperar
    const limite = new Promise<never>((_, rechazar) => {
      reloj = setTimeout(() => {
        rechazar(this.sinConexion());
        corte.abort();
      }, ESPERA_MS);
    });
    try {
      return await Promise.race([pedir(), limite]);
    } finally {
      clearTimeout(reloj);
    }
  }

  private sinConexion(): ErrorApi {
    return new ErrorApi(0, this.i18n.t('api.sinConexion'));
  }
}

async function mensajeDeError(r: Response): Promise<string | undefined> {
  try {
    const cuerpo = (await r.json()) as { mensaje?: string; message?: string; detail?: string };
    return cuerpo.mensaje ?? cuerpo.detail ?? cuerpo.message;
  } catch {
    return undefined;
  }
}
