import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Juego, VALORES } from '../../motores';
import { Azar } from '../../motores/azar';
import { ErrorApi, type EstadoReto, type MensajeReto, type Reto } from '../archerytrack/api';
import { Cuenta } from '../archerytrack/cuenta.service';
import { Sincronizacion } from '../archerytrack/sincronizacion.service';
import type { ConfigReto } from './partida-reto';
import { CADA_MS, RetoEnCurso } from './reto.service';

/** Los retos de ArcheryTrack (RetosJuegoService) para dos jugadores, con una red que pierde peticiones y respuestas. */
class Servidor {
  estado: EstadoReto = 'EN_JUEGO';
  readonly mensajes: MensajeReto[] = [];
  private readonly secretos: unknown[] = [null, null];
  private id = 0;

  constructor(
    private readonly config: ConfigReto,
    private readonly azar: Azar,
    private readonly perdidas: number,
  ) {}

  api(orden: number) {
    const reto = (desde: number): Reto => ({
      codigo: 'ABC234',
      juego: this.config.juego,
      estado: this.estado,
      config: this.config,
      minJugadores: 2,
      maxJugadores: 4,
      creador: 'Ana',
      jugadores: ['Ana', 'Luis'].map((nombre, i) => ({ orden: i + 1, nombre, usuarioId: i + 1, yo: i + 1 === orden })),
      miOrden: orden,
      miSecreto: this.secretos[orden - 1],
      mensajes: this.mensajes.filter((m) => m.id > desde),
      actualizado: '',
    });
    return {
      verReto: (_: string, desde = 0) => this.red(() => reto(desde)),
      guardarSecreto: (_: string, s: unknown) =>
        this.red(() => {
          if (this.secretos[orden - 1] != null) throw new ErrorApi(409, 'Ya guardado');
          this.secretos[orden - 1] = s;
          return reto(Infinity);
        }),
      enviarMensaje: (_: string, ronda: number, tipo: string, datos: unknown) =>
        this.red(() => {
          const previo = this.mensajes.find((m) => m.orden === orden && m.ronda === ronda && m.tipo === tipo);
          if (previo && JSON.stringify(previo.datos) !== JSON.stringify(datos)) throw new ErrorApi(409, 'Ya enviado');
          if (previo) return previo;
          if (this.estado !== 'EN_JUEGO') throw new ErrorApi(409, 'No en juego');
          const m = { id: ++this.id, orden, ronda, tipo, datos, creado: '' };
          this.mensajes.push(m);
          return m;
        }),
      terminarReto: () =>
        this.red(() => {
          this.estado = 'TERMINADO';
          return reto(Infinity);
        }),
    };
  }

  private async red<T>(f: () => T): Promise<T> {
    const espera = () => new Promise((r) => setTimeout(r, this.azar.entero(1500)));
    const cae = () => {
      if (this.azar.entero(100) < this.perdidas) throw new ErrorApi(0, 'Sin conexión');
    };
    await espera();
    cae();
    const r = JSON.parse(JSON.stringify(f())) as T;
    await espera();
    cae();
    return r;
  }
}

describe('partidas enteras entre dos móviles', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  /** Juega hasta el final; devuelve cómo acabó en cada móvil. */
  async function jugar(juego: Juego, semilla: number): Promise<unknown[]> {
    const azar = new Azar(semilla);
    const config: ConfigReto = { juego, diana: 'COMPLETA_40', distancia: 18, semilla, limiteRondas: 5, dianaAmable: true };
    const servidor = new Servidor(config, azar, 15);
    const abrir = (orden: number) => {
      const inyector = createEnvironmentInjector(
        [
          RetoEnCurso,
          { provide: Cuenta, useValue: { api: servidor.api(orden), usuario: () => ({ id: orden }) } },
          { provide: Sincronizacion, useValue: { poner: () => {}, procesar: async () => [] } },
        ],
        TestBed.inject(EnvironmentInjector),
      );
      const retos = inyector.get(RetoEnCurso);
      void retos.abrir('ABC234');
      return { retos, inyector, orden };
    };
    const moviles = [abrir(1), abrir(2)];
    const fin = () => moviles.every((m) => m.retos.partida()?.estado.fase === 'TERMINADA');
    for (let i = 0; i < 4000 && !fin(); i++) {
      await vi.advanceTimersByTimeAsync(CADA_MS / 5);
      moviles.forEach((m, j) => {
        // De vez en cuando se cierra la app y se vuelve a abrir
        if (azar.entero(60) === 0) {
          m.retos.cerrar();
          m.inyector.destroy();
          moviles[j] = abrir(m.orden);
        } else if (m.retos.meToca() && !m.retos.enviando() && azar.entero(3) === 0) {
          const n = m.retos.partida()?.estado.fase === 'DESEMPATE' ? 1 : 3;
          const flechas = Array.from({ length: n }, () => ({ valor: VALORES[azar.entero(8)]!, distancia: azar.entero(100) / 10 }));
          void m.retos.enviarTanda(flechas);
        }
      });
    }
    const estados = moviles.map((m) => m.retos.partida()?.estado);
    moviles.forEach((m) => {
      m.retos.cerrar();
      m.inyector.destroy();
    });
    return estados;
  }

  for (const juego of ['POKER', 'CRICKET', 'BATALLA_NAVAL', 'CAZADOR', 'ESCALERA'] as const) {
    it(`${juego}: con cortes de red y reinicios, los dos acaban igual`, async () => {
      for (let semilla = 1; semilla <= 8; semilla++) {
        const [a, b] = await jugar(juego, semilla);
        expect(a, `semilla ${semilla}`).toMatchObject({ fase: 'TERMINADA' });
        expect(b).toEqual(a);
      }
    });
  }
});
