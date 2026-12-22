import { describe, expect, it } from 'vitest';
import type { Almacen } from '../archerytrack/cola';
import { Azar } from '../../motores/azar';
import { type Juego, anillo, batalla, bot } from '../../motores';
import { type ConfigReto, RESPUESTA, TANDA, leerSecreto, reconstruir, respuestaPendiente } from '../reto/partida-reto';
import { ESPANOL } from '../i18n/traductor';
import { ALICIA, DIFICULTAD, MEDIA_SIN_HISTORIAL, REVANCHA, fraseAlicia, mediaDeValores, momentoAlicia, nivelAlicia, tandaAlicia } from './alicia';
import { RetosLocales } from './retos-locales';

function memoria(): Almacen {
  let v: string | null = null;
  return { leer: () => v, escribir: (x) => void (v = x) };
}

const perfil = (valores: Record<string, number>) => ({ tiradas: 3, flechas: 90, mediaFlecha: null, mismaDistancia: true, valores });

describe('nivel de Alicia', () => {
  it('saca la media por flecha del reparto de valores (X = 10, M = 0)', () => {
    expect(mediaDeValores({ X: 1, '10': 1, '9': 1, M: 1 })).toBe(7.25);
    expect(mediaDeValores({})).toBeNull();
  });

  it('tira con la media del arquero +1 %, o +6 % en la revancha', () => {
    expect(nivelAlicia(perfil({ '9': 10 }), false)).toEqual({ media: 9, fuente: 'historial', dificultad: DIFICULTAD, revancha: false });
    expect(nivelAlicia(perfil({ '9': 10 }), true).dificultad).toBe(REVANCHA);
  });

  it('sin historial tira como un arquero medio', () => {
    expect(nivelAlicia(null, false)).toMatchObject({ media: MEDIA_SIN_HISTORIAL, fuente: 'nuevo' });
    expect(nivelAlicia({ ...perfil({}), tiradas: 0 }, false).fuente).toBe('nuevo');
  });

  it('la sigma reproduce la media pedida en cada diana', () => {
    for (const diana of ['COMPLETA_40', 'TRIPLE_40', 'COMPLETA_122', 'REDUCIDA_80'] as const) {
      for (const media of [7, 8.5, 9.4]) {
        expect(bot.mediaConSigma(bot.sigmaParaMedia(media, diana), diana)).toBeCloseTo(media, 2);
      }
    }
  });

  it('en Poker (apunta al centro) hace de media lo del arquero +1 %', () => {
    const c: ConfigReto = { juego: 'POKER', diana: 'COMPLETA_40', distancia: 18, semilla: 0 };
    const nivel = nivelAlicia(perfil({ '9': 1, '8': 1 }), false);
    let puntos = 0;
    let flechas = 0;
    for (let semilla = 1; semilla <= 1500; semilla++) {
      const p = reconstruir({ ...c, semilla }, 2, []);
      for (const f of tandaAlicia(p, nivel, c.diana, semilla, 3)) {
        puntos += anillo(f.valor);
        flechas++;
      }
    }
    expect(puntos / flechas).toBeGreaterThan(8.5 * 1.01 - 0.12);
    expect(puntos / flechas).toBeLessThan(8.5 * 1.01 + 0.12);
  });

  it('la tanda del mismo paso sale siempre igual', () => {
    const c: ConfigReto = { juego: 'CAZADOR', diana: 'COMPLETA_122', distancia: 70, semilla: 42 };
    const p = reconstruir(c, 2, []);
    const nivel = nivelAlicia(null, false);
    expect(tandaAlicia(p, nivel, c.diana, c.semilla, 3)).toEqual(tandaAlicia(p, nivel, c.diana, c.semilla, 3));
  });
});

describe('duelo contra Alicia en el móvil', () => {
  /** Juega la partida entera: el arquero tira con el bot y contesta con su secreto, como hace la app. */
  function jugar(juego: Juego, semilla: number, locales = new RetosLocales(memoria(), memoria())) {
    const c: ConfigReto = { juego, diana: 'COMPLETA_40', distancia: 18, semilla, ...(juego === 'CRICKET' && { limiteRondas: 20 }) };
    const codigo = locales.crear(c, 'Ana', nivelAlicia(null, locales.ganoUltimo())).codigo;
    const azar = new Azar(semilla);
    for (let vuelta = 0; vuelta < 400; vuelta++) {
      const r = locales.ver(codigo);
      const p = reconstruir(c, 2, r.mensajes);
      if (p.estado.fase === 'TERMINADA') break;
      if (juego === 'BATALLA_NAVAL' && r.miSecreto == null && p.estado.juego === 'BATALLA_NAVAL') {
        locales.guardarSecreto(codigo, batalla.crearSecreto(p.estado, semilla + 7));
        continue;
      }
      const respuesta = respuestaPendiente(p, 0, leerSecreto(juego, r.miSecreto));
      if (respuesta !== undefined) {
        locales.enviarMensaje(codigo, p.paso, RESPUESTA, respuesta);
        continue;
      }
      expect(p.faltanTandas).toEqual(p.estado.fase === 'DESEMPATE' ? p.estado.empatados : [0, 1]);
      const n = p.estado.fase === 'DESEMPATE' ? 1 : 3;
      const mia = bot.tandaBot(p.estado, 0, {}, azar, 1.2, c.diana, n);
      locales.enviarMensaje(codigo, p.paso, TANDA, { flechas: mia });
    }
    const p = reconstruir(c, 2, locales.ver(codigo).mensajes);
    return { c, codigo, locales, p };
  }

  for (const juego of ['CRICKET', 'BATALLA_NAVAL', 'ESCALERA', 'POKER', 'CAZADOR'] as const) {
    it(`Alicia juega ${juego} hasta el final`, () => {
      const { p, locales, codigo } = jugar(juego, 11);
      expect(p.estado.fase).toBe('TERMINADA');
      expect(p.pasos.every((paso) => paso.tandas[ALICIA] !== null || paso.desempate)).toBe(true);
      expect(locales.terminar(codigo).estado).toBe('TERMINADO');
    });
  }

  it('apunta si el arquero ganó para que la siguiente sea la revancha', () => {
    const locales = new RetosLocales(memoria(), memoria());
    let semilla = 1;
    for (; semilla < 50; semilla++) {
      const { p, codigo } = jugar('POKER', semilla, locales);
      locales.terminar(codigo);
      if (p.estado.ganador === 0) break;
    }
    expect(locales.ganoUltimo()).toBe(true);
    const r = locales.crear({ juego: 'POKER', diana: 'COMPLETA_40', distancia: 18, semilla: 99 }, 'Ana', nivelAlicia(null, locales.ganoUltimo()));
    expect(locales.nivel(r.codigo)?.revancha).toBe(true);
  });

  it('un duelo a medias se cancela sin contar para la revancha', () => {
    const locales = new RetosLocales(memoria(), memoria());
    const r = locales.crear({ juego: 'POKER', diana: 'COMPLETA_40', distancia: 18, semilla: 3 }, 'Ana', nivelAlicia(null, false));
    expect(r.estado).toBe('EN_JUEGO');
    expect(r.jugadores.map((j) => j.nombre)).toEqual(['Ana', 'Alicia']);
    expect(locales.terminar(r.codigo).estado).toBe('CANCELADO');
    expect(locales.es(r.codigo)).toBe(false);
    expect(locales.ganoUltimo()).toBe(false);
    expect(locales.es('ZZZZZZ')).toBe(false);
  });

  it('un duelo a medias se borra a las 12 horas; uno terminado se conserva', () => {
    const c: ConfigReto = { juego: 'POKER', diana: 'COMPLETA_40', distancia: 18, semilla: 3 };
    let ahora = new Date('2026-12-22T10:00:00Z');
    const locales = new RetosLocales(memoria(), memoria(), () => ahora);
    const { codigo: terminado } = jugar('POKER', 4, locales);
    locales.terminar(terminado);
    const { codigo } = locales.crear(c, 'Ana', nivelAlicia(null, false));
    ahora = new Date('2026-12-22T21:00:00Z');
    expect(locales.es(codigo)).toBe(true);
    ahora = new Date('2026-12-22T22:00:01Z');
    expect(locales.es(codigo)).toBe(false);
    expect(locales.es(terminado)).toBe(true);
  });

  it('Alicia comenta cómo va la partida', () => {
    const { p, c } = jugar('CAZADOR', 5);
    const momento = momentoAlicia(p, { revancha: false });
    expect(momento).toBe(p.estado.ganador === ALICIA ? 'PIERDES' : 'GANAS');
    expect(ESPANOL.textos.alicia[momento]).toContain(fraseAlicia(ESPANOL.textos.alicia, p, { revancha: false }, c.semilla));
    const inicio = reconstruir(c, 2, []);
    expect(momentoAlicia(inicio, { revancha: false })).toBe('INICIO');
    expect(momentoAlicia(inicio, { revancha: true })).toBe('REVANCHA');
  });
});
