# AyVino

Plataforma social y colaborativa para catalogar, puntuar, reseñar y gestionar vinos argentinos, conectando a la comunidad de entusiastas con bodegas productoras oficiales.

![React](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white)
![MUI](https://img.shields.io/badge/Material_UI-9.6-007FFF?style=flat-square&logo=mui&logoColor=white)
![.NET](https://img.shields.io/badge/.NET-10.0-512BD4?style=flat-square&logo=dotnet&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Database-3FCF8E?style=flat-square&logo=supabase&logoColor=white)

---

## ¿De qué trata el proyecto?

**AyVino** resuelve la dispersión y falta de trazabilidad de la información vitivinícola reuniendo en un mismo lugar a consumidores, sommeliers aficionados y bodegas productoras. Cualquier usuario puede explorar etiquetas, registrar botellas en sus cavas personales, llevar una bitácora de descorches y descubrir maridajes gastronómicos o perfiles sensoriales de cada añada.

Al mismo tiempo, el sistema implementa un modelo de **catálogo dual**: la comunidad puede dar de alta vinos que aún no existen en la plataforma y las bodegas oficiales pueden registrarse, certificar su identidad y **reclamar** esas etiquetas comunitarias para publicar fichas técnicas oficiales sin perder el historial de reseñas ni calificaciones previas.

---

## Funcionalidades principales

### Usuario / Consumidor
- **Exploración y búsqueda difusa:** Catálogo paginado en `/dashboard` con filtros por tipo de vino, región, varietal y calificación, además de sugerencias de búsqueda y detalle completo por añada (`/vinos/:id`).
- **Cava virtual y bitácora de descorches:** Administración de múltiples cavas personales (`/cava`) con inventario de botellas, carga rápida, registro de descorches y recomendaciones de servicio (temperatura, decantación y ventana de guarda).
- **Reseñas y listas personales:** Puntuación de 1,0 a 5,0 (con umbral mínimo de 5 reseñas para publicar promedio), comentarios y marcado de vinos como *deseados*, *probados* o *favoritos*.
- **Maridaje interactivo y perfil sensorial:** Selector bidireccional de maridajes en `/maridaje` (por bebida o por plato) y gráfico de 6 ejes sensoriales por cosecha.
- **Red social y perfil:** Seguimiento a otros usuarios y a bodegas aprobadas, con vista de perfil público (`/perfil/:username`) y gestión de cuenta (`/cuenta`).

### Bodega
- **Onboarding y perfil institucional:** Registro unificado en dos pasos (`/bodegas/registro`), configuración de logo, banner, ubicación geográfica con mapa y vista pública (`/bodegas/:id`).
- **Gestión oficial de catálogo:** Alta y edición de etiquetas y cosechas (`/bodega/vinos`, `/bodega/vinos/nuevo`), composición de cortes (*blends*) de hasta 100 % y moderación de añadas cargadas por terceros.
- **Reclamo de vinos comunitarios:** Adopción de etiquetas cargadas por la comunidad (`/bodega/reclamar`) preservando reseñas y calificaciones existentes.
- **Métricas y comunidad:** Tablero de bodega (`/bodega/dashboard`), ranking y tendencia de puntajes (`/bodega/puntajes`) y listado de seguidores (`/bodega/seguidores`).

### Administrador
- **Moderación integral:** Aprobación o rechazo de bodegas (`/admin/bodegas`), ciudades comunitarias (`/admin/ciudades`), cosechas (`/admin/cosechas`) y reseñas (`/admin/resenas`).
- **Administración de catálogos y duplicados:** ABM de vinos (`/admin/vinos`), cepas (`/admin/uvas`), maridajes (`/admin/maridajes`) y usuarios (`/admin/usuarios`), más detección y fusión de vinos duplicados.
- **Estadísticas y auditoría:** Panel de métricas y mapa regional (`/admin`) junto al registro de auditoría de acciones administrativas (`/admin/auditoria`).

---

## Arquitectura y Stack Tecnológico

El backend sigue una **Vertical Slice Architecture** sobre Minimal APIs de .NET, mientras que el frontend es una SPA desacoplada organizada por módulos funcionales (`features/`).

| Capa | Tecnologías | Propósito |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript 5.8, Vite 8, React Router 7 | SPA con lazy loading por ruta y tipado estricto. |
| **UI y Mapas** | Material UI 9 (`@mui/material`, `@mui/x-charts`), Tailwind CSS 4, Leaflet / React-Leaflet, Lucide Icons | Interfaz editorial oscura, gráficos de cata/métricas y mapas interactivos. |
| **HTTP y Estado** | Axios, React Context API | Cliente HTTP centralizado con refresh automático de JWT. |
| **Backend** | C# / .NET 10 (Minimal APIs), Dapper, FluentMigrator 8 | API REST stateless, acceso SQL directo, migraciones y seeds automáticos al iniciar. |
| **Seguridad** | JWT Bearer, Refresh Tokens rotativos, PBKDF2 / BCrypt, Rate Limiting | Autenticación por roles (`User`, `Winery`, `Admin`), bloqueo por intentos fallidos y manejo global RFC 7807. |
| **Base de Datos** | Supabase (PostgreSQL con extensión `pg_trgm`) | Persistencia relacional gestionada en la nube e índices trigram para búsqueda difusa. |
| **Servicios Externos** | Cloudinary, API Georef (`datos.gob.ar`), OpenStreetMap Nominatim | Almacenamiento/optimización de imágenes y resolución geográfica de provincias, departamentos y direcciones. |
| **Testing y Docs** | xUnit, NSubstitute, Vitest, Testing Library, Scalar / OpenAPI | Pruebas unitarias/de componentes y documentación interactiva de la API. |

### Estructura del repositorio

```text
AyVino/
├── .agents/                # Skills y configuraciones del asistente de desarrollo
├── AyVinoObsidian/         # Vault de Obsidian para consulta de documentación
├── docs/                   # Documentación técnica, dominio, arquitectura y reportes
├── postman/                # Colección y environment de Postman para probar la API
├── src/
│   ├── backend/            # API .NET 10 (AyVino.Api) con Vertical Slices y FluentMigrator
│   └── frontend/           # SPA React + TypeScript + Vite
├── tests/
│   ├── AyVino.UnitTests/   # Suite de pruebas unitarias del backend (xUnit)
│   └── e2e/                # Scripts de pruebas end-to-end y utilitarios
└── AyVino.slnx             # Solución .NET
```

---

## Requisitos previos

- **Git**
- **.NET SDK**: `10.0`
- **Node.js**: `20.x` o superior (con **npm** `10.x` o superior)
- **Proyecto en Supabase** (base de datos PostgreSQL gestionada)
- **Cuenta en Cloudinary** (el plan gratuito es suficiente; requerida para la subida de imágenes al iniciar la API)

---

## Instalación y ejecución en local

### 1. Clonar el repositorio

```bash
git clone https://github.com/NehuenCacabelos/AyVino.git
cd AyVino
```

### 2. Configurar variables de entorno

En `src/frontend`, crea el archivo `.env` a partir de `src/frontend/.env.example`:

```bash
cp src/frontend/.env.example src/frontend/.env
```

Configura las credenciales del backend mediante **.NET User Secrets** (no versionados; la API exige la cadena de conexión a Supabase, `Jwt:SecretKey` de al menos 32 caracteres y las credenciales de Cloudinary para iniciar):

```bash
# Cadena de conexión a tu proyecto de Supabase
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=<tu-host-supabase>;Port=5432;Database=postgres;Username=<tu-usuario>;Password=<tu-password>;SSL Mode=Require;Trust Server Certificate=true" --project src/backend/AyVino.Api

# Linux / macOS (Bash)
dotnet user-secrets set "Jwt:SecretKey" "$(openssl rand -base64 48)" --project src/backend/AyVino.Api

# Credenciales de Cloudinary
dotnet user-secrets set "Cloudinary:CloudName" "<tu-cloud-name>" --project src/backend/AyVino.Api
dotnet user-secrets set "Cloudinary:ApiKey" "<tu-api-key>" --project src/backend/AyVino.Api
dotnet user-secrets set "Cloudinary:ApiSecret" "<tu-api-secret>" --project src/backend/AyVino.Api
```

> En Windows (PowerShell), puedes generar `Jwt:SecretKey` con `[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`.

### 3. Levantar el backend (.NET)

Al iniciar, `FluentMigrator` aplica automáticamente las migraciones sobre la base de datos en Supabase y carga los datos iniciales (provincias, departamentos, cepas y maridajes):

```bash
dotnet run --project src/backend/AyVino.Api --launch-profile http
```

- **API:** `http://localhost:5230`
- **Documentación Scalar (en `Development`):** `http://localhost:5230/scalar/v1`

### 4. Levantar el frontend (React + Vite)

En otra terminal:

```bash
cd src/frontend
npm install
npm run dev
```

- **Aplicación web:** `http://localhost:5173`

### 5. Ejecutar tests y validaciones

**Backend (desde la raíz):**

```bash
dotnet test
```

**Frontend (desde `src/frontend`):**

```bash
npm test
npm run build
npm run lint
```

---

## Capturas de pantalla

<!-- Agregar captura de Landing / Login aquí -->
<!-- Agregar captura de Dashboard aquí -->
<!-- Agregar captura de Cava personal aquí -->
<!-- Agregar captura de Ficha de vino y Perfil sensorial aquí -->
<!-- Agregar captura de Panel de Bodega aquí -->
<!-- Agregar captura de Panel de Administración aquí -->

---

## Autores / Contexto académico

- **Autores:** Nehuen Cacabelos y Kevin Botta
- **Contexto académico:** <!-- Completar materia / institución (ej. Proyecto de Cátedra - Institución) -->
