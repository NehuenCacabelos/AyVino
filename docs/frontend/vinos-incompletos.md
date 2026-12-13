# Vinos Incompletos (Frontend)

Documentación viva del flujo de validación mínima al publicar, el diálogo de datos faltantes y el seguimiento de etiquetas incompletas en el panel de bodega.

## Obligatorios del alta

- **Campos exigidos al publicar (`isNewMode` en `WineDetailView.tsx`, `handlePublish`)**:
  1. **Nombre del vino** (`draftName.trim()`)
  2. **Tipo de vino** (`draftType`)
  3. **Uva** (`activeVintageDraft.blend.length > 0`, además de validar cepa elegida, porcentajes mayores a `0` y suma exacta `100 %`)
  4. **Año de la primera cosecha** (`1800–2100`, 4 dígitos)
- **Feedback visual**:
  - En modo alta (`isNewMode`), se muestra `*` junto a Nombre del vino, Tipo de vino, Cosecha y Composición Varietal, además de la leyenda `"* Obligatorio"`.
  - Si falta alguno o el año está fuera de `1800–2100`, se resaltan los campos con error (`border-rose-500 ring-1 ring-rose-500`), se hace scroll al primer campo con error (`scrollIntoView?.()`) y se notifica el faltante vía toast (`"Completá los campos obligatorios: ..."` o `"El año debe estar entre 1800 y 2100."`).
  - Al agregar o editar una uva en el corte, el estado `validationErrors.grapes` se limpia automáticamente.
- **Edición existente (`!isNewMode`)**: no exige uvas al guardar, permitiendo guardar avances parciales (inclusive en vinos comunitarios reclamados).

## Diálogo de datos incompletos

Al presionar `"Publicar etiqueta"` en el alta (`isNewMode`) luego de superar los campos obligatorios, `WineDetailView.tsx` evalúa los datos opcionales con `getMissingWineData(...)` (`features/wines/utils/wineCompletenessUtils.ts`), manteniendo alineación exacta de claves y orden con `WineCompletenessCalculator` del backend:

| Orden | Clave | Etiqueta en UI | Criterio en alta |
| --- | --- | --- | --- |
| 1 | `description` | `Descripción` | Descripción vacía o solo espacios |
| 2 | `image` | `Foto` | Sin imagen seleccionada ni previa |
| 3 | `alcohol` | `Graduación` | Sin graduación alcohólica cargada |
| 4 | `serving` | `Servicio` | Sin temperatura mínima efectiva |
| 5 | `aging` | `Guarda` | Sin consejo de guarda resuelto |
| 6 | `pairings` | `Maridajes` | Sin maridajes asociados |
| 7 | `oak` | `Crianza` | Sin ajuste manual en perfil sensorial |
| 8 | `persistence` | `Persistencia` | Sin ajuste manual en perfil sensorial |

- *(Las claves `year` -> `Año` y `grapes` -> `Uva` forman parte de `WINE_DATA_KEY_LABELS`, pero no aparecen en este diálogo porque son obligatorias antes de este paso. `body`, `tannins`, `acidity` y `fruit` se calculan desde las uvas.)*
- **Comportamiento**:
  - Si faltan datos opcionales, se abre el `Dialog` `"Datos incompletos"` listando los faltantes en orden.
  - `"Completar ahora"` cierra el diálogo y, si entre los faltantes hay ejes sensoriales (`oak` / `persistence`), activa el `Alert` del bloque sensorial y desplaza hasta él.
  - `"Publicar igual"` confirma la publicación con `skipIncompleteDataCheck: true`.
  - Si no falta ningún dato opcional, publica directamente sin diálogo. En edición (`!isNewMode`) este diálogo nunca se abre.

