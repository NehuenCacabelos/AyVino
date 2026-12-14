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
- **Tema de gráficos (`ratingsChartTheme.ts`)**: centraliza la paleta sobria `"Cava Nocturna"` (`card #121015`, `track #1c1c22`, `baseline #2a2a30`, `champagne #fde68a`, `gold #b48c36`, `wine #a24a55`, `wineLight #c46a76`, `wineAvatar #722f37`, `rose #fda4af`, `starEmpty #404040`), fuentes (`serif` y `mono`), títulos de card (`ratingsCardTitleSx`) y estilos de ejes (`ratingsChartAxisSx`).
- **Página (`WineryRatingsPage.tsx`)**: implementa el encabezado editorial (`← Volver al panel` en `text-neutral-400 hover:text-neutral-200`, título en serif `text-neutral-100`, subtítulo en `text-neutral-400`), estados de carga (`Skeleton` de MUI), error con `"Reintentar"` (`Alert` + `Button`) y la grilla de 2 filas (fila 1 de resumen 3 columnas; fila 2 asimétrica `1.7fr / 1fr` con `items-start`).

---

## Dependencia MUI X Charts

- **Paquete instalado**: `@mui/x-charts` (`^9.19.0`, edición comunitaria bajo licencia **MIT**), compatible con `@mui/material` `^9.6.0` y `react` `^19.2.8` sin conflictos de peer dependencies.
- **Por qué solo la edición comunitaria**: AyVino utiliza exclusivamente los componentes gratuitos MIT (`Gauge`, `BarChart`). No se instalan ni utilizan `@mui/x-charts-pro` ni `@mui/x-charts-premium`, evitando licenciamiento comercial y dependencias innecesarias.

---

## Paleta y reglas visuales

La vista `/bodega/puntajes` sigue una estética sobria sin colores saturados, derivada de los tokens existentes en `src/frontend/src/styles/global.css`, `ayvinoTheme.ts`, `DashboardWineCard` y `WineryKpiRibbon`.

| Token | Hex / Valor | Rol exclusivo | Origen en el proyecto |
|---|---|---|---|
| `card` | `#121015` | Fondo de tarjetas | Cards de `WineryKpiRibbon` / `WineryQuickActions` |
| `border` | `rgba(255,255,255,0.1)` | Borde perimetral de tarjetas y miniaturas | `WineryKpiRibbon` (`border-white/10`) |
| `track` | `#1c1c22` | Arco de referencia del gauge y riel de `LinearProgress` | `global.css` (`--color-surface-2` / `--color-dark-high`) |
| `baseline` | `#2a2a30` | Línea base del eje X en la tendencia semanal | Escala neutra oscura derivada de `--color-dark-highest` |
| `grid` | `rgba(255,255,255,0.06)` | Grillas verticales sutiles y divisores | `ayvinoTheme.palette.divider` / bordes sutiles |
| `textPrimary` | `#f5f5f5` | Títulos, números grandes (promedio y 30 días), nombres de vinos y usuarios | `ayvinoTheme.palette.primary.contrastText` |
| `textBody` | `#d4d4d4` | Texto de comentarios en reseñas | Neutral 300 de Tailwind |
| `textSecondary` | `#a3a3a3` | Títulos de cards, etiquetas de ejes, conteos y enlaces vino·año | `global.css` / Neutral 400 |
| `textMuted` | `#737373` | Subtítulos, notas, puestos `2+`, fechas relativas y etiquetas de rango | Neutral 500 |
| `champagne` | `#fde68a` | **Solo para el puntaje**: arco del gauge (opacidad 0,9), estrellas llenas, cantidad de reseñas en ranking y puesto 1 | `global.css` (`--color-cava-champagne`) / `ayvinoTheme.palette.secondary.light` |
| `gold` | `#b48c36` | **Solo para tendencia y progreso**: barras semanales (35 % semanas anteriores, 100 % actual) y barra fina de 3 px en ranking | `global.css` (`--color-gold`) / `ayvinoTheme.palette.secondary.dark` |
| `wine` | `#a24a55` | Barras estándar de distribución por estrellas y cavas | Variante desaturada de `--color-wine-bordeaux` |
| `wineLight` | `#c46a76` | Únicamente barra(s) líder(es) en distribución y cavas | Variante clara desaturada para destacar líderes |
| `wineAvatar` | `#722f37` | Fondo de `Avatar` en reseñas y subrayado de pestaña activa | `global.css` (`--color-wine-bordeaux`) / `ayvinoTheme.palette.primary.main` |
| `rose` | `#fda4af` | Iniciales de `Avatar` y texto de pestaña activa | Escala `rose-300` sobria |
| `starEmpty` | `#404040` | Estrellas vacías en `Rating` | Neutral 700 |
| `thumbBg` | `#1c1917` | Fondo de miniatura sin foto | `global.css` (`--color-earth-900`) |

**Regla de un solo amarillo por rol**: el champagne brillante (`#fde68a`) se reserva estrictamente para elementos ligados al puntaje (arco del gauge, estrellas, conteo de reseñas en el ranking y puesto 1), mientras que el dorado apagado (`#b48c36`) se reserva para la evolución semanal y las barras finas de progreso. Queda prohibido usar tonos saturados fuera de esta paleta en `/bodega/puntajes`.

---

## Fila de resumen

Los tres gráficos de resumen viven en `src/frontend/src/features/winery/components/ratings/` (sin reexportarse desde el índice raíz de `features/winery` para mantener `@mui/x-charts` aislado en el chunk diferido de `WineryRatingsPage`). Todos respetan `prefers-reduced-motion: reduce` mediante `skipAnimation`, exponen `aria-label`/`title`/`desc` en español, acompañan los gráficos con cifras visibles en texto y utilizan tooltips oscuros coherentes con `ayvinoTheme`.

- **`RatingsGaugeCard`**:
  - `Gauge` semicircular fino (`innerRadius="86%"`, `outerRadius="100%"`, `cornerRadius="50%"`, `valueMin={0}`, `valueMax={5}`, `startAngle={-90}`, `endAngle={90}`) con arco de valor en `champagne` (opacidad 0,9) y arco de fondo en `track`.
  - Muestra el promedio en serif blanco (`textPrimary`) con `"/ 5.0"` en `textMuted` al centro, `<Rating readOnly precision={0.1} />` (`champagne` / `starEmpty`) y `"N reseñas"` en `textSecondary`.
  - Si `averageRating` es `null` (menos de 5 reseñas), el gauge marca `0` y muestra `"Aún sin valoración"` en `textMuted` junto a `"Aguardando primeras catas"` o `"N reseñas registradas"`.
- **`ReviewsTrendCard`**:
  - Muestra `reviewsLast30Days` en `textPrimary` con `"reseñas en los últimos 30 días"` en `textSecondary`.
  - `BarChart` de 80 px sin ejes visibles, sin leyenda ni grilla, con línea base X en `baseline` (`#2a2a30`) para visibilizar semanas en cero y dos series apiladas: semanas anteriores (`rgba(180,140,54,0.35)`) y semana actual (`gold` pleno). Tooltip con formato `"Semana del DD mes: N reseñas"`.
  - Pie con `"hace 12 sem"` a la izquierda y `"esta sem"` a la derecha en `textMuted`.
- **`RatingsDistributionCard`**:
  - `BarChart` horizontal (`height={220}`) ordenado de `5★` a `1★` (`textSecondary`), con eje de valores desde `0` hasta el máximo más 20 % de margen (`getAxisMax`, mínimo 1), esquinas redondeadas, todas las barras con su etiqueta numérica exterior, color `wine` y barra(s) líder(es) (`getLeaderIndexes`) en `wineLight` mediante `colorMap` ordinal. El resumen textual pasa a `sr-only`.
  - Cuando el total es `0`, muestra el estado vacío acorde a la estética `"Cava Nocturna"`.
- **Responsive**: en `lg` ocupa 3 columnas en una fila (`size={{ xs: 12, md: 6, lg: 4 }}`), en `md` 2 columnas y en móvil 1 columna.

---

## Rankings

- **Componente**: `RatedWinesRankingCard` (`src/frontend/src/features/winery/components/ratings/RatedWinesRankingCard.tsx`).
- **Pestañas (`Tabs` / `Tab` de MUI)** con pestaña activa en `rose` y subrayado en `wineAvatar`, inactiva en `textMuted`:
  - La pestaña inicial se deriva con `resolveRankingTab(selected, topRated)` sin `useEffect`: `"Mejor puntuados"` si `topRated` tiene elementos, o `"Más reseñados"` si está vacía.
  - Cuando `topRated` está vacía, muestra la nota `"Ningún vino llegó a 5 reseñas, así que no hay promedio todavía."`; cuando tiene elementos y está activa, muestra `"Solo vinos con al menos 5 reseñas"`.
  - El estado vacío de cada pestaña es una sola línea de texto con `py-6` (sin caja punteada).
- **Filas**: hasta 10 vinos; puesto 1 en `champagne` y el resto en `textMuted`, miniatura de 44 px (`imageUrl(imageId, 'bottle')` con fallback `#1c1917`, borde `border-white/10` e ícono `WineBar` en `textSecondary`), nombre en `textPrimary`, `"tipo · año"` en `textMuted`, `<Rating readOnly />`, cantidad de reseñas en `champagne`, promedio o `"promedio —"` en `textMuted`, y `<LinearProgress variant="determinate" />` de 3 px en `gold` sobre `track`. Toda la fila enlaza a `/bodega/vinos/{wineId}`.

---

## Últimas reseñas

- **Componente**: `LatestReviewsCard` (`src/frontend/src/features/winery/components/ratings/LatestReviewsCard.tsx`).
- Lista hasta 10 reseñas recientes con `Avatar` (`wineAvatar` / inicial en `rose`), usuario en `textPrimary` peso medio 13 px, enlace `"vino · año"` (`/bodega/vinos/{wineId}`) en `textSecondary` 12 px con subrayado solo en hover, `Rating` (`champagne` / `starEmpty`) + puntaje mono `textSecondary` 11 px, comentario en `textBody` 13 px limitado a 3 líneas (omitido si es nulo/vacío) y fecha relativa en español vía `Intl.RelativeTimeFormat` en `textMuted` 11 px.
- Sin reseñas, muestra una sola línea `"Todavía no recibiste reseñas."`.

---

## Más elegidos en cavas

- **Componente**: `CellarsRankingCard` (`src/frontend/src/features/winery/components/ratings/CellarsRankingCard.tsx`).
- `BarChart` horizontal con eje de valores desde `0` hasta el máximo más 35 % de margen (`getAxisMax`), barras finas (~12–14 px) en `wine` con el líder (`getLeaderIndexes`) en `wineLight`, valor exterior `"N usuarios"` / `"1 usuario"` en `textSecondary`, nombres truncados a ~22 caracteres en el eje Y y nombre completo + `"N usuarios · M botellas"` en el tooltip oscuro.
- **Nota de privacidad**: la vista y el endpoint muestran exclusivamente totales agregados (`usersCount` de usuarios distintos y `bottlesCount` de botellas). El subtítulo explícito `"Usuarios que tienen el vino en su cava. Solo se muestran totales."` en `textMuted` aclara al productor esta política; jamás se reciben ni renderizan `userId` o nombres de usuarios dueños de cavas.
- **Disposición en Fila 2**: en `lg`, una grilla asimétrica `minmax(0, 1.7fr) minmax(0, 1fr)` con `items-start` ubica a la izquierda `RatedWinesRankingCard` + `CellarsRankingCard` apiladas (`gap-4`) y a la derecha `LatestReviewsCard`, eliminando la fila 3; en pantallas menores todo se apila verticalmente.



