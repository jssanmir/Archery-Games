# Google Play · material de la ficha

Los pasos de alta (cuenta, Play Console, firma, OAuth) están en la guía
[Publicar Archery Games en Google Play y el App Store](https://claude.ai/artifact/3k5WtXkJfVTrsw9DgudAAN).
Aquí está lo que se pega en la ficha.

| Archivo | Dónde va en Play Console |
| --- | --- |
| `ficha.txt` | *Crecer > Presencia en la tienda > Ficha principal*: nombre, descripción breve y completa, en es-ES, en-US, ca, fr-FR, it-IT, de-DE y ko-KR (*Gestionar traducciones*) |
| `ficha/icono-512.png` | Icono de la app (512 x 512) |
| `ficha/grafico-destacado-1024x500.png` | Gráfico destacado (1024 x 500) |
| `ficha/capturas-<idioma>/` | Capturas de teléfono (1080 x 1920), 6 en cada uno de los 7 idiomas |

> La app está en los mismos 7 idiomas que las fichas (`src/app/i18n`). Las capturas de cada ficha son de la app en ese idioma.

## Respuestas de los formularios (*Política > Contenido de la aplicación*)

- **Política de privacidad:** `https://www.archerytrack.com/privacidad/archery-games`
- **Acceso a la aplicación:** «Todas o algunas funciones están restringidas». Añade dos cuentas de prueba de
  ArcheryTrack (email y contraseña), cada una con una tirada previa con arco y categoría, e indica:
  «Con un solo móvil: inicia sesión con la cuenta A, elige un modo 1 contra 1 (por ejemplo Cricket) y pulsa
  Jugar contra Alicia; Alicia es una rival virtual y la partida se juega entera en ese móvil. Para un reto entre
  dos jugadores: con la cuenta A pulsa Crear reto; en otro móvil, inicia sesión con la cuenta B, pulsa Unirme a
  un reto y escribe el código. Las flechas se marcan tocando la diana.»
- **Anuncios:** No.
- **Clasificación de contenido:** categoría *Juegos* (o *Todas las demás*), sin violencia, sexo, drogas ni
  apuestas con dinero (el «Poker de Flechas» no usa cartas ni dinero). Interacción entre usuarios: **sí**, los
  jugadores de un reto ven el nombre y las flechas de los demás, pero no hay chat. Debería salir **PEGI 3**.
- **Público objetivo:** 13 años o más (la cuenta de ArcheryTrack no está pensada para menores de 13 sin tutor).
- **Seguridad de los datos:**
  - ¿Recoge o comparte datos? **Sí recoge**, **no comparte** con terceros (los demás jugadores del reto no cuentan como terceros).
  - Cifrado en tránsito: **sí** (HTTPS). Eliminar datos: **sí**, en `https://www.archerytrack.com/eliminar-cuenta` y desde la app (inicio > «Eliminar cuenta de ArcheryTrack»).
  - **Información personal > Nombre** y **Dirección de correo**: obligatorio, *Funcionalidad de la app* y *Gestión de la cuenta*.
  - **Información personal > ID de usuario**: obligatorio, *Funcionalidad de la app*.
  - **Dispositivo u otros ID** (el token de notificaciones de Firebase, para los avisos de los retos): opcional
    (solo si se permiten las notificaciones), *Funcionalidad de la app*. Se borra al cerrar sesión o eliminar la cuenta.
  - **Actividad en la app > Otro contenido generado por el usuario** (flechas y partidas): obligatorio, *Funcionalidad de la app*.
  - **Fotos y vídeos: no.** La cámara solo lee el QR del reto en el propio móvil; no se guarda ni se envía ninguna imagen.
- **Aplicación de noticias / sanitaria / financiera / gubernamental:** No.
- **Categoría de la app:** Juegos > Deportes. Etiquetas: deportes, multijugador.

## Volver a generar

```sh
node scripts/tienda/capturas.mjs              # capturas de la app (ArcheryTrack local, ver cabecera del script)
node scripts/tienda/arte.mjs                  # icono (Android, iOS, 512), arranque, favicon y gráfico destacado, en SVG (scripts/tienda/dibujos.mjs)
python3 scripts/tienda/arte.py                # capturas con titular (Play y App Store)
python3 scripts/tienda/comprobar_ficha.py     # límites de caracteres de ficha.txt
```

Los titulares de las capturas están en `scripts/tienda/textos-capturas.json`. Los arqueros de las capturas
(«Lucía» y «Marcos» en español, y otros nombres en cada idioma) son inventados.
