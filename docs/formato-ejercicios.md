# Formato del archivo de ejercicios (versión 1)

Archivo JSON que entrega la skill y acepta `/profesor/importar`. Esquema exacto: `src/lib/exercise-schema.ts`. Ejemplo: `examples/ejercicios-ejemplo.json`.

| Campo | Valores |
|---|---|
| `formato` | `1` |
| `asignatura` | slug de la asignatura, p. ej. `quimica-2bach-es` |
| `ejercicios[].ref` | identificador único, p. ej. `Q2B-T3-001` (si ya existe, no se sobrescribe) |
| `tema` | número de tema (1–12) |
| `tipo` | `problema`, `cuestion`, `formulacion` |
| `dificultad` | 1 a 5 (N1–N5; N3 examen de instituto, N4 PAU, N5 reto) |
| `origen` | `{"tipo":"ia"}`, `{"tipo":"propio"}` o `{"tipo":"pau","comunidad","anio","convocatoria","ejercicio"}` |
| `comprobacion` | `coincide` / `no coincide` (si las dos resoluciones de la skill difieren, llega marcado) |
| `apartados[].respuesta` | `{"tipo":"numerica","valor","unidad","margen_pct"}`, `{"tipo":"opcion","opciones":[...],"correcta":índice}` o `{"tipo":"abierta"}` |
| `apartados[].pistas` | hasta 3, de menos a más ayuda |

Fórmulas entre `$...$` con KaTeX; ecuaciones químicas con mhchem, p. ej. `$\ce{2H2 + O2 -> 2H2O}$` (en JSON, la barra se duplica: `\\ce`).
En temas casi sin cálculo (como el 3) usa sobre todo `opcion` para que la comprobación automática funcione.

## Tarea (opcional)
Bloque en la raíz: `"tarea": {"titulo": "...", "alumno": "Anass", "fecha_entrega": "2026-12-18"}`. Al importar se crea la tarea y se asignan a ese alumno (por nombre o correo) todos los ejercicios del archivo. Si el alumno no existe o es ambiguo, no se guarda nada.

## Imágenes
Los textos son Markdown. Un dibujo se exporta como SVG, se mete en un `.zip` junto al JSON y se referencia con `![descripción](lewis.svg)`. Máx. 500 KB por SVG, sin `<script>` ni eventos. Sin `siunitx` ni TikZ: las unidades van como texto. Coma decimal en fórmulas: `{,}` (p. ej. `$46{,}1$`).

## Qué comprueba la importación
Antes de guardar nada: formato, fórmulas que KaTeX no dibuja, imágenes que faltan, refs repetidas, tema inexistente y alumno de la tarea. Si algo falla, no se guarda nada. Reimportar actualiza por `ref` (nunca duplica) y deja el ejercicio «en revisión», aunque estuviera publicado.
