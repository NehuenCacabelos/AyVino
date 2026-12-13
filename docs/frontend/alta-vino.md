# Alta de Vino de Bodega (`/bodega/vinos/nuevo`)

Documentación viva de la plantilla de alta de vino de bodega (`WineryNewWinePage` → `WineDetailView` con `isNewMode={true}`).

## Elementos ocultos en el alta

Cuando `isNewMode` es `true`, la etiqueta aún no existe en la plataforma ni posee interacciones comunitarias. Para evitar controles sin sentido o confusión visual, no se renderizan los siguientes bloques (a diferencia de deshabilitarlos):

1. **Calificación en la tira de especificaciones técnicas**: se oculta el bloque de `Calificación` ("Sin calificar" / promedio). Se mantienen `Graduación`, `Servicio` y `Guarda`.
2. **Botones de acción principales**: se oculta el bloque completo que agrupa `Guardar en cava`, `Escribir reseña` / `Editar reseña` y `Compartir ficha`. Se mantiene el selector de añadas disponibles.
3. **Sección de reseñas (`#reviews-editorial-section`)**: se oculta toda la sección "Reseñas de la comunidad" (resumen de calificaciones, filtros y listado de reseñas).

Fuera de `isNewMode` (vista pública, vista de dueño y edición de un vino existente), todos estos elementos conservan su comportamiento habitual.

## Campos técnicos de la cosecha

En edición y alta (`WineDetailView.tsx`), la tira de especificaciones técnicas utiliza controles estructurados de Material UI (`TextField`, `Select`, `MenuItem`, `InputAdornment`):

1. **Graduación alcohólica**: `TextField` decimal (`inputMode="decimal"`) con adorno `% vol.`. Acepta coma o punto hasta 2 decimales, en el rango `0–99,99`. Muestra error inline si el formato o rango es inválido.
2. **Temperatura de servicio (rango)**: dos `TextField` enteros (`Mín.` y `Máx.`) con adorno `°C` en el rango `0–30`.
   - `Mín.` es obligatorio si se indica `Máx.`; `Máx.` es opcional (dejarlo vacío representa una temperatura única). `Máx. < Mín.` se marca como error.
   - Si no hay override manual/guardado (`servingOverride === null`), se deriva en render la sugerencia por tipo de vino desde `servingTemperatureUtils.ts`:
     - `Red`: `16–18 °C`
     - `White`: `8–10 °C`
     - `Rose`: `8–10 °C`
     - `Sparkling`: `6–8 °C`
     - `Orange`: `10–12 °C`
   - Mientras el valor provenga de la sugerencia, se muestra la ayuda `"Sugerido según el tipo de vino. Podés modificarlo."`. Al editar cualquiera de los dos campos pasa a override manual y los cambios de tipo dejan de pisarlo.
   - Al guardar/publicar se envían `servingTemperature` (mínimo) y `servingTemperatureMax` (máximo o `null`).
3. **Guarda**: `TextField` entero (`1–99`) + `Select` de unidad (`Años` / `Meses`, por defecto `Años`).
   - Se persiste en `agingAdvice` con formato canónico (`"{n} mes"`, `"{n} meses"`, `"{n} año"`, `"{n} años"`).
   - Al editar una cosecha existente con texto libre antiguo que no coincide con el formato canónico, el campo arranca vacío mostrando `"Texto anterior: …"` debajo; si no se carga un nuevo valor, al guardar se conserva el texto anterior sin perder información.
4. **Modo lectura**: los valores nulos se renderizan como `"—"` (sin valores inventados por defecto). Formatos de lectura: `14,5 % vol.`, `16 °C` o `16–18 °C`, y guarda resumida vía `getConciseAging`.

