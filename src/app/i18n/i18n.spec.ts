import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { TPipe } from './t.pipe';
import { es } from './es';
import { CARGADORES, I18n } from './i18n.service';
import { IDIOMAS, type Idioma, idiomaDelDispositivo } from './idiomas';
import { type Diccionario, ESPANOL, crearTraductor } from './traductor';

const cargar = async (i: Idioma): Promise<Diccionario> => (i === 'es' ? es : CARGADORES[i]());

/** Todos los textos con su clave (`reglas.CRICKET.ronda.0`). */
function aplanar(nodo: unknown, clave = ''): [string, string][] {
  if (typeof nodo === 'string') return [[clave, nodo]];
  return Object.entries(nodo as object).flatMap(([k, v]) => aplanar(v, clave ? `${clave}.${k}` : k));
}
/** Los parámetros que usa un texto, sin repetir (`{n}` y `{n, plural, …}`). */
const parametros = (texto: string) => [...new Set([...texto.matchAll(/\{(\w+)(?=\}|,\s*plural)/g)].map((m) => m[1]))].sort();

describe('diccionarios', () => {
  for (const { codigo } of IDIOMAS) {
    it(`${codigo}: tiene los mismos textos que el español, con los mismos parámetros`, async () => {
      const textos = aplanar(await cargar(codigo));
      const referencia = aplanar(es);
      expect(textos.map(([k]) => k).sort()).toEqual(referencia.map(([k]) => k).sort());
      const suyos = new Map(textos);
      for (const [clave, texto] of referencia) {
        expect(suyos.get(clave)?.trim(), clave).toBeTruthy();
        expect(parametros(suyos.get(clave) ?? ''), clave).toEqual(parametros(texto));
      }
    });

    it(`${codigo}: resuelve los plurales`, async () => {
      const i18n = crearTraductor(await cargar(codigo), codigo);
      for (const n of [0, 1, 2, 5]) {
        for (const clave of ['reto.rondas', 'reto.faltan', 'marcador.vidas', 'marcador.puntos'] as const) {
          expect(i18n.t(clave, { n })).toContain(String(n));
          expect(i18n.t(clave, { n })).not.toMatch(/[{}#]|plural/);
        }
      }
    });
  }
});

describe('traductor', () => {
  it('sustituye parámetros, elige el plural y une listas', () => {
    expect(ESPANOL.t('inicio.volverAlReto', { codigo: 'ABC234' })).toBe('Volver al reto ABC234');
    expect(ESPANOL.t('reto.faltan', { n: 1 })).toBe('Falta 1 para poder empezar.');
    expect(ESPANOL.t('reto.faltan', { n: 2 })).toBe('Faltan 2 para poder empezar.');
    expect(ESPANOL.lista(['Ana', 'Luis'], 'y')).toBe('Ana y Luis');
    expect(ESPANOL.lista([2, 3, 4], 'o')).toBe('2, 3 o 4');
  });

  it('un nombre con llaves o «$&» sale tal cual', () => {
    expect(ESPANOL.t('reto.gana', { nombre: '$& {nombre}' })).toBe('Gana $& {nombre}');
  });

  it('elige el primer idioma del dispositivo que tiene la app; si no hay ninguno, inglés', () => {
    expect(idiomaDelDispositivo(['fr-CA', 'en'])).toBe('fr');
    expect(idiomaDelDispositivo(['ja-JP', 'ko-KR'])).toBe('ko');
    expect(idiomaDelDispositivo(['ja'])).toBe('en');
    expect(idiomaDelDispositivo([])).toBe('en');
  });
});

describe('I18n', () => {
  beforeEach(() => localStorage.clear());

  it('cambia de idioma y lo recuerda la próxima vez', async () => {
    const i18n = TestBed.inject(I18n);
    expect(i18n.t('comun.volver')).toBe('Volver');
    await i18n.cambiar('de');
    expect(i18n.idioma).toBe('de');
    expect(i18n.t('comun.volver')).toBe('Zurück');
    TestBed.tick();
    expect(document.documentElement.lang).toBe('de');

    TestBed.resetTestingModule();
    const otra = TestBed.inject(I18n);
    await otra.iniciar();
    expect(otra.idioma).toBe('de');
  });

  it('si se cambia dos veces seguidas, se queda con el último', async () => {
    const i18n = TestBed.inject(I18n);
    await Promise.all([i18n.cambiar('fr'), i18n.cambiar('es')]);
    expect(i18n.idioma).toBe('es');
  });

  it('el pipe traduce con el idioma actual', async () => {
    const pipe = TestBed.runInInjectionContext(() => new TPipe());
    expect(pipe.transform('reto.empezar')).toBe('Empezar');
    await TestBed.inject(I18n).cambiar('en');
    expect(pipe.transform('reto.empezar')).toBe('Start');
  });
});
