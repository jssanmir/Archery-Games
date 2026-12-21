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
