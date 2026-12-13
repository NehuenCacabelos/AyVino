# Alta de Vino de Bodega (`/bodega/vinos/nuevo`)

Documentación viva de la plantilla de alta de vino de bodega (`WineryNewWinePage` → `WineDetailView` con `isNewMode={true}`).

## Elementos ocultos en el alta

Cuando `isNewMode` es `true`, la etiqueta aún no existe en la plataforma ni posee interacciones comunitarias. Para evitar controles sin sentido o confusión visual, no se renderizan los siguientes bloques (a diferencia de deshabilitarlos):

1. **Calificación en la tira de especificaciones técnicas**: se oculta el bloque de `Calificación` ("Sin calificar" / promedio). Se mantienen `Graduación`, `Servicio` y `Guarda`.
2. **Botones de acción principales**: se oculta el bloque completo que agrupa `Guardar en cava`, `Escribir reseña` / `Editar reseña` y `Compartir ficha`. Se mantiene el selector de añadas disponibles.
3. **Sección de reseñas (`#reviews-editorial-section`)**: se oculta toda la sección "Reseñas de la comunidad" (resumen de calificaciones, filtros y listado de reseñas).

Fuera de `isNewMode` (vista pública, vista de dueño y edición de un vino existente), todos estos elementos conservan su comportamiento habitual.
