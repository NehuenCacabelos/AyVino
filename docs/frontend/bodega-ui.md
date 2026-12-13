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
  - `getWineTypeSpanish` centralizada en `catalogUtils.ts` y reutilizada por `WineryCatalogCard.tsx` y `publicCatalogAdapter.ts`.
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




