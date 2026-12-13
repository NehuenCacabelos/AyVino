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

