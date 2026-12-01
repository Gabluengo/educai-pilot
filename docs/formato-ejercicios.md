# Formato del archivo de ejercicios (versión 1)

Archivo JSON que entrega la skill y acepta `/profesor/importar`. Esquema exacto: `src/lib/exercise-schema.ts`. Ejemplo: `examples/ejercicios-ejemplo.json`.

| Campo | Valores |
|---|---|
| `formato` | `1` |
| `asignatura` | slug de la asignatura, p. ej. `quimica-2bach-es` |
| `ejercicios[].ref` | identificador único, p. ej. `Q2B-T3-001` (si ya existe, no se sobrescribe) |
| `tema` | número de tema (1–12) |
| `tipo` | `problema`, `cuestion`, `formulacion` |
| `dificultad` | 1 básico, 2 medio, 3 nivel PAU |
| `origen` | `{"tipo":"ia"}`, `{"tipo":"propio"}` o `{"tipo":"pau","comunidad","anio","convocatoria","ejercicio"}` |
| `comprobacion` | `coincide` / `no coincide` (si las dos resoluciones de la skill difieren, llega marcado) |
| `apartados[].respuesta` | `{"tipo":"numerica","valor","unidad","margen_pct"}`, `{"tipo":"opcion","opciones":[...],"correcta":índice}` o `{"tipo":"abierta"}` |
| `apartados[].pistas` | hasta 3, de menos a más ayuda |

Fórmulas entre `$...$` con KaTeX; ecuaciones químicas con mhchem, p. ej. `$\ce{2H2 + O2 -> 2H2O}$` (en JSON, la barra se duplica: `\\ce`).
En temas casi sin cálculo (como el 3) usa sobre todo `opcion` para que la comprobación automática funcione.
