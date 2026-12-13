# Panel de Puntajes y Análisis de Bodega (`/bodega/puntajes`)

Documentación viva de la interfaz de puntajes, reseñas y análisis de bodega en el frontend de AyVino.

---

## Ajustes del dashboard

Como parte de la limpieza editorial y jerarquía visual de `/bodega/dashboard`:

- **Encabezado del dashboard (`WineryDashboardPage.tsx`)**: se eliminó el botón `+ Nueva etiqueta` y su contenedor de acciones en la cabecera para evitar redundancia con la tarjeta de acceso rápido principal, manteniendo intacto el flujo de creación desde `WineryQuickActions` y `WineryRecentWines`, así como el botón equivalente en `/bodega/catalogo` (`WineryCatalogPage.tsx`).
- **Accesos Rápidos (`WineryQuickActions.tsx`)**:
  - Se removió el subtítulo lateral `"Operaciones de Cava"` a la derecha de `"Accesos Rápidos"`.
  - Se incorporó un realce sutil (`highlight: true`) exclusivo para la tarjeta `"Publicar etiqueta"` (`bg-[#1a1114]`, `border-rose-900/40`, `hover:border-rose-700/50` y pie `"Ingresar"` en `text-rose-300/80 group-hover:text-rose-200`), manteniendo el resto de las tarjetas sin cambios.
