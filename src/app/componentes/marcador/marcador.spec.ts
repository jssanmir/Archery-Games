import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { cazador, cricket, poker } from '../../../motores';
import { t } from '../../../motores/prueba';
import { Marcador } from './marcador';

function pintar(estado: unknown) {
  const f = TestBed.createComponent(Marcador);
  f.componentRef.setInput('estado', estado);
  f.componentRef.setInput('nombres', ['Ana', 'Luis', 'Eva']);
  f.componentRef.setInput('yo', 0);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('Marcador', () => {
  it('Cricket: anillos con marcas y puntos', () => {
    let e = cricket.crear({ diana: 'COMPLETA_122' });
    e = cricket.resolver(e, [t('10', '10', '10'), t('9', 'M', 'M')]).estado;
    e = cricket.resolver(e, [t('10', '10', 'M'), t('M', 'M', 'M')]).estado;
    const el = pintar(e);
    expect(el.querySelectorAll('tbody tr')).toHaveLength(6);
    expect(el.querySelector('.marca.abierto')?.textContent).toBe('Ⓧ');
    expect(el.querySelector('tfoot .puntos')?.textContent?.trim()).toBe('20');
  });

  it('Poker: una barra de vida por jugador', () => {
    const el = pintar(poker.crear({ jugadores: 3 }));
    expect(el.querySelectorAll('.barra')).toHaveLength(3);
  });

  it('Cazador: enseña el objetivo y las vidas a 3', () => {
    const e = cazador.crear({ jugadores: 3, semilla: 4 });
    const el = pintar(e);
    expect(el.querySelector('.objetivo strong')?.textContent).toBe(String(e.objetivo));
    expect(el.querySelectorAll('.corazones')).toHaveLength(3);
  });
});
