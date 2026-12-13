# Ajustes UI del Panel de Bodega

Documentación viva de los ajustes de interfaz en el área de bodega (`/bodega/*`).

## Header y navegación

- **Enlaces institucionales en `WineryNavbar`**: se mantienen únicamente `Inicio` (`/bodega/dashboard`), `Mi catálogo` (`/bodega/vinos`) y `Mi perfil` (`/bodega/perfil`) tanto en el menú de escritorio como en el móvil. Se eliminaron `"Reclamar vinos"` y `"Maridaje"` de la barra superior (`Reclamar vinos` permanece accesible desde el acceso rápido en el dashboard en `/bodega/reclamar`).
- **Redirección de `/maridaje` para bodegas**: en `AppRoutes.tsx`, la ruta `/maridaje` está envuelta con `<WineryRedirect to="/bodega/dashboard">` (siguiendo el mismo patrón de `/cava`, `/catalogo` y `/cuenta`) para redirigir automáticamente a usuarios con rol `'Winery'` hacia `/bodega/dashboard`.
- **Cabecera de `WineryDashboardPage`**: se quitó el texto `"Administrado por {user?.username}"` de la línea de metadatos del terruño.
