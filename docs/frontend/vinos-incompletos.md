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

## Filtro de datos pendientes

- **Tipos (`features/winery/types/catalog.ts`)**:
  - `WineryCatalogVintageDto.missingData: string[]`
  - `WineryCatalogWineDto.missingData: string[]` y `isComplete: boolean`
  - `WineryCatalogTotalsDto.labelsIncomplete: number`
- **Filtrado puro (`features/winery/utils/catalogUtils.ts`)**:
  - `CatalogFilterCriteria` incorpora `dataStatus?: 'All' | 'Incomplete'`.
  - Cuando `dataStatus === 'Incomplete'`, `filterAndSortCatalogWines` conserva únicamente etiquetas con `isComplete === false`, combinándose de forma acumulativa con búsqueda, tipo, uva, año, estado de añada y orden.
- **Toolbar y URL (`WineryCatalogToolbar.tsx` y `WineryCatalogPage.tsx`)**:
  - Nuevo `<select>` con `aria-label="Filtrar por completitud de datos"` y opciones `"Todos"` (`All`) y `"Con datos pendientes"` (`Incomplete`).
  - Sincronizado con `URLSearchParams` mediante el parámetro `datos=incompletos` usando `{ replace: true }`. Cualquier otro valor o ausencia equivale a `All` y omite `datos` de la URL.
  - Al cambiar `datos` se reinicia `pagina` a `1`; `hasActiveFilters` y `"Restablecer"` incluyen este filtro.
- **Estado vacío positivo (`WineryCatalogEmptyState.tsx`)**:
  - Si `datos=incompletos` es el único filtro activo, hay etiquetas en el catálogo y ninguna está incompleta, se muestra `"Todos tus vinos tienen sus datos completos."` junto al botón `"Quitar filtro"`. Si hay otros filtros combinados sin coincidencias, se conserva el estado vacío estándar.



## Card del dashboard

- **Componente (`WineryQuickActions.tsx`) y página (`WineryDashboardPage.tsx`)**:
  - Recibe `incompleteCount={catalog?.totals.labelsIncomplete}`.
  - Cuando `incompleteCount > 0`, agrega una 4ta card `"Vinos con datos pendientes"` (insignia `"Catálogo"`, ícono `ClipboardList` en tono ámbar, MUI `Badge` con `max={99}`, pie `"{n} para completar"`, `aria-label` con la cantidad y enlace directo a `/bodega/vinos?datos=incompletos`).
  - La grilla pasa de 3 columnas (`md:grid-cols-3`) a `grid-cols-1 md:grid-cols-2 lg:grid-cols-4` con clases completas estáticas de Tailwind.
  - Si `incompleteCount` es `0` o `undefined`, la card no se renderiza y el bloque conserva sus 3 accesos originales.
  - **Alcance del contador**: `totals.labelsIncomplete` proviene de `GET /api/wineries/me/catalog`, por lo que refleja las etiquetas incompletas calculadas dentro del tope operativo de las primeras 200 etiquetas devueltas por el catálogo de bodega.
