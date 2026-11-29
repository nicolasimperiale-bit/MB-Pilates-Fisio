# MB Pilates Fisio — el código explicado en lenguaje simple

Este documento cuenta **qué hace cada parte del código** sin necesidad de saber programar. Cada sección corresponde a un archivo del repositorio.

---

## 1. `index.html` — la aplicación

Es la app completa que ves en el navegador. Tiene cinco pestañas.

### 1.1 Los datos de base

- **Lista de ejercicios (`EX`)**: cada ejercicio es una fila con:
  1. un código interno (por ejemplo `footwork`);
  2. el nombre;
  3. el aparato (Mat, Reformer, Torre o Chair);
  4. el nivel (Básico, Intermedio, Avanzado);
  5. el foco ("Glúteos, isquios…");
  6. la descripción;
  7. si usa algún elemento (cajón, aro, pelota);
  8. si es Pilates contemporáneo.
- **Lista de patologías (`P`)**: cada patología tiene:
  - una nota clínica;
  - **cuatro listas** de ejercicios:
    - `ok` → **Principal** (verde)
    - `co` → **Complementario** (amarillo)
    - `ad` → **Adaptable** (azul), con el texto de la adaptación
    - `no` → **Evitar** (rojo)
  - las **fuentes científicas** y los **principios** ("evitar la flexión cargada", etc.). De ahí sale si cada ubicación es "Con fuente" o "Criterio clínico".
- **Dibujos (`POSE`)**: las figuritas de cada ejercicio se dibujan a partir de unos pocos ángulos (tronco, piernas, brazos).

### 1.2 Pestaña "Buscar" (la guía)

1. Escribís una dolencia y la app busca la patología que coincide (también por sinónimos: "lumbago" → lumbalgia).
2. Muestra las cuatro columnas (verde, amarillo, azul, rojo), filtrables por aparato.
3. Al tocar un ejercicio se abre su ficha: en qué patologías es principal, complementario, adaptable o a evitar, y por qué (con la fuente).

### 1.3 Pestaña "Alumnos"

- Guardás alumnos con sus patologías (en tu cuenta, si iniciás sesión).
- "Ver plan" **junta todas las patologías del alumno**:
  - Si un ejercicio está en "Evitar" en **cualquiera** de ellas, queda en rojo.
  - Si es adaptable en alguna (y no prohibido en otra), queda en azul con todas las adaptaciones.
  - El resto se ordena entre principal y complementario.

### 1.4 Pestaña "Armar clase"

**Armado manual**
- A la izquierda está la lista de ejercicios (con su color según para quién es la clase). A la derecha, la clase.
- Arrastrás o tocás **+**, ajustás minutos, ordenás con ↑ ↓, guardás o copiás.
- **Clase multipatológica**: marcás varias patologías o alumnos y la app calcula:
  - "Para todos" → indicado en **todas** las patologías.
  - "Complementarios" → seguro para todos y suma a algunos.
  - "Adaptables" → con la adaptación indicada.
  - "Evitar en el grupo" → prohibido en **al menos una**.
- **Tabla de incompatibilidades (`INC`)**: pares de patologías que chocan, cada uno con su explicación. Por ejemplo, estenosis + osteoporosis: una empeora en extensión y la otra obliga a evitar la flexión. También se considera incompatible un grupo donde **ningún** ejercicio sirve a todos.

**⚡ Clase express**
1. La clase se divide en **7 bloques**, cada uno con una parte del tiempo:

   | Bloque | Parte del tiempo |
   |---|---|
   | Entrada en calor y respiración | 12 % |
   | Cadena inferior | 22 % |
   | Core | 20 % |
   | Brazos y escápulas | 12 % |
   | Extensión de columna | 12 % |
   | Lateral y rotación | 12 % |
   | Cierre y elongación | 10 % |

2. Cada bloque tiene su lista de ejercicios candidatos. Se descartan:
   - los de otro aparato (en Reformer se permiten algunos de colchoneta en entrada, lateral y cierre);
   - los de nivel más alto que el elegido;
   - los que usan un elemento que no marcaste;
   - los que la guía manda **evitar** para esas dolencias.
3. A cada candidato se le da un **puntaje**:
   - Principal = 3, Complementario = 2, Adaptable = 1,2, sin indicación = 1.
   - **+1,5** si usa el elemento que marcaste.
   - Un plus si es del aparato elegido o de nivel básico.
   - **Un poco de azar**, para que "Otra versión" cambie.
4. Por cada lugar del bloque se toman los **3 mejores** que no se repitan en la clase. Esas son las opciones que recorrés con las flechas ‹ ›.
5. Los minutos se reparten según el peso de cada bloque (máximo unos 5 min por ejercicio), se redondean a medio minuto y se ajusta el último para que el total dé justo.

**👥 Armado de sesión**
1. Junta las dolencias de todas las personas y revisa si el grupo es compatible (con la misma lógica del grupo multipatológico).
2. Si **no** lo es, prueba sacar 1 persona, después 2 y después 3, hasta encontrar el grupo más grande que sí sea compatible.
   - Si hay varias opciones, elige la que deja más ejercicios aptos para todos y menciona las otras.
3. Muestra el cartel rojo: "Solicitá a … que venga de manera privada", con el motivo.
4. Arma la clase integral para el resto con el mismo sistema de la clase express.

### 1.5 Pestaña "Simulador"

Carga los archivos `sim-*.js` recién cuando abrís la pestaña, para que la app no se vuelva lenta.

---

## 2. El simulador

### 2.1 `sim-modelo.js` — el "motor" biomecánico

1. **Medidas del cuerpo**: a partir de altura, peso y sexo calcula la longitud, el peso y el centro de masa de cada segmento, con tablas antropométricas estándar (de Leva).
2. **Armar el esqueleto**: con la posición de la pelvis y la dirección de cada segmento (tronco, muslos, piernas, brazos) calcula dónde queda cada articulación. Si hay que llegar a un punto (la barra, el pedal), calcula cuánto doblar rodilla o codo (cinemática inversa).
3. **Equilibrio de fuerzas**:
   - Las **fuerzas conocidas** son el peso de cada segmento y los resortes.
   - Las **desconocidas** son los apoyos: carro, camilla, piso, manos, pies.
   - Busca los valores de apoyo que **equilibran el cuerpo con el menor esfuerzo muscular posible**, que es lo que hace una persona real.
   - Los apoyos solo pueden **empujar**, nunca tirar.
   - El **rozamiento** no puede superar 0,8 × la fuerza de apoyo.
4. **Momentos en cada articulación** (en Nm), separados en tres planos:
   - **sagital**: flexión y extensión;
   - **frontal**: inclinación, abducción y aducción;
   - **transversal**: rotación.
5. **% de cada grupo muscular**: compara ese momento con la fuerza de referencia de ese grupo por kg de peso corporal (cuádriceps, glúteos, abdominales, deltoides, etc.).
6. **Columna**: estima la flexión o extensión lumbar y dorsal, la rotación y la **compresión lumbar** (en N y en veces el peso corporal).

### 2.2 Los ejercicios (`sim-ejercicios.js`, `sim-reformer.js`, `sim-mat.js`, `sim-torre.js`, `sim-chair.js`)

Cada ejercicio es una "receta" que, para cada instante del movimiento (de 0 % a 100 %):

1. ubica el cuerpo (acostado, sentado, de pie, en cuadrupedia…) y la posición de la máquina (carro, barra, pedal);
2. calcula la fuerza de los resortes según cuánto se estiraron;
3. declara qué partes del cuerpo apoyan y dónde.

Las **variantes** ("Espalda plana", "Rango corto", "Cabeza apoyada"…) indican para qué patología son la versión adaptada. Así el simulador puede decir "Estás simulando la versión ADAPTADA para hernia".

**Las máquinas:**
- **Reformer**: carro con recorrido de 80 cm. Resortes rojo, azul, verde y amarillo, con kg editables para Elina y Bon Pilates.
- **Torre**: barra de empuje y resortes de brazos y piernas desde los parantes.
- **Chair**: asiento de 58 cm y pedal que baja de 45 a 15 cm, con 1 o 2 resortes livianos o pesados.

### 2.3 `sim-anatomia.js` — el cuerpo 3D

Dibuja huesos, músculos y piel sobre el esqueleto calculado. Los músculos se pintan de verde a rojo según el % de esfuerzo.

### 2.4 `sim-ui.js` — la pantalla del simulador

- **Controles**: datos del alumno, ejercicio, variante, máquina, resortes, altura de barra, etc.
- **Cálculo previo**: hace las cuentas para 41 instantes del movimiento y después reproduce la animación.
- **Avisos por patología**, cruzados con la guía:
  - Si la guía dice "adaptar" y estás viendo la versión sin adaptar, aparece un botón para simular la adaptada.
  - Hay reglas por patología. Por ejemplo, en hernia avisa si la flexión de columna supera 15° con compresión; en hombro, si el brazo pasa los 90° con carga.
- **Escena 3D**: la máquina, el cuerpo y las flechas de fuerzas (rojo = resortes, azul = apoyos).

---

## 3. Qué tener en cuenta

- Los kg de los resortes son **genéricos** hasta que cargues los del manual de tus máquinas.
- El simulador es **orientativo**: es un modelo cuasi estático (no tiene en cuenta la velocidad) y usa capacidades musculares promedio.
- Las listas de la guía aplican los principios de las fuentes citadas con criterio clínico. **No reemplazan la valoración de cada paciente.**
