import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorApi, type EstadoReto, type MensajeReto, type Reto } from '../archerytrack/api';
import { Cuenta } from '../archerytrack/cuenta.service';
import { Inicio } from '../pantallas/inicio/inicio';
import { RetoPantalla } from '../pantallas/reto/reto';
import type { ConfigReto } from './partida-reto';
import { CADA_MS, RetoEnCurso } from './reto.service';

const config: ConfigReto = { juego: 'POKER', diana: 'COMPLETA_40', distancia: 18, semilla: 3 };

const reto = (estado: EstadoReto, codigo = 'ABC234'): Reto => ({
  codigo,
  juego: 'POKER',
  estado,
  config,
  minJugadores: 2,
  maxJugadores: 2,
  creador: 'Ana',
  jugadores: [{ orden: 1, nombre: 'Ana', usuarioId: 1, yo: true }],
  miOrden: 1,
  miSecreto: null,
  mensajes: [],
  actualizado: '2026-12-22T10:00:00Z',
});

const api = { crearReto: vi.fn(), verReto: vi.fn(), terminarReto: vi.fn(), enviarMensaje: vi.fn(), rival: vi.fn(), sincronizar: vi.fn() };
const noEncontrado = () => new ErrorApi(404, 'Reto no encontrado');

/** Deja terminar las promesas y los efectos pendientes. */
async function asentar(): Promise<void> {
  for (let i = 0; i < 5; i++) {
    await new Promise((r) => setTimeout(r));
    TestBed.tick();
  }
}

describe('cancelar y olvidar retos', () => {
  let retos: RetoEnCurso;

  beforeEach(() => {
    localStorage.clear();
    Object.values(api).forEach((f) => f.mockReset());
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }]), { provide: Cuenta, useValue: { api, usuario: () => ({ id: 1, nombre: 'Ana', email: 'ana@example.com' }) } }],
    });
    retos = TestBed.inject(RetoEnCurso);
  });
  afterEach(() => retos.cerrar());

  async function pantalla(codigo: string): Promise<HTMLElement> {
    const f = TestBed.createComponent(RetoPantalla);
    f.componentRef.setInput('codigo', codigo);
    f.autoDetectChanges();
    await asentar();
    return f.nativeElement as HTMLElement;
  }

  const pulsar = (e: HTMLElement, texto: string) =>
    [...e.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto)?.click();

  it('al cancelar en la pantalla del reto, el inicio ya no lo ofrece', async () => {
    api.crearReto.mockResolvedValue(reto('ESPERANDO'));
    api.verReto.mockResolvedValue(reto('ESPERANDO'));
    api.terminarReto.mockResolvedValue(reto('CANCELADO'));
    const e = await pantalla(await retos.crear(config));
    expect(retos.abiertos()).toEqual(['ABC234']);
    pulsar(e, 'Cancelar el reto');
    await asentar();
    expect(api.terminarReto).toHaveBeenCalledWith('ABC234');
    expect(retos.abiertos()).toEqual([]);
  });

  it('un duelo a medias contra Alicia se cancela y se borra del móvil', async () => {
    api.rival.mockRejectedValue(new ErrorApi(0, 'Sin conexión'));
    const e = await pantalla(await retos.crearContraAlicia(config));
    expect(retos.alicia()).not.toBeNull();
    pulsar(e, 'Cancelar el duelo');
    await asentar();
    expect(retos.abiertos()).toEqual([]);
    expect(localStorage.getItem('ag.alicia.duelos')).toBe('{}');
  });

  it('dos partidas seguidas: se suben las dos y ninguna queda abierta', async () => {
    api.rival.mockRejectedValue(new ErrorApi(0, 'Sin conexión'));
    api.sincronizar.mockRejectedValue(new ErrorApi(0, 'Sin conexión'));
    for (let n = 1; n <= 2; n++) {
      const codigo = await retos.crearContraAlicia(config);
      await retos.abrir(codigo);
      for (let i = 0; i < 100 && retos.meToca(); i++) {
        const flecha = { valor: 'X' as const, distancia: null };
        await retos.enviarTanda(retos.partida()?.estado.fase === 'DESEMPATE' ? [flecha] : [flecha, flecha, flecha]);
        // La tanda de Alicia llega al volver a preguntar
        await retos.abrir(codigo);
      }
      expect(retos.partida()?.estado.fase).toBe('TERMINADA');
      expect(retos.abiertos()).toEqual([]);
      expect(JSON.parse(localStorage.getItem('ag.pendientes') ?? '[]')).toHaveLength(n);
    }
  });

  it('sin conexión el reto no se da por cancelado', async () => {
    api.verReto.mockResolvedValue(reto('ESPERANDO'));
    api.terminarReto.mockRejectedValue(new ErrorApi(0, 'Sin conexión'));
    await retos.abrir('ABC234');
    expect(await retos.cancelar()).toBe(false);
    expect(retos.abiertos()).toEqual(['ABC234']);
    expect(retos.error()).toBe('Sin conexión');
  });

  it('a los demás jugadores les sale como cancelado cuando su creador lo elimina', async () => {
    api.verReto.mockResolvedValueOnce(reto('ESPERANDO')).mockRejectedValue(noEncontrado());
    await retos.abrir('ABC234');
    await retos.abrir('ABC234');
    expect(retos.reto()?.estado).toBe('CANCELADO');
    expect(retos.abiertos()).toEqual([]);
  });

  it('una respuesta que llega después de cancelar no lo revive', async () => {
    api.verReto.mockResolvedValueOnce(reto('ESPERANDO'));
    api.terminarReto.mockResolvedValue(reto('CANCELADO'));
    await retos.abrir('ABC234');
    let responder = (_: Reto) => {};
    api.verReto.mockReturnValueOnce(new Promise<Reto>((r) => (responder = r)));
    const tardia = retos.abrir('ABC234');
    expect(await retos.cancelar()).toBe(true);
    responder(reto('ESPERANDO'));
    await tardia;
    expect(retos.reto()?.estado).toBe('CANCELADO');
    expect(retos.abiertos()).toEqual([]);
  });

  it('abrir otro reto no pierde el anterior: el inicio ofrece los dos', async () => {
    api.verReto.mockImplementation(async (codigo: string) => reto('ESPERANDO', codigo));
    await retos.abrir('ABC234');
    await retos.abrir('XYZ567');
    retos.cerrar();
    const f = TestBed.createComponent(Inicio);
    f.autoDetectChanges();
    await asentar();
    const e = f.nativeElement as HTMLElement;
    expect(e.textContent).toContain('Tienes 2 retos abiertos.');
    expect([...e.querySelectorAll('.abierto')].map((x) => x.textContent)).toEqual(['Volver al reto XYZ567', 'Volver al reto ABC234']);
  });

  for (const [caso, respuesta, queda] of [
    ['borrado', () => Promise.reject(noEncontrado()), false],
    ['caducado', () => Promise.resolve(reto('CADUCADO')), false],
    ['cancelado', () => Promise.resolve(reto('CANCELADO')), false],
    ['en juego', () => Promise.resolve(reto('EN_JUEGO')), true],
    ['sin conexión', () => Promise.reject(new ErrorApi(0, 'Sin conexión')), true],
  ] as const) {
    it(`el inicio ${queda ? 'ofrece' : 'olvida'} un reto ${caso}`, async () => {
      localStorage.setItem('ag.reto', 'ABC234');
      api.verReto.mockImplementation(respuesta);
      const f = TestBed.createComponent(Inicio);
      f.autoDetectChanges();
      await asentar();
      expect((f.nativeElement as HTMLElement).textContent?.includes('Tienes un reto abierto')).toBe(queda);
      expect(retos.abiertos()).toEqual(queda ? ['ABC234'] : []);
    });
  }
});

describe('tandas enviadas casi a la vez desde dos móviles', () => {
  const flecha = { valor: 'X' as const, distancia: null };
  const tanda = (id: number, orden: number, ronda: number): MensajeReto => ({
    id,
    orden,
    ronda,
    tipo: 'TANDA',
    datos: { flechas: [flecha, flecha, flecha] },
    creado: '2026-12-22T10:00:00Z',
  });
  /** Lo que ya se puede leer del reto en ArcheryTrack. */
  let servidor: MensajeReto[];
  let retos: RetoEnCurso;

  beforeEach(async () => {
    localStorage.clear();
    Object.values(api).forEach((f) => f.mockReset());
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Cuenta, useValue: { api, usuario: () => ({ id: 1, nombre: 'Ana', email: 'ana@example.com' }) } }],
    });
    servidor = [];
    api.verReto.mockImplementation(async (_: string, desde = 0) => ({
      ...reto('EN_JUEGO'),
      jugadores: [
        { orden: 1, nombre: 'Ana', usuarioId: 1, yo: true },
        { orden: 2, nombre: 'Luis', usuarioId: 2, yo: false },
      ],
      mensajes: servidor.filter((m) => m.id > desde),
    }));
    retos = TestBed.inject(RetoEnCurso);
    await retos.abrir('ABC234');
  });
  afterEach(() => retos.cerrar());

  /** Ana manda su tanda, que ArcheryTrack guarda con ese id. */
  async function enviar(id: number): Promise<void> {
    api.enviarMensaje.mockImplementationOnce(async (_: string, ronda: number) => {
      const m = tanda(id, 1, ronda);
      servidor.push(m);
      return m;
    });
    await retos.enviarTanda([flecha, flecha, flecha]);
  }

  it('lee la tanda del rival que llegó justo antes que la propia, ronda tras ronda', async () => {
    for (let ronda = 1; ronda <= 3; ronda++) {
      servidor.push(tanda(ronda * 10, 2, ronda));
      await enviar(ronda * 10 + 1);
      expect(retos.partida()?.faltanTandas).toEqual([1]);
      await retos.abrir('ABC234');
      expect(retos.partida()?.paso).toBe(ronda + 1);
    }
    // De las rondas ya resueltas solo se vuelve a pedir la última
    await retos.abrir('ABC234');
    expect(api.verReto).toHaveBeenLastCalledWith('ABC234', 21);
  });

  it('lee la tanda del rival con id anterior aunque se pueda leer después que la propia', async () => {
    await enviar(11);
    await retos.abrir('ABC234');
    expect(retos.partida()?.faltanTandas).toEqual([1]);
    servidor.unshift(tanda(10, 2, 1));
    await retos.abrir('ABC234');
    expect(retos.partida()?.paso).toBe(2);
  });

  const nunca = () => new Promise<never>(() => {});

  it('al desbloquear el móvil sigue la partida aunque la última consulta se perdiera', async () => {
    await enviar(11);
    api.verReto.mockImplementationOnce(nunca);
    void retos.abrir('ABC234');
    servidor.push(tanda(12, 2, 1));
    document.dispatchEvent(new Event('visibilitychange'));
    await asentar();
    expect(retos.partida()?.paso).toBe(2);
  });

  it('al reabrir la app se recupera una partida que se quedó esperando', async () => {
    servidor.push(tanda(10, 2, 1), tanda(11, 1, 1));
    const reabierta = TestBed.runInInjectionContext(() => new RetoEnCurso());
    await reabierta.abrir('ABC234');
    expect(reabierta.partida()?.paso).toBe(2);
    expect(reabierta.meToca()).toBe(true);
    reabierta.cerrar();
  });

  it('una consulta sin conexión no deja de preguntar', async () => {
    vi.useFakeTimers();
    try {
      await enviar(11);
      api.verReto.mockRejectedValueOnce(new ErrorApi(0, 'Sin conexión'));
      await retos.abrir('ABC234');
      expect(retos.error()).toBe('Sin conexión');
      servidor.push(tanda(12, 2, 1));
      await vi.advanceTimersByTimeAsync(CADA_MS);
      expect(retos.partida()?.paso).toBe(2);
      expect(retos.error()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  const abandono = (id: number, orden: number, ronda: number): MensajeReto => ({ ...tanda(id, orden, ronda), tipo: 'ABANDONO', datos: { paso: ronda } });

  async function pantallaEsperando(): Promise<HTMLElement> {
    await enviar(11);
    const f = TestBed.createComponent(RetoPantalla);
    f.componentRef.setInput('codigo', 'ABC234');
    f.autoDetectChanges();
    await asentar();
    return f.nativeElement as HTMLElement;
  }
  const pulsar = async (e: HTMLElement, texto: string) => {
    [...e.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto)!.click();
    await asentar();
  };

  it('esperando la tanda del rival se puede abandonar, confirmándolo', async () => {
    const e = await pantallaEsperando();
    expect(e.textContent).toContain('Esperando la tanda de Luis');
    expect(e.textContent).toContain('Reto ABC234');
    expect(e.textContent).toContain('Salir y volver luego');
    await pulsar(e, 'Abandonar la partida');
    expect(api.terminarReto).not.toHaveBeenCalled();
    api.enviarMensaje.mockResolvedValueOnce(abandono(12, 1, 1));
    api.terminarReto.mockResolvedValueOnce(reto('TERMINADO'));
    await pulsar(e, 'Sí, abandonar');
    expect(api.enviarMensaje).toHaveBeenLastCalledWith('ABC234', 1, 'ABANDONO', { paso: 1 }, { aviso: 'ABANDONO', avisar: [2] });
    expect(api.terminarReto).toHaveBeenCalledWith('ABC234');
    expect(retos.abiertos()).toEqual([]);
  });

  it('sin conexión no se abandona, pero se sigue pudiendo salir', async () => {
    const e = await pantallaEsperando();
    await pulsar(e, 'Abandonar la partida');
    api.enviarMensaje.mockRejectedValueOnce(new ErrorApi(0, 'Sin conexión'));
    await pulsar(e, 'Sí, abandonar');
    expect(e.textContent).toContain('Sin conexión');
    expect(e.textContent).toContain('Salir y volver luego');
    expect(retos.abiertos()).toEqual(['ABC234']);
  });

  it('con una cuenta que no juega la partida lo dice, en vez de esperar tandas', async () => {
    const f = TestBed.createComponent(RetoPantalla);
    f.componentRef.setInput('codigo', 'ABC234');
    api.verReto.mockResolvedValue({
      ...reto('EN_JUEGO'),
      jugadores: ['Eva', 'Luis'].map((nombre, i) => ({ orden: i + 1, nombre, usuarioId: i + 5, yo: false })),
      miOrden: null,
    });
    f.autoDetectChanges();
    await asentar();
    const e = f.nativeElement as HTMLElement;
    expect(e.textContent).toContain('Esta partida la juegan Eva y Luis. Has entrado como Ana (ana@example.com), que no está en ella');
    expect(e.textContent).not.toContain('Esperando');
  });

  it('al rival le sale que se ha abandonado y no se sube nada', async () => {
    const e = await pantallaEsperando();
    servidor.push(abandono(12, 2, 1));
    await retos.abrir('ABC234');
    await asentar();
    expect(e.textContent).toContain('Luis ha abandonado la partida');
    expect(retos.abiertos()).toEqual([]);
    expect(localStorage.getItem('ag.pendientes') ?? '[]').toBe('[]');
  });

  it('se entera del abandono aunque ya haya pasado de ronda', async () => {
    servidor.push(tanda(10, 2, 1));
    await retos.abrir('ABC234');
    servidor.push(abandono(11, 2, 1));
    await enviar(12);
    expect(retos.partida()?.paso).toBe(2);
    await retos.abrir('ABC234');
    expect(retos.abandonada()).toEqual({ nombre: 'Luis' });
  });
});
