# Ajustes UI del Panel de Bodega

Documentación viva de los ajustes de interfaz en el área de bodega (`/bodega/*`).

## Header y navegación

- **Enlaces institucionales en `WineryNavbar`**: se mantienen únicamente `Inicio` (`/bodega/dashboard`), `Mi catálogo` (`/bodega/vinos`) y `Mi perfil` (`/bodega/perfil`) tanto en el menú de escritorio como en el móvil. Se eliminaron `"Reclamar vinos"` y `"Maridaje"` de la barra superior (`Reclamar vinos` permanece accesible desde el acceso rápido en el dashboard en `/bodega/reclamar`).
- **Redirección de `/maridaje` para bodegas**: en `AppRoutes.tsx`, la ruta `/maridaje` está envuelta con `<WineryRedirect to="/bodega/dashboard">` (siguiendo el mismo patrón de `/cava`, `/catalogo` y `/cuenta`) para redirigir automáticamente a usuarios con rol `'Winery'` hacia `/bodega/dashboard`.
- **Cabecera de `WineryDashboardPage`**: se quitó el texto `"Administrado por {user?.username}"` de la línea de metadatos del terruño.

## Desplegable de bodega

- **`WineryProfileMenu`** (`features/winery/components/WineryProfileMenu.tsx`): reemplaza al desplegable HTML/Tailwind anterior de `WineryNavbar` utilizando componentes de Material UI (`IconButton`, `Badge`, `Avatar`, `Menu`, `MenuItem`, `Divider`, `Chip`, `Stack`, `Typography`) con la estética exacta de `DashboardNavbar` (ancho `276px`, fondo `#18181b`, borde sutil, chevron rotatorio de `18px`).
- **Disparador**: `Avatar` de `38/42px` con `winery?.logoUrl` o la inicial del nombre de la bodega como respaldo.
- **Contenido del menú**:
  - Cabecera clicable hacia `/bodega/perfil` con avatar de `36px`, nombre de la bodega, `Chip` de estado (`Approved` -> `"Aprobada"` en verde, `Pending` -> `"En revisión"` en ámbar, `Rejected` -> `"Rechazada"` en rosa) y email del usuario.
  - Ítem `"Configuración de bodega"` hacia `/bodega/configuracion`.
  - Ítem `"Cerrar sesión"` que ejecuta `logout()` y navega a `/` con `{ replace: true }`.
- **Limpieza**: se removió `"Ver perfil público"` tanto del menú desplegable de escritorio como del menú móvil de `WineryNavbar`, junto con los refs/efectos de cierre por clic externo delegados nativamente a `MuiMenu`.

## Card de vino reutilizable

- **`DashboardWineCard`** (`features/dashboard/components/DashboardWineCard.tsx`): incorporó dos props opcionales (`to?: string` y `statusChips?: { label: string; tone: 'emerald' | 'amber' | 'neutral' | 'rose' }[]`) sin alterar su tamaño, layout ni comportamiento por defecto (`/vinos/<slug>`). Los `statusChips` se renderizan superpuestos (`pointer-events-none`, esquina superior izquierda del contenedor de imagen `4:5`) sin solaparse con el botón de favorito de la esquina derecha.
- **Utilidades en `catalogUtils.ts`**:
  - `getVintageStatusSummary` ampliado a tipo estructural `{ approvalStatus?: string | null }[]` para aceptar tanto cosechas de dueño como públicas.
  - Nueva función pura `getAttentionStatusChips(vintages, wineryStatus)` que filtra los chips `'emerald'` (publicadas) y devuelve solo borradores / en revisión / rechazadas.
  - `getWineTypeSpanish` centralizada en `catalogUtils.ts` y reutilizada por `publicCatalogAdapter.ts`.
- **`adaptWineryPublicCatalogWineToDashboardWine` (`publicCatalogAdapter.ts`)**: cuando el vino no tiene uvas cargadas, utiliza el tipo de vino en español vía `getWineTypeSpanish` (en lugar de inventar `"Malbec"` o `"Blancos"`).

## Cards de catálogo en bodega

- **Unificación visual con `DashboardWineCard`**: tanto `WineryRecentWines` (`/bodega/dashboard`, hasta 8 etiquetas) como `WineryCatalogPage` (`/bodega/vinos`, paginación `PAGE_SIZE = 12`) renderizan `DashboardWineCard` con `to="/bodega/vinos/${wine.id}"`, `hideQuickActions` y `statusChips={getAttentionStatusChips(...)}`, dentro de `<Box component="ul">` con `gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }` y `gap: 2.5` (`20px`), idéntico a `/dashboard#catalogo`. En estado de carga utilizan `WineCardSkeleton`.
- **Eliminación del toggle grilla/lista y acciones antiguas**: en `WineryCatalogToolbar` y `WineryCatalogPage` se retiraron el alternador vista cuadrícula/lista (`viewMode`), la vista en lista y botones como `"Ficha técnica"` y `"Agregar añada"`.
- **Archivos eliminados por quedar sin uso**:
  - `src/frontend/src/features/winery/components/WineryCatalogCard.tsx`
  - `src/frontend/src/features/winery/components/WineryPublicCatalogCard.tsx`
- **Conservados por seguir en uso o indicación**:
  - `WineryCatalogBottleSilhouette.tsx` se mantiene porque es importado por `WineryClaimCandidateCard.tsx` y `WineryVintageCard.tsx`.
  - `getVintageYearsRange` y `getMainGrape` en `catalogUtils.ts` se conservan sin eliminar.

## Aviso de vinos para reclamar

- **`useClaimCandidatesCount`** (`features/winery/hooks/useClaimCandidatesCount.ts`, reexportado en `hooks/index.ts` y `features/winery/index.ts`): consulta silenciosamente `getClaimCandidates(wineryId)` únicamente cuando `enabled && Boolean(wineryId)` (bodega aprobada), evitando 403 en bodegas pendientes o rechazadas. Ante fallos devuelve `0` en silencio y protege contra actualizaciones tras desmontar.
- **`WineryQuickActions`**: en la card `"Reclamar vinos comunitarios"`, cuando `count > 0`, muestra un `Badge` de MUI (`max={99}`, fondo `#e11d48`, texto blanco) sobre el ícono, reemplaza el pie `"Ingresar"` por `"{count} para revisar"` y asigna `aria-label="Reclamar vinos comunitarios, {count} para revisar"`. Sin candidatos o sin aprobación, la card conserva el aspecto previo.

## Navegación de retorno y estado en la URL

- **Estado de filtros y página en URL (`WineryCatalogPage.tsx`)**: los filtros y paginación se leen y escriben exclusivamente desde `useSearchParams` (eliminando el estado interno duplicado) usando los query params `q`, `tipo`, `uva`, `anio`, `estado`, `orden` y `pagina`. Los valores por defecto se omiten de la URL, las actualizaciones utilizan `{ replace: true }`, cambiar cualquier filtro/orden/búsqueda vuelve a página `1`, los valores inválidos o fuera de rango se ignoran hacia sus valores por defecto, y la redirección de `?action=new` / `?nuevo=1` se conserva intacta.
- **Botón `"← Volver"` en modo dueño (`WineDetailView.tsx`)**: en `ownerMode` (tanto en `/bodega/vinos/:id`, `/bodega/vinos/nuevo` como en `/admin/vinos/:wineId`), el enlace fijo anterior se reemplazó por un botón `"← Volver"` que vuelve con `navigate(-1)` cuando existe historial previo en la aplicación (`useLocation().key !== 'default'`), o navega a `ownerBackTo` al acceder por URL directa. La rama no `ownerMode` permanece sin modificaciones.
- **Publicación sin regreso al formulario (`WineDetailView.tsx`)**: tanto el alta de etiqueta nueva (`created.id`) como la confirmación de agregar cosecha a una etiqueta existente (`confirmAddVintage.existingWineId`) ejecutan `navigate('/bodega/vinos/<id>', { replace: true })` para que presionar `"← Volver"` desde el detalle creado no reingrese al formulario `/bodega/vinos/nuevo`.

## Ubicación, dirección y mapa interactivo de bodega

- **Búsqueda automática de dirección sin API key (`RegionPicker.tsx` + `locationApi.ts`)**: se incorporó el campo opcional `Dirección de la bodega` con controles de MUI (`TextField`, `Button`, `List`) conectado a `searchAddressSuggestions` sobre **Nominatim (OpenStreetMap)** filtrado a Argentina (`countrycodes=ar`). Al elegir una sugerencia o pulsar `"Ubicar"`, el mapa Leaflet centra y acerca el pin automáticamente y resuelve la provincia/departamento oficial contra **Georef** (`/api/locations/resolve`), permitiendo luego arrastrar el marcador para afinar el punto exacto sin perder el texto de la dirección.
- **Persistencia en registro y configuración (`WineryRegisterPage.tsx`, `WineryConfigPage.tsx`)**: ambos flujos envían `address` en los DTOs hacia el backend. En configuración, editar los datos generales no sobrescribe `address` cuando el campo no se envía (`null`).
- **Mapa interactivo y enlace a Google Maps en el perfil (`WineryReadOnlyMap.tsx`, `WineryProfileOverviewContent.tsx`)**: `WineryReadOnlyMap` habilita arrastre, zoom táctil/doble clic y controles (`zoomControl={true}`), muestra la dirección escrita cuando existe y ofrece el botón `"Ver en Google Maps"` (`https://www.google.com/maps/search/?api=1&query=lat,lng`, gratuito y sin API key).

## Organización de assets y paisajes aleatorios en Login/Registro

- **Estructura de carpetas en `src/frontend/src/assets/`**:
  - `assets/places/`: fotografías de regiones vitivinícolas argentinas (`auth-vineyard.webp`, `Cafayate-salta.jpg`, `Lujan-de-cuyo.jpg`, `Mendoza.jpg`, `Mendoza2.jpg`, `SanRafael-mendoza.jpg`).
  - `assets/pairings/grapes/`: fotografías de cepas/varietales.
  - `assets/pairings/wines/`: fotografías de copas (rosado y naranjo).
  - `assets/pairings/foods/`: fotografías de platos gastronómicos.
- **Selección aleatoria en autenticación (`data/placesData.ts`)**: `getRandomAuthPlace()` selecciona una imagen aleatoria de `AUTH_PLACES` al montar `LoginPage.tsx`, `RegisterPage.tsx` y `WineryRegisterPage.tsx`, actualizando la fotografía, su `alt` y la leyenda inferior de región en cada ingreso.

## Correcciones de estado, logo, ubicación y puesta a punto (`fix/correcciones-generales`)

- **Banner de estado compacto y tooltip en navbar (`WineryLayout.tsx`, `WineryNavbar.tsx`, `WineryStatusBanner.tsx`)**: se retiró el banner global cuando la bodega está en `Pending` (manteniendo `WineryStatusBanner` compacto únicamente para `Rejected`) y se agregó un `Tooltip` corto de Material UI sobre el badge `"En revisión"` en `WineryNavbar` al hacer hover/focus.
- **Orden final en alta de etiqueta (`WineDetailView.tsx`)**: en `/bodega/vinos/nuevo` (`isNewMode`), el botón `"Publicar etiqueta"` se renderiza al final del formulario, debajo de la sección `"Descripción & Terruño"`.
- **Eliminación de badge duplicado en dashboard (`WineryDashboardPage.tsx`)**: se retiró el badge `"En Verificación"` junto al título `<h1>`, conservando únicamente el indicador `"En revisión"` a la izquierda del logo en `WineryNavbar`.
- **Unificación visual del logo de bodega (`WineryLogo.tsx`, `WineryProfileMenu.tsx`, `WineryDashboardPage.tsx`, `WineryConfigPage.tsx`, `WineryNavbar.tsx`)**: `WineryLogo` incorporó la prop `framed` para replicar exactamente el estilo circular de `/bodega/perfil` (resolución prioritaria de `logoImageId`, fondo blanco `bg-white`, padding proporcional y `object-contain` para imagen; respaldo circular `#17151a` con iniciales si falta o falla). `WineryProfileMenu` ahora resuelve `logoImageId` igual que el resto del panel.
- **Guía de puesta a punto y señalización (`WineryChecklistCard.tsx`, `WineryConfigPage.tsx`)**: `"Cargar vino"` redirige directo a `/bodega/vinos/nuevo`, y las acciones de configuración navegan con `?seccion=...&foco=...` (`logo`, `historia`, `web`, `region`) haciendo scroll, foco y realce visual sobre la pestaña del menú y el control destino.
- **Selección manual de ubicación (`RegionPicker.tsx` + `GET /api/locations?stateId=...`)**: el selector manual ahora consulta ubicaciones reales (`LocationResponseDto.id`) en lugar de usar `City.id` como `locationId`, evitando desfasajes entre provincias/departamentos.
- **Actualización de región sin pérdida de metadatos (`WineryConfigPage.tsx` + `PATCH /api/wineries/{id}/location`)**: `"Región y terruño"` utiliza el endpoint parcial `PATCH /api/wineries/{id}/location` para conservar intactos `foundationYear`, `website`, `description` y `name`.
- **Sincronización automática de catálogo tras mutaciones (`WineryCatalogContext.tsx`, `WineDetailView.tsx`, `WineryClaimPage.tsx`)**: `WineryCatalogContext.reload()` ejecuta un refresco silencioso y esperable (`Promise<void>`) invocado tras crear, editar, eliminar o moderar vinos/cosechas y al reclamar vinos comunitarios, manteniendo actualizados `/bodega/dashboard`, `/bodega/vinos` y `/bodega/perfil` sin recargar la página.

## Refactorización editorial del encabezado de `/bodega/dashboard` (`feat/estetica-bodega`)

- **Header de bodega con acciones integradas (`WineryDashboardPage.tsx`)**: se incorporaron a la derecha del bloque de logo/nombre/ubicación las acciones `Ver perfil público ↗` (enlace de texto limpio a la izquierda, o `Perfil público (en revisión)` deshabilitado cuando no está aprobada) y `+ Publicar etiqueta` (botón primario borgoña a la derecha).
- **Franja editorial de métricas (`WineryKpiRibbon.tsx`)**: se reemplazaron las 4 tarjetas con íconos circulares por una franja horizontal única con líneas divisorias finas (`borderTop`/`borderBottom` `rgba(255,255,255,0.10)` y divisores verticales en desktop). Las métricas interactivas (`/bodega/vinos`, `/bodega/seguidores`, `/bodega/puntajes`) incluyen flecha discreta `↗`, `cursor: pointer` y realce en hover, mientras que `Cosechas` permanece estática (`cursor: default`).
- **Barras operativas a ancho completo (`WineryQuickActions.tsx`)**: se eliminó el título `"Accesos Rápidos"` y se ubicó sobre `"Etiquetas Registradas"` una grilla de 2 columnas (`gridTemplateColumns: 1fr` / `repeat(2, 1fr)`) con barras compactas de una sola línea: indicador ámbar + `[N] vinos con datos pendientes` + `Completar →` (`/bodega/vinos?datos=incompletos`) cuando `incompleteCount > 0`, y `Reclamar vinos comunitarios` + `Revisar →` / `Reclamar →` (`/bodega/reclamar`).





