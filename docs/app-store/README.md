# App Store · material de la ficha

Los pasos de alta (identificador, App Store Connect, secretos, TestFlight) están en la guía
[Publicar Archery Games en Google Play y el App Store](https://claude.ai/artifact/3k5WtXkJfVTrsw9DgudAAN).

| Archivo | Dónde va en App Store Connect |
| --- | --- |
| `ficha-app-store.txt` | La versión → cada idioma: nombre, subtítulo, texto promocional, palabras clave y descripción (sale de `docs/google-play/ficha.txt` con `python3 scripts/tienda/ficha_app_store.py`; en iOS no se habla de Google) |
| `capturas-<idioma>/` | Capturas de **iPhone 6,9"** (1320 x 2868), 6 en cada uno de los 7 idiomas. Apple las reduce para los iPhone más pequeños |
| `cabecera/` | La versión → **Header and Search Results** (opcional, se ve en iOS 27 o posterior). `universal-5244x2950.png` vale para los dos sitios; si se prefiere una por sitio, `cabecera-3840x1646.png` en Header y `busqueda-3840x2560.png` en Search Results. Sin texto: la misma para todos los idiomas. Se rehacen con `node scripts/tienda/cabecera.mjs`. Las capturas de iPhone no se admiten ahí |
| Icono 1024 | Va dentro de la app (`ios/App/App/Assets.xcassets`), no se sube aparte |

> La app está en los mismos 7 idiomas que las fichas (`src/app/i18n`). Las capturas de cada ficha son de la app en ese idioma.

## App Information

- **Categoría:** principal **Sports**, secundaria **Games > Sports** (o Board/Casual).
- **Age Rating:** todo **None/No** salvo *Unrestricted Web Access* **No**; no hay *User-Generated Content* público
  ni chat. Debería salir **4+**.
- **Content Rights:** no usa contenido de terceros.
- **Pricing and Availability:** gratis.
- **URL de soporte:** `https://www.archerytrack.com`. **Copyright:** `2026 ArcheryTrack`.

## App Privacy

- **Privacy Policy URL:** `https://www.archerytrack.com/privacidad/archery-games`
- *¿Recopilas datos?* **Sí**, todos *App Functionality*, **vinculados** al usuario, **sin rastreo**:
  - **Contact Info > Name** y **Email Address**
  - **Identifiers > User ID**
  - **User Content > Gameplay Content** (flechas y partidas)
- **Fotos o vídeos: no.** La cámara solo lee el QR del reto en el iPhone y no se guarda ninguna imagen
  (por eso `NSCameraUsageDescription` lo explica así).
- *Tracking:* **No**.

## App Review Information

- **Sign-in required:** sí. Apple solo deja poner una cuenta, pero un reto necesita dos jugadores: pon la
  cuenta A en los campos y la B en las notas. Las dos con una tirada previa con arco y categoría.
- **Notes**:

  > Archery Games lets archers play scoring games (Cricket, Poker, Battleship...) with real arrows on a real target.
  > Each player marks where their arrows landed by tapping the on-screen target, on their own phone; no bow is
  > needed to review it, just tap the target.
  > A challenge needs two players. Sign in with account A (above) on the device, choose a game and tap
  > "Crear reto": a QR and a 6-letter code appear. On a second device with Archery Games, sign in with
  > account B and tap "Unirme a un reto", then scan the QR or type the code.
  > Account B: <email> / <password>.
  > The camera is only used to scan the challenge QR; no images are stored or sent.
  > Account deletion: home screen > "Eliminar cuenta de ArcheryTrack" (opens https://www.archerytrack.com/eliminar-cuenta).

  Ojo: el segundo jugador necesita Archery Games (otro iPhone, o la versión web si se publica). Si Apple solo
  prueba con un dispositivo, puede rechazarla por no poder jugar; un modo práctica en solitario lo evitaría.
