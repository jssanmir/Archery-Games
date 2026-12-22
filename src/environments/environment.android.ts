/**
 * App Android e iOS (Capacitor). La WebView sirve la app desde https://localhost, que ya está en los
 * orígenes CORS de ArcheryTrack, así que llama directamente a su backend.
 */
export const environment = {
  apiUrl: 'https://archerytrack-production.up.railway.app',
  webArcheryTrack: 'https://www.archerytrack.com',
  /**
   * ID de Apple de la app en el App Store (número de App Store Connect → Información de la app).
   * Vacío: en iOS no se avisa de versiones nuevas.
   */
  appStoreId: '6850654651',
};
