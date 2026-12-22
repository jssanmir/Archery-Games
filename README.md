# Archery-Games

# Especificación de Modos de Juego — App de Tiro con Arco

Documento de diseño funcional para los modos de juego basados en el registro de **tandas de 3 en 3 flechas** sobre una diana estándar (anillos del 1 al 10, siendo `0` o `M` fallo).

---

## Tabla Resumen de Participantes

| Modo de Juego | Participantes | Formato | Mecánica Principal |
| :--- | :--- | :--- | :--- |
| **1. Cricket de Diana** | 2 jugadores | Individual (1 vs 1) | Apertura, cierre y puntuación de anillos (5–10). |
| **2. Batalla Naval** | 2 jugadores | Individual (1 vs 1) | Búsqueda de objetivos ocultos en la diana (1–10). |
| **3. Escalera Inteligente** | 2 o 4 jugadores | 1 vs 1 / 2 vs 2 (Equipos) | Progresión secuencial con bonificación por racha. |
| **4. Poker de Flechas** | 2 a 4 jugadores | Todos contra Todos | Combinación de manos de 3 flechas y daño directo. |
| **5. El Cazador** | 2 a 4 jugadores | Todos contra Todos | Suma exacta contra un objetivo dinámico por ronda. |
| **6. Asesino (Killer)** | 4 jugadores | Todos contra Todos | Eliminación mediante anillos secretos asignados. |

---

## Reglas Detalladas por Modo

### 1. Cricket de Diana
* **Participantes:** Estrictamente **2 jugadores** (1 vs 1).
* **Anillos activos:** Del `5` al `10`. (Los impactos del `1` al `4` o fallos no puntúan).
* **Reglas:**
  1. **Abrir un anillo:** Un jugador debe acumular **3 impactos** en un mismo anillo a lo largo de sus tandas (pueden ser en rondas distintas) para abrirlo.
  2. **Puntuar:** Una vez que el Jugador A tiene abierto un anillo (ej. el `8`) y el Jugador B aún no lo ha cerrado, cada flecha adicional que el Jugador A clave en el `8` suma **8 puntos** a su marcador.
  3. **Cerrar un anillo:** Cuando el Jugador B consigue también sus **3 impactos** en el `8`, el anillo queda cerrado para ambos y ya no genera puntos.
* **Condición de victoria:** Gana el primer jugador que tenga **cerrados todos los anillos del 5 al 10** y tenga una puntuación **igual o superior** a la de su rival.

---

### 2. Batalla Naval
* **Participantes:** Estrictamente **2 jugadores** (1 vs 1).
* **Anillos activos:** Del `1` al `10`.
* **Reglas:**
  1. **Preparación:** Al iniciar la partida, la app asigna de forma aleatoria y oculta **3 barcos** en el tablero de cada jugador (en anillos distintos):
     * **Portaaviones:** Requiere **3 impactos** en ese anillo para hundirse.
     * **Submarino:** Requiere **2 impactos** en ese anillo para hundirse.
     * **Lancha:** Requiere **1 impacto** en ese anillo para hundirse.
  2. **Desarrollo:** En cada ronda, ambos introducen su tanda de 3 flechas. La app comprueba los impactos contra los anillos ocultos del oponente y muestra el resultado de cada flecha (`Agua`, `Tocado` o `Hundido`).
  3. **Restricción:** Los impactos repetidos en un barco ya hundido cuentan como `Agua`.
* **Condición de victoria:** Gana el primer jugador que logre hundir los **3 barcos** de su rival.

---

### 3. Escalera Inteligente
* **Participantes:** **2 jugadores** (1 vs 1) o **4 jugadores** (2 vs 2 por equipos).
* **Anillos activos:** Del `10` al `1` (Modo Largo) o del `10` al `5` (Modo Rápido).
* **Reglas:**
  1. **Objetivo:** Completar cada escalón en orden descendente clavando **3 flechas** por anillo (en modo **2 vs 2**, el equipo comparte escalera y requiere **6 flechas** por anillo).
  2. **Orden de entrada:** La app evalúa las 3 flechas de la tanda en el orden en que el usuario las introduce.
  3. **Bonus de Racha:** Si un jugador cierra su anillo actual y en esa misma tanda logra impactos en el siguiente anillo de la secuencia (ej. necesitaba un `9` para cerrar y registra `9, 8, 8`), se activa un ataque que **resta 1 impacto** al progreso actual del rival.
* **Condición de victoria:** Gana el primer jugador o equipo que complete el último escalón (`1` o `5`).

---

### 4. Poker de Flechas
* **Participantes:** **2 a 4 jugadores** (Todos contra Todos).
* **Anillos activos:** Del `1` al `10`.
* **Reglas:**
  1. **Puntos de Vida (PV):** Todos los jugadores comienzan con **100 PV**.
  2. **Evaluación de Mano:** Al registrar la tanda de 3 flechas, la app clasifica la jugada según la siguiente jerarquía de daño:
     * **Trío** (3 flechas en el mismo anillo, ej. `7-7-7`): **25 puntos de daño**.
     * **Escalera** (3 anillos consecutivos sin importar orden, ej. `8-6-7`): **20 puntos de daño**.
     * **Pareja** (2 flechas iguales + 1 distinta, ej. `9-9-4`): **10 puntos de daño + valor de la flecha suelta** (14 de daño en el ejemplo).
     * **Carta Alta** (3 anillos distintos sin escalera): Daño igual al **valor de la flecha más alta**.
  3. **Aplicación del daño:** En partidas de **2 jugadores**, el daño se resta directamente al rival. En partidas de **3 o 4 jugadores**, la mejor mano de la ronda aplica su daño al jugador con la peor mano de esa misma ronda.
* **Condición de victoria:** Gana el último jugador que conserve puntos de vida (`> 0 PV`).

---

### 5. El Cazador
* **Participantes:** **2 a 4 jugadores** (Todos contra Todos).
* **Anillos activos:** Del `1` al `10` (y `0` para fallo).
* **Reglas:**
  1. **Objetivo de Ronda:** Antes de tirar, la app genera un **Número Objetivo aleatorio** entre `15` y `27`.
  2. **Puntuación de Ronda:** Todos tiran sus 3 flechas y suman el total.
     * **En 2 jugadores:** Quien clave el número exacto gana **3 puntos**; quien más se acerque **sin pasarse** gana **1 punto**. Si ambos se pasan, nadie puntúa. Gana el primero en llegar a **10 puntos**.
     * **En 3 o 4 jugadores:** Todos empiezan con **3 vidas**. Al final de la ronda, el jugador que quede más lejos del objetivo (o cualquier jugador que se pase de la cifra) **pierde 1 vida**.
* **Condición de victoria:** En 2 jugadores gana quien alcance 10 puntos; en 3–4 jugadores gana el último superviviente con vidas.

---

### 6. Asesino (Killer)
* **Participantes:** Exclusivo para **4 jugadores** (Todos contra Todos).
* **Anillos activos:** Del `5` al `10`.
* **Reglas:**
  1. **Asignación Secreta:** Al empezar, cada jugador recibe en secreto (viendo su pantalla individualmente o por turno) un **anillo propio** asignado al azar entre el `5` y el `10`.
  2. **Vidas:** Todos comienzan con **3 vidas**.
  3. **Ataque:** En cada ronda, los 4 introducen sus tandas de 3 flechas. Por cada flecha que impacte en el anillo asignado a otro jugador, la app **resta 1 vida** al propietario de ese número (sin revelar inicialmente a quién pertenece cada anillo).
  4. **Autodaño:** Si un jugador impacta en su propio anillo secreto, pierde 1 vida.
* **Condición de victoria:** Gana el último arquero que mantenga al menos **1 vida**.

---

## Cómo se juega: cada arquero con su móvil

* Cada jugador entra con su cuenta de **ArcheryTrack** y anota **sus propias flechas** en su móvil.
* **Retar:** el retador elige modo y diana y la app enseña un **código QR** (y un código corto). Los demás lo leen con la cámara (o escriben el código) y se unen. La partida empieza cuando están todos.
* **Tandas:** cada móvil envía su tanda a ArcheryTrack y recibe las de los demás. La ronda se resuelve cuando han tirado todos. Todos los móviles calculan el mismo resultado con el mismo motor y la misma semilla.
* **Secretos:** en Batalla Naval y Asesino cada móvil solo ve los barcos o el anillo secreto de su jugador.
* Al terminar, la partida se guarda en el historial de ArcheryTrack de cada jugador como entreno de tipo `JUEGO`: cuenta para el volumen de flechas, no para medias, récords ni medallas.

---

## Jugar contra Alicia (rival virtual)

En los modos de 1 contra 1 (Cricket, Batalla Naval, Escalera 1 vs 1, Poker y El Cazador) se puede jugar
contra Alicia, la rival virtual de ArcheryTrack, sin nadie más:

- Tira con tu nivel: tu media por flecha en tus tiradas recientes con esa diana (`GET /api/rival` de
  ArcheryTrack), +1 % y oscilando ±5 % de una tanda a otra. Sin historial, como un arquero de 8 por flecha.
- **Revancha:** si le ganaste el último duelo, en el siguiente tira tu media +6 %.
- Juega con estrategia: apunta a los anillos que le faltan en Cricket, a su escalón en Escalera, a la suma
  exacta en El Cazador y persigue los barcos que ha tocado en Batalla Naval (cada flecha se simula con un error
  gaussiano en anillos, como en el simulador).
- Comenta la partida con su tono de siempre. El duelo vive en el móvil (no pasa por `/api/retos-juego`) y, al
  terminar, tus flechas se guardan en tu historial de ArcheryTrack como cualquier reto. Se puede cancelar a medias.

## Retos cancelados o sin completar

Al cancelar un reto (antes de empezar) o un duelo contra Alicia, se elimina. Los que no se completan se borran
tras 12 horas sin actividad, y el inicio deja de ofrecer «Volver al reto» si ya no existen.

## Reglas aclaradas (decididas el 21-12-2026)

Casos que las reglas de arriba no resolvían. Mandan sobre cualquier lectura anterior.

### Generales
* **X:** vale **10** en todos los modos (se guarda como X en ArcheryTrack, pero no desempata).
* **Fallo (`M`):** vale **0**.
* **Dianas reducidas** (triple de 40 cm: 6–10; reducida de 80 cm: 5–10): el modo **se adapta** a los anillos impresos (barcos, escalones y anillos secretos solo en ellos). Todos los modos se pueden jugar con cualquier diana.
* **Empate** (dos jugadores ganan o caen en la misma ronda): **flecha de desempate**, una cada uno; gana la de más valor y, si valen lo mismo, la más cercana al centro. Si siguen empatados, otra flecha.

### 1. Cricket de Diana
* En la tanda que abre un anillo, **las flechas que sobran ya puntúan** (con 2 impactos en el `8`, `8-8-8` abre y suma 16 si el rival no lo tiene cerrado).
* **Límite de 20 rondas** (ajustable al crear el reto). Al llegar, gana quien más puntos tenga; con empate, flecha de desempate.

### 2. Batalla Naval
* Los barcos se esconden **del 1 al 10** por defecto; al retar se puede elegir **«diana amable»** (solo del 5 al 10).
* Cada jugador tiene **su propio sorteo, equilibrado**: la suma de los anillos de sus barcos es parecida en todos los tableros (diferencia máxima de 2).

### 3. Escalera Inteligente
* Las flechas que sobran al cerrar un escalón **cuentan para el siguiente** y además activan el bonus de racha.
* Si el ataque llega a un rival con **0 impactos** en su escalón, **se pierde**: nunca se baja de escalón.
* En **2 vs 2** los compañeros tiran a la vez; la app prueba los dos órdenes posibles (A luego B, o B luego A) y usa **el que más avanza al equipo**.

### 4. Poker de Flechas
* Un **fallo nunca forma jugada**: `M-M-9` es Carta Alta (9 de daño); `M-M-M` no hace daño.
* La **X-10** cuenta como pareja de 10 y `10-9-8` es escalera. `1-2-3` también.
* En 2 jugadores, los dos hacen daño a la vez; si los dos llegan a 0 PV en la misma ronda, flecha de desempate.
* En 3 o 4 jugadores, un **empate en la mejor o en la peor mano** se rompe por la **suma de la tanda**; si sigue, atacan o reciben todos los empatados.

### 5. El Cazador
* **En 2 jugadores:** quien clava el número gana 3 puntos; el otro, **si no se pasa, gana 1 punto aunque el primero haya clavado**. Si los dos clavan, 3 cada uno. Si nadie clava, el más cercano sin pasarse gana 1 (si empatan, 1 cada uno).
* **En 3 o 4 jugadores:** si alguien se pasa, pierden vida **solo los que se pasan**; si nadie se pasa, pierde vida el más lejano (todos los empatados).

### 6. Asesino (Killer)
* Los 4 anillos secretos son **distintos** entre el 5 y el 10 (sobran dos anillos libres).
* Cuando un jugador pierde sus 3 vidas queda fuera y ya no tira; **su anillo se revela y queda libre** (ya no quita vidas).
* Los impactos se aplican todos a la vez al final de la ronda.

---

## Desarrollo

Angular 21 + Capacitor 8, la misma pila que Archery Atack (Zombie Horde). Hace falta una cuenta de
ArcheryTrack: los retos van por su API (`/api/retos-juego`) y cada jugador guarda la partida en su historial
como una tirada de tipo `JUEGO` con el id del modo.

```bash
npm install
npm start            # http://localhost:4200, con /api por proxy.conf.json al backend de ArcheryTrack
npm test             # motores, reto y cliente de ArcheryTrack
npm run typecheck
npm run build
npm run simular      # duración de las partidas con arqueros simulados
npm run build:android && npx cap open android   # o compilar en GitHub Actions
```

Para publicar en Google Play y App Store, mira [docs/publicar.md](docs/publicar.md).

### Cómo está hecho

- `src/motores/`: un motor por modo, en TypeScript puro, sin Angular. Cada uno es una función que recibe el
  estado (JSON) y las tandas de la ronda y devuelve el estado nuevo y lo que pasó. Con la misma semilla y las
  mismas tandas dan siempre lo mismo, así que todos los móviles calculan el mismo marcador.
- `src/app/reto/`: el reto entre móviles.
  1. Quien reta elige el modo y la diana. ArcheryTrack le da un código de 6 letras, que la app enseña como QR.
  2. Los demás lo escanean o lo escriben.
  3. Cada uno apunta sus 3 flechas en su móvil y las manda (mensaje `TANDA`).
  4. Cuando están todas, cada móvil resuelve la ronda con el motor.
  5. En Batalla Naval y Asesino, cada móvil contesta antes con su secreto (mensaje `RESPUESTA`): sus barcos,
     que sortea él mismo, o su anillo, que reparte ArcheryTrack. Así nadie ve el secreto de los demás.
  6. Al acabar, cada uno sube solo sus tandas de 3 (las flechas de desempate no) a ArcheryTrack.
- `src/app/archerytrack/`, `componentes/diana/` y `actualizacion/` vienen de Archery Atack: cuenta (email,
  Google o Apple), cola de partidas pendientes de subir, diana para marcar las flechas y aviso de versión nueva.

### Idiomas

La app está en español, inglés, catalán, francés, italiano, alemán y coreano, los mismos idiomas que las fichas de
las tiendas. Usa el del móvil (inglés si no lo tiene) hasta que se elige otro al pie de la pantalla de inicio o de entrar.

- Los textos están en `src/app/i18n/`, un fichero por idioma. `es.ts` es el de referencia y los demás tienen las mismas
  claves: si falta una, no compila. Los tests comprueban además que coinciden los `{parámetros}` y los plurales.
- Un texto nuevo se añade a los 7 ficheros y se usa con `{{ 'reto.empezar' | t }}` en plantillas o
  `i18n.t('reto.empezar')` en código. No se escriben textos directamente en las pantallas.
- Los pasos para añadir otro idioma están en `src/app/i18n/idiomas.ts`.
- ArcheryTrack contesta los errores en el idioma de la app (cabecera `Accept-Language`).

### Duración de las partidas (simulador)

`npm run simular -- --partidas 500` simula partidas en diana completa de 122 cm. Cada arquero apunta al
anillo que le conviene y falla con un error gaussiano: σ = 2,4 anillos para principiante, 1,6 para club,
1,1 para avanzado y 0,75 para élite. Rondas de 3 flechas (mediana / percentil 90 / máximo):

| Modo | Principiante | Club | Avanzado | Élite |
|---|---|---|---|---|
| Cricket 1 vs 1 | 15 / 20 / 20 | 11 / 15 / 20 | 10 / 12 / 15 | 9 / 10 / 12 |
| Batalla Naval 1 vs 1 | 8 / 13 / 24 | 7 / 10 / 14 | 6 / 9 / 14 | 6 / 8 / 10 |
| Escalera rápida 1 vs 1 | 35 / 45 / 60 | 23 / 28 / 37 | 16 / 19 / 23 | 12 / 14 / 18 |
| Escalera rápida 2 vs 2 | 37 / 44 / 54 | 24 / 28 / 36 | 17 / 19 / 23 | 13 / 14 / 17 |
| Escalera larga 1 vs 1 | 59 / 71 / 87 | 39 / 46 / 60 | 28 / 33 / 42 | 21 / 24 / 27 |
| Escalera larga 2 vs 2 | 61 / 69 / 83 | 40 / 45 / 54 | 28 / 32 / 37 | 21 / 24 / 27 |
| Poker a 2 | 7 / 8 / 10 | 6 / 7 / 9 | 6 / 7 / 8 | 6 / 6 / 7 |
| Poker a 3 | 13 / 15 / 20 | 11 / 13 / 17 | 9 / 12 / 14 | 9 / 11 / 15 |
| Poker a 4 | 18 / 20 / 23 | 15 / 17 / 19 | 12 / 15 / 18 | 10 / 12 / 15 |
| Cazador a 2 | 10 / 14 / 18 | 8 / 11 / 15 | 6 / 8 / 14 | 5 / 7 / 10 |
| Cazador a 3 | 7 / 8 / 11 | 7 / 8 / 13 | 7 / 9 / 13 | 8 / 11 / 15 |
| Cazador a 4 | 9 / 11 / 13 | 8 / 10 / 13 | 8 / 11 / 15 | 9 / 12 / 18 |
| Asesino a 4 | 3 / 5 / 11 | 3 / 5 / 11 | 3 / 5 / 7 | 3 / 4 / 10 |

La app enseña estas duraciones (mediana y percentil 90) en las reglas de cada modo
(`src/app/reglas/reglas.ts`; los textos, en `src/app/i18n`). Si cambian las reglas de un motor, vuelve a simular y actualízalas.

Lo que se ve:

- La Escalera de principiantes es larga: unas 35 rondas, es decir, más de 100 flechas.
- Asesino se acaba muy rápido, porque cada impacto en un anillo ajeno quita una vida y todos los anillos del
  5 al 10 tienen dueño.
- El límite de 20 rondas del Cricket solo se nota en principiantes.
