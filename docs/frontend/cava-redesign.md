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

## Tests
- Suite unitaria en `src/frontend/tests/cavaComponents.test.tsx` (5 tests con Vitest + Testing Library).
