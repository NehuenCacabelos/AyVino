# 🍷 AyVino

Plataforma social y colaborativa diseñada para catalogar, puntuar, reseñar y comparar vinos, conectando de forma fluida a la comunidad de entusiastas del vino con las bodegas productoras oficiales.

---

## 📋 Tabla de Contenidos

- [Propósito y Visión](#-propósito-y-visión)
- [Reglas de Negocio Implementadas](#-reglas-de-negocio-implementadas)
- [Stack Tecnológico](#-stack-tecnológico)
- [Requisitos Previos](#-requisitos-previos)
- [Configuración de Entorno y Secretos](#-configuración-de-entorno-y-secretos)
- [Puesta en Marcha Local](#-puesta-en-marcha-local)
- [Uso de la Colección de Postman](#-uso-de-la-colección-de-postman)
- [Documentación Interactiva de la API](#-documentación-interactiva-de-la-api)
- [Ejecución de Pruebas y Control de Calidad](#-ejecución-de-pruebas-y-control-de-calidad)
- [Arquitectura y Estructura del Repositorio](#-arquitectura-y-estructura-del-repositorio)
- [Resumen de Módulos y Endpoints](#-resumen-de-módulos-y-endpoints)
- [Roles y Navegación del Frontend](#-roles-y-navegación-del-frontend)
- [Centro de Documentación Viva y Vault de Obsidian (`docs/`)](#-centro-de-documentación-viva-y-vault-de-obsidian-docs)

---

## 🎯 Propósito y Visión

AyVino resuelve la fragmentación y falta de trazabilidad en la información sobre vinos:
1. **Catálogo Dual (Oficial vs. Comunidad)**: Los usuarios pueden cargar botellas no catalogadas ("Agregado por la comunidad"), mientras que las bodegas oficiales pueden registrarse, certificar sus etiquetas y reclamar (`claim`) los vinos cargados previamente por los usuarios preservando calificaciones y reseñas históricas. Un detector de duplicados y una fusión administrativa mantienen el catálogo limpio.
2. **Corte y Composición Detallada (Blends)**: Soporte estructurado para varietales puros y cortes con porcentajes verificados de uva, más un **perfil sensorial** por añada (cuerpo, taninos, acidez, fruta, madera y persistencia).
3. **Maridajes Gastronómicos**: Catálogo especializado de maridajes clasificados por categoría (carnes, pescados, mariscos, quesos, postres, pastas, vegetarianos, picadas y otros) asociados directamente a las etiquetas, con un hub interactivo de maridaje en el frontend.
4. **Georreferenciación Vitivinícola**: Jerarquía territorial que modela Provincias (`States`), Ciudades (`Cities`) y Terruños/Regiones (`Locations`), con resolución de coordenadas contra la API Georef del Estado argentino y mapas interactivos.
5. **Red Social y Comunidad**: Seguimiento entre aficionados y a bodegas oficiales, marcas de vinos deseados, probados y favoritos, registro de descorches (bitácora de catas) y gestión de cavas virtuales.
6. **Imágenes de Marca y Producto**: Avatares, logos y banners de bodega e imágenes de cada añada, almacenados y optimizados en Cloudinary.
7. **Paneles por Rol**: Un panel de gestión para bodegas (catálogo, reclamo de vinos, seguidores, configuración) y un panel de administración con moderación, estadísticas y auditoría.

---

## ⚖️ Reglas de Negocio Implementadas

El sistema implementa rigurosamente el dominio vinícola bajo los siguientes lineamientos:

- **Adopción y Reclamo Oficial (`claim`)**: Una bodega oficial puede listar candidatos (`GET /api/wines/claim-candidates/{wineryId}`) y reclamar vinos comunitarios (`POST /api/wines/claim/{wineryId}`). La etiqueta pasa a ser oficial (`SourceType = 2`), se enlaza formalmente a la bodega y se preservan todas sus añadas, reseñas y notas históricas.
- **Detección y Fusión de Duplicados**: Antes de cargar un vino nuevo se puede consultar `GET /api/wines/check-duplicate`. Si ya existen duplicados, un Administrador puede unificarlos con `POST /api/wines/{targetId}/merge/{duplicateId}`; la operación queda registrada en el log de auditoría.
- **Moderación de Estados**:
  - **Bodegas (`Wineries`)**: `Pending = 1`, `Approved = 2`, `Rejected = 3`. Solo bodegas aprobadas pueden emitir vinos oficiales o recibir seguidores.
  - **Ciudades (`Cities`)**: `Approved = 1`, `Pending = 2`, `Rejected = 3`. Alta comunitaria en estado pendiente hasta moderación administrativa.
  - **Vinos y Añadas (`Wines` / `WineVintages`)**: `Pending = 1`, `Approved = 2`, `Rejected = 3`. Una añada no aprobada solo es visible para quien la cargó, el dueño de la bodega y los administradores.
- **Roles y Ownership (Seguridad)**:
  - Roles definidos en el sistema: `User` (aficionados / sommeliers comunitarios), `Winery` (titulares de bodegas), y `Admin` (administradores y moderadores).
  - Control de acceso por titularidad: Solo el dueño de una bodega aprobada (o un Administrador) puede publicar o editar vinos y añadas oficiales.
  - Separación de experiencias: el rol `Winery` no tiene cava, descorches ni marcas personales (`RequireNonWinery`), y una bodega solo puede reseñar sus propios vinos.
  - Privacidad de cavas: El acceso a cavas de terceros retorna `404 Not Found` en lugar de `403` para no filtrar la existencia de inventarios privados.
- **Composición de Uvas (Blends)**: La suma total de los porcentajes de cepas asociadas a una añada no puede superar el 100%.
- **Calificaciones y Rating Enológico**:
  - Las puntuaciones van de **1,0 a 5,0 con un único decimal** (pasos de 0,1).
  - Las etiquetas y añadas no publican un promedio de puntuación hasta haber acumulado un umbral mínimo de 5 reseñas (`review_count >= 5`), evitando sesgos estadísticos.
- **Red Social (Follows)**:
  - Los usuarios pueden seguir a otros aficionados (`POST /api/users/{id}/follow`) y a bodegas oficiales aprobadas (`POST /api/wineries/{id}/follow`).
  - Validación contra auto-seguimiento (`400 Bad Request`) e imposibilidad de seguir bodegas pendientes o inexistentes (`404 Not Found`).
- **Marcas Personales (UserWines)**:
  - Gestión de listas personales: `wanted` (deseado), `favorite` (favorito) y `tried` (probado).
  - La marca de `tried` es acumulativa y permanente en la trayectoria del usuario.
- **Descorches (Uncorks)**: Cada vez que un usuario abre una botella puede registrar el descorche, ya sea desde su cava (`/uncork`) o de forma directa (`POST /api/users/me/uncorks`), construyendo su bitácora de catas.
- **Cavas Virtuales (Cellars & CellarItems)**:
  - Múltiples cavas por usuario, con control de nombres duplicados por usuario (`409 Conflict`).
  - Inventario de botellas con cantidades, fecha de adquisición y notas, con alta rápida (`quick-add`).
  - Protección de borrado: Una cava con botellas asociadas no puede eliminarse (`409 Conflict`).
- **Enocuidado y Servicio (WineCare)**:
  - Motor enológico que analiza el tipo de vino (`WineType`) y tiempo de guarda para sugerir temperatura óptima de servicio, tiempos recomendados de decantación y ventana de consumo.
- **Perfil Sensorial (Sensory)**: Cada añada expone un perfil de seis ejes calculado a partir de las cepas del corte, con vista previa (`POST /api/sensory/preview`) antes de guardarlo.
- **Imágenes**:
  - Formatos permitidos: JPG, PNG y WEBP, con un máximo de 5 MB. Además de la cabecera HTTP se valida la firma real del archivo (*magic bytes*).
  - La imagen anterior se elimina al reemplazarla y, si falla la transacción en base de datos, se compensa el borrado en Cloudinary.
- **Auditoría**: Las acciones administrativas sensibles (cambios de estado, borrados, cambios de rol, ABM de cepas y maridajes, fusión de vinos, moderación de reseñas) quedan registradas y consultables por el Administrador.
- **Protección de Fuerza Bruta y Lockout**:
  - Tras 5 intentos fallidos consecutivos de login, la cuenta del usuario se bloquea temporalmente por 15 minutos (`BlockedUntil`).
  - Rate limiting adicional por IP en endpoints de autenticación (`15 solicitudes por minuto`) y en la resolución de coordenadas a ubicación (`60 solicitudes por minuto`).

---

## 🛠️ Stack Tecnológico

| Capa | Tecnologías Clave | Justificación Arquitectural |
| :--- | :--- | :--- |
| **Backend API** | C# / .NET 10 (Minimal APIs) | Alto rendimiento, sintaxis concisa y bajo overhead de memoria. |
| **Acceso a Datos** | Dapper (Micro-ORM) | Consultas SQL directas, optimizadas y mapeo nativo con PostgreSQL. |
| **Base de Datos** | PostgreSQL 16 (Alpine en Docker) | Motor relacional robusto con extensión `pg_trgm` para búsquedas difusas. |
| **Migraciones** | FluentMigrator (C# Runner) | Control de cambios de esquema estructurado, versionado y reproducible en C#. |
| **Frontend SPA** | React 19 + TypeScript + Vite 8 + React Router 7 | Interfaz reactiva, compilación instantánea (HMR), ruteo centralizado y tipado estricto sin `any`. |
| **Diseño y Estilos** | Tailwind CSS v4 + Lucide React | Estética editorial vinícola, cálida y limpia con micro-interacciones sutiles. |
| **Mapas** | Leaflet + React-Leaflet | Selección de región y visualización geográfica de bodegas. |
| **Imágenes** | Cloudinary | Almacenamiento, optimización y entrega de avatares, logos, banners y fotos de añadas. |
| **Geolocalización** | API Georef (datos.gob.ar) | Resolución oficial de coordenadas a provincia y departamento. |
| **Seguridad** | JWT Bearer + Refresh Tokens rotativos + PBKDF2 | Autenticación stateless segura, mitigación de timing attacks y revocación de sesiones. |
| **API Docs** | Scalar API Reference + OpenAPI v3 | Documentación interactiva moderna integrada en Minimal APIs. |
| **Testing** | xUnit (backend) + Vitest + Testing Library (frontend) | Cobertura automatizada de reglas de negocio, seguridad y componentes. |

---

## 💻 Requisitos Previos

Asegúrate de contar con el siguiente software instalado en tu entorno de desarrollo:
- **.NET SDK**: Versión 10.0
- **Node.js**: Versión 20.x o superior
- **npm**: Versión 10.x o superior
- **Docker** y **Docker Compose**: Para la base de datos PostgreSQL en contenedor
- **Cuenta de Cloudinary** (el plan gratuito alcanza): Necesaria para las credenciales de almacenamiento de imágenes

---

## ⚙️ Configuración de Entorno y Secretos

> [!IMPORTANT]
> **Gestión segura de credenciales**: El archivo `appsettings.json` no contiene connection strings, claves ni credenciales codificadas. La configuración sensible (base de datos, JWT y Cloudinary) se realiza mediante **.NET User Secrets** en desarrollo o mediante **Variables de Entorno** en producción.

### 1. Variables de Docker (`compose.yml` / `.env`)

Copia la plantilla de variables de entorno en la raíz del proyecto:

```bash
cp .env.example .env
```

Contenido de `.env`:
```ini
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=ayvino_db
POSTGRES_PORT=5432
```

> [!NOTE]
> **Puerto 5432**: El contenedor expone y mapea la base de datos en el puerto estándar `5432`. Verifica que tu connection string apunte a `Port=5432`. Si ya tenés un PostgreSQL local ocupando ese puerto, podés usar `5433` tanto en el `.env` como en la connection string. Si cambiás el puerto de un contenedor ya creado, recrealo con `docker compose down` y `docker compose up -d`.

### 2. Configuración del Backend con User Secrets (.NET)

Para configurar la cadena de conexión y generar una clave secreta propia para JWT (mínimo 32 caracteres / 256 bits) en desarrollo sin dejar secretos en archivos versionados:

**Generación de clave y configuración con .NET User Secrets:**

```bash
# Configurar cadena de conexión
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=ayvino_db;Username=postgres;Password=postgres" --project src/backend/AyVino.Api

# Generar y configurar clave JWT en Linux / macOS (Bash con OpenSSL):
JWT_KEY=$(openssl rand -base64 48)
dotnet user-secrets set "Jwt:SecretKey" "$JWT_KEY" --project src/backend/AyVino.Api

# Generar y configurar clave JWT en Windows (PowerShell):
$jwtKey = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
dotnet user-secrets set "Jwt:SecretKey" $jwtKey --project src/backend/AyVino.Api
```

**Credenciales de Cloudinary (almacenamiento de imágenes):**

```bash
dotnet user-secrets set "Cloudinary:CloudName" "<tu-cloud-name>" --project src/backend/AyVino.Api
dotnet user-secrets set "Cloudinary:ApiKey" "<tu-api-key>" --project src/backend/AyVino.Api
dotnet user-secrets set "Cloudinary:ApiSecret" "<tu-api-secret>" --project src/backend/AyVino.Api

# Opcional: "dev" (por defecto) o "prod"
dotnet user-secrets set "Cloudinary:Environment" "dev" --project src/backend/AyVino.Api
```

**O bien mediante variables de entorno:**

```powershell
# Windows (PowerShell)
$env:ConnectionStrings__DefaultConnection = "Host=localhost;Port=5432;Database=ayvino_db;Username=postgres;Password=postgres"
$env:Jwt__SecretKey = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
$env:Cloudinary__CloudName = "<tu-cloud-name>"
$env:Cloudinary__ApiKey = "<tu-api-key>"
$env:Cloudinary__ApiSecret = "<tu-api-secret>"
```

```bash
# Linux / macOS (Bash)
export ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=ayvino_db;Username=postgres;Password=postgres"
export Jwt__SecretKey="$(openssl rand -base64 48)"
export Cloudinary__CloudName="<tu-cloud-name>"
export Cloudinary__ApiKey="<tu-api-key>"
export Cloudinary__ApiSecret="<tu-api-secret>"
```

> [!NOTE]
> **User Secrets no viajan entre máquinas**: se guardan por equipo y por proyecto. Si trabajás desde más de una computadora, tenés que cargarlos en cada una.

> [!WARNING]
> **Requisitos obligatorios para el arranque**: La API valida la configuración al iniciar y rechaza la inicialización si falta alguno de estos valores:
> - `Jwt:SecretKey` (o `Jwt__SecretKey`) con un mínimo de 32 caracteres (256 bits).
> - `Cloudinary:CloudName`, `Cloudinary:ApiKey` y `Cloudinary:ApiSecret`. `Cloudinary:Environment` solo admite `dev` o `prod`.

---

## 🚀 Puesta en Marcha Local

### Paso 1: Iniciar PostgreSQL con Docker

Desde la raíz del repositorio:

```bash
docker compose up -d postgres
```

Para verificar que el contenedor se encuentra saludable y escuchando en el puerto `5432`:
```bash
docker compose ps
```

> [!CAUTION]
> `docker compose down -v` elimina también el volumen de datos. Usalo solo si querés resetear la base de datos de cero.

### Paso 2: Iniciar la API Backend (.NET)

```bash
dotnet run --project src/backend/AyVino.Api --launch-profile http
```

La API estará escuchando en: [http://localhost:5230](http://localhost:5230).

> **Migraciones automáticas**: Al iniciar, `Program.cs` ejecuta automáticamente el runner de `FluentMigrator`, aplicando todas las migraciones estructuradas pendientes: esquema completo, índices trigram de búsqueda, y semillas de provincias, departamentos, cepas (con sus valores sensoriales) y maridajes.

### Paso 3: Iniciar el Frontend (React + Vite)

En una terminal separada:

```bash
cd src/frontend
npm install
npm run dev
```

La aplicación web estará disponible en [http://localhost:5173](http://localhost:5173).

---

## 📬 Uso de la Colección de Postman

El proyecto incluye una suite integral de endpoints y pruebas automatizadas en el directorio `postman/`:
- `postman/AyVino.postman_collection.json`: Colección completa organizada en carpetas de configuración, casos felices por módulo (Auth, Users, Wineries, Locations, Grapes, Wines, Vintages, Pairings, Reviews, Follows, UserWines, Cellars, WineCare y Uncorks), casos de error (400, 401, 403, 404, 409) y carpetas de administración (Audit Log y Admin Stats).
- `postman/AyVino.postman_environment.json`: Entorno con variables configuradas (`baseUrl`, credenciales y tokens por rol, e IDs dinámicos).

### Cómo importar y ejecutar en Postman:

1. Abrí **Postman** y hacé clic en **Import**.
2. Seleccioná los dos archivos dentro de la carpeta `postman/`:
   - `AyVino.postman_collection.json`
   - `AyVino.postman_environment.json`
3. En la esquina superior derecha de Postman, seleccioná el entorno activo: **AyVino - Localhost**.
4. Abrí la carpeta `01 - Casos felices > Auth` y ejecutá las peticiones de login para los diferentes roles:
   - `Login - Sommelier / Usuario Común` -> Almacena `userToken` y `myUserId`.
   - `Login - Dueño Bodega (Winery)` -> Almacena `ownerToken` y `wineryToken`.
   - `Login - Administrador` -> Almacena `adminToken`.
5. Los scripts de prueba automáticos (**Tests**) configurados en cada petición capturan dinámicamente los identificadores generados (`wineryId`, `wineId`, `vintageId`, `cellarId`, `pairingId`, etc.) y los reinyectan en las llamadas subsiguientes, garantizando un flujo de prueba completamente encadenado y sin intervención manual.

---

## 📖 Documentación Interactiva de la API

Cuando el backend se ejecuta en modo `Development`, dispones de:
- **Scalar API Reference (UI Interactiva Moderna)**: [http://localhost:5230/scalar/v1](http://localhost:5230/scalar/v1)
- **Especificación OpenAPI (JSON OpenAPI v3)**: [http://localhost:5230/openapi/v1.json](http://localhost:5230/openapi/v1.json)

---

## 🧪 Ejecución de Pruebas y Control de Calidad

De acuerdo con la constitución del proyecto ([`AGENTS.md`](AGENTS.md)), todo cambio debe mantener **cero advertencias del compilador y todas las pruebas en verde**.

### Pruebas Unitarias de Backend (.NET)

La suite de xUnit (`tests/AyVino.UnitTests`) supera los 700 casos y cubre servicios, reglas de negocio, seguridad y autorización, visibilidad de vinos y bodegas, imágenes, migraciones y validaciones. Para correrla:

```bash
dotnet test
```

### Pruebas de Frontend (Vitest + Testing Library)

```bash
cd src/frontend
npm test         # Pruebas de componentes, hooks, utilidades y páginas con Vitest
```

### Verificación de Tipos y Linter en Frontend (TypeScript / ESLint)

```bash
cd src/frontend
npm run build    # Chequeo estricto de tipos con tsc y compilación de producción con Vite
npm run lint     # Análisis estático de código con ESLint
```

---

## 🏛️ Arquitectura y Estructura del Repositorio

AyVino implementa **Vertical Slice Architecture**. Cada funcionalidad de negocio se organiza en su propio slice vertical autosuficiente (Endpoints, Servicios, Repositorios, DTOs, Modelos):

```text
AyVino/
├── .agents/                    # Flujos de trabajo y habilidades del asistente AI
├── AyVinoObsidian/             # Vault de Obsidian para navegar la documentación
├── docs/                       # Documentación viva y técnica centralizada
│   ├── 00_Meta/                # Guía de estilo y plantillas del vault
│   ├── 01_Dominio/             # Conocimiento vitivinícola (maridajes, cepas, regiones)
│   ├── 02_Proyecto/            # Arquitectura, guías de desarrollo, requerimientos y roadmap
│   ├── 03_Inbox_Ideas/         # Ideas pendientes de análisis
│   ├── frontend/               # Notas de diseño y rediseños del frontend
│   └── reportes/               # Reportes de cada bloque de trabajo
├── postman/                    # Colección y variables de entorno para Postman
│   ├── AyVino.postman_collection.json
│   └── AyVino.postman_environment.json
├── src/
│   ├── backend/
│   │   └── AyVino.Api/         # Proyecto Web API principal (.NET 10 Minimal APIs)
│   │       ├── Common/         # Infraestructura transversal
│   │       │   ├── Constants/  # Roles (AppRoles) y políticas (AppPolicies)
│   │       │   ├── Data/       # Factoría de conexiones Npgsql y TypeHandlers
│   │       │   ├── Exceptions/ # Excepciones de dominio tipadas (AppException, NotFound, Conflict, etc.)
│   │       │   ├── Extensions/ # Opciones JSON y helpers HTTP (cabecera X-Total-Count)
│   │       │   ├── Middleware/ # Manejo global RFC 7807 (ProblemDetails)
│   │       │   ├── Models/     # Modelos compartidos (PagedResult)
│   │       │   └── Security/   # Hasher PBKDF2, generador de JWT Bearer y Actor
│   │       ├── Features/       # Vertical Slices del sistema
│   │       │   ├── Auth/           # Login, rotación de refresh tokens, revocación y lockout
│   │       │   ├── Users/          # Registro, perfiles, avatar y gestión administrativa paginada
│   │       │   ├── Wineries/       # Registro unificado, logo/banner y aprobación de bodegas
│   │       │   ├── WineryCatalog/  # Catálogo de gestión (dueño) y vidriera pública de la bodega
│   │       │   ├── Locations/      # Provincias (States), Ciudades (Cities) y Regiones (Locations)
│   │       │   ├── Grapes/         # Catálogo maestro de cepas y varietales
│   │       │   ├── Wines/          # Vinos, añadas (vintages), búsqueda, duplicados, fusión y reclamos
│   │       │   ├── Pairings/       # Maridajes culinarios y relaciones N:M con etiquetas
│   │       │   ├── Reviews/        # Calificaciones y reseñas por añada con umbral mínimo
│   │       │   ├── Uncorks/        # Registro de descorches (bitácora de catas)
│   │       │   ├── Follows/        # Seguimiento social a usuarios y bodegas aprobadas
│   │       │   ├── UserWines/      # Vinos deseados (wanted), probados (tried) y favoritos
│   │       │   ├── Cellars/        # Cavas personales, inventario de botellas y care-summary
│   │       │   ├── WineCare/       # Recomendaciones de temperatura, decantación y consumo
│   │       │   ├── Sensory/        # Perfil sensorial de seis ejes por añada
│   │       │   ├── Images/         # Subida y entrega de imágenes con Cloudinary
│   │       │   ├── Catalog/        # Filtros del catálogo y sugerencias de búsqueda difusa
│   │       │   ├── Audit/          # Registro de auditoría de acciones administrativas
│   │       │   └── AdminStats/     # Estadísticas del panel de administración
│   │       ├── Migrations/     # Migraciones estructuradas y semillas con FluentMigrator
│   │       └── Program.cs      # Configuración de pipeline, seguridad y mapeo de rutas
│   └── frontend/               # Single Page Application (React 19 + TypeScript + Vite)
│       ├── public/             # Recursos estáticos
│       ├── tests/              # Pruebas de componentes, features, páginas y utilidades (Vitest)
│       └── src/
│           ├── assets/         # Ilustraciones de marca, cepas y platos
│           ├── components/     # Componentes compartidos y layouts
│           ├── features/       # Módulos por funcionalidad (admin, auth, cava, dashboard, pairings, users, wines, winery)
│           ├── hooks/          # Hooks reutilizables
│           ├── lib/            # Utilidades (imágenes, avatar, formato de rating)
│           ├── pages/          # Vistas principales
│           ├── routes/         # Definición centralizada de rutas (AppRoutes)
│           ├── services/       # Cliente HTTP (Axios)
│           ├── styles/         # Tokens de diseño y estilos globales
│           ├── types/          # Interfaces TypeScript estrictas
│           └── App.tsx         # Componente raíz
├── tests/
│   ├── AyVino.UnitTests/       # Pruebas unitarias en xUnit (.NET 10)
│   └── e2e/                    # Scripts de pruebas end-to-end y utilitarios de base de datos
├── AGENTS.md                   # Constitución y reglas de ingeniería
├── AyVino.slnx                 # Solución .NET
├── compose.yml                 # Definición del contenedor PostgreSQL 16
├── .env.example                # Plantilla de variables de entorno para Docker
└── README.md                   # Documentación principal de bienvenida
```

---

## 📡 Resumen de Módulos y Endpoints

| Módulo / Slice | Prefijo HTTP | Propósito Principal |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | Login, rotación de refresh tokens, logout, cambio de contraseña y rate limiting. |
| **Users** | `/api/users` | Registro público, perfil personal (`/me`), avatar y gestión administrativa paginada con filtros. |
| **Wineries** | `/api/wineries` | Catálogo de bodegas, alta comunitaria, onboarding unificado (`/register`), aprobación, y logo/banner. |
| **Winery Catalog** | `/api/wineries/me/catalog`, `/api/wineries/{id}/public`, `/api/wineries/{id}/catalog` | Catálogo de gestión del dueño y vidriera pública de cada bodega. |
| **States** | `/api/states` | Listado y consulta de provincias argentinas precargadas. |
| **Cities** | `/api/cities` | Consulta paginada, alta comunitaria y moderación administrativa. |
| **Locations** | `/api/locations` | Terruños y regiones vitivinícolas asociadas a ciudades, y resolución de coordenadas (`/resolve`). |
| **Grapes** | `/api/grapes` | Catálogo maestro de cepas/varietales (Malbec, Cabernet Franc, etc.). |
| **Wines** | `/api/wines` | CRUD de vinos, filtros paginados, blends, búsqueda difusa (`/search`), duplicados (`/check-duplicate`, `/merge`) y reclamo oficial (`/claim`). |
| **Wine Vintages** | `/api/wines/{id}/vintages`, `/api/wine-vintages` | Añadas de cada vino, moderación, imagen y listado administrativo. |
| **Sensory** | `/api/wines/{id}/vintages/{vId}/sensory`, `/api/sensory/preview` | Perfil sensorial de la añada y vista previa del cálculo. |
| **Pairings** | `/api/pairings`, `/api/wines/{id}/pairings` | Catálogo de maridajes y asociación N:M con etiquetas de vino. |
| **Reviews** | `/api/reviews`, `/api/wine-vintages/{id}/reviews`, `/api/wines/{id}/reviews` | Calificaciones (1,0 a 5,0) y reseñas con cálculo de rating tras 5 opiniones. |
| **Uncorks** | `/api/users/me/uncorks` | Registro y listado de descorches del usuario. |
| **Follows** | `/api/users/{id}/follow`, `/api/wineries/{id}/follow` | Red social: seguir y dejar de seguir a usuarios y a bodegas aprobadas, y listar seguidores. |
| **UserWines** | `/api/wines/{id}/{wanted\|tried\|favorite}`, `/api/user-wines/me` | Marcas personales de vinos deseados, probados y favoritos. |
| **Cellars** | `/api/cellars` | Cavas virtuales, inventario de botellas, alta rápida, descorche y resumen enológico (`care-summary`). |
| **WineCare** | `/api/wines/{id}/vintages/{vId}/care-recommendations` | Guía de servicio, temperatura, decantación y ventana óptima de consumo. |
| **Catalog** | `/api/catalog/filters`, `/api/search/suggestions` | Opciones de filtrado del catálogo y sugerencias de búsqueda. |
| **Images** | `/api/images/{id}` | Lectura pública de imágenes (la subida se hace desde los recursos que las poseen). |
| **Audit** | `/api/audit-log` | Consulta del registro de auditoría (solo Administrador). |
| **Admin Stats** | `/api/admin/stats` | Indicadores del panel, distribución por varietales y bodegas por región (solo Administrador). |

---

## 🧭 Roles y Navegación del Frontend

El frontend adapta su navegación al rol de la sesión:

| Rol | Rutas principales | Qué puede hacer |
| :--- | :--- | :--- |
| **Visitante** | `/`, `/para-bodegas`, `/login`, `/register`, `/bodegas/:id`, `/bodegas/:id/catalogo` | Conocer la plataforma, registrarse y navegar la vidriera pública de las bodegas. |
| **Usuario** | `/dashboard`, `/catalogo`, `/vinos/:id`, `/maridaje`, `/cava`, `/perfil`, `/perfil/:username`, `/cuenta` | Explorar y buscar vinos, reseñar, marcar favoritos, armar cavas, registrar descorches, consultar maridajes y seguir a otros usuarios y bodegas. |
| **Bodega** | `/bodega/registro`, `/bodega/dashboard`, `/bodega/perfil`, `/bodega/catalogo`, `/bodega/vinos`, `/bodega/vinos/nuevo`, `/bodega/reclamar`, `/bodega/seguidores`, `/bodega/configuracion` | Gestionar el perfil y la identidad de la bodega, publicar etiquetas y añadas, reclamar vinos de la comunidad y ver a sus seguidores. |
| **Admin** | `/admin`, `/admin/bodegas`, `/admin/ciudades`, `/admin/cosechas`, `/admin/usuarios`, `/admin/uvas`, `/admin/maridajes`, `/admin/vinos`, `/admin/resenas`, `/admin/auditoria` | Moderar contenido, administrar catálogos, ver estadísticas y consultar la auditoría. |

---

## 📚 Centro de Documentación Viva y Vault de Obsidian (`docs/`)

Para profundizar en cualquier aspecto técnico o de negocio, consulta los documentos especializados en el Vault de Obsidian:

- 📑 [**Índice General del Vault (`docs/README.md`)**](docs/README.md)
- 🏗️ [**Arquitectura Global del Sistema (`docs/02_Proyecto/Arquitectura/Arquitectura_Overview.md`)**](docs/02_Proyecto/Arquitectura/Arquitectura_Overview.md)
- 🔄 [**Flujos de Datos y Decisiones Técnicas (`docs/02_Proyecto/Arquitectura/Flujos_De_Datos.md`)**](docs/02_Proyecto/Arquitectura/Flujos_De_Datos.md)
- ⚙️ [**Diseño Backend y Vertical Slices (`docs/02_Proyecto/Arquitectura/Backend_Overview.md`)**](docs/02_Proyecto/Arquitectura/Backend_Overview.md)
- 🔌 [**Catálogo Exhaustivo de Endpoints API (`docs/02_Proyecto/Arquitectura/Catalogo_Endpoints_API.md`)**](docs/02_Proyecto/Arquitectura/Catalogo_Endpoints_API.md)
- 🗄️ [**Esquema de Base de Datos y Migraciones (`docs/02_Proyecto/Arquitectura/Base_De_Datos_Migraciones.md`)**](docs/02_Proyecto/Arquitectura/Base_De_Datos_Migraciones.md)
- 🔐 [**Seguridad, JWT y Autenticación (`docs/02_Proyecto/Arquitectura/Seguridad_Y_Autenticacion.md`)**](docs/02_Proyecto/Arquitectura/Seguridad_Y_Autenticacion.md)
- 🍇 [**Ciclo de Vida del Vino y Reclamo Oficial (`docs/02_Proyecto/Arquitectura/Ciclo_Vida_Vino.md`)**](docs/02_Proyecto/Arquitectura/Ciclo_Vida_Vino.md)
- 🎨 [**Diseño y Arquitectura Frontend (`docs/02_Proyecto/Arquitectura/Frontend_Overview.md`)**](docs/02_Proyecto/Arquitectura/Frontend_Overview.md)
- 🗺️ [**Mapa de Navegación y UX Frontend (`docs/02_Proyecto/Arquitectura/Frontend_Navegacion_Flujo.md`)**](docs/02_Proyecto/Arquitectura/Frontend_Navegacion_Flujo.md)
- 🚀 [**Guía de Inicio Rápido (`docs/02_Proyecto/Guias_Dev/Getting_Started.md`)**](docs/02_Proyecto/Guias_Dev/Getting_Started.md)
- 📋 [**Especificación Funcional EARS (`docs/02_Proyecto/MDE_Requerimientos/Especificacion_Requerimientos.md`)**](docs/02_Proyecto/MDE_Requerimientos/Especificacion_Requerimientos.md)
- 🗺️ [**Roadmap del Proyecto (`docs/02_Proyecto/Roadmap.md`)**](docs/02_Proyecto/Roadmap.md)
- 🧾 [**Reportes de Bloques de Trabajo (`docs/reportes/`)**](docs/reportes/)
- 📐 [**Guía de Estilo del Vault (`docs/00_Meta/Styleguide.md`)**](docs/00_Meta/Styleguide.md)
