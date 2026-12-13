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
