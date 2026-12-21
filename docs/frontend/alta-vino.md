# Alta de Vino de Bodega (`/bodega/vinos/nuevo`)

Documentación viva de la plantilla de alta de vino de bodega (`WineryNewWinePage` → `WineDetailView` con `isNewMode={true}`).

## Elementos ocultos en el alta

Cuando `isNewMode` es `true`, la etiqueta aún no existe en la plataforma ni posee interacciones comunitarias. Para evitar controles sin sentido o confusión visual, no se renderizan los siguientes bloques (a diferencia de deshabilitarlos):

1. **Calificación en la tira de especificaciones técnicas**: se oculta el bloque de `Calificación` ("Sin calificar" / promedio). Se mantienen `Graduación`, `Servicio` y `Guarda`.
2. **Botones de acción principales**: se oculta el bloque completo que agrupa `Guardar en cava`, `Escribir reseña` / `Editar reseña` y `Compartir ficha`.
3. **Selector de añadas disponibles**: se oculta la sección completa (`Añadas disponibles`, chips de añada y botón `+ Añada`) porque el alta publica una única cosecha (el campo `Año de cosecha` se mantiene y las añadas adicionales se agregan luego desde la ficha).
4. **Sección de reseñas (`#reviews-editorial-section`)**: se oculta toda la sección "Reseñas de la comunidad" (resumen de calificaciones, filtros y listado de reseñas).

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

## Perfil sensorial

1. **Sin valores inventados**: `buildSensoryAttributes` (`sensoryUtils.ts`) elimina el fallback por tipo para vinos reales, edición y alta. La prioridad es:
   - Manual (`source: 'Winery'`, solo en edición/alta)
   - Calculado (`preview` en edición/alta o respuesta del servidor con `source != 'None'` en lectura)
   - Sin dato (`value: null`, `source: 'None'`)
   - `getTypeSensoryFallback` queda restringido exclusivamente a vinos editoriales de demostración.
2. **Radar y controles MUI**:
   - Los ejes en `null` se dibujan en el centro (`0`) del radar SVG sin generar valores artificiales.
   - En edición y alta, la lista muestra `"Sin cargar"` cuando `value === null`, y los controles deslizantes utilizan `@mui/material/Slider` (`min={1}`, `max={5}`, `step={0.1}`), posicionados atenuados en el mínimo hasta ser modificados manualmente.
   - En lectura de vinos reales sin dato se mantiene `"—"` / `"Pendiente de cata"`.
3. **Fruta calculada desde las uvas**: `fruit` muestra la leyenda `"Calculado desde las uvas: X,X"` igual que `body`, `tannins` y `acidity`. La acción `"Restablecer"` retorna al valor calculado en esos 4 ejes y a `"Sin cargar"` en `Crianza` y `Persistencia`. La fruta calculada no se persiste como manual salvo que la bodega modifique el slider.
4. **Aviso en tres pasos y confirmación al publicar (solo alta)**:
   - **Al abrir el alta**: no se muestra el `Alert` de ejes faltantes; en su lugar se muestra una línea fija (`Typography` `variant="caption"`, `color="text.secondary"`): `"Cuerpo, taninos, acidez y fruta se calculan al elegir las uvas. Crianza y persistencia las completás vos."`.
   - **Al publicar con ejes pendientes**: en `isNewMode`, al presionar `"Publicar etiqueta"` se abre el `Dialog` de MUI (`"Perfil sensorial incompleto"`) con `"Completar ahora"` y `"Publicar igual"`. Si los 6 ejes tienen valor, publica directamente.
   - **Tras elegir `"Completar ahora"`**: se activa `showSensoryPendingAlert` (`true`), se cierra el diálogo, se desplaza al bloque sensorial y se muestra el `Alert` (`severity="info"`) con la lista de ejes pendientes; este `Alert` se oculta automáticamente en render cuando no quedan ejes pendientes.
5. **Orden de publicación y detección de etiqueta existente**:
   - En `/bodega/vinos/nuevo`, el botón `"Publicar etiqueta"` se ubica al final de toda la plantilla, debajo de `"Descripción & Terruño"`.
   - Al crear un vino oficial en `WineRepository.CreateWithFirstVintageAsync`, la detección de duplicados (`WINE_EXISTS_ADD_VINTAGE` / `WINE_VINTAGE_DUPLICATE`) compara por bodega, nombre normalizado, tipo de vino **y uva principal (`MainGrapeId`)** (o candidatos sin uvas). Si existe una etiqueta homónima de otra variedad principal (por ejemplo, Malbec vs Pinot Noir), se crea la nueva etiqueta directamente sin pedir confirmación.

## Edición de bodega por administrador

- En `/admin/vinos/:wineId` (`RealWineEditView` → `WineDetailView` con usuario `Admin`), el modo edición permite modificar la bodega elaboradora del vino:
  - Seleccionar una bodega oficial registrada (`wineryId`, convirtiendo un vino comunitario en `Official`), o
  - Mantener/desvincular como vino comunitario (`wineryId: null`) y editar `wineryNameText` en texto libre.



