/**
 * Web. En desarrollo las peticiones a `/api/…` van por `proxy.conf.json` al backend de ArcheryTrack.
 * Desplegada aparte, `apiUrl` es la URL del backend y su dominio tiene que estar en los orígenes
 * CORS de ArcheryTrack (`CORS_ORIGENES`).
 */
export const environment = {
  apiUrl: '',
  /** Web de ArcheryTrack, para enlazar a la tirada guardada. */
  webArcheryTrack: 'https://www.archerytrack.com',
  /**
   * ID de Apple de la app en el App Store (número de App Store Connect → Información de la app).
   * Vacío: en iOS no se avisa de versiones nuevas.
   */
  appStoreId: '6850654651',
};
