import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, output, signal, viewChild } from '@angular/core';
import jsQR from 'jsqr';
import { TPipe } from '../../i18n/t.pipe';
import type { Clave } from '../../i18n/traductor';

/** Hay cámara que la web pueda usar (navegador, Android e iPhone con el permiso de la app). */
export function hayCamara(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

/**
 * Lee un QR con la cámara trasera dentro de la propia app (getUserMedia + jsQR): funciona igual en el
 * navegador, en Android y en iPhone, sin plugins nativos.
 */
@Component({
  selector: 'app-lector-qr',
  imports: [TPipe],
  template: `
    <div class="lector">
      <video #video playsinline muted></video>
      <div class="marco" aria-hidden="true"></div>
      <p class="texto">{{ error() ?? 'unirse.apunta' | t }}</p>
      <button type="button" class="grande" (click)="cerrar.emit()">{{ 'comun.cancelar' | t }}</button>
    </div>
  `,
  styles: `
    .lector {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: #000;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      padding: calc(16px + var(--zona-segura-arriba)) 16px calc(16px + var(--zona-segura-abajo));
    }
    video {
      width: 100%;
      max-width: 480px;
      max-height: 60vh;
      object-fit: cover;
      border-radius: 12px;
    }
    .marco {
      position: absolute;
      width: min(60vw, 260px);
      aspect-ratio: 1;
      border: 3px solid var(--acento);
      border-radius: 16px;
      pointer-events: none;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -70%);
    }
    .texto {
      color: #fff;
      text-align: center;
      margin: 0;
    }
    button {
      max-width: 480px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LectorQr {
  readonly leido = output<string>();
  readonly cerrar = output<void>();
  protected readonly error = signal<Clave | null>(null);
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private flujo: MediaStream | null = null;
  private activo = true;

  constructor() {
    afterNextRender(() => void this.empezar());
    inject(DestroyRef).onDestroy(() => this.parar());
  }

  private async empezar(): Promise<void> {
    try {
      this.flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch {
      this.error.set('unirse.sinCamara');
      return;
    }
    if (!this.activo) return this.parar();
    const v = this.video().nativeElement;
    v.srcObject = this.flujo;
    await v.play().catch(() => undefined);
    const lienzo = document.createElement('canvas');
    const ctx = lienzo.getContext('2d', { willReadFrequently: true });
    const mirar = () => {
      if (!this.activo || !ctx) return;
      if (v.readyState >= v.HAVE_ENOUGH_DATA && v.videoWidth) {
        // Basta con una imagen pequeña para un QR de 6 letras
        const escala = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
        lienzo.width = Math.round(v.videoWidth * escala);
        lienzo.height = Math.round(v.videoHeight * escala);
        ctx.drawImage(v, 0, 0, lienzo.width, lienzo.height);
        const img = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
        const qr = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        if (qr?.data) {
          this.parar();
          this.leido.emit(qr.data);
          return;
        }
      }
      requestAnimationFrame(mirar);
    };
    requestAnimationFrame(mirar);
  }

  private parar(): void {
    this.activo = false;
    this.flujo?.getTracks().forEach((t) => t.stop());
    this.flujo = null;
  }
}
