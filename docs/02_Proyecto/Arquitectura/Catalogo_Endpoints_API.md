---
title: "Catálogo Exhaustivo de Endpoints API"
tipo: "arquitectura"
tags:
  - backend
  - api
  - endpoints
  - rest
  - minimal-apis
  - rfc7807
---

# Catálogo de Endpoints API - AyVino.Api

Este documento detalla exhaustivamente las rutas HTTP expuestas por el backend de AyVino mediante **Minimal APIs** en .NET 10. Cada endpoint se encuentra estructurado bajo su correspondiente **Vertical Slice**.

---

## Validación de Entrada

El backend implementa validación nativa de Minimal APIs en .NET 10 (`AddValidation()`) mediante Data Annotations (`[Required]`, `[StringLength]`, `[Range]`, `[EmailAddress]`, `[Url]`, `[EnumDataType]`, `[MaxLength]`, `[MinLength]`). La validación se ejecuta en la capa de transporte HTTP previa a la ejecución de los servicios, garantizando respuestas uniformes y consistentes bajo el estándar RFC 7807 (ProblemDetails).

### Contrato de Serialización JSON y Fechas (Enums y DateOnly)

- **Enums en JSON**:
  - Los enums se envían y reciben como texto (`string`) en las respuestas y solicitudes JSON con sus identificadores válidos (por ejemplo `"Red"`, `"White"`, `"Rose"`, `"Orange"` para `ColorType`, o valores textuales para `TypicalBody`, `TypicalTannins`, `TypicalAcidity` y `PairingCategory`).
  - Para retrocompatibilidad y flexibilidad en clientes, los valores numéricos subyacentes (por ejemplo `1` para `Red`, `2` para `White`, etc.) siguen siendo aceptados de forma válida en los payloads entrantes.
  - Los valores de texto inexistentes o mal tipados son rechazados durante la deserialización JSON devolviendo `400 Bad Request`.
  - Los valores numéricos fuera de los definidos en el enum son rechazados por la validación de modelo mediante `[EnumDataType]`, devolviendo `400 Bad Request` con su mensaje específico en español.

- **DateOnly en JSON**:
  - Las propiedades de tipo `DateOnly` (como `PurchaseDate` en los ítems de cava) se serializan y reciben bajo el formato ISO-8601 estándar: `"yyyy-MM-dd"` (ejemplo: `"2026-05-15"`).

> **Aclaración sobre parámetros de consulta (Query Params):** Los parámetros de consulta (`pageNumber`, `pageSize`, filtros como `wineType`, `year`, etc.) se validan dentro de la capa de servicios (`Services/`) como parte de las reglas de negocio de cada caso de uso.

> **Header de paginación `X-Total-Count` y filtros de administración:** Los listados consumidos por el panel de administración (`GET /api/users`, `GET /api/wineries`, `GET /api/wines`, `GET /api/wines/search`, `GET /api/wine-vintages`, `GET /api/reviews`, `GET /api/cities`, `GET /api/audit-log`, `GET /api/grapes` y `GET /api/pairings`) devuelven en la cabecera HTTP `X-Total-Count` el total de registros coincidentes con los filtros y reglas de visibilidad del actor, manteniendo el cuerpo JSON como array. La política CORS expone explícitamente esta cabecera (`WithExposedHeaders("X-Total-Count")`).
> - `GET /api/users`: admite filtros opcionales `search` (username/email `ILIKE`), `role` (`Admin | Winery | User`) y `status` (`Active | Blocked`).
> - `GET /api/wineries`: admite filtro opcional `search` (nombre de bodega `ILIKE`). Los usuarios no admin continúan restringidos a bodegas `Approved`.
> - `GET /api/wine-vintages`: admite filtro opcional `search` (nombre de vino o de bodega `ILIKE`).
> - `GET /api/wines` y `GET /api/wines/search`: admiten filtro opcional `origin` (`Community | Official`).

### Formato de Respuesta 400 de Validación

Todas las respuestas de validación fallidas devuelven código HTTP `400 Bad Request`, `Content-Type: application/problem+json` y el siguiente esquema:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "Error de validación",
  "status": 400,
  "detail": "El año de la cosecha debe estar entre 1800 y 2100.",
  "errors": {
    "FirstVintage.Year": [
      "El año de la cosecha debe estar entre 1800 y 2100."
    ]
  },
  "traceId": "00-5554fdfd120d8a32c00abf0f133b7de1-14b4e6712094a7d3-00"
}
```

### Reglas de Validación por Recurso y DTO

| Recurso | DTO | Campo | Reglas y Restricciones | Mensaje de Error |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `LoginRequestDto` | `Email` | `[Required]`, `[StringLength(100)]` | "El correo electrónico es obligatorio." / "El correo electrónico no puede superar los 100 caracteres." |
| | | `Password` | `[Required]`, `[StringLength(128)]` | "La contraseña es obligatoria." / "La contraseña no puede superar los 128 caracteres." |
| | `RefreshRequestDto` | `RefreshToken` | `[Required]`, `[StringLength(500)]` | "El token de refresco es obligatorio." / "El token de refresco no puede superar los 500 caracteres." |
| | `RevokeTokenRequestDto` | `RefreshToken` | `[Required]`, `[StringLength(500)]` | "El token de refresco es obligatorio." / "El token de refresco no puede superar los 500 caracteres." |
| | `ChangePasswordRequestDto` | `CurrentPassword` | `[Required]`, `[StringLength(128)]` | "La contraseña actual es obligatoria." / "La contraseña actual no puede superar los 128 caracteres." |
| | | `NewPassword` | `[Required]`, `[StringLength(128, Min=8)]` | "La nueva contraseña es obligatoria." / "La nueva contraseña debe tener entre 8 y 128 caracteres." |
| **Users** | `CreateUserRequestDto` | `Username` | `[Required]`, `[StringLength(100)]` | "El nombre de usuario es obligatorio." / "El nombre de usuario no puede superar los 100 caracteres." |
| | | `Email` | `[Required]`, `[EmailAddress]`, `[StringLength(100)]` | "El correo electrónico es obligatorio." / "El formato del correo electrónico no es válido." / "El correo electrónico no puede superar los 100 caracteres." |
| | | `Password` | `[Required]`, `[StringLength(128, Min=8)]` | "La contraseña es obligatoria." / "La contraseña debe tener entre 8 y 128 caracteres." |
| | | `Role` | `[StringLength(100)]` | "El rol no puede superar los 100 caracteres." |
| | | `Bio` | `[StringLength(1000)]` | "La biografía no puede superar los 1000 caracteres." |
| | | `Photo` | `[StringLength(100)]` | "La foto no puede superar los 100 caracteres." |
| | `RegisterUserRequestDto` | Campos idénticos a `CreateUserRequestDto` excepto `Role`. | | |
| | `UpdateUserProfileRequestDto`| `Username` | `[Required]`, `[StringLength(100)]` | "El nombre de usuario es obligatorio." / "El nombre de usuario no puede superar los 100 caracteres." |
| | | `Bio`, `Photo` | `[StringLength(1000)]`, `[StringLength(100)]` | "La biografía no puede superar los 1000 caracteres." / "La foto no puede superar los 100 caracteres." |
| | `ChangeUserStatusRequestDto` | `IsActive` | Tipo `bool` primitivo (sin anotaciones requeridas). | - |
| **Wineries** | `CreateWineryRequestDto` / `UpdateWineryRequestDto` | `Name` | `[Required]`, `[StringLength(100)]` | "El nombre de la bodega es obligatorio." / "El nombre de la bodega no puede superar los 100 caracteres." |
| | | `Latitude` / `Longitude` | Coordenadas decimales opcionales | Mutuamente excluyente con `LocationId`. Se resuelven con Georef. |
| | | `LocationId` | `[Range(1, int.MaxValue)]` | "El id de la ubicación debe ser mayor a 0." |
| | | `Description` | `[StringLength(1000)]` | "La descripción no puede superar los 1000 caracteres." |
| | | `FoundationYear` | `[Range(1000, 2100)]` | "El año de fundación debe estar entre 1000 y 2100." |
| | | `Website` | `[Url]`, `[StringLength(200)]` | "El sitio web debe ser una URL válida." / "El sitio web no puede superar los 200 caracteres." |
| | | `LogoUrl` | `[Url]`, `[StringLength(500)]` | "La URL del logo no puede superar los 500 caracteres." Si se proporciona y Supabase Storage está activo, debe pertenecer al bucket oficial. |
| | | `BannerUrl` | `[StringLength(500)]` | "La URL del banner no puede superar los 500 caracteres." Si se proporciona y Supabase Storage está activo, debe pertenecer al bucket oficial. Null conserva el existente, cadena vacía lo elimina. |
| | `RegisterWineryRequestDto` | Campos de usuario (`Username`, `Email`, `Password`) + campos de bodega (`WineryName`, `LocationId`, etc.). | | |
| | `ChangeWineryStatusRequestDto` | `Status` | `[Required]`, `[StringLength(20)]` | "El estado es obligatorio." / "El estado no puede superar los 20 caracteres." |
| **Locations**| `CreateCityRequestDto` | `Name` | `[Required]`, `[StringLength(100)]` | "El nombre de la ciudad es obligatorio." / "El nombre de la ciudad no puede superar los 100 caracteres." |
| | | `StateId` | `[Range(1, int.MaxValue)]` | "El id de la provincia debe ser mayor a 0." |
| | `CreateLocationRequestDto` | `CityId` | `[Range(1, int.MaxValue)]` | "El id de la ciudad debe ser mayor a 0." |
| | `UpdateCityStatusRequestDto`| `Status` | `[Required]`, `[StringLength(20)]` | "El estado es obligatorio." / "El estado no puede superar los 20 caracteres." |
| **Grapes** | `CreateGrapeRequestDto` / `UpdateGrapeRequestDto` | `Name` | `[Required]`, `[StringLength(100)]` | "El nombre de la uva es obligatorio." / "El nombre de la uva no puede superar los 100 caracteres." |
| | | `ColorType` | `[EnumDataType(typeof(ColorType))]` | "El tipo de color no es válido." |
| | | `TypicalBody` | `[EnumDataType(typeof(TypicalBody))]` (nullable) | "El cuerpo típico no es válido." |
| | | `TypicalTannins` | `[EnumDataType(typeof(TypicalTannins))]` (nullable) | "Los taninos típicos no son válidos." |
| | | `TypicalAcidity` | `[EnumDataType(typeof(TypicalAcidity))]` (nullable) | "La acidez típica no es válida." |
| | | `Description` | `[StringLength(1000)]` | "La descripción no puede superar los 1000 caracteres." |
| **Pairings** | `CreatePairingRequestDto` / `UpdatePairingRequestDto` | `Name` | `[Required]`, `[StringLength(100)]` | "El nombre del maridaje es obligatorio." / "El nombre del maridaje no puede superar los 100 caracteres." |
| | | `Category` | `[EnumDataType(typeof(PairingCategory))]` | "La categoría no es válida." |
| **Wines** | `CreateWineRequestDto` | `Name` | `[Required]`, `[StringLength(150)]` | "El nombre del vino es obligatorio." / "El nombre del vino no puede superar los 150 caracteres." |
| | | `WineType` | `[Required]`, `[StringLength(30)]` | "El tipo de vino es obligatorio." / "El tipo de vino no puede superar los 30 caracteres." |
| | | `FirstVintage` | `[Required]` (valida anidado recursivo) | "La primera cosecha es obligatoria." |
| | | `WineryId`, `LocationId` | `[Range(1, int.MaxValue)]` (nullable) | "El id de la bodega/ubicación debe ser mayor a 0." |
| | | `WineryNameText`, `Description` | `[StringLength(150)]`, `[StringLength(1000)]` | "El nombre de la bodega... no puede superar los 150/1000 caracteres." |
| | | `ConfirmNewLabel` | `bool` (opcional, default `false`) | Si es `true`, permite crear una etiqueta nueva aún cuando coincida el nombre y bodega de un vino existente pero con uva principal distinta. |
| | `UpdateWineRequestDto` | Igual a `CreateWineRequestDto` sin `FirstVintage`. | | |
| | `CreateWineVintageRequestDto` / `UpdateWineVintageRequestDto` | `Year` | `[Range(1800, 2100)]` | "El año de la cosecha debe estar entre 1800 y 2100." |
| | | `AlcoholContent` | `[Range(0.0, 99.99)]` | "El contenido de alcohol debe estar entre 0 y 99.99." |
| | | `ServingTemperature`| `[Range(0, 30)]` | "La temperatura de servicio debe estar entre 0 y 30 °C." |
| | | `AgingAdvice` | `[StringLength(500)]` | "El consejo de guarda no puede superar los 500 caracteres." |
| | | `ImageUrl` | `[Url]`, `[StringLength(300)]` | "La imagen debe ser una URL válida." / "La URL de la imagen no puede superar los 300 caracteres." Si se proporciona y Supabase Storage está activo, debe pertenecer al bucket oficial. |
| | | `Grapes` | `[MaxLength(20)]` (valida items recursivos) | "Una cosecha no puede tener más de 20 uvas." |
| | `WineGrapeRequestDto` | `GrapeId` | `[Range(1, int.MaxValue)]` | "El id de la uva debe ser mayor a 0." |
| | | `Percentage` | `[Range(0.01, 100.0)]` | "El porcentaje debe estar entre 0.01 y 100." |
| | `ChangeWineVintageStatusRequestDto` | `Status` | `[Required]`, `[StringLength(20)]` | "El estado es obligatorio." / "El estado no puede superar los 20 caracteres." |
| | `ClaimWinesRequestDto` | `WineIds` | `[Required]`, `[MinLength(1)]` | "La lista de vinos es obligatoria." / "Debe indicar al menos un vino." |
| **Cellars** | `CreateCellarRequestDto` / `UpdateCellarRequestDto` | `Name` | `[Required]`, `[StringLength(100)]` | "El nombre de la cava es obligatorio." / "El nombre no puede superar los 100 caracteres." |
| | `AddCellarItemRequestDto` | `WineVintageId` | `[Range(1, int.MaxValue)]` | "El id de la cosecha debe ser mayor a 0." |
| | | `Quantity` | `[Range(1, 999)]` | "La cantidad debe estar entre 1 y 999." |
| | | `PurchaseDate` | Formato fecha ISO `"yyyy-MM-dd"` (opcional) | Formato inválido genera 400 Bad Request en parsing JSON. |
| | | `Notes` | `[StringLength(500)]` | "Las notas no pueden superar los 500 caracteres." |
| | `UpdateCellarItemRequestDto` | `Quantity`, `Notes` | `[Range(1, 999)]`, `[StringLength(500)]` | "La cantidad debe estar entre 1 y 999." / "Las notas no pueden superar los 500 caracteres." |
| **Reviews** | `CreateReviewRequestDto` | `WineVintageId` | `[Range(1, int.MaxValue)]` | "El id de la cosecha debe ser mayor a 0." |
| | | `Rating` | `[Range(1, 5)]` | "El rating debe estar entre 1 y 5." |
| | | `Comment` | `[StringLength(1000)]` | "El comentario no puede superar los 1000 caracteres." |
| | `UpdateReviewRequestDto` | `Rating`, `Comment` | `[Range(1, 5)]`, `[StringLength(1000)]` | "El rating debe estar entre 1 y 5." / "El comentario no puede superar los 1000 caracteres." |

---

## Roles y Permisos (Ownership y Matriz de Acceso)

La autorización en AyVino se resuelve a nivel de servicios (`Services/`) mediante el patrón `Actor(UserId, Role)` derivado de los claims del JWT (`ClaimsPrincipal.GetActor()`).

### Regla Fundamental de Respuestas HTTP
- **Recurso público existente sin permisos suficientes:** Devuelve `403 Forbidden` (`ForbiddenException`), con ProblemDetails RFC 7807 y mensaje claro en español.
- **Recurso inexistente:** Devuelve `404 Not Found` (`NotFoundException`). Nunca se utiliza `404` para ocultar recursos públicos; ese comportamiento queda reservado exclusivamente para recursos estrictamente privados (como cavas personales).

### Matriz de Acceso
(A = Admin, O = Dueño de la bodega relevante, U = Usuario que subió la cosecha, X = Cualquier usuario autenticado)

| Regla | Acción / Endpoint | Quién puede | Detalle y Condiciones |
|---|---|---|---|
| **R1** | `PUT /api/wineries/{id}` | A, O | Bodega sin dueño (`UserId == null`): solo A. El dueño puede editar su bodega aunque se encuentre en estado `Pending`. |
| **R2** | `POST /api/wines` **con `WineryId`** | A, O | O requiere que la bodega esté `Approved`. Sin `WineryId` (vino comunitario): X (cualquier usuario autenticado). |
| **R3** | `PUT /api/wines/{id}` | A, O | Vino con bodega: A o el dueño (O) de esa misma bodega. Vino comunitario (`WineryId == null`): solo A. **Cambiar o quitar la bodega solo lo hace un Admin.** Mantiene consistencia de `source_type`. |
| **R4** | `PUT /api/wines/{wineId}/vintages/{vintageId}` | A, O, U | A y O de la bodega del vino siempre. U (quien subió la cosecha) **solo mientras la cosecha esté en estado `Pending`**. Si ya fue moderada (`Approved` o `Rejected`), un usuario común no puede editarla. |
| **R5** | `GET .../claim-candidates/{wineryId}` y `POST .../claim/{wineryId}` | A, O | O requiere que la bodega esté en estado `Approved`. |
| **R6** | `POST` y `DELETE /api/wines/{wineId}/pairings/{pairingId}` | A, O | O de la bodega del vino. En vinos comunitarios (`WineryId == null`): solo A. |
| **R7** | `POST /api/cities`, `POST /api/locations` | X | Requiere autenticación. Las lecturas (`GET`) continúan siendo públicas. |
| **R8** | Bloqueo de login | — | 5 intentos fallidos consecutivos bloquean la cuenta por 15 minutos. Login exitoso o cambio de contraseña reinicia el contador. Durante el bloqueo se responde 401 con mensaje específico indicando vencimiento UTC. |

> **Nota sobre `PUT /api/wines/{id}`:** La operación `PUT` reemplaza completamente el recurso. El dueño de la bodega debe reenviar en el cuerpo del request el mismo `WineryId`. Enviar `null` o un identificador de otra bodega constituye un cambio de titularidad de la etiqueta, operación que solo puede realizar un Administrador. Al actualizar, el sistema recalcula y persiste el `source_type` (`Official` si posee `WineryId`, o `Community` si no lo posee).

> **Nota sobre `POST /api/cities` y `POST /api/locations`:** Ahora exigen autenticación. Consecuencia: Dado que `POST /api/wineries/register` es un endpoint público anónimo que solicita un `LocationId` existente, si se desea registrar una bodega en una nueva ciudad no cargada previamente en el catálogo, un usuario autenticado debe crear primero la ciudad y la ubicación correspondiente.

---

## 1. Autenticación (`/api/auth`)

Gestiona las credenciales, emisión de tokens JWT, rotación criptográfica de Refresh Tokens y revocación de sesiones. Protegido contra ataques de fuerza bruta mediante la política de Rate Limiting `AuthLimit` (15 peticiones/minuto por IP).

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Público (Rate limited) | Inicia sesión y genera el par Access Token JWT + Refresh Token. Mitiga timing attacks con hash ficticio. Bloquea la cuenta por 15 min tras 5 intentos fallidos consecutivos. | `LoginRequestDto` | `200 OK` (`LoginResponseDto`), `401 Unauthorized` (Credenciales inválidas o cuenta temporalmente bloqueada) |
| `POST` | `/api/auth/refresh` | Público (Rate limited) | Renueva un Access Token expirado. Implementa rotación estricta y revoca toda la familia si detecta reuso. | `RefreshRequestDto` | `200 OK` (`RefreshResponseDto`) |
| `POST` | `/api/auth/revoke` | Autenticado | Revoca manualmente el Refresh Token especificado (operación de logout). | `RevokeTokenRequestDto` | `204 NoContent` |
| `POST` | `/api/auth/change-password` | Autenticado | Actualiza la contraseña del usuario conectado y revoca sus refresh tokens activos. | `ChangePasswordRequestDto` | `204 NoContent` |

---

## 2. Usuarios y Perfiles (`/api/users`)

Administración de cuentas, perfiles comunitarios y operaciones restringidas a administradores.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/users` | Público | Registra un nuevo aficionado en la comunidad con rol inmutable `User`. | `RegisterUserRequestDto` | `201 Created` (`UserResponseDto`) |
| `GET` | `/api/users/{username}` | Público | Obtiene el perfil público de un usuario por su nombre (avatar, bio, estadísticas) sin exponer datos privados. | - | `200 OK` (`PublicUserProfileDto`) |
| `GET` | `/api/users/{username}/cellar-items` | Público | Lista los vinos en cava de un usuario para visualización pública en modo solo lectura. | Query params: `pageNumber = 1`, `pageSize = 20` | `200 OK` (`IReadOnlyList<PublicCellarItemResponseDto>`) |
| `GET` | `/api/users/me` | Autenticado | Obtiene la información del perfil del usuario actualmente autenticado (incluye `averageRating` con el promedio real de sus reseñas o `null`). | - | `200 OK` (`UserResponseDto`) |
| `PUT` | `/api/users/me` | Autenticado | Actualiza biografía, foto y nombre de usuario del perfil activo. | `UpdateUserProfileRequestDto` | `200 OK` (`UserResponseDto`) |
| `PUT` | `/api/users/me/avatar` | Autenticado | Sube una foto de perfil personalizada (JPG, PNG, WEBP, máx 5MB). | `multipart/form-data` (`file`) | `200 OK` (`{ "imageId": "uuid" }`) |
| `DELETE` | `/api/users/me/avatar` | Autenticado | Elimina la foto de perfil física y restaura el avatar por defecto. | - | `200 OK` (`UserResponseDto`) |
| `GET` | `/api/users` | Admin (`RequireAdmin`) | Lista paginada de todos los usuarios registrados en el sistema. | Query params: `pageNumber = 1`, `pageSize = 10` | `200 OK` (`IEnumerable<UserResponseDto>`) |
| `GET` | `/api/users/{id}` | Admin (`RequireAdmin`) | Obtiene los detalles de cualquier usuario por ID. | - | `200 OK` (`UserResponseDto`) |
| `PUT` | `/api/users/{id}/profile`| Admin (`RequireAdmin`) | Modifica el perfil de un usuario específico. | `UpdateUserProfileRequestDto` | `200 OK` (`UserResponseDto`) |
| `PATCH`| `/api/users/{id}/status` | Admin (`RequireAdmin`) | Activa o desactiva la cuenta de un usuario. | `ChangeUserStatusRequestDto` | `204 NoContent` |
| `PATCH`| `/api/users/{id}/role` | Admin (`RequireAdmin`) | Cambia el rol de un usuario (`Admin` o `User`). Respuestas: `204 NoContent`, `400 Validation` (rol inválido), `403 Forbidden` (propia cuenta), `404 NotFound`, `409 Conflict` (rol Winery). | `ChangeUserRoleRequestDto` | `204 NoContent` |
| `DELETE`| `/api/users/{id}` | Admin (`RequireAdmin`) | Elimina un usuario y sus credenciales de acceso. | - | `204 NoContent` |

---

## 3. Bodegas (`/api/wineries`)

Gestión integral de bodegas oficiales y comunitarias ([RF-1.1](../requirements/spec.md), [RF-1.4](../requirements/spec.md)).

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/wineries` | Público | Listado paginado con filtros opcionales de estado (`status`) y región (`locationId`). | Query params: `pageNumber`, `pageSize`, `status?`, `locationId?` | `200 OK` (`IEnumerable<WineryResponseDto>`) |
| `GET` | `/api/wineries/me` | Autenticado | Obtiene la bodega asociada al usuario autenticado (fuente de verdad del panel). | - | `200 OK` (`WineryResponseDto`) / `404 Not Found` |
| `GET` | `/api/wineries/me/catalog` | Autenticado (`RequireWinery`) | Catálogo integral del productor: todas sus etiquetas y añadas con uvas y métricas de resumen (promedio de valoración con >= 5 reseñas). | - | `200 OK` (`WineryCatalogResponseDto`) / `404 Not Found` |
| `GET` | `/api/wineries/{id}` | Público | Obtiene el perfil institucional básico de una bodega por su ID. | - | `200 OK` (`WineryResponseDto`) |
| `GET` | `/api/wineries/{id}/public` | Público (Auth opcional) | Perfil público vidriera con conteo de seguidores, estado de seguimiento (`isFollowedByMe`), totales visibles (`labels`, `vintages`), valoración ponderada (`averageRating` con >= 5 reseñas; null con menos de 5), preview si es dueño/admin y flag `isOwner` si el usuario autenticado es titular de la bodega. | - | `200 OK` (`WineryPublicProfileResponseDto`) / `404 Not Found` |
| `GET` | `/api/wineries/{id}/catalog` | Público (Auth opcional) | Catálogo público paginado con filtros de servidor (`search`, `wineType`, `grapeId`, `year`, `sort`), uvas, añadas y metadatos de filtros calculados sobre el catálogo visible (promedio de valoración con >= 5 reseñas; null con menos de 5). | Query params: `pageNumber=1`, `pageSize=12` (máx 50), `search?`, `wineType?`, `grapeId?`, `year?`, `sort?('name'|'rating'|'year')` | `200 OK` (`WineryPublicCatalogResponseDto`) / `404 Not Found` |
| `POST` | `/api/wineries` | Autenticado | Crea una bodega de la comunidad sin propietario asignado (inicia en `Pending`). | `CreateWineryRequestDto` | `201 Created` (`WineryResponseDto`) |
| `POST` | `/api/wineries/register` | Público | Onboarding unificado: crea usuario con rol `Winery` y entidad bodega en una transacción, devolviendo JWT. | `RegisterWineryRequestDto` | `201 Created` (`RegisterWineryResponseDto`) |
| `PUT` | `/api/wineries/{id}` | Autenticado (Admin o Dueño) | Actualiza los datos informativos y de contacto de una bodega. | `UpdateWineryRequestDto` | `200 OK` (`WineryResponseDto`) |
| `PATCH` | `/api/wineries/{id}/location` | Autenticado (Admin o Dueño) | Actualiza únicamente la ubicación geográfica (`locationId` o `latitude`/`longitude`) y dirección (`address`) sin sobrescribir metadatos institucionales. | `UpdateWineryLocationRequestDto` | `200 OK` (`WineryResponseDto`) |
| `PATCH` | `/api/wineries/{id}/status` | Admin (`RequireAdmin`) | Modifica el estado de moderación (`Pending`, `Approved`, `Rejected`). | `ChangeWineryStatusRequestDto` | `200 OK` (`WineryResponseDto`) |
| `DELETE`| `/api/wineries/{id}` | Admin (`RequireAdmin`) | Elimina una bodega del catálogo. | - | `204 NoContent` |

---

## 4. Provincias y Territorio (`/api/states`)

Catálogo de provincias vitivinícolas argentinas precargadas mediante la migración `SeedStates`.

| Método | Ruta | Acceso | Descripción | DTO Salida |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/states` | Público | Lista todas las provincias registradas. | `200 OK` (`IEnumerable<StateResponseDto>`) |
| `GET` | `/api/states/{id}` | Público | Obtiene una provincia por su ID. | `200 OK` (`StateResponseDto`) |

---

## 5. Ciudades (`/api/cities`)

Gestión de municipios y ciudades vitivinícolas con patrón `GetOrCreate`.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/cities` | Autenticado | Retorna una ciudad existente o la crea con estado `Pending` si no se encuentra. | `CreateCityRequestDto` | `201 Created` (`CityResponseDto`) |
| `GET` | `/api/cities` | Público | Lista paginada de ciudades con filtros por provincia (`stateId`) y estado (`status`). Soporta `pageSize` de hasta 250. | Query params: `pageNumber = 1`, `pageSize = 10` (máx 250), `stateId?`, `status?` | `200 OK` (`IEnumerable<CityResponseDto>`) |
| `GET` | `/api/cities/{id}` | Público | Detalle de una ciudad por su ID. | - | `200 OK` (`CityResponseDto`) |
| `PATCH`| `/api/cities/{id}/status` | Admin (`RequireAdmin`) | Aprueba o rechaza una ciudad creada por la comunidad. | `UpdateCityStatusRequestDto` | `200 OK` (`CityResponseDto`) |

---

## 6. Ubicaciones Vitivinícolas / Terruños (`/api/locations`)

Modelado de regiones vitivinícolas y valles (ej: Valle de Uco, Cafayate, San Patricio del Chañar) asociados a ciudades.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/locations` | Autenticado | Da de alta una nueva ubicación vinculada a una `CityId` existente. | `CreateLocationRequestDto` | `201 Created` (`LocationResponseDto`) |
| `GET` | `/api/locations/{id}` | Público | Obtiene la ubicación con los nombres resueltos de su ciudad y provincia. | - | `200 OK` (`LocationResponseDto`) |
| `GET` | `/api/locations` | Público | Listado paginado de ubicaciones con nombres geográficos resueltos. Permite filtrar por provincia (`stateId`, ordenado por ciudad y con `pageSize` hasta 250). | Query params: `pageNumber`, `pageSize`, `stateId?` | `200 OK` (`IEnumerable<LocationResponseDto>`) |
| `GET` | `/api/locations/resolve` | Público (`MapResolveLimit`: 60 req/min) | Resuelve coordenadas geográficas (lat, lon) argentinas mediante la API oficial Georef vinculando provincia y departamento. | Query params: `lat`, `lon` | `200 OK` (`ResolvedLocationResponseDto`) |

---

## 7. Varietales y Cepas (`/api/grapes`)

Catálogo maestro de cepas (Malbec, Cabernet Sauvignon, Torrontés, Bonarda, etc.) con categorización por color (Tinto, Blanco, Rosado).

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/grapes` | Admin (`RequireAdmin`) | Crea un nuevo varietal en el catálogo maestro. | `CreateGrapeRequestDto` | `201 Created` (`GrapeResponseDto`) |
| `GET` | `/api/grapes` | Público | Lista paginada de uvas, con filtro opcional por color (`colorType`). | Query params: `pageNumber`, `pageSize`, `colorType?` | `200 OK` (`IEnumerable<GrapeResponseDto>`) |
| `GET` | `/api/grapes/{id}` | Público | Obtiene el detalle de un varietal. | - | `200 OK` (`GrapeResponseDto`) |
| `PUT` | `/api/grapes/{id}` | Admin (`RequireAdmin`) | Actualiza la información de un varietal en el catálogo maestro. | `UpdateGrapeRequestDto` | `200 OK` (`GrapeResponseDto`) |
| `DELETE`| `/api/grapes/{id}` | Admin (`RequireAdmin`) | Elimina un varietal del catálogo maestro. | - | `204 NoContent` |

---

## 8. Vinos y Catálogo General (`/api/wines`)

Núcleo del sistema: administración de etiquetas, mezclas/blends con porcentaje verificado, moderación de estados y proceso de reclamo oficial ([RF-1.1](../requirements/spec.md), [RF-1.2](../requirements/spec.md), [RF-1.3](../requirements/spec.md), [RF-1.5](../requirements/spec.md), [RF-1.6](../requirements/spec.md)).

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/wines` | Público | Listado paginado de vinos con filtros combinados por bodega, varietal y rango de añadas. | Query params: `pageNumber`, `pageSize`, `wineryId?`, `grapeId?`, `yearFrom?`, `yearTo?` | `200 OK` (`IEnumerable<WineResponseDto>`) |
| `GET` | `/api/wines/{id}` | Público | Obtiene la ficha técnica completa del vino y su corte de uvas (`Grapes`). | - | `200 OK` (`WineResponseDto`) |
| `POST` | `/api/wines` | Autenticado (Admin o Dueño si incluye `WineryId`; comunitario: cualquier autenticado) | Crea un vino. Si incluye `WineryId` se categoriza como `Official`; si no, como `Community`. Inicia en `Pending`. | `CreateWineRequestDto` | `201 Created` (`WineResponseDto`) |
| `PUT` | `/api/wines/{id}` | Autenticado (Admin o Dueño de la bodega) | Actualiza los datos de la botella y mantiene consistente `source_type`. Solo Admin cambia de bodega. | `UpdateWineRequestDto` | `200 OK` (`WineResponseDto`) |
| `DELETE`| `/api/wines/{id}` | Autenticado (Admin o Dueño de la bodega) | Elimina un vino y sus cosechas (solo si no tiene historial de usuarios ni duplicados apuntándole). Devuelve 409 con conteos si posee reseñas, marcas, cava o duplicados. Vino comunitario solo Admin. | - | `204 NoContent` / `403 Forbidden` / `409 Conflict` |
| `GET` | `/api/wines/claim-candidates/{wineryId}` | Autenticado (Admin o Dueño de bodega aprobada) | Lista vinos comunitarios cuyo texto de bodega coincide con el nombre de la bodega oficial especificada. | - | `200 OK` (`IEnumerable<WineResponseDto>`) |
| `GET` | `/api/wines/claim-candidates/{wineryId}/vintages` | Autenticado (Admin o Dueño de bodega aprobada) | Lista añadas comunitarias en estado `Pending` cargadas sobre etiquetas que ya pertenecen a la bodega especificada. | - | `200 OK` (`IEnumerable<AdminWineVintageListItemDto>`) |
| `POST` | `/api/wines/claim/{wineryId}` | Autenticado (Admin o Dueño de bodega aprobada) | Reclama y certifica los vinos comunitarios indicados, asignándoles `WineryId` y pasando a `Official`. | `ClaimWinesRequestDto` | `200 OK` (`IEnumerable<WineResponseDto>`) |
| `GET` | `/api/wines/search` | Público | Búsqueda difusa y multiparámetro de vinos: el parámetro libre `search` busca en nombre del vino y bodega (`pg_trgm`), cepas/uvas, provincia/ciudad (incluyendo `"patagonia"`), tipo de vino y año de cosecha (solo o combinado con texto, ej. `"malbec 2020"`). Incluye vinos comunitarios y devuelve `X-Total-Count`. | Query params: `pageNumber`, `pageSize`, `search?`, `name?`, `winery?`, `year?`, `wineType?`, `grapeId?`, `stateId?`, `wineryId?`, `origin?`, `minRating?` (`0..5`) | `200 OK` (`IEnumerable<CatalogWineItemDto>`) |
| `GET` | `/api/catalog/feed` | Público | Feed paginado de bodegas rotadas aleatoriamente por `seed` sin repetidos entre páginas. En `pageNumber=1` devuelve hasta 3 bodegas aleatorias + el bloque fijo `"Vinos de la Comunidad"` (solo vinos `Community` con cosecha `Approved`, también rotados por `seed`); en `pageNumber >= 2` devuelve las siguientes bodegas sin repetir Comunidad. | Query params: `seed?`, `pageNumber` (default `1`), `pageSize` (default `4`, rango `1..12`), `winesPerBlock` (default `12`, rango `1..24`) | `200 OK` (`CatalogFeedResponseDto`) |
| `GET` | `/api/wines/check-duplicate` | Público | Detección previa de etiquetas existentes por nombre, bodega y opcionalmente `wineType` / `mainGrapeId` para prevenir duplicación sin mezclar estilos o cepas distintas. | Query params: `name?`, `winery?`, `wineType?`, `mainGrapeId?` | `200 OK` (`WineDuplicateCheckResponseDto`) |
| `GET` | `/api/wines/{wineId}/vintages` | Público | Lista todas las cosechas/añadas de una etiqueta de vino con sus cortes de uvas. | - | `200 OK` (`IEnumerable<WineVintageResponseDto>`) |
| `GET` | `/api/wines/{wineId}/vintages/{vintageId}` | Público | Obtiene una cosecha individual con su corte de uvas y calificación. | - | `200 OK` (`WineVintageResponseDto`) |
| `POST` | `/api/wines/{wineId}/vintages` | Autenticado | Registra una nueva cosecha para la etiqueta especificada (inicia en `Pending`). | `CreateWineVintageRequestDto` | `201 Created` (`WineVintageResponseDto`) |
| `PUT` | `/api/wines/{wineId}/vintages/{vintageId}` | Autenticado (Admin, Dueño de la bodega o Autor mientras sea Pending) | Actualiza los datos de la cosecha y reemplaza su corte de uvas. | `UpdateWineVintageRequestDto` | `200 OK` (`WineVintageResponseDto`) |
| `PATCH`| `/api/wines/{wineId}/vintages/{vintageId}/status` | Autenticado (Admin o Dueño de bodega aprobada) | Modifica el estado de aprobación de una cosecha (`Pending`, `Approved`, `Rejected`). Si la bodega rechaza una cosecha cargada por terceros en una etiqueta con más añadas, la desvincula automáticamente hacia un vino comunitario independiente. Los vinos comunitarios sin bodega solo pueden ser moderados por Admin. | `ChangeWineVintageStatusRequestDto` | `200 OK` (`WineVintageResponseDto`) |
| `POST` | `/api/wines/{wineId}/vintages/{vintageId}/detach` | Autenticado (Admin o Dueño de la bodega) | Desvincula una cosecha comunitaria o rechazada de una etiqueta oficial hacia un vino comunitario independiente (`WineryId = null`, estado `Pending`), preservando `cellar_items` y `reviews` y recalculando calificaciones de ambas etiquetas. Requiere que la etiqueta origen tenga más de una añada. | - | `200 OK` (`DetachWineVintageResultDto`) / `403 Forbidden` / `409 Conflict` |
| `DELETE`| `/api/wines/{wineId}/vintages/{vintageId}` | Autenticado (Admin o Dueño de la bodega) | Elimina una cosecha específica (solo si no tiene reseñas ni cava y no es la única del vino). Devuelve 409 si posee historial o es la única añada. Vino comunitario solo Admin. | - | `204 NoContent` / `403 Forbidden` / `409 Conflict` |
| `GET` | `/api/wine-vintages` | Admin (`RequireAdmin`) | Bandeja global de cosechas para moderación administrativa. Filtro opcional por estado (`Pending`, `Approved`, `Rejected`). | Query params: `pageNumber = 1`, `pageSize = 10`, `status?` | `200 OK` (`IEnumerable<AdminWineVintageListItemDto>`) |

#### Ejemplo de Respuesta `GET /api/wine-vintages?pageNumber=1&pageSize=10&status=Pending` (200 OK)

```json
[
  {
    "vintageId": 101,
    "wineId": 42,
    "wineName": "Malbec Reserva",
    "wineType": "Red",
    "wineryId": 7,
    "wineryName": "Bodega del Fin del Mundo",
    "year": 2022,
    "alcoholContent": 14.2,
    "imageUrl": "https://example.com/vintage.jpg",
    "approvalStatus": "Pending",
    "uploadedByUserId": 3,
    "uploadedByUsername": "sommelier_juan",
    "registerDate": "2026-01-15T12:00:00Z"
  }
]
```

---

## 9. Maridajes y Relaciones Gastronómicas (`/api/pairings`)

Catálogo de maridajes (carnes, pescados, pastas, quesos, postres) y relaciones N:M entre vinos y maridajes sugeridos.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/pairings` | Admin (`RequireAdmin`) | Registra una nueva opción gastronómica en el catálogo maestro. | `CreatePairingRequestDto` | `201 Created` (`PairingResponseDto`) |
| `GET` | `/api/pairings` | Público | Listado paginado de maridajes, filtrable por categoría. | Query params: `pageNumber`, `pageSize`, `category?` | `200 OK` (`IEnumerable<PairingResponseDto>`) |
| `GET` | `/api/pairings/{id}` | Público | Obtiene el detalle de un maridaje. | - | `200 OK` (`PairingResponseDto`) |
| `PUT` | `/api/pairings/{id}` | Admin (`RequireAdmin`) | Actualiza nombre o categoría de un maridaje existente en el catálogo. | `UpdatePairingRequestDto` | `200 OK` (`PairingResponseDto`) |
| `DELETE`| `/api/pairings/{id}` | Admin (`RequireAdmin`) | Elimina un maridaje del catálogo maestro. | - | `204 NoContent` |
| `GET` | `/api/wines/{wineId}/pairings` | Público | Lista todos los maridajes asociados a una botella de vino. | - | `200 OK` (`IEnumerable<PairingResponseDto>`) |
| `POST` | `/api/wines/{wineId}/pairings/{pairingId}` | Autenticado (Admin o Dueño de la bodega del vino) | Asocia un maridaje a un vino en la tabla intermedia `wine_pairings`. | - | `204 NoContent` |
| `DELETE`| `/api/wines/{wineId}/pairings/{pairingId}` | Autenticado (Admin o Dueño de la bodega del vino) | Desvincula un maridaje de un vino. | - | `204 NoContent` |

---

## 10. Reseñas y Calificaciones (`/api/reviews`)

Gestión de reseñas comunitarias y valoraciones (1 a 5 estrellas) por cosecha y feed de etiqueta. Requiere mínimo 5 reseñas por cosecha para computar el promedio público.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/reviews` | Autenticado | Crea una reseña y puntaje para una cosecha puntual. | `CreateReviewRequestDto` | `201 Created` (`ReviewResponseDto`) |
| `PUT` | `/api/reviews/{id}` | Autenticado (Solo autor) | Actualiza el puntaje o comentario de una reseña propia. | `UpdateReviewRequestDto` | `200 OK` (`ReviewResponseDto`) |
| `DELETE`| `/api/reviews/{id}` | Autenticado (Solo autor) | Elimina una reseña propia y recalcula agregaciones. | - | `204 NoContent` |
| `GET` | `/api/wine-vintages/{vintageId}/reviews` | Público | Lista paginada de reseñas de una cosecha específica. | Query params: `pageNumber`, `pageSize` | `200 OK` (`IEnumerable<ReviewResponseDto>`) |
| `GET` | `/api/wine-vintages/{vintageId}/reviews/me` | Autenticado | Obtiene la reseña del usuario autenticado para una cosecha puntual (404 si aún no la calificó). | - | `200 OK` (`ReviewResponseDto`) |
| `GET` | `/api/wines/{wineId}/reviews` | Público | Feed agregado y paginado de reseñas de una etiqueta (todas sus cosechas). | Query params: `pageNumber`, `pageSize` | `200 OK` (`IEnumerable<ReviewResponseDto>`) |

---

## 10.1 Descorches y Bitácora (`/api/users/me/uncorks`)

Bitácora personal y cronológica de eventos de descorche del usuario. Cada descorche (desde la cava o directo) registra fecha y cava opcional. Si se envía `rating` (1,0 a 5,0 con un decimal), se crea o actualiza en la misma transacción la reseña del usuario para esa cosecha. Si se provee `comment`, actualiza el comentario de la reseña; si se omite, se conserva el comentario previo.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/users/me/uncorks` | Autenticado | Registra un nuevo evento de descorche para una cosecha (sin cava). | `CreateUncorkRequestDto` | `201 Created` (`UncorkResponseDto`) |
| `GET` | `/api/users/me/uncorks` | Autenticado | Obtiene la bitácora cronológica paginada de descorches del usuario actual (con calificación y comentario actual de la reseña vía LEFT JOIN), con filtro opcional por cosecha. | Query params: `wineVintageId?`, `pageNumber = 1`, `pageSize = 10` | `200 OK` (`IEnumerable<UncorkListItemDto>`) |

---

## 11. Red Social y Seguimiento (`/api/users/.../follow` y `/api/wineries/.../follow`)

Seguimiento unidireccional entre usuarios y hacia bodegas aprobadas. Protegido contra auto-follow (400) y duplicados (409).

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/users/{id}/follow` | Autenticado | Comienza a seguir a otro usuario aficionado. | - | `204 NoContent` |
| `DELETE`| `/api/users/{id}/follow` | Autenticado | Deja de seguir a un usuario. | - | `204 NoContent` |
| `GET` | `/api/users/{id}/followers` | Autenticado | Lista paginada de seguidores de un usuario. | Query params: `pageNumber = 1`, `pageSize = 10` | `200 OK` (`IReadOnlyList<FollowUserResponseDto>`) |
| `GET` | `/api/users/me/following` | Autenticado | Lista paginada de usuarios a los que sigue el usuario actual. | Query params: `pageNumber = 1`, `pageSize = 10` | `200 OK` (`IReadOnlyList<FollowUserResponseDto>`) |
| `POST` | `/api/wineries/{id}/follow` | Autenticado | Sigue a una bodega oficial aprobada (400 Bad Request si el usuario intenta seguir a su propia bodega, 404 si es pendiente o inexistente). | - | `204 NoContent` |
| `DELETE`| `/api/wineries/{id}/follow` | Autenticado | Deja de seguir a una bodega. | - | `204 NoContent` |
| `GET` | `/api/wineries/{id}/followers` | Autenticado | Lista paginada de usuarios seguidores de una bodega aprobada. | Query params: `pageNumber = 1`, `pageSize = 10` | `200 OK` (`IReadOnlyList<FollowUserResponseDto>`) |
| `GET` | `/api/users/me/following-wineries` | Autenticado | Lista paginada de bodegas que sigue el usuario actual. | Query params: `pageNumber = 1`, `pageSize = 10` | `200 OK` (`IReadOnlyList<FollowWineryResponseDto>`) |

---

## 12. Marcas y Listas Personales de Vinos (`/api/wines/...` y `/api/user-wines`)

Marcado rápido de botellas: deseadas (`wanted`), probadas (`tried`, permanente/no desmarcable) y favoritas (`favorite`).

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PUT` | `/api/wines/{wineId}/wanted` | Autenticado | Marca el vino como deseado (lo agrega a tu lista de deseos). | - | `204 NoContent` |
| `DELETE`| `/api/wines/{wineId}/wanted` | Autenticado | Desmarca el vino como deseado. Borra la fila si no quedan otras marcas. | - | `204 NoContent` |
| `PUT` | `/api/wines/{wineId}/tried` | Autenticado | Marca el vino como probado (inmutable: no posee endpoint DELETE). | - | `204 NoContent` |
| `PUT` | `/api/wines/{wineId}/favorite` | Autenticado | Marca el vino como favorito personal. | - | `204 NoContent` |
| `DELETE`| `/api/wines/{wineId}/favorite` | Autenticado | Desmarca el vino de favoritos. | - | `204 NoContent` |
| `GET` | `/api/wines/{wineId}/my-marks` | Autenticado | Consulta el estado actual de las 3 marcas del usuario para una etiqueta. | - | `200 OK` (`UserWineMarksResponseDto`) |
| `GET` | `/api/user-wines/me` | Autenticado | Lista paginada de todos los vinos marcados por el usuario, con filtros combinables. | Query params: `pageNumber = 1`, `pageSize = 10`, `wanted?`, `tried?`, `favorite?` | `200 OK` (`IReadOnlyList<UserWineListItemDto>`) |

---

## 13. Cavas Personales e Inventario (`/api/cellars`)

Administración de cavas virtuales del usuario (ej. Cava Hogar, Cava Quincho) y control de stock por añada.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/cellars` | Autenticado | Crea una nueva cava para el usuario autenticado. | `CreateCellarRequestDto` | `201 Created` (`CellarResponseDto`) |
| `GET` | `/api/cellars/me` | Autenticado | Lista paginada de cavas del usuario con recuento de botellas y cosechas. | Query params: `pageNumber = 1`, `pageSize = 10` | `200 OK` (`IReadOnlyList<CellarResponseDto>`) |
| `POST` | `/api/cellars/me/quick-add` | Autenticado | Carga rápida atómica de botella a la cava personal: crea o vincula etiqueta y añada automáticamente. | `QuickAddCellarWineRequestDto` | `201 Created` (`CellarItemResponseDto`) |
| `GET` | `/api/cellars/{cellarId}` | Autenticado (Solo dueño) | Detalle y totales de una cava propia (404 si pertenece a otro). | - | `200 OK` (`CellarResponseDto`) |
| `PUT` | `/api/cellars/{cellarId}` | Autenticado (Solo dueño) | Renombra una cava propia (409 si el nombre ya existe para el usuario). | `UpdateCellarRequestDto` | `200 OK` (`CellarResponseDto`) |
| `DELETE`| `/api/cellars/{cellarId}` | Autenticado (Solo dueño) | Borra una cava propia. Devuelve `409 Conflict` si aún posee botellas. | - | `204 NoContent` |
| `POST` | `/api/cellars/{cellarId}/items` | Autenticado (Solo dueño) | Agrega una cosecha con cantidad (1-999), fecha de compra y notas. 409 si ya existe. | `AddCellarItemRequestDto` | `201 Created` (`CellarItemResponseDto`) |
| `POST` | `/api/cellars/{cellarId}/items/quick-add` | Autenticado (Solo dueño) | Carga rápida atómica de botella a una cava específica del usuario. | `QuickAddCellarWineRequestDto` | `201 Created` (`CellarItemResponseDto`) |
| `GET` | `/api/cellars/{cellarId}/items` | Autenticado (Solo dueño) | Lista paginada del inventario de botellas de la cava con filtros por tipo y año. | Query params: `pageNumber = 1`, `pageSize = 10`, `wineType?`, `year?` | `200 OK` (`IReadOnlyList<CellarItemResponseDto>`) |
| `GET` | `/api/cellars/{cellarId}/items/{wineVintageId}` | Autenticado (Solo dueño) | Detalle de una cosecha puntual almacenada en la cava. | - | `200 OK` (`CellarItemResponseDto`) |
| `PUT` | `/api/cellars/{cellarId}/items/{wineVintageId}` | Autenticado (Solo dueño) | Reemplaza cantidad (1-999), fecha de compra y notas de la cosecha en la cava. | `UpdateCellarItemRequestDto` | `200 OK` (`CellarItemResponseDto`) |
| `DELETE`| `/api/cellars/{cellarId}/items/{wineVintageId}` | Autenticado (Solo dueño) | Elimina la cosecha de la cava (vacía el stock de esa añada). | - | `204 NoContent` |
| `POST` | `/api/cellars/{cellarId}/items/{wineVintageId}/uncork` | Autenticado (Solo dueño) | Descorcha una botella de la cava: descuenta stock, marca el vino como probado y registra una cata privada (y actualiza la calificación de la reseña pública si hubo puntaje). | `UncorkCellarItemRequestDto` | `200 OK` (`CellarItemResponseDto`) |
| `POST` | `/api/cellars/me/items/{wineVintageId}/uncork` | Autenticado | Descorcha una botella de la primera cava activa del usuario. | `UncorkCellarItemRequestDto` | `200 OK` (`CellarItemResponseDto`) |
| `GET` | `/api/cellars/{cellarId}/care-summary` | Autenticado (Solo dueño) | Resumen de recomendaciones de temperatura, decantado y ventana de consumo de todas las botellas en cava. | - | `200 OK` (`IReadOnlyList<WineCareResponseDto>`) |

---

## 14. Consejos de Guarda y Servicio (`/api/wines/.../care-recommendations`)

Cálculo de temperatura óptima de servicio, tiempo y conveniencia de decantación, y ventana de consumo estimado.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/wines/{wineId}/vintages/{vintageId}/care-recommendations` | Público | Retorna consejos enológicos basados en datos declarados por la bodega o heurísticas del motor. | - | `200 OK` (`WineCareResponseDto`) |

---

## 15. Almacenamiento de Imágenes (`/api/images`)

Subida y validación estricta de imágenes para logotipos, banners institucionales de bodegas y fotografías de botellas/cosechas en Supabase Storage.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/images` | Autenticado | Sube una imagen a Supabase Storage (`multipart/form-data`) validando folder, tamaño (máx 2 MB) y magic bytes (JPEG, PNG, WebP). | Form: `file` (`IFormFile`), `folder` (`wineries` \| `vintages` \| `banners`) | `201 Created` (`ImageUploadResponseDto`: `{ "url": "..." }`) |

### Reglas y Restricciones de `/api/images`
- **Carpetas admitidas (`folder`)**: Únicamente `wineries`, `vintages` o `banners`. Cualquier otro valor es rechazado con `400 Bad Request`.
- **Límite de tamaño**: 2 MB (2,097,152 bytes). Archivos mayores devuelven `413 Payload Too Large`.
- **Formatos y Magic Bytes**: Se validan los primeros bytes reales del stream (JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WebP `RIFF....WEBP`). Archivos con magic bytes inválidos o extensiones no soportadas devuelven `415 Unsupported Media Type`.
- **Nombres de archivo**: Se asigna un GUID único para evitar colisiones y sobreescrituras accidentales.
- **Disponibilidad de Supabase**: Si la API no tiene configuradas las credenciales del bucket (`Supabase:Url`, `Supabase:ServiceRoleKey` o `Supabase:Bucket`), el endpoint responde de manera segura con `503 Service Unavailable`.

---

## 16. Auditoría de Administración (`/api/audit-log`)

Registro inmutable de acciones administrativas y de moderación sobre entidades del sistema. Se registra automáticamente mediante el endpoint filter `.WithAudit(...)` tras respuestas exitosas (2xx).

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/audit-log` | Admin (`RequireAdmin`) | Listado paginado de entradas de auditoría con filtros opcionales. | Query params: `pageNumber`, `pageSize`, `action?`, `entityType?`, `userId?`, `from?`, `to?` | `200 OK` (`IEnumerable<AuditLogEntryDto>`) |

### Reglas de Auditoría
- **Filtros admitidos**:
  - `action`: Nombre del enum `AuditAction` (ej: `WineryStatusChanged`, `UserStatusChanged`). Se valida contra el enum; valores desconocidos devuelven `400 Bad Request`.
  - `entityType`: Tipo de entidad auditada (`Winery`, `City`, `Vintage`, `User`, `Grape`, `Pairing`, `Wine`, `Review`).
  - `userId`: Identificador del usuario administrador que ejecutó la acción.
  - `from` y `to`: Rango de fechas ISO 8601.
- **Acciones registradas automáticamente**:
  - Cambio de estado y borrado de bodegas (`WineryStatusChanged`, `WineryDeleted`).
  - Cambio de estado de ciudades (`CityStatusChanged`).
  - Cambio de estado, borrado y desvinculación de cosechas (`VintageStatusChanged`, `VintageDeleted`, `VintageDetached`).
  - Bloqueo/desbloqueo, borrado y cambio de rol de usuarios (`UserStatusChanged`, `UserDeleted`, `UserRoleChanged`).
  - Alta, edición y baja de variedades de uva y maridajes (`GrapeCreated`, `GrapeUpdated`, `GrapeDeleted`, `PairingCreated`, `PairingUpdated`, `PairingDeleted`).
  - Edición por administrador y borrado de vinos (`WineUpdatedByAdmin`, `WineDeleted`).
- **Resiliencia**: Si el guardado de auditoría falla, se captura y registra el error con `ILogger` sin interrumpir ni fallar la operación principal solicitada por el usuario.

---

## 17. Fusión de Vinos Duplicados (`/api/wines/{targetId}/merge/{duplicateId}`)

Permite a los administradores unificar etiquetas de vino duplicadas dentro de una etiqueta principal canónica de manera transaccional y atómica, consolidando cosechas, reseñas, inventario de cavas y marcas personales.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/wines/{targetId}/merge/{duplicateId}` | Admin (`RequireAdmin`) | Fusiona el vino duplicado dentro del vino destino. | Route params: `targetId`, `duplicateId` | `200 OK` (`MergeWinesResultDto`) |

### DTO de Respuesta (`MergeWinesResultDto`)
- `targetId` (`int`): ID del vino principal conservado.
- `duplicateId` (`int`): ID del vino duplicado absorbido.
- `movedVintages` (`int`): Cosechas del duplicado cuyo año no existía en el principal y fueron reasignadas directamente.
- `mergedVintages` (`int`): Cosechas del duplicado fusionadas con una del mismo año en el principal.
- `movedReviews` (`int`): Reseñas de cosechas fusionadas que fueron trasladadas al vino principal.
- `discardedReviews` (`int`): Reseñas del duplicado descartadas porque el mismo usuario ya había reseñado la cosecha principal homónima.
- `movedCellarItems` (`int`): Elementos de cava del duplicado trasladados o consolidados (sumando cantidades) en la cosecha principal.

### Validaciones Previas
- **Permisos**: Requiere rol `Admin` (`403 Forbidden` si no es admin).
- **Distintos**: `targetId` y `duplicateId` deben ser distintos (`400 ValidationException`).
- **Existencia**: Ambos vinos deben existir en la base de datos (`404 NotFoundException`).
- **No duplicados**: Ni el destino ni el origen pueden tener `duplicate_of_wine_id` no nulo (`409 ConflictException`).

### Reglas de la Transacción Atómica
1. **Cosechas sin conflicto de año**: Se reasignan al principal (`UPDATE wine_vintages SET wine_id = @targetId`).
2. **Cosechas con año homónimo (`NULL = NULL`)**: Se fusionan en la del principal:
   - **Reseñas**: Se mueven a la cosecha destino; si el usuario ya tiene reseña en la cosecha destino, se conserva la del principal y se descarta la del duplicado.
   - **Cavas**: Se trasladan; si la cava ya posee la cosecha destino, se suman las cantidades (`LEAST(999, quantity + dupQuantity)`).
   - **Uvas (`wine_grapes`)**: Se conservan las de la cosecha principal y se descartan las del duplicado.
   - Se elimina la cosecha duplicada sobrante.
3. **Maridajes (`wine_pairings`)**: Se copian al principal los maridajes que falten (`ON CONFLICT DO NOTHING`) y se borran los del duplicado.
4. **Marcas personales (`user_wines`)**: Se combinan aplicando operador lógico OR a `is_wanted`, `is_tried` y `is_favorite` (`ON CONFLICT DO UPDATE`) y se borran las del duplicado.
5. **Recálculo de puntajes**: Se actualizan `rating_sum` y `review_count` de las cosechas fusionadas y del vino principal a partir de los datos consolidados reales.
6. **Marcado del duplicado**: `UPDATE wines SET duplicate_of_wine_id = @targetId, rating_sum = 0, review_count = 0 WHERE id = @duplicateId`. El vino duplicado no se elimina físicamente.
7. **Visibilidad pública**: Los vinos con `duplicate_of_wine_id` asignado quedan ocultos de búsquedas, listados públicos, catálogo del productor (`/api/wineries/me/catalog`), catálogo público (`/api/wineries/{id}/catalog`) y de `GET /api/wines/{id}` para usuarios no administradores (`404 Not Found`). Los administradores continúan visualizándolos con el badge de referencia al original.
8. **Auditoría**: Se registra automáticamente la acción `WineMerged` (action 18, entityType `Wine`, entityId `targetId`, details `duplicateId`).

---

## 18. Estadísticas del Panel (`/api/admin/stats`)

Proporciona métricas consolidadas y conteos exactos de moderación y catálogos maestros mediante consultas optimizadas `COUNT` en SQL.

| Método | Ruta | Acceso | Descripción | DTO Entrada | DTO Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/stats` | Admin (`RequireAdmin`) | Conteos exactos de usuarios, bodegas, ciudades, cosechas, vinos y reseñas. | - | `200 OK` (`AdminStatsDto`) |
| `GET` | `/api/admin/stats/grapes-distribution` | Admin (`RequireAdmin`) | Distribución de presencia de varietales en cosechas aprobadas de vinos no duplicados. | - | `200 OK` (`GrapesDistributionDto`) |
| `GET` | `/api/admin/stats/wineries-by-region` | Admin (`RequireAdmin`) | Conteo de bodegas aprobadas por provincia, sin coordenadas y pines geográficos. | - | `200 OK` (`WineriesByRegionDto`) |

### Estructura del DTO (`AdminStatsDto`)
- `users`:
  - `total` (`int`): Total de usuarios enófilos registrados con rol estándar (`role = 'User'`).
  - `blocked` (`int`): Usuarios bloqueados (`is_active = false`).
- `wineries`:
  - `total` (`int`): Total de bodegas registradas en el ecosistema vitivinícola.
  - `pending` (`int`): Bodegas pendientes de aprobación (`status = 1`).
  - `approved` (`int`): Bodegas aprobadas (`status = 2`).
  - `rejected` (`int`): Bodegas rechazadas (`status = 3`).
- `cities`:
  - `pending` (`int`): Ciudades pendientes de moderación (`status = 2`).
- `vintages`:
  - `pending` (`int`): Cosechas pendientes (`approval_status = 1`).
  - `approved` (`int`): Cosechas aprobadas (`approval_status = 2`).
  - `rejected` (`int`): Cosechas rechazadas (`approval_status = 3`).
- `wines`:
  - `total` (`int`): Total de etiquetas principales sin contar duplicados (`duplicate_of_wine_id IS NULL`).
  - `community` (`int`): Vinos comunitarios sin duplicados (`source_type = 1`).
  - `official` (`int`): Vinos oficiales sin duplicados (`source_type = 2`).
- `reviews`:
  - `total` (`int`): Total de reseñas en el sistema.

### Estructura del DTO (`GrapesDistributionDto`)
- `totalVintages` (`int`): Cantidad de cosechas aprobadas de vinos no duplicados (`approval_status = 2` y `duplicate_of_wine_id IS NULL`) que poseen al menos una uva cargada en `wine_grapes`.
- `grapes` (`GrapePresenceDto[]`): Todas las uvas con al menos una presencia en esas cosechas, ordenadas por `vintageCount` descendente y `name` ascendente:
  - `grapeId` (`int`): ID de la uva.
  - `name` (`string`): Nombre del varietal.
  - `vintageCount` (`int`): Cantidad de cosechas aprobadas no duplicadas donde aparece la uva.

### Estructura del DTO (`WineriesByRegionDto`)
- `totalWineries` (`int`): Total de bodegas aprobadas (`status = 2`), tengan o no provincia asignada.
- `withoutCoordinates` (`int`): Bodegas aprobadas con `latitude IS NULL` o `longitude IS NULL`.
- `regions` (`RegionWineryCountDto[]`): Bodegas aprobadas agrupadas por provincia (`states`), excluyendo las que no tienen provincia resuelta, ordenadas por `wineryCount` descendente y `stateName` ascendente:
  - `stateId` (`int`): ID de la provincia.
  - `stateName` (`string`): Nombre de la provincia.
  - `wineryCount` (`int`): Cantidad de bodegas aprobadas en esa provincia.
- `pins` (`WineryPinDto[]`): Bodegas aprobadas con `latitude` y `longitude` no nulas, ordenadas por `name` ascendente:
  - `id` (`int`): ID de la bodega.
  - `name` (`string`): Nombre de la bodega.
  - `latitude` (`decimal`): Latitud.
  - `longitude` (`decimal`): Longitud.
  - `stateName` (`string?`): Provincia (nullable si la ubicación no la resuelve).
  - `cityName` (`string?`): Ciudad (nullable si la ubicación no la resuelve).
  - `stateId` (`int?`): ID de la provincia asociada (nullable si la ubicación no la resuelve).
- `wineries` (`RegionWineryItemDto[]`): Bodegas aprobadas con provincia resuelta (`s.id IS NOT NULL`), ordenadas por `name` ascendente:
  - `id` (`int`): ID de la bodega.
  - `name` (`string`): Nombre de la bodega.
  - `stateId` (`int`): ID de la provincia.
  - `cityName` (`string?`): Ciudad (nullable).
  - `foundationYear` (`int?`): Año de fundación (nullable).
  - `hasCoordinates` (`bool`): Indica si la bodega posee latitud y longitud cargadas.

---

## 19. Almacenamiento y Entrega Unificada de Imágenes (`/api/images`)

El subsistema de imágenes gestiona la carga, validación, almacenamiento en Cloudinary y entrega centralizada mediante identificadores UUID almacenados en la tabla relacional `images`.

### Resumen de Endpoints

| Método | Ruta | Acceso | Descripción | Entrada | Salida |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/images/{id}` | Público (`AllowAnonymous`) | Resuelve y redirige a la URL optimizada en Cloudinary con header de caché de 7 días. Soporta query param opcional `?variant=avatar\|logo\|banner\|bottle`. | Query param opcional `variant` | `302 Found` (header `Location` y `Cache-Control: public, max-age=604800`) / `404 Not Found` / `400 Bad Request` |
| `PUT` | `/api/wineries/{id}/logo` | Autenticado (Dueño / Admin) | Sube y asocia el logo oficial de la bodega. Elimina la imagen previa si existía. | `multipart/form-data` (`file`) | `200 OK` (`{ "imageId": "uuid" }`) |
| `DELETE` | `/api/wineries/{id}/logo` | Autenticado (Dueño / Admin) | Quita el logo oficial de la bodega y elimina el archivo físico. Idempotente. | - | `204 No Content` |
| `PUT` | `/api/wineries/{id}/banner` | Autenticado (Dueño / Admin) | Sube y asocia el banner oficial de la bodega (proporción 3:1). | `multipart/form-data` (`file`) | `200 OK` (`{ "imageId": "uuid" }`) |
| `DELETE` | `/api/wineries/{id}/banner` | Autenticado (Dueño / Admin) | Quita el banner oficial de la bodega y elimina el archivo físico. | - | `204 No Content` |
| `PUT` | `/api/wines/{wineId}/vintages/{vintageId}/image` | Autenticado (Dueño / Uploader pendiente / Admin) | Sube y asocia la fotografía oficial de la botella para una cosecha. | `multipart/form-data` (`file`) | `200 OK` (`{ "imageId": "uuid" }`) |
| `DELETE` | `/api/wines/{wineId}/vintages/{vintageId}/image` | Autenticado (Dueño / Uploader pendiente / Admin) | Quita la fotografía de la botella y elimina el archivo físico. | - | `204 No Content` |
| `PUT` | `/api/users/me/avatar` | Autenticado (`User`, `Winery`, `Admin`) | Sube y asocia la foto de perfil del usuario autenticado. | `multipart/form-data` (`file`) | `200 OK` (`{ "imageId": "uuid" }`) |
| `DELETE` | `/api/users/me/avatar` | Autenticado (`User`, `Winery`, `Admin`) | Quita el avatar personalizado y reactiva el fallback dinámico DiceBear. | - | `204 No Content` |

### Especificación de Transformaciones por Variante
- `avatar`: `c_fill,g_face,w_256,h_256,q_auto,f_auto`
- `logo`: `c_fit,w_400,h_400,q_auto,f_auto`
- `banner`: `c_fill,g_center,w_1500,h_500,q_auto,f_auto`
- `bottle`: `c_fit,w_800,h_1200,q_auto,f_auto`
- Sin variante: entrega la imagen original con optimización automática (`q_auto,f_auto`).

---

## 🔗 Referencias Relacionadas
- [[Backend_Overview]]: Vertical slices, repositorios y servicios.
- [[Seguridad_Y_Autenticacion]]: Flujo de tokens, claims y políticas de acceso.
- [[Ciclo_Vida_Vino]]: Proceso de reclamo oficial y moderación de estados.
- [[Especificacion_Requerimientos]]: Requerimientos funcionales EARS.
