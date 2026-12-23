# Publicar Archery Games en Google Play y App Store

Guía paso a paso (cuentas, secretos, fichas y revisión):
https://claude.ai/artifact/3k5WtXkJfVTrsw9DgudAAN

## Resumen técnico

| Qué | Dónde |
| --- | --- |
| Paquete Android y bundle ID iOS | `com.archerytrack.games` (no se puede cambiar una vez publicada la app) |
| Proyecto Android | `android/` (Capacitor 8) |
| Proyecto iOS | `ios/App` (Capacitor 8 con Swift Package Manager) |
| Icono y pantalla de arranque | `node scripts/tienda/arte.mjs` (dibujos SVG en `scripts/tienda/dibujos.mjs`) |
| APK y AAB | Actions → **APK Android** → Run workflow; ficheros en Releases → `android-ultima` |
| TestFlight y App Store | Actions → **App iOS** → Run workflow (destinos compilar, testflight, app-store) |
| Novedades de cada versión | `docs/google-play/novedades-vNNN.txt` (NNN = versionCode), un bloque por idioma |

Secretos del repo (Settings → Secrets and variables → Actions):

- Android: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
  (también valen con el prefijo `AG_`). Sin ellos el AAB sale sin firmar.
- iOS: `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_KEY_BASE64`, los mismos
  valores que en ArcheryTrack.

Diferencias con Zombie Horde:

- **Cámara.** El QR del reto se lee dentro de la web de la app (`getUserMedia` y `jsqr`), sin plugin nativo:
  Android declara `CAMERA` y iOS `NSCameraUsageDescription`.
- **Sin modo invitado.** Los retos van por ArcheryTrack, así que hace falta cuenta.
- **Google por el navegador** vuelve a la app con el prefijo de `state` `ag.` (ya en ArcheryTrack).
- **«Continuar con Google»** solo en Android, como en Zombie Horde, y **«Continuar con Apple»** solo en iPhone. El
  de Apple necesita:
  - En [Identifiers](https://developer.apple.com/account/resources/identifiers/list) → `com.archerytrack.games`,
    **Sign In with Apple** activado, agrupado con `com.archerytrack.app` («Group with an existing primary App ID»).
    Sin activarlo, la subida a TestFlight falla.
  - En ArcheryTrack, `com.archerytrack.games` entre los destinatarios que admite su servidor
    (`archerytrack.apple.client-ids` en `application.yml`).
- **Avisos push de los retos** («Te toca en Poker», «Luis ha dejado la partida») con la app cerrada. Los manda
  ArcheryTrack con las mismas credenciales que sus propios avisos; la app se registra como `ARCHERY_GAMES` y solo
  recibe los de sus retos. El permiso se pide la primera vez que se crea un reto o se une a uno. Necesita:
  - **Android:** en [Firebase](https://console.firebase.google.com), proyecto `archerytrack-cc346` →
    *Añadir app* → Android, paquete `com.archerytrack.games`. Descargar **google-services.json** y subirlo a
    `android/app/` (no es secreto) o guardarlo como secreto `GOOGLE_SERVICES_JSON` del repo. Sin él la app compila
    y funciona igual, sin avisos (`PushNativoPlugin` lo comprueba antes de pedir el token).
  - **iPhone:** [Identifiers](https://developer.apple.com/account/resources/identifiers/list) →
    `com.archerytrack.games` → **Push Notifications** activado (la firma automática del workflow suele activarlo
    sola). La clave de APNs es la de ArcheryTrack, que vale para todo el equipo.
- El aviso de versión nueva en iPhone usa el Apple ID de la app, `6850654651` (`appStoreId` en
  `src/environments/environment*.ts`): compara con la versión publicada y abre su ficha del App Store.

## Material de las fichas

- Google Play: [`docs/google-play/README.md`](google-play/README.md) (textos en 7 idiomas, icono 512, gráfico destacado, capturas y respuestas de los formularios).
- App Store: [`docs/app-store/README.md`](app-store/README.md) (textos, capturas de 6,9", privacidad y notas para la revisión).
