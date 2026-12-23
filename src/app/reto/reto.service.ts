import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { almacenLocal } from '../almacen';
import { type ArcheryTrackApi, type AvisoReto, ErrorApi, type MensajeReto, type Reto } from '../archerytrack/api';
import { type NivelAlicia, nivelAlicia } from '../alicia/alicia';
import { RetosLocales } from '../alicia/retos-locales';
import { Cuenta } from '../archerytrack/cuenta.service';
import { Push } from '../archerytrack/push.service';
import { Sincronizacion } from '../archerytrack/sincronizacion.service';
import { I18n } from '../i18n/i18n.service';
import { batalla } from '../../motores';
import {
  ABANDONO,
  avisoTras,
  type ConfigReto,
  type FlechaReto,
  RESPUESTA,
  TANDA,
  jugadoresDelModo,
  leerSecreto,
  reconstruir,
  repartoDelModo,
  respuestaPendiente,
} from './partida-reto';
import { clienteId, cuerpoSincronizar, disciplinaDe } from './registro';

/** Lo que hace falta de ArcheryTrack para jugar un reto ya creado; los duelos contra Alicia lo hacen en el móvil. */
type ServidorRetos = Pick<ArcheryTrackApi, 'verReto' | 'empezarReto' | 'guardarSecreto' | 'enviarMensaje' | 'terminarReto'>;

function servidorLocal(l: RetosLocales): ServidorRetos {
  return {
    verReto: async (c, desde) => l.ver(c, desde),
    empezarReto: async (c) => l.ver(c),
    guardarSecreto: async (c, s) => l.guardarSecreto(c, s),
    enviarMensaje: async (c, ronda, tipo, datos) => l.enviarMensaje(c, ronda, tipo, datos),
    terminarReto: async (c) => l.terminar(c),
  };
}

/** Cada cuánto se preguntan los mensajes nuevos mientras se juega o se espera. */
export const CADA_MS = 2500;

/** Retos abiertos que recuerda el móvil. */
const MAX_ABIERTOS = 5;

/**
 * El reto en curso en este móvil: lo crea o se une, lee los mensajes de los demás cada pocos segundos,
 * manda las tandas y las respuestas con el secreto propio y, al acabar, sube la partida a ArcheryTrack.
 */
@Injectable({ providedIn: 'root' })
export class RetoEnCurso {
  private readonly cuenta = inject(Cuenta);
  private readonly i18n = inject(I18n);
  private readonly sincronizacion = inject(Sincronizacion);
  private readonly push = inject(Push);
  /** Códigos separados por comas (las versiones anteriores guardaban solo uno). */
  private readonly guardados = almacenLocal('ag.reto');
  private readonly locales = new RetosLocales(almacenLocal('ag.alicia.duelos'), almacenLocal('ag.alicia.ultimo'));
  private readonly servidorLocal = servidorLocal(this.locales);

  readonly reto = signal<Reto | null>(null);
  readonly mensajes = signal<MensajeReto[]>([]);
  readonly error = signal<string | null>(null);
  readonly enviando = signal(false);
  private temporizador: ReturnType<typeof setTimeout> | null = null;
  private creadaEn = new Date().toISOString();
  private subida = false;
  /** Código que se está siguiendo en pantalla; null al salir (lo que llegue después se descarta). */
  private siguiendo: string | null = null;
  /** Número de la última consulta: al volver a preguntar, lo que conteste una anterior ya no cuenta. */
  private consulta = 0;

  readonly config = computed(() => (this.reto()?.config ?? null) as ConfigReto | null);
  /** Mi índice en el motor (desde 0). */
  readonly yo = computed(() => {
    const o = this.reto()?.miOrden;
    return o == null ? null : o - 1;
  });
  readonly nombres = computed(() => (this.reto()?.jugadores ?? []).map((j) => j.nombre));
  readonly partida = computed(() => {
    const r = this.reto();
    const c = this.config();
    if (!r || !c || r.estado === 'ESPERANDO' || r.estado === 'CADUCADO' || r.estado === 'CANCELADO') return null;
    return reconstruir(c, r.jugadores.length, this.mensajes());
  });
  /** La partida se acabó sin ganador porque alguien la dejó (`nombre`: quién, si se sabe); null si no. */
  readonly abandonada = computed<{ nombre: string | null } | null>(() => {
    const p = this.partida();
    if (!p || p.estado.fase === 'TERMINADA') return null;
    const m = this.mensajes().find((x) => x.tipo === ABANDONO);
    if (!m && this.reto()?.estado !== 'TERMINADO') return null;
    return { nombre: (m && this.nombres()[m.orden - 1]) ?? null };
  });
  /** Me toca mandar mi tanda en este paso. */
  readonly meToca = computed(() => {
    const p = this.partida();
    const yo = this.yo();
    return !!p && !this.abandonada() && yo !== null && p.faltanTandas.includes(yo);
  });

  /** Nivel de Alicia si el reto en curso es un duelo contra ella; null si es un reto entre móviles. */
  readonly alicia = computed<NivelAlicia | null>(() => {
    const r = this.reto();
    return r ? this.locales.nivel(r.codigo) : null;
  });

  constructor() {
    if (typeof document === 'undefined') return;
    // Al desbloquear el móvil o recuperar la red se pregunta ya, sin esperar a una consulta que quizá se perdió
    const alVolver = () => {
      if (this.siguiendo && document.visibilityState === 'visible') void this.refrescar(this.siguiendo);
    };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('online', alVolver);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('online', alVolver);
    });
  }

  /** Códigos de los retos que siguen abiertos en este móvil, para volver a ellos: primero el último. */
  abiertos(): string[] {
    return (this.guardados.leer() ?? '').split(',').filter(Boolean);
  }

  /** Crea el reto; `jugadores` fija cuántos (Escalera: 2 o 4); si no, los que admita el modo. */
  async crear(c: ConfigReto, jugadores?: number): Promise<string> {
    const { min, max } = jugadores ? { min: jugadores, max: jugadores } : jugadoresDelModo(c.juego);
    const r = await this.cuenta.api.crearReto({ juego: c.juego, config: c, minJugadores: min, maxJugadores: max, reparto: repartoDelModo(c) });
    this.poner(r, []);
    // Para enterarse de su turno con la app cerrada: la primera vez pide permiso de notificaciones
    void this.push.activar();
    return r.codigo;
  }

  /**
   * Duelo contra Alicia: tira con el nivel del arquero en sus tiradas recientes con esa diana (si no se puede
   * preguntar a ArcheryTrack, como un arquero medio). Empieza sin esperar a nadie.
   */
  async crearContraAlicia(c: ConfigReto): Promise<string> {
    const perfil = await this.cuenta.api
      .rival({ disciplina: disciplinaDe(c), tipoDiana: c.diana, distancia: c.distancia, rival: 'ALICIA' })
      .catch(() => null);
    const r = this.locales.crear(c, this.cuenta.usuario()?.nombre ?? this.i18n.t('comun.tu'), nivelAlicia(perfil, this.locales.ganoUltimo()));
    this.poner(r, []);
    return r.codigo;
  }

  async unirse(codigo: string): Promise<string> {
    const r = await this.cuenta.api.unirseAReto(normalizarCodigo(codigo));
    this.poner(r, r.mensajes);
    void this.push.activar();
    return r.codigo;
  }

  /** Abre el reto y empieza a preguntar por los mensajes nuevos. */
  async abrir(codigo: string): Promise<void> {
    codigo = normalizarCodigo(codigo);
    if (this.reto()?.codigo !== codigo) {
      this.reto.set(null);
      this.mensajes.set([]);
    }
    this.siguiendo = codigo;
    this.guardados.escribir([codigo, ...this.abiertos().filter((c) => c !== codigo)].slice(0, MAX_ABIERTOS).join(','));
    await this.refrescar(codigo);
  }

  cerrar(): void {
    if (this.temporizador) clearTimeout(this.temporizador);
    this.temporizador = null;
    this.siguiendo = null;
  }

  /**
   * Los retos que quedaron abiertos en este móvil y siguen vivos: olvida los que se cancelaron, caducaron o ya
   * no existen. Sin conexión no se sabe, y se conservan.
   */
  async comprobarAbiertos(): Promise<string[]> {
    await Promise.all(
      this.abiertos().map(async (codigo) => {
        let vivo = true;
        try {
          const { estado } = await this.servidor(codigo).verReto(codigo);
          vivo = estado !== 'CANCELADO' && estado !== 'CADUCADO';
        } catch (e) {
          vivo = !noExiste(e);
        }
        if (!vivo) this.olvidar(codigo);
      }),
    );
    return this.abiertos();
  }

  async empezar(): Promise<void> {
    const r = this.reto();
    if (!r) return;
    await this.accion(async () => this.poner(await this.servidor(r.codigo).empezarReto(r.codigo), this.mensajes()));
    await this.alDia();
  }

  /**
   * Cancela y elimina un reto que aún no ha empezado (solo su creador) o un duelo a medias contra Alicia.
   * Devuelve false si no se pudo (sin conexión): el reto sigue abierto y se puede volver a intentar.
   */
  async cancelar(): Promise<boolean> {
    const r = this.reto();
    if (!r) return false;
    let hecho = false;
    await this.accion(async () => {
      try {
        this.poner(await this.servidor(r.codigo).terminarReto(r.codigo), this.mensajes());
      } catch (e) {
        if (!noExiste(e)) throw e;
        this.poner({ ...r, estado: 'CANCELADO' }, this.mensajes());
      }
      // Si justo antes se unió el último jugador, la partida ya había empezado y no se cancela
      hecho = this.reto()?.estado === 'CANCELADO';
    });
    if (hecho) {
      this.cerrar();
      this.olvidar(r.codigo);
    }
    return hecho;
  }

  /**
   * Deja una partida entre móviles ya empezada, que se acaba para todos sin guardarse. Devuelve false si no se
   * pudo (sin conexión) o si ya se había acabado: entonces la pantalla enseña cómo quedó.
   */
  async abandonar(): Promise<boolean> {
    const r = this.reto();
    const p = this.partida();
    if (!r || !p) return false;
    let hecho = false;
    await this.accion(async () => {
      const servidor = this.servidor(r.codigo);
      try {
        await servidor.enviarMensaje(r.codigo, p.paso, ABANDONO, { paso: p.paso }, this.aviso(p.paso, ABANDONO, { paso: p.paso }));
        // Con el mensaje los demás ya lo saben: si esto falla, el reto caduca solo
        await servidor.terminarReto(r.codigo).catch(() => undefined);
        hecho = true;
      } catch (e) {
        if (noExiste(e)) {
          hecho = true;
        } else if (e instanceof ErrorApi && e.estado === 409) {
          // Ya no admite mensajes: se acabó, la dejó otro o caducó (y entonces aún figura en juego)
          await this.refrescar(r.codigo);
          hecho = this.reto()?.estado === 'EN_JUEGO' && !this.abandonada();
        } else {
          throw e;
        }
      }
    });
    if (hecho) {
      this.cerrar();
      this.olvidar(r.codigo);
    }
    return hecho;
  }

  async enviarTanda(flechas: FlechaReto[]): Promise<void> {
    const r = this.reto();
    const p = this.partida();
    if (!r || !p || !this.meToca()) return;
    await this.accion(async () => {
      const datos = { flechas };
      const m = await this.servidor(r.codigo).enviarMensaje(r.codigo, p.paso, TANDA, datos, this.aviso(p.paso, TANDA, datos));
      this.añadir([m]);
    });
    // Si falla la red, lo repite la siguiente consulta
    await this.alDia().catch(() => undefined);
  }

  private async refrescar(codigo: string): Promise<void> {
    if (this.temporizador) clearTimeout(this.temporizador);
    const consulta = ++this.consulta;
    const vigente = () => this.siguiendo === codigo && this.consulta === consulta;
    try {
      const desde = this.leidoHasta();
      const r = await this.servidor(codigo).verReto(codigo, desde);
      if (!vigente()) return;
      this.poner(r, [...this.mensajes(), ...r.mensajes]);
      this.error.set(null);
      await this.alDia();
      // Ya no está abierto (y si se jugó, alDia ha dejado la partida lista para subir)
      if ((r.estado !== 'ESPERANDO' && r.estado !== 'EN_JUEGO') || this.abandonada()) this.olvidar(codigo);
    } catch (e) {
      if (!vigente()) return;
      if (noExiste(e)) {
        // Quien lo creó lo canceló o caducó: ya no está en ArcheryTrack
        this.olvidar(codigo);
        const r = this.reto();
        if (r) this.reto.set({ ...r, estado: 'CANCELADO' });
        else this.error.set(this.i18n.t('reto.noExiste'));
        return;
      }
      this.error.set(e instanceof Error ? e.message : String(e));
    }
    if (!vigente() || this.abandonada()) return;
    const estado = this.reto()?.estado;
    if (estado === 'ESPERANDO' || estado === 'EN_JUEGO') {
      this.temporizador = setTimeout(() => void this.refrescar(codigo), CADA_MS);
    }
  }

  /** Lo que este móvil tiene que hacer solo: guardar su secreto, contestar y, al acabar, subir la partida. */
  private async alDia(): Promise<void> {
    const r = this.reto();
    const c = this.config();
    const yo = this.yo();
    const p = this.partida();
    if (!r || !c || yo === null || !p || r.estado === 'CANCELADO' || this.abandonada()) return;
    if (c.juego === 'BATALLA_NAVAL' && r.miSecreto == null && p.estado.juego === 'BATALLA_NAVAL') {
      const secreto = batalla.crearSecreto(p.estado, (Math.random() * 2 ** 32) >>> 0);
      try {
        this.poner(await this.servidor(r.codigo).guardarSecreto(r.codigo, secreto), this.mensajes());
      } catch (e) {
        // Otro intento ya lo guardó: se lee en el siguiente refresco
        if (!(e instanceof ErrorApi && e.estado === 409)) throw e;
      }
      return;
    }
    const respuesta = respuestaPendiente(p, yo, leerSecreto(c.juego, this.reto()?.miSecreto));
    if (respuesta !== undefined) {
      const m = await this.servidor(r.codigo).enviarMensaje(r.codigo, p.paso, RESPUESTA, respuesta, this.aviso(p.paso, RESPUESTA, respuesta));
      this.añadir([m]);
      return this.alDia();
    }
    if (p.estado.fase === 'TERMINADA' && !this.subida) {
      this.subida = true;
      if (r.estado === 'EN_JUEGO') this.poner(await this.servidor(r.codigo).terminarReto(r.codigo).catch(() => r), this.mensajes());
      const orden = yo + 1;
      this.sincronizacion.poner(
        clienteId(r.codigo, orden),
        cuerpoSincronizar({ codigo: r.codigo, config: c, orden, partida: p, creadaEn: this.creadaEn, ahora: new Date() }, true),
      );
      void this.sincronizacion.procesar();
      this.olvidar(r.codigo);
    }
  }

  /** Notificación para los que, con este mensaje mío, tienen que tirar o responder (no en duelos con Alicia). */
  private aviso(ronda: number, tipo: string, datos: unknown): AvisoReto | undefined {
    const r = this.reto();
    const c = this.config();
    const yo = this.yo();
    if (!r || !c || yo === null || this.locales.nivel(r.codigo)) return undefined;
    return avisoTras(c, r.jugadores.length, this.mensajes(), { ronda, tipo, datos }, yo);
  }

  /** Deja de ofrecer «Volver al reto» para este código. */
  private olvidar(codigo: string): void {
    this.guardados.escribir(this.abiertos().filter((c) => c !== codigo).join(','));
  }

  /**
   * Id desde el que pedir mensajes. El paso en curso se pide entero cada vez, porque la tanda de un rival puede
   * tener un id menor que la propia (ya guardada) y no haberse leído aún. También el anterior: quien abandona
   * puede ir un paso por detrás.
   */
  private leidoHasta(): number {
    const paso = this.partida()?.paso ?? 0;
    return this.mensajes().reduce((id, m) => (m.ronda < paso - 1 ? Math.max(id, m.id) : id), 0);
  }

  private servidor(codigo: string): ServidorRetos {
    return this.locales.es(codigo) ? this.servidorLocal : this.cuenta.api;
  }

  private poner(r: Reto, mensajes: MensajeReto[]): void {
    if (this.reto()?.codigo !== r.codigo) {
      // Otra partida: la anterior ya subió la suya
      this.subida = false;
      this.creadaEn = new Date().toISOString();
    }
    this.reto.set(r);
    this.mensajes.set(sinRepetir(mensajes));
  }

  private añadir(m: MensajeReto[]): void {
    this.mensajes.set(sinRepetir([...this.mensajes(), ...m]));
  }

  private async accion(f: () => Promise<void>): Promise<void> {
    this.enviando.set(true);
    try {
      await f();
      this.error.set(null);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.enviando.set(false);
    }
  }
}

/** El reto ya no está (se canceló, caducó o el móvil ya no guarda ese duelo). */
function noExiste(e: unknown): boolean {
  return e instanceof ErrorApi && e.estado === 404;
}

function sinRepetir(m: MensajeReto[]): MensajeReto[] {
  const vistos = new Map<number, MensajeReto>();
  for (const x of m) vistos.set(x.id, x);
  return [...vistos.values()].sort((a, b) => a.id - b.id);
}

/** El código tal como se teclea o se lee del QR (también un enlace que acaba en el código). */
export function normalizarCodigo(texto: string): string {
  const t = texto.trim().toUpperCase();
  const m = /([A-Z2-9]{6})\s*$/.exec(t);
  return m ? (m[1] as string) : t;
}
