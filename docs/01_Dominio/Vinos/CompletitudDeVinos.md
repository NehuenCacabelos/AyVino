# Completitud de Vinos

Documentación de dominio sobre las reglas de datos mínimos exigidos en el alta oficial y la completitud calculada en el catálogo de bodega.

## Datos obligatorios del alta oficial

En `WineService.CreateAsync`, cuando el alta corresponde a un vino oficial (`dto.WineryId.HasValue`), se exige antes de crear la etiqueta y su primera cosecha:

1. **Nombre del vino** (`dto.Name`) y **Tipo de vino** (`dto.WineType`) válidos.
2. **Año de la primera cosecha** (`dto.FirstVintage.Year`): obligatorio y comprendido entre `1800` y `2100`.
3. **Uvas de la primera cosecha** (`dto.FirstVintage.Grapes`): al menos una uva declarada (sin duplicados, con cepas existentes y cada porcentaje en `(0, 100]`).
4. **Suma exacta de porcentajes**: la suma de porcentajes de las uvas debe totalizar `100 %` (tolerancia `±0,01`).

Cualquier incumplimiento devuelve `ValidationException` (`400 Bad Request`) con mensaje explícito en español.

### Excepción del alta comunitaria
Cuando `dto.WineryId` es `null` (vino cargado por un usuario común de la comunidad), las reglas de año obligatorio, uvas obligatorias y suma exacta de `100 %` **no aplican** (únicamente se valida que la suma de uvas informadas no supere `100 %`). La edición posterior y el agregado de cosechas sueltas tampoco exigen estas reglas de creación inicial para permitir guardar avances parciales.

## Qué se considera incompleto

La calculadora pura `WineCompletenessCalculator` evalúa los faltantes **en memoria al consultar el catálogo** (sin migraciones ni columnas persistidas) usando el siguiente orden fijo de claves:

| Orden | Clave (`string`) | Nivel | Criterio de dato faltante |
| --- | --- | --- | --- |
| 1 | `year` | Cosecha | `year` nulo (ej. vino comunitario reclamado sin año) |
| 2 | `grapes` | Cosecha | Sin uvas asociadas (`wine_grapes` vacío) |
| 3 | `description` | Vino | `description` nula o solo espacios |
| 4 | `image` | Cosecha | `image_id` nulo |
| 5 | `alcohol` | Cosecha | `alcohol_content` nulo |
| 6 | `serving` | Cosecha | `serving_temperature` nulo |
| 7 | `aging` | Cosecha | `aging_advice` nulo o solo espacios |
| 8 | `pairings` | Vino | Sin registros en `wine_pairings` |
| 9 | `oak` | Cosecha | Sin valor manual (`oak IS NOT NULL`) en `wine_vintage_sensory` |
| 10 | `persistence` | Cosecha | Sin valor manual (`persistence IS NOT NULL`) en `wine_vintage_sensory` |

- **Ejes sensoriales calculados**: `body`, `tannins`, `acidity` y `fruit` **no cuentan** como datos faltantes porque se derivan automáticamente de las uvas.
- **Cosechas rechazadas (`ApprovalStatus = Rejected`)**: no cuentan ni sus faltantes se propagan a `MissingData` del vino.
- **Nivel vino**: `MissingData` es la unión sin duplicados de los faltantes del vino y de todas sus cosechas no rechazadas, ordenada según la tabla superior. `IsComplete` es `true` únicamente cuando `MissingData` queda vacío.

## Cálculo en el catálogo

- `GET /api/wineries/me/catalog` (`WineryCatalogService.GetMyCatalogAsync`) consulta los conteos de maridajes (`wine_pairings`) y banderas sensoriales manuales (`wine_vintage_sensory`) únicamente para los vinos y cosechas seleccionados.
- El endpoint agrega `missingData` por cosecha, `missingData` e `isComplete` por vino, y `labelsIncomplete` dentro de `totals`.
- **Límite de 200 vinos (`MaxCatalogWines`)**: `LabelsIncomplete` se calcula sobre los vinos devueltos en la consulta (tope de `200` etiquetas). Si `hasMore` es `true`, `labelsIncomplete` refleja un conteo parcial acotado a esas `200` etiquetas.
- Los endpoints del catálogo público (`/{id}/public` y `/{id}/catalog`) no exponen ni modifican estos campos.

