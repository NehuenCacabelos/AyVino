# Cosechas (`wine_vintages`)

Documentación de dominio sobre los campos técnicos de cada cosecha.

## Temperatura de servicio (rango)

La temperatura de servicio se modela con dos columnas enteras opcionales (en °C) sobre la tabla `wine_vintages`:

- `serving_temperature` (`int?`, `ServingTemperature`): temperatura mínima de servicio (o temperatura única cuando `serving_temperature_max` es `null`).
- `serving_temperature_max` (`int?`, `ServingTemperatureMax`): temperatura máxima de servicio opcional.

### Restricciones y reglas de negocio

1. **Rango permitido**: tanto `serving_temperature` como `serving_temperature_max` deben estar entre `0` y `30` °C (o ser `null`).
2. **Coherencia del rango** (validado en capa de servicio con `ValidationException` → HTTP `400` al crear vino con primera cosecha, crear cosecha o actualizar cosecha, y respaldado por `CHECK` en PostgreSQL mediante la migración `M20261213001_AddServingTemperatureMaxToWineVintages`):
   - No se permite especificar `ServingTemperatureMax` sin `ServingTemperature` (`máximo sin mínimo`).
   - Cuando ambos valores están presentes, debe cumplirse `ServingTemperatureMax >= ServingTemperature`.
   - Es válido informar únicamente `ServingTemperature` (`ServingTemperatureMax = null`) para representar una temperatura única.

### Exposición en API

`ServingTemperatureMax` se expone en:
- `CreateWineVintageRequestDto`, `UpdateWineVintageRequestDto` y `WineVintageResponseDto`
- `WineryCatalogVintageDto` (catálogo privado de bodega)
- `WineryPublicCatalogVintageDto` (catálogo público de bodega)
