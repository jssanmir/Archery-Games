/**
 * Duelos contra Alicia: un reto que vive solo en este móvil, con la misma forma que los de ArcheryTrack
 * (`/api/retos-juego`), para que el resto de la app (marcador, pantalla del reto, subida de la partida) los
 * trate igual. Alicia es el jugador 2: tira en cuanto el arquero manda su tanda y contesta con su secreto en
 * Batalla Naval. Se guardan en localStorage para poder seguir la partida al volver a abrir la app.
 */
import type { Almacen } from '../archerytrack/cola';
import type { MensajeReto, Reto } from '../archerytrack/api';
import { leerJson } from '../almacen';
import { batalla, crearPartida } from '../../motores';
import { type ConfigReto, RESPUESTA, TANDA, configPartida, reconstruir, respuestaPendiente } from '../reto/partida-reto';
import { ALICIA, NOMBRE_ALICIA, type NivelAlicia, tandaAlicia } from './alicia';

/** Los códigos de los duelos contra Alicia empiezan así (los de ArcheryTrack no se guardan aquí). */
const PREFIJO = 'AL';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Duelos que se guardan como mucho en el móvil (los más recientes). */
const MAXIMO = 5;
/** Un duelo sin terminar que nadie toca en este tiempo se borra, como los retos de ArcheryTrack. */
const CADUCIDAD_MS = 12 * 3600 * 1000;

interface DueloGuardado {
  reto: Reto;
  mensajes: MensajeReto[];
  nivel: NivelAlicia;
  secretoAlicia: unknown;
}

/** Último resultado contra Alicia, para la revancha. */
export interface UltimoDuelo {
  gano: boolean;
}

export class RetosLocales {
  constructor(
    private readonly almacen: Almacen,
    private readonly ultimo: Almacen,
    private readonly ahora: () => Date = () => new Date(),
  ) {}

  es(codigo: string): boolean {
    return !!this.todos()[codigo];
  }

  nivel(codigo: string): NivelAlicia | null {
    return this.todos()[codigo]?.nivel ?? null;
  }

  /** Si el arquero le ganó el último duelo (Alicia sale con revancha). */
  ganoUltimo(): boolean {
    return leerJson<UltimoDuelo>(this.ultimo)?.gano === true;
  }

  crear(c: ConfigReto, miNombre: string, nivel: NivelAlicia): Reto {
    const todos = this.todos();
    let codigo: string;
    do {
      codigo = PREFIJO + Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
    } while (todos[codigo]);
    const estado = crearPartida(configPartida(c, 2));
    const secretoAlicia = estado.juego === 'BATALLA_NAVAL' ? batalla.crearSecreto(estado, (c.semilla ^ 0xa11c1a) >>> 0) : null;
    const instante = this.ahora().toISOString();
    const reto: Reto = {
      codigo,
      juego: c.juego,
      estado: 'EN_JUEGO',
      config: c,
      minJugadores: 2,
      maxJugadores: 2,
      creador: miNombre,
      jugadores: [
        { orden: 1, nombre: miNombre, usuarioId: null, yo: true },
        { orden: 2, nombre: NOMBRE_ALICIA, usuarioId: null, yo: false },
      ],
      miOrden: 1,
      miSecreto: null,
      mensajes: [],
      actualizado: instante,
    };
    this.guardar(codigo, { reto, mensajes: [], nivel, secretoAlicia });
    return this.ver(codigo);
  }

  ver(codigo: string, desde = 0): Reto {
    const d = this.buscar(codigo);
    return { ...d.reto, mensajes: d.mensajes.filter((m) => m.id > desde) };
  }

  guardarSecreto(codigo: string, secreto: unknown): Reto {
    const d = this.buscar(codigo);
    if (d.reto.miSecreto == null) d.reto = { ...d.reto, miSecreto: secreto };
    this.guardar(codigo, d);
    return this.ver(codigo);
  }

  enviarMensaje(codigo: string, ronda: number, tipo: string, datos: unknown): MensajeReto {
    const d = this.buscar(codigo);
    const m = this.añadir(d, 1, ronda, tipo, datos);
    this.turnoDeAlicia(d);
    this.guardar(codigo, d);
    return m;
  }

  /**
   * Termina el duelo y apunta si lo ganó el arquero, para la revancha del siguiente. Uno a medias se cancela:
   * se borra del móvil.
   */
  terminar(codigo: string): Reto {
    const d = this.buscar(codigo);
    if (d.reto.estado === 'EN_JUEGO') {
      const p = reconstruir(d.reto.config as ConfigReto, 2, d.mensajes);
      if (p.estado.fase !== 'TERMINADA') {
        this.borrar(codigo);
        return { ...d.reto, estado: 'CANCELADO', mensajes: d.mensajes };
      }
      this.ultimo.escribir(JSON.stringify({ gano: p.estado.ganador === 0 } satisfies UltimoDuelo));
      d.reto = { ...d.reto, estado: 'TERMINADO' };
      this.guardar(codigo, d);
    }
    return this.ver(codigo);
  }

  /** Alicia tira cuando el arquero ya ha mandado su tanda y contesta cuando le toca. */
  private turnoDeAlicia(d: DueloGuardado): void {
    const c = d.reto.config as ConfigReto;
    for (let vueltas = 0; vueltas < 10; vueltas++) {
      const p = reconstruir(c, 2, d.mensajes);
      if (p.estado.fase === 'TERMINADA') return;
      if (p.faltanTandas.length === 1 && p.faltanTandas[0] === ALICIA) {
        const n = p.estado.fase === 'DESEMPATE' ? 1 : 3;
        this.añadir(d, ALICIA + 1, p.paso, TANDA, { flechas: tandaAlicia(p, d.nivel, c.diana, c.semilla, n) });
        continue;
      }
      const r = respuestaPendiente(p, ALICIA, d.secretoAlicia);
      if (r !== undefined) {
        this.añadir(d, ALICIA + 1, p.paso, RESPUESTA, r);
        continue;
      }
      return;
    }
  }

  private añadir(d: DueloGuardado, orden: number, ronda: number, tipo: string, datos: unknown): MensajeReto {
    const repetido = d.mensajes.find((m) => m.orden === orden && m.ronda === ronda && m.tipo === tipo);
    if (repetido) return repetido;
    const m: MensajeReto = { id: (d.mensajes.at(-1)?.id ?? 0) + 1, orden, ronda, tipo, datos, creado: this.ahora().toISOString() };
    d.mensajes.push(m);
    d.reto = { ...d.reto, actualizado: m.creado };
    return m;
  }

  private buscar(codigo: string): DueloGuardado {
    const d = this.todos()[codigo];
    if (!d) throw new Error('No se encuentra el duelo contra Alicia');
    return d;
  }

  private todos(): Record<string, DueloGuardado> {
    const limite = this.ahora().getTime() - CADUCIDAD_MS;
    const guardados = Object.entries(leerJson<Record<string, DueloGuardado>>(this.almacen) ?? {});
    return Object.fromEntries(
      guardados.filter(([, d]) => d.reto.estado === 'TERMINADO' || (d.reto.estado === 'EN_JUEGO' && Date.parse(d.reto.actualizado) >= limite)),
    );
  }

  private borrar(codigo: string): void {
    const { [codigo]: _, ...resto } = this.todos();
    this.almacen.escribir(JSON.stringify(resto));
  }

  private guardar(codigo: string, d: DueloGuardado): void {
    const todos = { ...this.todos(), [codigo]: d };
    const recientes = Object.entries(todos)
      .sort(([, a], [, b]) => b.reto.actualizado.localeCompare(a.reto.actualizado))
      .slice(0, MAXIMO);
    this.almacen.escribir(JSON.stringify(Object.fromEntries(recientes)));
  }
}
