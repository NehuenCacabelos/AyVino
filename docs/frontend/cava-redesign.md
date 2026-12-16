# Rediseño y Refactorización de la Vista `/cava`

## Resumen de Cambios

La vista `/cava` ([CavaPage.tsx](../../src/frontend/src/pages/CavaPage.tsx)) fue refactorizada siguiendo la estética editorial de AyVino y migrada a primitivos de `@mui/material` (`ayvinoTheme`).

### 1. Encabezado (`VaultHeader`)
- Título dinámico: `"Cava personal de {usuario}"` (priorizando `name` con fallback a `username` y prefijo de `email`).
- Subtítulo aclaratorio sobre el control de stock y puntuación al descorchar.
- Implementado íntegramente con `Box`, `Stack`, `Typography` y `Button` de MUI.

### 2. Métricas Vitales (`VaultVitals`)
- **Total en Cava**: incluye explícitamente el desglose de **Rosados** (`roseCount`) junto a Tintos, Blancos, Espumantes y Otros.
- **Varietal Dominante**:
  - Cálculo sobre **botellas físicas totales** (`units`) con uva declarada.
  - Muestra todas las cepas presentes (agrupa en `"Otros"` recién a partir de más de 6 varietales distintos).
  - Barra apilada en MUI con `Tooltip` por segmento y paleta de colores dinámica por tipo de vino (borgoña para tintos, verde-amarillo para blancos, salmón/rosa para rosados, dorado para espumantes).
- **Añada Más Antigua (Interactiva)**:
  - Leyenda explícita con el vino o los vinos empatados en el año más antiguo (`"Vino A y Vino B"` / `"Vino A y X más"`).
  - Al hacer clic (`CardActionArea`), limpia filtros activos si los hubiera, hace scroll suave hacia la grilla y resalta temporalmente las tarjetas correspondientes.

### 3. Sección "Tus botellas" y Filtros (`VaultTabs`)
- Eliminado el texto redundante bajo el título.
- Barra de filtros nativa con componentes MUI (`Chip` para Color/Tipo: Todos, Tinto, Blanco, Rosado, Espumante; `Select` para Uva/Varietal, Añada y Ordenamiento por año).

### 4. Grilla Estandarizada (`DashboardWineCard` en modo `cava`)
- Reemplaza la tarjeta anterior por `DashboardWineCard` (`mode="cava"`), ocultando el botón de favorito, mostrando el badge de stock (`N botellas`) y reemplazando `"Añadir a Cava"` por `"Descorchar"`.

### 5. Modal Minimalista de Descorche (`CavaUncorkDialog`)
- Construido con `Dialog`, `Rating` (`precision={0.5}` + valor numérico), `TextField`, `IconButton` y `Alert` de MUI.
- Selector de cantidad de botellas a descontar del stock. Cuando el stock llega a `0`, el vino se retira inmediatamente de la grilla con notificación.
- **Control de reseñas duplicadas**: consulta `getMyVintageReview(vintageId)`. Si el usuario ya calificó esa añada previamente, muestra su reseña en modo solo lectura con el mismo formato de `WineDetailView` y descorcha el stock sin enviar ni sobrescribir la calificación existente.

### 6. Modal de Alta de Vino / Botella (`QuickAddBottleModal`)
- Adaptado a dos contextos mediante `mode: 'cava' | 'catalog'`:
  - **`mode="cava"`**: título `"Agregar botella a mi cava"`, selector de cantidad `- 1 +` en MUI, sin switch redundante, botón `"Guardar en mi cava"`. Disparado desde `+ Agregar botella` en `VaultHeader`.
  - **`mode="catalog"`**: título `"Cargar nuevo vino al catálogo"`, oculta el banner de catálogo, pre-carga `initialName` desde la búsqueda sin resultados (`?q=...`), muestra el `Switch` `"Sumar también a mi cava personal"` (desplegando el selector de cantidad recién al activarlo) y botón `"Cargar vino"` / `"Cargar y sumar a cava"`.
- **Prevención de duplicados**: verifica `/wines/check-duplicate` y, ante coincidencia exacta de etiqueta, bodega y añada, bloquea la creación de un nuevo registro y vincula directamente al vino existente (impactando únicamente el stock en `user_cellar`).
- Rediseñado íntegramente con MUI (`Dialog` con `borderRadius: '8px'`, `Autocomplete`, `TextField`, `ToggleButtonGroup` para tipo de vino, dropzone compacto con thumbnail y botones rectangulares con `borderRadius: '6px'`).

## Tests
- Suite unitaria en `src/frontend/tests/cavaComponents.test.tsx` (10 tests con Vitest + Testing Library).
