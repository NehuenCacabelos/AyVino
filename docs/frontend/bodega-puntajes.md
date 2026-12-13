# Panel de Puntajes y Análisis de Bodega (`/bodega/puntajes`)

Documentación viva de la interfaz de puntajes, reseñas y análisis de bodega en el frontend de AyVino.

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
- **Capa de datos y tipos**:
  - `src/frontend/src/features/winery/types/ratings.ts`: contratos TypeScript alineados con `WineryRatingsOverviewDto` (`summary`, `distribution`, `reviewsByWeek`, `topRated`, `mostReviewed`, `latestReviews`, `mostInCellars`).
  - `src/frontend/src/features/winery/api/ratingsApi.ts`: `getRatingsOverview(signal?)` consume `GET /api/wineries/me/ratings-overview` vía `apiClient`.
  - `src/frontend/src/features/winery/hooks/useWineryRatingsOverview.ts`: gestiona `{ data, isLoading, error, reload }` con `AbortController` y protección contra actualizaciones tras desmontar.
- **Tema de gráficos (`ratingsChartTheme.ts`)**: centraliza tokens cromáticos `"Cava Nocturna"` (`gold #fbbf24`, `goldSoft #fde68a`, `wine #9f1239`, `wineDeep #722f37`, `rose #fb7185`, `card #121015`, `border`, `grid`, `textMuted #a18c8c`), fuentes (`serif` y `mono`) y el estilo `ratingsChartAxisSx` para ejes y grillas.
- **Página (`WineryRatingsPage.tsx`)**: implementa la estructura base con encabezado editorial, enlace `"← Volver al panel"` a `/bodega/dashboard`, estados de carga (`Skeleton` de MUI), error con `"Reintentar"` (`Alert` + `Button`) y contenedores de secciones.

---

## Dependencia MUI X Charts

- **Paquete instalado**: `@mui/x-charts` (`^9.19.0`, edición comunitaria bajo licencia **MIT**), compatible con `@mui/material` `^9.6.0` y `react` `^19.2.8` sin conflictos de peer dependencies.
- **Por qué solo la edición comunitaria**: AyVino utiliza exclusivamente los componentes gratuitos MIT (`Gauge`, `SparkLineChart`, `BarChart`). No se instalan ni utilizan `@mui/x-charts-pro` ni `@mui/x-charts-premium`, evitando licenciamiento comercial y dependencias innecesarias.

---

## Fila de resumen

Los tres gráficos de resumen viven en `src/frontend/src/features/winery/components/ratings/` (sin reexportarse desde el índice raíz de `features/winery` para mantener `@mui/x-charts` aislado en el chunk diferido de `WineryRatingsPage`). Todos respetan `prefers-reduced-motion: reduce` mediante `skipAnimation`, exponen `aria-label`/`title`/`desc` en español, acompañan los gráficos con cifras visibles en texto y utilizan tooltips oscuros coherentes con `ayvinoTheme`.

- **`RatingsGaugeCard`**:
  - `Gauge` semicircular (`valueMin={0}`, `valueMax={5}`, `startAngle={-90}`, `endAngle={90}`) con arco dorado (`#fbbf24`) y arco de referencia blanco al 8 %.
  - Muestra el promedio en serif con `"/ 5.0"` al centro, `<Rating readOnly precision={0.1} />` y el conteo `"N reseñas de la comunidad"`.
  - Si `averageRating` es `null` (menos de 5 reseñas), el gauge marca `0` y muestra `"Aún sin valoración"` junto a `"Aguardando primeras catas"` o `"N reseñas registradas"`.
- **`ReviewsTrendCard`**:
  - Muestra el total de los últimos 30 días (`reviewsLast30Days`) con la leyenda `"reseñas en los últimos 30 días"` y un `SparkLineChart` dorado con área sobre `reviewsByWeek` (últimas 12 semanas), cuyo tooltip formatea cada punto como `"Semana del DD mes"`.
  - Si no hay actividad en las últimas 12 semanas, renderiza un estado vacío sobrio.
- **`RatingsDistributionCard`**:
  - `BarChart` horizontal (`height={220}`) ordenado de `5★` a `1★` con barras doradas redondeadas, etiqueta numérica exterior (`barLabel="value"`), grilla vertical suave y resumen textual de conteos por estrella.
  - Cuando el total es `0`, muestra el estado vacío acorde a la estética `"Cava Nocturna"`.
- **Responsive**: en `lg` ocupa 3 columnas en una fila (`size={{ xs: 12, md: 6, lg: 4 }}`), en `md` 2 columnas y en móvil 1 columna.


