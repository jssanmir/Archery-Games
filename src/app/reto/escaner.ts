/**
 * Lector del QR del reto con la cámara (solo en la app: Android con el escáner de Google, iOS con ML
 * Kit). En el navegador no hay: se escribe el código.
 */
import { Capacitor } from '@capacitor/core';

export function hayEscaner(): boolean {
  return Capacitor.isNativePlatform();
}

/** Lee un QR y devuelve su texto, o null si se cancela. */
export async function escanearQr(): Promise<string | null> {
  const { BarcodeScanner, BarcodeFormat } = await import('@capacitor-mlkit/barcode-scanning');
  if (Capacitor.getPlatform() === 'android') {
    const { available } = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
    if (!available) await BarcodeScanner.installGoogleBarcodeScannerModule();
  } else {
    const { camera } = await BarcodeScanner.requestPermissions();
    if (camera !== 'granted' && camera !== 'limited') throw new Error('Sin permiso para usar la cámara');
  }
  const { barcodes } = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] });
  return barcodes[0]?.rawValue ?? null;
}
