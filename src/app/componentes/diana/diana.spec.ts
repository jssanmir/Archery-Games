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

  describe('con la diana ampliada', () => {
    afterEach(() => vi.restoreAllMocks());

    // La diana ocupa 220 × 220 px (10 px por zona sin ampliar); la franja de paneo es de 33 px
    const raton = (tipo: string, clientX: number, clientY: number, timeStamp: number) =>
      ({ pointerType: 'mouse', type: tipo, pointerId: 1, clientX, clientY, timeStamp, target: document.createElement('div') }) as unknown as PointerEvent;
    const vista = () => viewBox()!.split(' ').map(Number) as [number, number, number, number];

    function preparar(x = 110, y = 110) {
      crear(4);
      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
      vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 220, 220));
      vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
      llamar('empezar', raton('pointerdown', x, y, 0));
      fixture.detectChanges();
    }

    /** Arrastra el dedo en línea recta, con un movimiento cada 10 ms. */
    function arrastrar(desde: [number, number], hasta: [number, number], pasos: number) {
      for (let i = 1; i <= pasos; i++) {
        const t = i / pasos;
        llamar('mover', raton('pointermove', desde[0] + (hasta[0] - desde[0]) * t, desde[1] + (hasta[1] - desde[1]) * t, i * 10));
      }
      fixture.detectChanges();
    }

    it('despacio, la vista está quieta y se afina con toda la ampliación', () => {
      preparar();
      arrastrar([110, 110], [118, 110], 40);
      expect(viewBox()).toBe('-2.75 -2.75 5.5 5.5');
      expect(diana.provisional()!.x).toBeCloseTo(0.2, 1);
    });

    it('deprisa, la vista recorre la diana con el dedo sin llegar al borde', () => {
      preparar();
      arrastrar([110, 110], [170, 60], 10);
      const [x, y] = vista();
      expect(x).toBeGreaterThan(0);
      expect(y).toBeLessThan(-5);
      // El punto llega casi a donde estaría el dedo en la diana sin ampliar (6, 5)
      expect(diana.provisional()!.x).toBeGreaterThan(5);
      expect(diana.provisional()!.y).toBeGreaterThan(4);
    });

    it('el punto marcado queda siempre bajo el dedo', () => {
      preparar();
      arrastrar([110, 110], [160, 80], 7);
      const [x, y, ancho, alto] = vista();
      expect(diana.provisional()!.x).toBeCloseTo(x + (160 / 220) * ancho, 1);
      expect(-diana.provisional()!.y).toBeCloseTo(y + (80 / 220) * alto, 1);
    });

    it('con el dedo quieto junto al borde sigue avanzando', () => {
      preparar();
      arrastrar([110, 110], [215, 110], 1000);
      const [antes] = vista();
      const punto = diana.provisional()!.x;
      (diana as unknown as { panear(): void }).panear();
      fixture.detectChanges();
      expect(vista()[0]).toBeGreaterThan(antes);
      expect(diana.provisional()!.x).toBeGreaterThan(punto);
    });

    it('no se sale de la diana completa', () => {
      preparar();
      arrastrar([110, 110], [400, -200], 10);
      expect(viewBox()).toBe('5.5 -11 5.5 5.5');
    });

    it('sin haber movido casi el dedo, no se desplaza aunque esté junto al borde', () => {
      preparar(200, 110);
      const antes = viewBox();
      arrastrar([200, 110], [201, 110], 10);
      expect(viewBox()).toBe(antes);
    });
  });
});
