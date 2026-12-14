# Panel de Puntajes y Análisis de Bodega (`/bodega/puntajes`)

Documentación viva de la interfaz estadística de puntajes, reseñas y presencia en cavas en el frontend de AyVino.

---

## Ajustes del dashboard

Como parte de la limpieza editorial y jerarquía visual de `/bodega/dashboard`:

- **Encabezado del dashboard (`WineryDashboardPage.tsx`)**: se eliminó el botón `+ Nueva etiqueta` y su contenedor de acciones en la cabecera para evitar redundancia con la tarjeta de acceso rápido principal, manteniendo intacto el flujo de creación desde `WineryQuickActions` y `WineryRecentWines`, así como el botón equivalente en `/bodega/catalogo` (`WineryCatalogPage.tsx`).
- **Accesos Rápidos (`WineryQuickActions.tsx`)**:
  - Se removió el subtítulo lateral `"Operaciones de Cava"` a la derecha de `"Accesos Rápidos"`.
  - Se incorporó un realce sutil (`highlight: true`) exclusivo para la tarjeta `"Publicar etiqueta"` (`bg-[#1a1114]`, `border-rose-900/40`, `hover:border-rose-700/50` y pie `"Ingresar"` en `text-rose-300/80 group-hover:text-rose-200`), manteniendo el resto de las tarjetas sin cambios.

---

## Arquitectura de la vista

- **Ruta y control de acceso**: `/bodega/puntajes` registrada en `src/frontend/src/routes/AppRoutes.tsx` como ruta hija de `/bodega` bajo `ProtectedRoute` (`allowedRoles={['Winery', 'Admin']}`) y `WineryLayout`. La vista `WineryRatingsPage` se carga de forma diferida con `React.lazy` + `Suspense` para aislar el peso de `@mui/x-charts` fuera del bundle principal.
- **Navegación desde el Dashboard**: en `WineryKpiRibbon.tsx`, la tarjeta `"Puntaje Global"` actúa como `<Link to="/bodega/puntajes">` con `aria-label="Ver análisis de puntajes"` cuando `isWineryApproved` es `true`, y permanece estática mientras la bodega no está aprobada.
- **Capa de datos y tipos (sin cambios adicionales de backend)**:
  - `src/frontend/src/features/winery/types/ratings.ts`: contratos TypeScript alineados con `WineryRatingsOverviewDto`.
  - `src/frontend/src/features/winery/api/ratingsApi.ts`: `getRatingsOverview(signal?)` consume `GET /api/wineries/me/ratings-overview` vía `apiClient`.
  - `src/frontend/src/features/winery/api/wineryCatalogApi.ts`: `getMyCatalog(signal?)` consume `GET /api/wineries/me/catalog` para enriquecer el total de etiquetas publicadas (`totals.labels`).
  - `src/frontend/src/features/winery/hooks/useWineryRatingsOverview.ts`: consulta ambas fuentes en paralelo con `Promise.allSettled` y `AbortController`, devolviendo `{ data, catalog, isLoading, error, reload }` (si falla el catálogo complementario, preserva la vista principal con `catalog = null`).
- **Helpers puros (`ratingsHelpers.ts`)**: `resolveRankingTab`, `computeLatestWeekComparison`, `getStableRankingRowHeightPx`, `formatWeekAxisLabel`, `formatWeekTooltip`, `getAxisMax`, `getLeaderIndexes`.
- **Tema de gráficos (`ratingsChartTheme.ts`)**: centraliza la paleta sobria `"Cava Nocturna"` (`card #121015`, `track #1c1c22`, `baseline #2a2a30`, `champagne #fde68a`, `gold #b48c36`, `wine #a24a55`, `wineAvatar #722f37`, `rose #fda4af`, `starEmpty #404040`), fuentes (`serif` y `mono`), títulos de card (`ratingsCardTitleSx`) y estilos de ejes (`ratingsChartAxisSx`).
- **Página (`WineryRatingsPage.tsx`)**: implementa el encabezado editorial (`← Volver al panel`, título en serif `Puntajes y reseñas`), skeletons de carga, `Alert` de error con `"Reintentar"` y 2 filas limpias:
  - **Fila 1 (`0.9fr / 1.6fr` en `lg+`)**: `RatingsGaugeCard` + `ActivityTrendCard`.
  - **Fila 2 (`1.5fr / 1fr` en `lg+`)**: `RatedWinesRankingCard` (con 3 pestañas, incluida `"En cavas"`) + `LatestReviewsCard`, ambas con la **misma altura** en escritorio (la columna derecha iguala el alto natural del ranking y habilita desplazamiento vertical interno si las reseñas superan ese espacio).

---

## Dependencia MUI X Charts

- **Paquete instalado**: `@mui/x-charts` (`^9.19.0`, edición comunitaria bajo licencia **MIT**), compatible con `@mui/material` `^9.6.0` y `react` `^19.2.8` sin conflictos de peer dependencies.
- **Componentes utilizados**: exclusivamente módulos MIT gratuitos (`Gauge`, `LineChart`). No se utilizan paquetes Pro ni Premium.

---

## Paleta y reglas visuales

La vista `/bodega/puntajes` sigue una estética sobria sin colores saturados, derivada de los tokens existentes en `src/frontend/src/styles/global.css`, `ayvinoTheme.ts`, `DashboardWineCard` y `WineryKpiRibbon`.

| Token | Hex / Valor | Rol exclusivo | Origen en el proyecto |
|---|---|---|---|
| `card` | `#121015` | Fondo de tarjetas | Cards de `WineryKpiRibbon` / `WineryQuickActions` |
| `border` | `rgba(255,255,255,0.1)` | Borde perimetral de tarjetas y miniaturas | `WineryKpiRibbon` (`border-white/10`) |
| `track` | `#1c1c22` | Arco de referencia del gauge y riel de `LinearProgress` | `global.css` (`--color-surface-2` / `--color-dark-high`) |
| `baseline` | `#2a2a30` | Línea base y scrollbar sutil | Escala neutra oscura derivada de `--color-dark-highest` |
| `grid` | `rgba(255,255,255,0.06)` | Grillas sutiles y divisores | `ayvinoTheme.palette.divider` / bordes sutiles |
| `textPrimary` | `#f5f5f5` | Títulos, KPIs principales, nombres de vinos y usuarios | `ayvinoTheme.palette.primary.contrastText` |
| `textBody` | `#d4d4d4` | Comentarios y comparativas | Neutral 300 |
| `textSecondary` | `#a3a3a3` | Títulos de cards, etiquetas de ejes, botellas y enlaces | `global.css` / Neutral 400 |
| `textMuted` | `#737373` | Subtítulos, notas, puestos `2+`, fechas relativas | Neutral 500 |
| `champagne` | `#fde68a` | **Puntaje y líderes**: arco del gauge (opacidad 0,9), estrellas llenas, conteo de reseñas en ranking y puesto 1 | `global.css` (`--color-cava-champagne`) / `ayvinoTheme.palette.secondary.light` |
| `gold` | `#b48c36` | **Actividad y progreso**: línea/área semanal y barra fina de progreso en ranking | `global.css` (`--color-gold`) / `ayvinoTheme.palette.secondary.dark` |
| `wine` | `#a24a55` | Presencia en cavas: barra de progreso en solapa `En cavas` e indicador de tabs | Variante desaturada de `--color-wine-bordeaux` |
| `wineAvatar` | `#722f37` | Fondo de `Avatar` en reseñas | `global.css` (`--color-wine-bordeaux`) / `ayvinoTheme.palette.primary.main` |
| `rose` | `#fda4af` | Iniciales de `Avatar` y texto de pestaña activa | Escala `rose-300` sobria |
| `starEmpty` | `#404040` | Estrellas vacías en `Rating` | Neutral 700 |
| `thumbBg` | `#1c1917` | Fondo de miniatura sin foto | `global.css` (`--color-earth-900`) |

---

## Fila 1: Puntaje global y Actividad

- **`RatingsGaugeCard`**:
  - `Gauge` semicircular amplio (`height={215}`, `innerRadius="85%"`, `outerRadius="100%"`, `cornerRadius="50%"`) con arco de valor en `champagne` y referencia en `track`.
  - Centro protagonista con promedio en serif grande (`3.25rem` en desktop, `2.75rem` en móvil) + `"/ 5.0"` (`0.95rem`), `<Rating readOnly precision={0.1} />` ampliado (`1.4rem`) y `"N reseñas"`. Sin valoración oficial (`< 5` reseñas), muestra `"Aún sin valoración"`.
- **`ActivityTrendCard`**:
  - KPI principal: `reviewsLast30Days` (`"reseñas en los últimos 30 días"`).
  - Comparativa semanal calculada sobre `reviewsByWeek`: última semana frente a la semana anterior (`▲ X más / ▼ X menos / Igual que la semana anterior`).
  - KPIs secundarios: `totalReviews` (`"reseñas en total"`) y `reviewedWines` (`de totals.labels` cuando `catalog` está cargado y es consistente) `"etiquetas con reseñas"`.
  - Gráfico inferior **`LineChart`** (`height={152}`, área + línea + puntos) con las 12 semanas visibles en el eje X (`"D/M"` en escritorio y semanas alternadas + actual en `< sm` para evitar truncamiento) y eje Y entero (`tickMinStep: 1`).

---

## Fila 2: Ranking unificado (`En cavas`) y Últimas reseñas alineadas

- **`RatedWinesRankingCard`**:
  - Unifica **3 pestañas** en una sola tarjeta: `"Mejor puntuados"` | `"Más reseñados"` | `"En cavas"`.
  - Cada pestaña muestra su leyenda contextual propia (`"Solo vinos con al menos 5 reseñas"` / `"Ningún vino llegó a 5 reseñas, así que no hay promedio todavía."` únicamente en `"Mejor puntuados"`, `"Etiquetas ordenadas por cantidad de reseñas recibidas"` en `"Más reseñados"` y `"Etiquetas más guardadas por la comunidad (usuarios y botellas)"` en `"En cavas"`).
  - La pestaña inicial se deriva con `resolveRankingTab(selected, topRated, mostReviewed, mostInCellars)` sin `useEffect`.
  - En `"En cavas"` consume `mostInCellars` (hasta 10 etiquetas) mostrando miniatura, tipo, añada, cantidad de **`cavas` (`usersCount`)** y **`botellas` (`bottlesCount`)**, con barra proporcional en `wine` (`#a24a55`). Se muestran exclusivamente totales agregados, preservando la privacidad de usuarios.
- **`LatestReviewsCard` y estabilidad de Fila 2**:
  - En `lg+`, `WineryRatingsPage` fija la altura de la Fila 2 usando `getStableRankingRowHeightPx(data)` (calculada a partir de la pestaña más larga entre las 3 solapas del ranking, entre `380px` y `640px`), de modo que ni `RatedWinesRankingCard` ni `LatestReviewsCard` cambien de tamaño al alternar entre `"Más reseñados"`, `"En cavas"` y `"Mejor puntuados"`. Ambas tarjetas usan scroll vertical interno (`flex: 1; min-height: 0; overflow-y: auto`) cuando sus elementos superan esa altura (`maxHeight: 440px` en `< lg`). Si `totalReviews > 10`, `LatestReviewsCard` añade al pie `"Mostrando las 10 reseñas más recientes de N"`.
