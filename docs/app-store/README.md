# App Store · material de la ficha

Los pasos de alta (identificador, App Store Connect, secretos, TestFlight) están en la guía
[Publicar Archery Games en Google Play y el App Store](https://claude.ai/artifact/3k5WtXkJfVTrsw9DgudAAN).

| Archivo | Dónde va en App Store Connect |
| --- | --- |
| `ficha-app-store.txt` | La versión → cada idioma: nombre, subtítulo, texto promocional, palabras clave y descripción (sale de `docs/google-play/ficha.txt` con `python3 scripts/tienda/ficha_app_store.py`; en iOS no se habla de Google) |
| `capturas-<idioma>/` | Capturas de **iPhone 6,9"** (1320 x 2868), 6 en cada uno de los 7 idiomas. Apple las reduce para los iPhone más pequeños |
| `capturas-6.3/<idioma>/` | Las mismas a 1206 x 2622, para el apartado **iPhone 6,1" o 6,3"**, que no admite las de 6,9". No se guardan en el repositorio: salen de `python3 scripts/tienda/arte.py` |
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
  - **Identifiers > Device ID** (el token de APNs de los avisos de los retos, solo si se permiten las
    notificaciones; se borra al cerrar sesión o eliminar la cuenta)
  - **User Content > Gameplay Content** (flechas y partidas)
- **Fotos o vídeos: no.** La cámara solo lee el QR del reto en el iPhone y no se guarda ninguna imagen
  (por eso `NSCameraUsageDescription` lo explica así).
- *Tracking:* **No**.

## App Review Information

- **Sign-in required:** sí. Apple solo deja poner una cuenta: pon la cuenta A en los campos y la B en las notas,
  por si prueban también un reto entre dos móviles. Las dos con una tirada previa con arco y categoría.
- **Notes** (en inglés; la app sale en inglés en un iPhone en inglés). Lo primero que leen es que con un solo
  iPhone pueden jugar entera una partida contra Alicia, así no la rechazan por necesitar dos dispositivos:

  > Archery Games lets archers play scoring games (Cricket, Poker, Battleship...) with real arrows on a real target. Each player marks where their arrows landed by tapping the on-screen target; no bow is needed to review it, just tap the target.
  >
  > TESTING WITH ONE DEVICE: sign in with the account above, choose any 1 vs 1 game (for example Cricket or Battleship) and tap "Play against Alicia". Alicia is a virtual rival that shoots against you, so a whole game can be played on a single iPhone. When it ends, "Another duel with Alicia" starts a new one.
  >
  > TESTING A CHALLENGE BETWEEN TWO PLAYERS (optional, needs a second device): sign in with the account above, choose a game and tap "Create challenge": a QR code and a 6-letter code appear. On a second device with Archery Games, sign in with account B and tap "Join a challenge", then scan the QR or type the code.
  > Account B: <email> / <password>
  >
  > The camera is only used to scan the challenge QR; no images are stored or sent.
  > Account deletion: home screen > "Delete ArcheryTrack account" (opens https://www.archerytrack.com/eliminar-cuenta).

## TestFlight

- **What to Test** (Test Information → Beta App Description / What to Test):

  > Play a full game against Alicia, the virtual rival: choose Cricket, Battleship, Ladder, Poker or Hunter and tap "Play against Alicia". Then, if you have a second phone, create a challenge, join it from the other phone by scanning the QR, and play a game marking your arrows on the target. Check that the game ends with the summary and is saved to your ArcheryTrack history.

- En las notas de revisión de la beta (Beta App Review Information) pega las mismas notas de arriba.
