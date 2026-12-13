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
