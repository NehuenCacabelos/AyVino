# Arquitectura y Diseño Frontend - AyVino

El frontend de AyVino es una Single Page Application (SPA) desarrollada en **React 19** con **TypeScript** estricto y empaquetada mediante **Vite 8**.

---

## 1. Stack Tecnológico

| Dependencia | Versión | Rol / Justificación |
| :--- | :--- | :--- |
| **React** | 19.x | Interfaz reactiva con Concurrent Mode nativo y Functional Components con Hooks. |
| **TypeScript** | ~5.8 | Tipado estricto de extremo a extremo sin concesiones (`noUnusedLocals`, `noUnusedParameters`, cero `any`). |
| **Vite** | 8.x | Servidor de desarrollo con Hot Module Replacement (HMR) instantáneo y compilador optimizado. |
| **Material UI (MUI)** | ^9.6 (`@mui/material`, `@mui/icons-material`) | Librería estándar obligatoria de componentes UI para nuevas vistas y refactorizaciones, con `ayvinoTheme` ("Cava Nocturna") y `@layer mui`. |
| **Tailwind CSS** | v4 (`@tailwindcss/vite`) | Motor de utilidades heredado en vistas existentes, integrado en convivencia por capas (`@layer theme, base, mui, components, utilities`). |
| **Lucide React** | ^1.46 | Iconografía vectorial consistente y liviana para acciones de usuario y navegación. |
| **Leaflet & React-Leaflet** | ^1.9 / ^5.0 | Mapas interactivos para geolocalización de bodegas y resolución territorial con Georef. |
| **React Router DOM** | v7.x | Data Router v7 (`createBrowserRouter`) con soporte de layouts anidados, loaders y error boundaries. |
| **Axios** | ^1.20 | Cliente HTTP para comunicación tipada con la API RESTful. |

---

## 2. Pautas Visuales y Estilo Editorial (Ronda 4)

AyVino implementa una estética de **revista editorial de vinos**: cálida, noble, sofisticada y limpia, distanciándose del diseño corporativo frío.

### 2.1 Paleta Cromática y Acabados Unificados
- **Fondo Base Nocturno Mate (`#0f0f11` / `#0b0b0e` / `#0c0c0e`)**: 
  - Vistas operativas y catálogos: `#0f0f11` con footer persistente `#0c0c0e`.
  - Vistas inmersivas (configuración y ficha de perfil): `#0b0b0e` edge-to-edge con `WineryTopBar` fija y paneles `#121015`/`#17151a`.
- **Acento Borgoña Vino Sobrio (`#6e1a24` / `#85222e`)**: Utilizado de manera consistente en todos los botones de acción primaria (`Nueva etiqueta`, `Guardar datos`, `Actualizar contraseña`, `Registrar mi bodega`), foco `ring-rose-500/50` y selecciones `selection:bg-[#6e1a24]`.
- **Acentos Dorados de Cava (`amber-200/60` a `amber-300`)**: Reservados para pasos editoriales, sellos de terruño, estrellas de cata y microetiquetas (`font-mono tracking-[0.25em]`).
- **Bordes Milimétricos Limpios (`border-white/5` y `border-white/10`)**: Delimitación sobria de 1px para tarjetas, buscadores, inputs y separadores de panel.

### 2.2 Tipografías y Jerarquía Editorial
- **Serif Editorial (600)**: Títulos principales (`h1`, `h2`) en peso semi-bold, con `tracking-tight` y color `text-neutral-100` o `text-white`.
- **Sans-Serif Interfaz (400 y 500)**: Formularios, botones, textos descriptivos y tablas técnicas.
- **`font-mono` (Caja alta & tracking amplio)**: Eyebrows, metadatos y fechas (`text-[10px] sm:text-[11px] font-mono tracking-[0.2em] uppercase text-neutral-400 font-medium`).

---

## 3. Arquitectura del Área de Bodega (`features/winery` y vistas)

Siguiendo la **Regla de Aislamiento Estricto** del proyecto, todo el dominio vitivinícola reside desacoplado en `src/frontend/src/features/winery/` y páginas `Winery*.tsx`, sin importar componentes de las áreas privadas de usuario (`features/dashboard`, `features/wines`, `features/pairings`, `features/cava`).

### 3.1 Jerarquía de Layouts de Bodega
1. **`WineryPublicLayout` (Rutas Públicas)**:
   - Envuelve `/bodegas/registro` (con redirección desde `/para-bodegas`).
   - Renderiza el `Navbar` superior compartido, `<Outlet />` para la vista hija y el footer institucional.
2. **`WineryLayout` (Panel Protegido `/bodega/*`)**:
   - Reemplaza la antigua sidebar por `WineryNavbar`: barra superior persistente fija con logo "AyVino.", enlaces de navegación (`NavLink` con `isActive`), badge de estado institucional y menú desplegable con avatar/logo de bodega (`WineryLogo`), accesos a configuración, perfil público y cierre de sesión.
   - Provee contexto reactivo memoizado a las vistas hijas vía `WineryProvider` y `Outlet context`.
   - Footer legal persistente `#0c0c0e` con el texto: *"Beber con moderación · Prohibida su venta a menores de 18 años"*.
   - Tratamiento de estados globales: carga (`WineryLoadingState`), error de sincronización (`WineryErrorState`) y 404 para cuentas autenticadas sin bodega asociada.
3. **`WineryTopBar` (Vistas Inmersivas Contextuales del Productor)**:
   - Utilizado en `/bodega/configuracion` y `/bodega/perfil`.
   - Barra contextual superior fija (`h-14`, backdrop-blur, borde `border-b border-white/10`), marca enlazando a `/bodega/dashboard` y botón *"Volver al panel"*.
4. **`WineryPublicProfileLayout` (Perfil Público Vidriera `/bodegas/:id`)**:
   - Layout inmersivo con barra contextual propia `WineryPublicTopBar` (logo redirige a `/` si es anónimo o a `/dashboard` si hay sesión; botón volver).
   - Cabecera inmersiva con `WineryBanner` (degradado temático determinista a partir del nombre de la bodega con los temas de `constants/bannerThemes.ts` o fotografía oficial panorámica 3:1 con overlay oscuro de contraste, límite de 2 MB), logo circular superpuesto, metadatos, botón Seguir con rollback optimista y redirección de login, copiar enlace y tabs NavLink.
   - Pestañas anidadas vía `<Outlet />` con contexto compartido memoizado (`useMemo`): *"La bodega"* (`WineryPublicOverviewPage`) y *"Catálogo"* (`WineryPublicCatalogPage` paginado en servidor con `pageNumber`, `pageSize`, `search`, `wineType`, `grapeId`, `year`, `sort` y punto de selección único `onSelectWine`).
   - Modo vista previa (`isPreview: true` para dueño o admin de bodega en revisión): cartel fijo explicativo y etiquetas marcadas como borrador. Estado 404 amable para bodegas no disponibles.

### 3.2 Vistas del Área de Bodega
- **Propuesta de Valor Institucional (`ForWineriesPage.tsx` en `/bodegas/registro`)**: Landing de bienvenida para bodegas con beneficios y pasos de certificación (con redirección desde `/para-bodegas`).
- **Registro Unificado de Bodega (`WineryRegisterPage.tsx` en `/bodega/registro`)**: Formulario split-card inmersivo en 2 pasos con integración de `RegionPicker` y mapa Leaflet.
- **Panel Principal (`WineryDashboardPage.tsx` en `/bodega/dashboard`)**: Cinta de 4 KPIs (`WineryKpiRibbon`), accesos rápidos (`WineryQuickActions`), checklist interactivo de puesta a punto institucional (`WineryChecklistCard`, con persistencia en `localStorage` por bodega, botón para descartar en cualquier momento y cartel celebratorio que se oculta permanentemente al alcanzar el 100% de progreso) y últimas etiquetas oficiales (`WineryRecentWines`).
- **Configuración de la Bodega (`WineryConfigPage.tsx` en `/bodega/configuracion`)**: Clon visual inmersivo de `AccountPage` con sidebar izquierda (logo circular con `ring-4`, botones de subida/eliminación de logo, gestión de banner institucional 3:1 con `WineryBanner` e `ImageUploadField` en carpeta `banners`, navegación en `font-mono`) y 4 secciones independientes:
  1. *Datos de la bodega*: Nombre oficial, año de fundación, sitio web y semblanza histórica (con validaciones y contador).
  2. *Región y terruño*: Selector territorial interactivo con `RegionPicker` (mapa satelital o selección en lista).
  3. *Cuenta del responsable*: Nombre de usuario y correo del titular en modo solo lectura (`getCurrentUserApi`).
  4. *Seguridad y acceso*: Formulario de cambio de contraseña con toggle de visibilidad (`changePasswordApi`).
- **Perfil de Bodega del Dueño (`WineryOwnerProfileLayout.tsx` en `/bodega/perfil` y `/bodega/perfil/catalogo`)**: Renderizado full-bleed dentro de `WineryLayout` (sin `WineryTopBar` ni footer propios, y con el área de contenido de `WineryLayout` adaptada a `pt-16` sobre `#0b0b0e` para igualar visualmente a `/bodegas/:id`) mediante los componentes compartidos `WineryProfileHeader` (banner de ancho completo, logo superpuesto, enlace de sitio web mostrando la URL truncada sin `https://` y slot de acción único *"Editar configuración"* hacia `/bodega/configuracion`) y `WineryProfileOverviewContent` en la subruta índice (`WineryPublicOverviewPage`), junto con `WineryPublicCatalogPage` en la subruta `catalogo`, parametrizando `basePath` (`/bodega/perfil`) en `WineryPublicOutletContext`. En caso de 404 para bodegas aún no aprobadas, muestra el estado con `WineryStatusBanner`.
- **"Mi catálogo" de la Bodega (`WineryCatalogPage.tsx` en `/bodega/vinos`)**: Catálogo integral de etiquetas con cinta de métricas (`WineryCatalogRibbon`), barra de búsqueda y filtros reactivos por tipo, uva, año y estado de añada (`WineryCatalogToolbar`), visualización dual grilla/lista (`WineryCatalogCard`), paginación inmutable de 12 etiquetas por página, silueta de botella estilizada propia de bodega (`WineryCatalogBottleSilhouette`), estados vacíos (`WineryCatalogEmptyState`) y navegación directa hacia la plantilla unificada de vino (`/bodega/vinos/nuevo` y `/bodega/vinos/:wineId`).
- **Ficha Detallada de Vino y Edición In-Place (`WineryWineDetailPage.tsx` en `/bodega/vinos/:wineId`)**: Ficha técnica completa basada en la plantilla editorial unificada (`WineDetailView` con `ownerMode={true}` y `embedded={true}` dentro de `WineryLayout` vía `RealWineEditView`) conectada a datos reales mediante el hook `useRealWine`. Modo edición in-place con barra flotante (`WineEditBar`), agregado de nuevas cosechas con chips borradores (`+ Añada`), edición interactiva de uvas y porcentajes con `grapeBlendUtils`, selección y carga de fotos de botella, catálogo flotante de maridajes y recálculo reactivo del gráfico de radar sensorial.
- **Alta de Nueva Etiqueta (`WineryNewWinePage.tsx` en `/bodega/vinos/nuevo`)**: Proceso de creación directa sobre la plantilla editorial vacía en modo edición permanente (`embedded={true}` dentro de `WineryLayout`), con barra flotante de publicación ("Publicar etiqueta"), validación de campos obligatorios, subida secuencial de cosecha y foto, y asignación de maridajes.
- **Reclamo de Vinos Comunitarios (`WineryClaimPage.tsx` en `/bodega/reclamar`)**: Adopción de botellas subidas por aficionados conservando sus reseñas históricas, con barra de filtros en cliente (`WineryClaimFiltersBar`: búsqueda sin acentos, tipo de vino y reseñas), barra de acción sticky (`WineryClaimActionBar` con contador y selección sobre filtrados) y panel técnico desplegable por candidato (`WineryClaimCandidateCard`: miniatura de botella, cosechas, corte de uvas con nombres resueltos, descripción completa y enlace a `/vinos/:id`).
- **Vidriera Pública Universal (`WineryPublicProfileLayout.tsx` en `/bodegas/:id`)**:
  - Reemplazo integral de la antigua página monolítica.
  - Subruta índice *"La bodega"* (`WineryPublicOverviewPage.tsx`): semblanza histórica institucional, terruño, mapa satelital de solo lectura (`WineryReadOnlyMap.tsx`) y totales de producción.
  - Subruta *"Catálogo"* (`WineryPublicCatalogPage.tsx`): catálogo paginado con filtros server-side reflejados en la URL (`searchParams`: búsqueda, tipo, uva, año, orden), tarjetas `WineryPublicCatalogCard.tsx`, siluetas `WineryCatalogBottleSilhouette` y punto de entrada único (`onSelectWine`) hacia el modal técnico provisorio `WineryPublicWineDetailModal.tsx`.

---

## 4. Arquitectura del Panel de Administración (`features/admin` y vistas `/admin/*`)

El panel de administración es una herramienta interna, sobria y funcional diseñada exclusivamente para usuarios con rol `Admin`. Implementa el mismo tema oscuro `#0f0f11` y acentos borgoña `#6b1d28` que el resto del sistema, garantizando responsividad fluida (menú lateral drawer en móviles y barra lateral fija en escritorio).

### 4.1 Componentes y Utilidades Compartidas (`features/admin`)
- **`AdminLayout.tsx` y `AdminStatsContext.tsx`**: Layout maestro protegido (`ProtectedRoute allowedRoles={['Admin']}`). Incluye sidebar con navegación activa, badges numéricos ámbar con el conteo de pendientes en *Bodegas* y *Cosechas* (`99+` si supera 99), cabecera con avatar y badge de rol "Admin", menú colapsable para dispositivos móviles, y enlaces rápidos de pie ("Volver al sitio" y "Cerrar sesión"). Aloja el `AdminToastProvider` y `AdminStatsProvider` (con función `refresh()` compartida).
- **`PageHeader.tsx`**: Título editorial, descripción explicativa de sección y slots para acciones primarias.
- **`DataTable.tsx`**: Tabla genérica tipada `<T>` con estados de carga animados (5 skeletons), `rowClassName` opcional por fila (usado para resaltar en ámbar registros `Pending`), mensaje vacío personalizado y scroll horizontal contenido sin romper el viewport general.
- **`PaginationControls.tsx`**: Controles de paginación con soporte opcional para `totalCount` mediante header `X-Total-Count` (muestra `"Página X de Y · N resultados"` junto a botones Primera/Anterior/Siguiente/Última cuando está disponible, conservando el modo clásico sin conteo si `totalCount` es `null`) y selector de tamaño (10, 25, 50).
- **`AdminFilterBar.tsx`**: Barra reutilizable de filtros para el panel con chips de estado (con contadores opcionales), buscador de texto con debounce de 300ms, selects configurables y botón "Limpiar filtros".
- **`StatusBadge.tsx` y `ActiveBadge.tsx`**: Badges visuales para estados de moderación (`Pending` en ámbar, `Approved` en verde, `Rejected` en rojo) y actividad de usuarios (`Activo` en verde, `Inactivo` en gris).
- **`ConfirmDialog.tsx`**: Diálogo modal accesible (`role="dialog"`, aria-modal, trampa de foco y cierre con Escape) con soporte para variantes neutras y críticas (`danger`) con feedback de procesamiento.
- **`AdminToast.tsx` / `useAdminToast`**: Notificaciones flotantes no invasivas para confirmaciones de éxito y captura de errores.
- **`ErrorBanner.tsx`**: Alertas visuales con botón de reintento ante fallos de red o de API.
- **`usePagedList.ts`**: Hook reutilizable de paginación que consume respuestas `{ items, totalCount }` (`PagedResponse<T>`), expone `totalCount` y `totalPages`, aísla respuestas obsoletas asíncronas y reinicia a la página inicial ante cambios en dependencias o filtros.
- **`useAdminFilters.ts`**: Hook reutilizable para sincronizar los filtros estándar (`status`, `search`, `page`, `role`, `origin`, `type`) con los query params de la URL, reseteando `page` a 1 ante cambios de filtros y limpiando parámetros vacíos.
- **`getApiErrorMessage.ts`**: Extractor tipado de errores RFC 7807 (Problem Details) priorizando `detail` > `title`.

### 4.2 Vistas del Panel de Administración
- **Inicio y Métricas (`AdminDashboardPage.tsx` en `/admin`)**: Saludo editorial al administrador conectado y panel consolidado impulsado por el endpoint especializado `GET /api/admin/stats` y `GET /api/admin/audit-logs`:
  - *Tres tarjetas KPI con conteos exactos (clickeables hacia su bandeja filtrada)*: Bodegas pendientes (`/admin/bodegas?status=Pending`), Cosechas pendientes (`/admin/cosechas?status=Pending`) y Usuarios bloqueados (`/admin/usuarios?status=Blocked`). Indicadores visuales en ámbar ante elementos pendientes y alerta destacada ante cuentas suspendidas.
  - *Métricas del Ecosistema (tarjetas clickeables)*: Panel resumen navegable con total de usuarios registrados (`/admin/usuarios`), bodegas (`/admin/bodegas`), catálogo de vinos (`/admin/vinos`) y total de reseñas (`/admin/resenas`).
  - *Gráficos de Varietales y Regiones (`WineriesRegionsMapCard.tsx` y `GrapeDistributionCard.tsx`)*: Sección autocontenida en grilla de 12 columnas (`7 + 5` estiradas a igual altura `items-stretch`, apilada en móvil) alimentada por `GET /api/admin/stats/wineries-by-region` y `GET /api/admin/stats/grapes-distribution`. Incluye mapa Leaflet integrado (`h-72`) con overlay de epicentro/provincia seleccionada, marcadores vectoriales de barril (`L.divIcon` SVG), tooltip editorial en hover y popups al hacer click, filtro interactivo con acordeón exclusivo por provincia (listado de bodegas con ciudad, año de fundación, enlace a `/bodegas/:id`, hover para destacar barril y click para enfocar el mapa), nota de bodegas sin coordenadas, lista deslizable (`max-h-56 overflow-y-auto`) con todas las provincias en formato `<N> bodegas / <percent>% del total` y dona SVG ampliada e interactiva con todas las cepas (centro reactivo en hover/click y leyenda completa deslizable `max-h-56 overflow-y-auto`).
  - *Widget de Actividad Reciente*: Carga de las últimas 5 operaciones del registro de auditoría (`getAuditLogs({ pageNumber: 1, pageSize: 5 })`) con nombre de administrador, acción formateada en español, tipo/identificador de entidad, timestamp `es-AR` y enlace directo *"Ver todo"* a `/admin/auditoria`.
  - *Resiliencia desacoplada*: Manejo independiente de fallos de red y botones de reintento dedicados para estadísticas y auditoría sin degradación mutua ni bloqueos de interfaz.
- **Moderación de Bodegas (`AdminWineriesPage.tsx` en `/admin/bodegas`)**: Listado completo por defecto (`Todas`), con `AdminFilterBar` para chips de estado (`Todas`, `Pendientes (n)`, `Aprobadas`, `Rechazadas`) y búsqueda por nombre sincronizados en URL (`status`, `search`, `page`), filas pendientes con resaltado ámbar, acciones dinámicas de aprobación/rechazo/suspensión (con confirmación explicativa al suspender), acceso directo `"Ver detalle"` hacia `/bodegas/:id` (donde `WineryPublicProfileLayout` muestra la franja superior exclusiva de administración `AdminWineryModerationBar` con estado, dueño si está presente y acciones de aprobar/rechazar con recarga) y eliminación física con diálogo destructivo.
- **Moderación de Ciudades (`AdminCitiesPage.tsx` en `/admin/ciudades`)**: Gestión de ciudades sugeridas por la comunidad al registrar bodegas. Filtro por provincia con resolución en memoria de nombres de provincia, y aprobación o rechazo con confirmación.
- **Moderación de Cosechas (`AdminVintagesPage.tsx` en `/admin/cosechas`)**: Listado completo por defecto (`Todas`) de añadas cargadas por usuarios y bodegas. `AdminFilterBar` con chips de estado (`Pendientes (n)`) y búsqueda por vino o bodega sincronizados en URL (`status`, `search`, `page`), filas pendientes resaltadas, acceso directo `"Ver detalle"` hacia `/vinos/:wineId?cosecha=:year` (sin parámetro si `year` es nulo) y acciones de moderación o baja.
- **Gestión de Usuarios (`AdminUsersPage.tsx` en `/admin/usuarios`)**: Catálogo de cuentas registradas con avatar, rol y fecha de alta. `AdminFilterBar` con búsqueda por usuario/email y selects de rol y estado (`Active` / `Blocked`) ejecutados en el servidor y sincronizados en URL (`search`, `role`, `status`, `page`), enlace `"Ver perfil"` hacia `/perfil/:username` (deshabilitado si no hay username), acciones de bloqueo y desbloqueo (badge Activo/Bloqueado) con advertencia de persistencia de sesión abierta, cambio de rol entre Admin y User, eliminación definitiva y protección de todas las cuentas con rol Admin.
- **Catálogo de Variedades de Uva (`AdminGrapesPage.tsx` en `/admin/uvas`)**: ABM integral de cepas enológicas. Filtros por tipo de color, tabla con descriptores sensoriales (cuerpo, taninos, acidez), modal de alta/edición con validación de longitudes y selects opcionales, y borrado con captura de conflictos (409).
- **Catálogo de Maridajes (`AdminPairingsPage.tsx` en `/admin/maridajes`)**: ABM completo de sugerencias gastronómicas categorizadas (Carnes, Pescados, Quesos, Pastas, etc.), modal de creación/edición y eliminación con confirmación.
- **Registro de Auditoría (`AdminAuditPage.tsx` en `/admin/auditoria`)**: Historial inmutable de acciones realizadas por administradores. Filtros combinados por acción, tipo de entidad y rango de fechas (desde/hasta), reseteo dinámico de filtros, tabla con fecha formateada en `es-AR`, enlaces directos a las secciones del panel para cada entidad auditada y detalle con truncado contextual.
- **Moderación de Reseñas (`AdminReviewsPage.tsx` en `/admin/resenas`)**: Bandeja de moderación comunitaria con filtros combinados por rating (chips Todos, 1 a 5 estrellas), ID de vino e ID de usuario iniciados opcionalmente desde query params, tabla con visualización de estrellas dinámicas, acceso directo `"Ver vino"` hacia `/vinos/:wineId?cosecha=:year`, modal accesible para lectura de comentarios extensos y eliminación definitiva con diálogo de confirmación 'danger' y recálculo transaccional de puntajes.
- **Gestión y Moderación de Vinos (`AdminWinesPage.tsx` en `/admin/vinos` y `AdminWineEditPage.tsx` en `/admin/vinos/:wineId`)**: Catálogo maestro de etiquetas con `AdminFilterBar` para búsqueda por nombre, tipo de vino, origen (`community` / `official`) sincronizados en URL (`search`, `type`, `origin`, `page`) y filtro local por bodega. Tabla detallada con badges de origen ('Comunitario' / 'Oficial'), cálculo de reseñas, badge de botella duplicada ('Duplicado de #id'), enlace `"Ver detalle"` hacia `/vinos/:id`, enlace `"Editar vino"` hacia la vista completa de edición `/admin/vinos/:wineId` (`AdminWineEditPage`, basada en el componente compartido `RealWineEditView` junto a `WineryWineDetailPage`, sin guarda de bodega y con retorno a `/admin/vinos`), eliminación física con confirmación 'danger', y acción de **fusión de etiquetas duplicadas** mediante un modal de dos pasos. La vista pública `WineDetailView` admite `?cosecha=:year` para seleccionar inicialmente una añada existente.

---

## 5. Estructura de Directorios

```text
src/frontend/src/
├── assets/                    # Recursos visuales optimizados
├── components/                # Componentes transversales
│   └── layout/                # RootLayout, AppLayout, ProfileTopBar, RouteErrorElement, Navbar
├── constants/                 # Constantes globales compartidas (bannerThemes.ts)
├── features/                  # Arquitectura orientada a características
│   ├── admin/                 # Módulo del Panel de Administración (Rol Admin)
│   │   ├── api/               # adminWineriesApi, adminCitiesApi, adminVintagesApi, adminUsersApi, adminGrapesApi, adminPairingsApi, adminAuditApi, adminReviewsApi, adminWinesApi, adminStatsApi
│   │   ├── components/        # AdminLayout, AdminWineryModerationBar, AdminFilterBar, DataTable, PaginationControls, StatusBadge,
│   │   │                      # ConfirmDialog, AdminToast, ErrorBanner, PageHeader
│   │   ├── context/           # AdminStatsContext (conteos pendientes y refresh en AdminLayout)
│   │   ├── hooks/             # usePagedList, useAdminFilters
│   │   ├── types/             # pagedResult, adminUsers, adminPairings, adminVintages, adminAudit, adminReviews, adminWines, adminStats
│   │   └── utils/             # totalCount, getApiErrorMessage, grapeLabels, pairingLabels, wineTypeLabels, auditLabels
│   ├── auth/                  # Módulo de Autenticación (AuthContext, ProtectedRoute, useAuth)
│   ├── dashboard/             # Módulo de Dashboard y Cava de Usuario
│   ├── users/                 # Módulo de APIs de Usuario (getCurrentUserApi, changePasswordApi)
│   ├── pairings/              # Módulo de Maridajes Enogastronómicos
│   ├── wines/                 # Módulo de Vinos de Usuario (WineDetailView, RealWineEditView, useRealWine)
│   └── winery/                # Módulo Institucional de Bodegas (100% Desacoplado)
│       ├── api/               # wineryApi, wineApi, locationApi, grapeApi, imageApi
│       ├── components/        # WineryNavbar, WineryTopBar, WineryLayout, WineryPublicLayout,
│       │                      # WineryPublicCatalogCard, WineryPublicWineDetailModal, WineryLogo,
│       │                      # WineryStatusBanner, WineryKpiRibbon, WineryQuickActions,
│       │                      # WineryChecklistCard, WineryRecentWines, RegionPicker,
│       │                      # WineryCatalogCard, ImageUploadField, WineryProfileHeader,
│       │                      # WineryProfileOverviewContent, WineryClaimCandidateCard, etc.
│       ├── context/           # WineryContext (estado global memoizado con useMemo)
│       ├── hooks/             # useMyWinery (sincronización con /api/wineries/me)
│       ├── types/             # DTOs tipados estrictos (winery, wine, location, grape, problemDetails)
│       └── utils/             # Funciones puras auxiliares
├── pages/                     # Páginas y vistas principales
│   ├── AdminCitiesPage.tsx    # Moderación de ciudades (/admin/ciudades)
│   ├── AdminDashboardPage.tsx # Inicio del panel admin (/admin)
│   ├── AdminGrapesPage.tsx    # Catálogo de variedades de uva (/admin/uvas)
│   ├── AdminPairingsPage.tsx  # Catálogo de maridajes (/admin/maridajes)
│   │   AdminAuditPage.tsx     # Registro de auditoría (/admin/auditoria)
│   │   AdminReviewsPage.tsx   # Moderación de reseñas (/admin/resenas)
│   │   AdminWinesPage.tsx     # Gestión de vinos (/admin/vinos)
│   │   AdminWineEditPage.tsx  # Edición completa de vino por admin (/admin/vinos/:wineId)
│   ├── AdminUsersPage.tsx     # Gestión de usuarios (/admin/usuarios)
│   ├── AdminVintagesPage.tsx  # Moderación de cosechas (/admin/cosechas)
│   ├── AdminWineriesPage.tsx  # Moderación de bodegas (/admin/bodegas)
│   ├── ForWineriesPage.tsx    # Landing para bodegas (/bodegas/registro)
│   ├── WineryRegisterPage.tsx # Registro split-card (/bodega/registro)
│   ├── WineryDashboardPage.tsx# Inicio del panel (/bodega/dashboard)
│   ├── WineryConfigPage.tsx   # Configuración inmersiva (/bodega/configuracion)
│   ├── WineryOwnerProfileLayout.tsx # Layout del perfil del dueño (/bodega/perfil)
│   ├── WineryCatalogPage.tsx  # Mi catálogo del dueño (/bodega/vinos)
│   ├── WineryWineDetailPage.tsx # Ficha técnica de vino (/bodega/vinos/:wineId)
│   ├── WineryClaimPage.tsx    # Reclamo de vinos comunitarios (/bodega/reclamar)
│   ├── WineryPublicProfileLayout.tsx # Layout del perfil público (/bodegas/:id)
│   ├── WineryPublicOverviewPage.tsx  # Pestaña "La bodega" (/bodegas/:id y /bodega/perfil)
│   └── WineryPublicCatalogPage.tsx   # Pestaña "Catálogo" (/bodegas/:id/catalogo y /bodega/perfil/catalogo)
├── routes/                    # Data Router v7
│   └── AppRoutes.tsx          # Definición centralizada con createBrowserRouter
└── services/                  # Infraestructura
    └── apiClient.ts           # Cliente Axios con mutex de refresh token
```

---

## 6. Calidad y Cumplimiento de Reglas 8 a 11

El área de bodega y el panel de administración fueron auditados y normalizados bajo cumplimiento estricto de las reglas constitucionales del proyecto:
- **Regla 8 (Inmutabilidad y Actualizaciones Funcionales)**: Ninguna mutación in-place (`push`, `splice`, `sort`). Todos los setters con dependencia del estado previo usan forma funcional `setX(prev => ...)`. En listas dinámicas (`blend`), cada fila posee un identificador determinista único (`id: string`) para evitar claves por índice de array.
- **Regla 9 (Saneamiento de Efectos y Limpieza de Recursos)**: Todos los `useEffect` que crean timers para auto-dismiss de mensajes devuelven funciones de limpieza con `clearTimeout`. Los efectos vigilan dependencias primitivas estables (`wineId`, `wineryId`, `key`) en lugar de objetos completos y controlan banderas de desmontaje (`cancelled`) para ignorar respuestas obsoletas.
- **Regla 10 (Formularios Controlados y Validaciones)**: Todos los inputs inicializan con cadenas vacías controladas (nunca `null` ni `undefined`). Todos los formularios interceptan el envío mediante `e.preventDefault()`.
- **Regla 11 (Contextos Memoizados y Estado Derivado Puro)**: `WineryContext`, `AdminToastContext` y sus proveedores devuelven objetos memoizados con `useMemo`. No se almacenan valores derivados en `useState`.

---

## 7. Verificación y Testing

```bash
# Frontend (Vitest + Testing Library)
cd src/frontend
npm test        # 29 suites de prueba, 101 tests pasando en verde
npm run lint    # Cero errores y cero advertencias en ESLint
npm run build   # Compilación estricta TypeScript (tsc -b && vite build)

# Backend (.NET Core)
dotnet test     # Tests unitarios pasando en verde
dotnet build    # Cero errores de compilador
```

---

## 8. Hub Interactivo de Maridaje Enogastronómico Argentino (`/maridaje`)

La vista de maridaje implementa un motor de descubrimiento y recomendación bidireccional sommelier, conectando la cultura culinaria argentina con la diversidad de terruños y cepas del país (ver especificación de dominio completa en [[01_Dominio/Maridajes/Guia_Maridajes_Vinos_Argentinos|Guía Maestra de Maridajes]]). Fue refactorizada íntegramente bajo un lenguaje de **Guía Técnica de Sommelier**, erradicando el anidamiento excesivo de tarjetas (*card-nesting hell*) y optimizando el espacio vertical y el flujo cognitivo.

### 8.1 Arquitectura de Estado y Navegación Reactiva
- **Sincronización en URL SearchParams (`usePairingParams.ts`)**:
  - Parámetros persistentes: `?mode=wine&wine=malbec` (modo por defecto) o `?mode=food&food=asado-fuegos`.
  - Actualización atómica con `{ replace: true }`: habilita enlaces compartibles directamente, historial del navegador y retorno exacto.
  - Contexto bidireccional fluido: al transicionar de un plato a una cepa recomendada, inyecta `from=...` para desplegar un badge contextual técnico con enlace de retorno.
  - Validación estricta y fallback determinista contra los identificadores de dominio de `pairingsData.ts`.

### 8.2 Componentes Modulares y Desacoplamiento
La vista se descompone en microcomponentes semánticos bajo `src/features/pairings/components/`:
1. **`PairingModeSelector.tsx`**: Segmented control con botones de radio sutil (`rounded-lg` / `rounded-md`) para alternar limpiamente entre *Tengo un vino* (primero por defecto, en borgoña noble `bg-[#4f131f] hover:bg-[#5e1725]`, borde `border-rose-400/30` y texto `text-rose-100`) y *Tengo un plato* (marrón café tostado `bg-[#382216] hover:bg-[#482b1c]`, borde `border-amber-700/40` y texto `text-amber-100`), con roles ARIA `tablist`/`tab` accesibles.
2. **`PairingFoodSelector.tsx`**: Chips sutilmente redondeados (`rounded-lg px-3.5 py-2`) con la estética cálida y armonizada con *Tengo un plato* (marrón tostado `bg-[#382216]`, borde `border-amber-700/40` y badge `bg-[#4a2e1e]`) para las 7 categorías gastronómicas argentinas.
3. **`PairingWineSelector.tsx`**: Selector enológico híbrido alineado con *Tengo un vino* (borgoña noble `bg-[#4f131f]`, borde `border-rose-400/40`, acento `text-rose-100` y badge `bg-[#6e1a24]`) con filtro por defecto **"Principales"** (que exhibe las 8 cepas insignia de entrada: Malbec, Cabernet Sauvignon, Cabernet Franc, Bonarda, Syrah, Chardonnay, Torrontés, Pinot Noir), buscador reactivo instantáneo y pestañas complementarias (`Todas`, `Tintos`, `Blancos`, `Rosados / Criollas`) en botones con radio `rounded-lg`.
4. **`PairingDossierHeader.tsx`**: Cabecera tipográfica editorial sobre el fondo base oscuro liso (`#0d0d0f`) con badge `La guía del sommelier` en acento rosa viejo / borgoña (`text-rose-300`), acompañada por una barra de métricas de servicio transparente y horizontal (temperatura de servicio, copa ideal, principio organoléptico y acidez/cuerpo) separada por divisores verticales sutiles (`divide-zinc-800/80`).
5. **Flujo de Respuesta Sommelier Invertido**:
   - **1°: Cepas enológicas sugeridas (`PairingAffinities.tsx` con `section="suggested"`)**: Despliega en primer lugar el perfil y las variedades afines ideales para la comida seleccionada.
   - **2°: Botellas recomendadas en catálogo (`PairingBottleHero.tsx`)**: Exhibe las etiquetas comerciales curadas concretas para explorar o comprar inmediatamente basadas en las cepas sugeridas.
   - **3°: Platos representativos afines (`PairingAffinities.tsx` con `section="secondary"`)**: Muestra recetas tradicionales con badges técnicos de afinidad (`98% AFINIDAD`) en chips `rounded-lg` con fondo `bg-[#4f131f]`.
   - **4°: Consejo de servicio y Guardado (`PairingCavaAction.tsx`)**: Franja técnica con consejos de cata y botón de catálogo homologado al botón de *Iniciar sesión* (`bg-[#4f131f] hover:bg-[#5e1725]`).
6. **`PairingInteractiveHub.tsx`**: Orquestador principal desacoplado (< 140 líneas) libre de cajas contenedoras artificiales, con subtítulo ampliado (`text-base sm:text-lg text-zinc-300`) y balanceado con el H1.
7. **`PairingDossierView.tsx`**: En modo cepa, integra el bloque `Clave de maridaje · Por qué funciona` directamente dentro de la ficha superior de la cepa (debajo de las métricas técnicas y separado por un divisor horizontal sutil, manteniendo la línea bordó izquierda), antes de la sección *"Qué comer con este vino"*. Sus textos priorizan comidas, cocciones e ingredientes y el principio de afinidad o contraste sin redundar con las métricas técnicas superiores.

### 8.2 Taxonomía Gastronómica Argentina (7 Categorías)
1. **Asado & Fuegos**: Asado de tira, vacío a la llama, entraña jugosa, matambre a la pizza, achuras / mollejas.
2. **Empanadas & Cocina Regional**: Empanadas salteñas de corte a cuchillo, humita en chala, locro criollo, tamales.
3. **Pastas Caseras & Salsas Robustas**: Ñoquis de la abuela con estofado, sorrentinos de jamón y mozzarella con fileto, tuco casero.
4. **Picadas, Picoteo & Quesos**: Picada de fiambres artesanales, quesos duros de Tandil, jamón crudo, aceitunas y frutos secos.
5. **Pescados de Río & Mar**: Surubí a la parrilla, pacú al limón, rabas, trucha patagónica.
6. **Cocina Urbana & Gourmet**: Ojo de bife con papas rústicas, cordero patagónico al disco, pollo al verdeo.
7. **Dulces & Postres Criollos**: Flan casero con dulce de leche, vigilante de queso y batata, alfajores artesanales, postre borracho.

### 8.3 Catálogo de 29 Cepas Enológicas Argentinas
Estructurado en 3 grupos con filtros rápidos y contadores en tiempo real:
- **Tintos (13)**: Malbec, Cabernet Sauvignon, Cabernet Franc, Bonarda, Syrah, Merlot, Pinot Noir, Tannat, Garnacha, Tempranillo, Petit Verdot, Aspirant Bouschet, Ancellotta.
- **Blancos (9)**: Torrontés, Chardonnay, Sauvignon Blanc, Pinot Gris, Viognier, Albariño, Semillón, Chenin, Ugni Blanc.
- **Criollas / Rosados / Otros (7)**: Criolla Chica, Moscatel Rosado, Moscatel de Alejandría, Pedro Giménez, Cereza, Rosado Seco, Espumante Dulce / Charmat.

---

## 9. Ficha Editorial Individual de Vino (`/vinos/:id`)

Implementa la vista individual e inmersiva de cata y ficha técnica para cada vino del catálogo (`src/frontend/src/pages/WineDetailPage.tsx`).

### 9.1 Principios de Diseño y Geometría
- **Navegación de Retorno Minimalista**: Enlace simple y directo al explorador (`← Volver a explorar`), eliminando breadcrumbs redundantes, cajas y fondos.
- **Tira de Especificaciones Técnicas Abierta**: Reemplazo del cajón de KPIs por una tira horizontal limpia y abierta (`border-y border-neutral-800/80`), con etiquetas en `text-[10px] uppercase tracking-widest` y valores `text-sm font-medium` (`whitespace-nowrap`), sintetizando el tiempo de guarda (ej. `8 a 15 años`).
- **Composición Varietal Despojada**: Se eliminan textos secundarios redundantes, conservando el encabezado, la barra de proporciones y la lista de uvas con porcentajes.
- **Geometría Sobria y Sin Píldoras**: Supresión de bordes `rounded-full` en botones en favor de esquinas rectas y sobrias (`rounded-sm`), siguiendo una dirección de arte minimalista inspirada en la tipografía editorial y sellos de cata.
- **Selector de Añadas Horizontal Despojado**: Se elimina el cajón/tarjeta envolvente alrededor de las cosechas disponibles, reemplazándolo por una botonera plana horizontal (`rounded-sm px-3 py-1.5 text-xs font-mono`).
- **Tarjeta de Botella y Botones de Acción**:
  - Contenedor de la botella con esquinas suavizadas (`rounded-lg bg-neutral-900/30 border border-neutral-800/80`) y halo burdeos sutil.
  - Botón primario *"Guardar en cava"* con acento burdeos sobrio (`bg-rose-900/40 border border-rose-700/60 text-rose-100 hover:bg-rose-800/50`).
  - Botones secundarios *"Escribir reseña"* y *"Compartir ficha"* con borde neutro transparente (`border border-neutral-700/60 hover:bg-neutral-800/40 text-neutral-300`).
- **Rebalance Superior y Maridajes Integrados**: Inclusión de "Maridajes Sugeridos" en la columna derecha (`lg:col-span-7`) para equilibrar visualmente la altura de la botella y la bodega.
- **Bitácora de la Comunidad y Perfil Sensorial (7 y 5)**:
  - Grid inferior balanceado (`col-span-12 lg:col-span-7` para reseñas y `col-span-12 lg:col-span-5` para el radar sensorial).
  - Reseñas individuales en tarjetas limpias (`bg-neutral-900/40 border border-neutral-800/80 rounded-lg p-4 space-y-3`), tipografía de lectura clara sin comillas ni itálicas excesivas, y estrellas con puntuación alineadas a la derecha.
  - Perfil Sensorial con métricas homogéneas `text-xs font-mono text-neutral-300` y barras de 4px de altura.
  - Formulario de cata interactivo con calificación decimal continua y autor implícito vía `useAuth()`.

---

## 10. Sistema de Superficies y Elevación ("Dark Editorial / Sommelier Premium")

Unifica las superficies, fondos y elevación visual en toda la aplicación, eliminando inconsistencias críticas (como imágenes de fondo de corchos completas o patrones de pantalla completa invasivos).

### 10.1 Jerarquía de Capas y Elevación
- **Nivel 0 (Fondo Base Global)**: `#0d0d0f` (`--color-surface-0`). Configurado a nivel global en el `body`, `RootLayout` y `AppLayout`. Proporciona un lienzo consistente, mate y sin distracciones.
- **Hero Glow (Resplandor Sommelier Opcional)**: Gradiente radial superior suave en tono vino (`bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,20,40,0.15),rgba(255,255,255,0))]`) aplicado a los encabezados principales (Dashboard y Maridaje).
- **Nivel 1 (Tarjetas, Paneles y Contenedores)**: `bg-[#141417]/80` (`--color-surface-1`) con borde sutil `border border-white/[0.08]` y esquinas `rounded-xl` o `rounded-2xl` con `backdrop-blur-md` o `backdrop-blur-xl`.
- **Nivel 2 (Modales, Selectores y Elementos Activos)**: `bg-[#1c1c22]` (`--color-surface-2`) con borde `border border-white/[0.12]` (o acento vino en selección).

### 10.2 Adaptación en Vistas Clave
- **Catálogo / Dashboard (`DashboardPage.tsx`, `QuickActions.tsx`, `FilterChips.tsx`, `DashboardNavbar.tsx`)**:
  - Retiro definitivo de la imagen escenográfica de corchos fijos (`corchos-vinos.webp`), del `blur` en scroll, del auto-scroll forzado, de la tira `Metrics` y de los selectores/popovers redundantes del Hero.
  - **Hero Equilibrado + `<Collapse>` de MUI**: Alineado al mismo ancho del Navbar (`1280px`) con fondo ambiental continuo. En estado reposo muestra saludo, *"¿Qué vamos a descorchar hoy?"*, subtítulo y el bloque unificado sticky (buscador + `FilterChips`), eliminando por completo el encabezado redundante *"Explorá por Bodegas"* para que la primera bodega (`WineryBlock`) y sus cards entren cómodas en el viewport inicial. Al escribir o activar un filtro rápido (`isFiltering`), `<Collapse in={!isFiltering}>` de `@mui/material` oculta suavemente el saludo y el titular sin ejecutar `scrollIntoView`.
  - **Bloque Unificado Sticky (`QuickActions.tsx` + `FilterChips.tsx`)**: Anclado en `position: sticky; top: 72px` debajo de `DashboardNavbar` (fijo sin autohide en `/dashboard` con `h-[72px]`). Agrupa en una sola unidad el `TextField` minimalista de `@mui/material` (`InputAdornment` con `SearchIcon`, `IconButton` con `CloseIcon`, `autoComplete="off"`, sin selectores ni popover, conectado a la búsqueda multiparámetro en `GET /api/wines/search?search=...&minRating=...`) y justo debajo (`mt: 2`) la fila única de `FilterChips` (`<Chip>` de `@mui/material` + selector desplegable `Puntaje ★` con `<Menu>` combinable con cepa/región y búsqueda por texto).
  - **Feed Paginado con Seed Estable, Caché por Página, Memoria SPA y Carrusel Animado (`DashboardPage.tsx`, `WineryBlock.tsx`, `DashboardNavbar.tsx`)**: En reposo (`!isFiltering`), genera un `seed` único por carga completa con inicialización perezosa (`useState(() => ...)`, inmune a doble disparo en `React.StrictMode`) y consume `GET /api/catalog/feed` bajo demanda con paginación inferior (`<Pagination>` de MUI). Sincroniza `q`, `chip`, `rating` y `page` con `useSearchParams` y conserva el `seed` y las páginas visitadas en memoria SPA (`spaFeedSession`) para que los botones *"← Volver"* (`navigate(-1)` en `WineDetailView.tsx`, `WineDetailPage.tsx`, `ProfilePage.tsx`, `ProfileTopBar.tsx` y `WineryPublicTopBar.tsx`) restauren exactamente la vista, página y filtros previos sin recargar ni remezclar. Al hacer clic en **"Explorar"** en `DashboardNavbar`, se reinician los filtros, la página 1, el `seed` y el scroll vuelve al tope. Cada `WineryBlock` anima el desplazamiento horizontal de sus vinos mediante un track flex con `translateX` y transición CSS suave (`inert` y `aria-hidden` en slides fuera de vista).
  - **Alta de Vino Comunitario desde Búsqueda (`DashboardPage.tsx` + `QuickAddBottleModal.tsx`)**: Al buscar por texto, muestra al final de la grilla de resultados (y en el empty state) una card/CTA *"Crear vino de comunidad"* que abre `QuickAddBottleModal` pre-rellenando el nombre buscado. En el modal se eliminó el campo *"Ubicación en Cava"* y se incorporó el checkbox opcional *"También guardar en mi cava"* (si se desmarca, envía el vino a revisión vía `POST /api/wines` con toast de confirmación de envío a revisión).
  - Fondo global `#0d0d0f` con el gradiente radial sutil en el hero.
  - Tarjetas de botellas (`WineryBlock.tsx` y `DashboardWineCard.tsx`) intactas con Nivel 1 (`bg-[#141417]/80`, `border-white/[0.08]`) y hover a Nivel 2 (`hover:bg-[#1c1c22]`).
- **Maridajes (`PairingPage.tsx` y `PairingInteractiveHub.tsx`)**:
  - Supresión del fondo SVG repetitivo a pantalla completa.
  - Eliminación de la `Navbar` y `footer` duplicados en `PairingPage`, delegando la persistencia a `AppLayout`.
  - Eliminación de la sección inferior redundante de pautas de cava (`PromoBlocks` y "Guía Complementaria de Guarda"), focalizando la vista 100% en el Hub de Maridajes y sus fichas interactivas.
  - Título y descripción tipográfica limpios directamente sobre el lienzo, con margen superior despegado (`pt-28 sm:pt-36`) para no solaparse con el navbar fixed.
  - Tarjetas de interacción ("¿Qué vas a comer?", "¿Qué vas a tomar?", categorías y fichas) tratadas bajo Nivel 1 con estados activos en Nivel 2.

### 10.3 Profundidad, Relieve y Spotlight de Botellas en Catálogo
- **Ambient Glow en Cabecera de Catálogo**: Contenedor envolvente de "Explorá por Bodegas" y filtros con gradiente radial sutil en tono vino: `bg-[radial-gradient(ellipse_70%_60%_at_50%_-10%,rgba(160,20,50,0.12),transparent)]`.
- **Relieve Tridimensional en Tarjetas de Vinos y Carrusel Editorial (`WineryBlock.tsx`)**:
  - Paginación interactiva por bloques de 4 vinos en pantallas de escritorio (adaptable a 2 en tablet y 1 en móvil).
  - Flechas de navegación flotantes sobre los márgenes laterales (`ChevronLeft` / `ChevronRight`) que se ocultan en los límites (primera y última página) o cuando la bodega tiene 4 o menos vinos.
  - Indicadores discretos de página (dots) interactivos con soporte de accesibilidad (`role="tablist"` / `role="tab"`).
  - Soporte de gestos táctiles (swipe) para pantallas móviles.
  - Elevación Nivel 1 refinada: `bg-[#131316]` con borde fino `border border-white/[0.07]`.
  - Microinteracción de elevación física en hover: `hover:border-white/[0.18] hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/60 transition-all duration-300`.
- **Escenario Blanco Fijo (4:5) para Botellas y Unificación de Componentes**:
  - Homologación de tarjetas en catálogo y dashboard: se utiliza el mismo componente `DashboardWineCard.tsx` tanto en los bloques de bodega del dashboard (`WineryBlock.tsx`) como en el catálogo completo de la bodega (`/bodegas/:id/catalogo`).
  - En tarjetas (`DashboardWineCard.tsx`): Escenario blanco en proporción fija 4:5 (`aspect-[4/5]`, `bg-white rounded-lg shadow-sm`) con entrega uniforme, imagen contenida (`object-contain`) con micro-zoom al hover (`group-hover:scale-105`), y fallback limpio (`BottleVector`) ante ausencia o error de carga de imagen (`data-testid="dashboard-card-image-container"`).
  - En la vista individual del vino (`WineDetailView.tsx`): Contenedor de escenario blanco 4:5 (`w-full aspect-[4/5] bg-white rounded-2xl shadow-2xl`, `data-testid="wine-detail-stage"`) con imagen completa de botella (`object-contain`) y fallback `WineBottleSilhouette` con microtipografía editorial de añada en caso de no disponer de imagen o error de carga.
- **Píldoras de Filtros con Contraste Editorial (`FilterChips.tsx`)**:
  - Activo ("TODOS"): `bg-rose-950/40 border border-rose-700/60 text-rose-200 shadow-sm`.
  - Inactivo: `border border-white/[0.08] hover:border-white/[0.16] text-neutral-400 hover:text-neutral-200`.
