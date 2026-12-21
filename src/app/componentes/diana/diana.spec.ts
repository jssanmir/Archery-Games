import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { Posicion } from './geometria';
import { Diana } from './diana';

describe('Diana', () => {
  let fixture: ComponentFixture<Diana>;
  let diana: Diana;

  function crear(ampliacion: number) {
    TestBed.configureTestingModule({ imports: [Diana] });
    fixture = TestBed.createComponent(Diana);
    diana = fixture.componentInstance;
    fixture.componentRef.setInput('interactiva', true);
    fixture.componentRef.setInput('ampliacion', ampliacion);
    fixture.detectChanges();
  }

  const viewBox = () => (fixture.nativeElement as HTMLElement).querySelector('svg')!.getAttribute('viewBox');
  const tocar = (tipo: string, clientX = 0, clientY = 0) =>
    ({ pointerType: 'touch', type: tipo, pointerId: 1, clientX, clientY, target: document.createElement('div') }) as unknown as PointerEvent;
  const llamar = (metodo: 'empezar' | 'mover' | 'soltar', e?: PointerEvent) =>
    (diana as unknown as Record<string, (e?: PointerEvent) => void>)[metodo]!(e);

  it('con lupa, al tocar amplía alrededor del punto y al soltar anota y vuelve a la diana entera', () => {
    crear(2);
    vi.spyOn(diana, 'aZonas').mockReturnValue({ x: 4, y: 0 });
    const marcadas: { posicion: Posicion; valor: string }[] = [];
    diana.marcar.subscribe((d) => marcadas.push(d));
    expect(viewBox()).toBe('-11 -11 22 22');

    llamar('empezar', tocar('pointerdown'));
    fixture.detectChanges();
    expect(viewBox()).toBe('-3.5 -5.5 11 11');

    llamar('soltar');
    fixture.detectChanges();
    expect(viewBox()).toBe('-11 -11 22 22');
    expect(marcadas.map((m) => m.posicion)).toEqual([{ x: 4, y: 0 }]);
  });

  describe('con la diana ampliada, cerca del borde', () => {
    // La diana ocupa 100 × 100 px en pantalla; la franja de paneo es de 15 px
    function preparar() {
      crear(4);
      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
      vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));
      vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
      vi.spyOn(diana, 'aZonas').mockReturnValue({ x: 0, y: 0 });
      llamar('empezar', tocar('pointerdown', 50, 50));
      fixture.detectChanges();
      expect(viewBox()).toBe('-2.75 -2.75 5.5 5.5');
    }

    it('al llevar el dedo al borde derecho la vista y el punto avanzan hacia la derecha', () => {
      preparar();
      llamar('mover', tocar('pointermove', 98, 50));
      fixture.detectChanges();
      const [x, y] = viewBox()!.split(' ').map(Number);
      expect(x).toBeGreaterThan(-2.75);
      expect(y).toBe(-2.75);
      expect(diana.provisional()!.x).toBeGreaterThan(0);
      expect(diana.provisional()!.y).toBe(0);
      expect(window.requestAnimationFrame).toHaveBeenCalled();
    });

    it('arriba, el punto sube (la Y de las zonas va hacia arriba)', () => {
      preparar();
      llamar('mover', tocar('pointermove', 50, 2));
      expect(diana.provisional()!.y).toBeGreaterThan(0);
    });

    it('no se sale de la diana completa', () => {
      preparar();
      diana.vista.set({ x: 5.5, y: -2.75, ancho: 5.5, alto: 5.5 });
      llamar('mover', tocar('pointermove', 99, 50));
      fixture.detectChanges();
      expect(viewBox()).toBe('5.5 -2.75 5.5 5.5');
    });

    it('en el centro, o sin haber movido el dedo, no se desplaza', () => {
      preparar();
      llamar('mover', tocar('pointermove', 70, 50));
      fixture.detectChanges();
      expect(viewBox()).toBe('-2.75 -2.75 5.5 5.5');

      llamar('soltar');
      llamar('empezar', tocar('pointerdown', 97, 50));
      llamar('mover', tocar('pointermove', 98, 50));
      fixture.detectChanges();
      expect(viewBox()).toBe('-2.75 -2.75 5.5 5.5');
    });
  });
});
