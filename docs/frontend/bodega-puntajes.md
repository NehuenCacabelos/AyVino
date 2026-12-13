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

