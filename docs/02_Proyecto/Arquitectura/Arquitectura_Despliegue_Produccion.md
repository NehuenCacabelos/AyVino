# Arquitectura y Despliegue en Producción — AyVino

Este documento describe la infraestructura actual de **AyVino**, el motivo de cada elección técnica, cómo se conectan los servicios entre sí y los pasos clave configurados para llevar la aplicación a producción utilizando capas gratuitas (*free tier*), manteniendo la propiedad del dominio y preparando el terreno para una futura migración a un VPS.

---

## 1. Arquitectura General

La aplicación está dividida en cuatro piezas desacopladas:

| Capa | Tecnología | Proveedor / Hosting | URL / Rol |
| :--- | :--- | :--- | :--- |
| **Dominio y DNS** | DNS gestionado + Proxy/SSL | NIC.ar → Cloudflare | `ayvino.com.ar` (gestión de tráfico y certificados) |
| **Frontend** | React (Vite) | Cloudflare Pages / Workers | `https://ayvino.com.ar` (archivos estáticos) |
| **Backend (API)** | .NET 10 (Docker) | Render | `https://api.ayvino.com.ar` (lógica de negocio y auth) |
| **Base de Datos** | PostgreSQL | Supabase | Almacenamiento relacional y búsquedas |
| **Imágenes** | CDN de medios | Cloudinary | Almacenamiento y entrega optimizada de etiquetas/logos |

### ¿Por qué esta separación?
* **Frontend en Cloudflare Pages:** Al ser una SPA de React compilada en archivos estáticos, no necesita un servidor dedicado corriendo 24/7. Cloudflare la distribuye desde su red global con SSL automático, rendimiento rápido y sin costo.
* **Backend en Render (con Docker):** Permite ejecutar una API en .NET 10 dentro de un contenedor multi-stage sin tener que administrar ahora mismo un servidor Linux, Nginx ni certificados SSL a mano. Se despliega automáticamente con cada `git push` a `main`.
* **Base de Datos en Supabase:** Provee PostgreSQL administrado con *Session Pooler*, listo para recibir conexiones seguras (`SSL Mode=Require`) desde el contenedor de Render.
* **Dominio en NIC.ar delegado a Cloudflare:** Permite mantener la titularidad del dominio `.com.ar` mientras Cloudflare gestiona los registros DNS, el cifrado SSL/TLS (**Full (strict)**) y la protección por proxy.

---

## 2. Cómo se conectan los servicios (Flujo de Red)

1. El usuario ingresa a `https://ayvino.com.ar` (resuelto por Cloudflare hacia el frontend en React).
2. El frontend realiza peticiones HTTP (fetch/XHR) y carga de imágenes hacia **`https://api.ayvino.com.ar/api/...`**.
3. En Cloudflare, el subdominio `api` tiene un registro **`CNAME`** apuntando al servicio de Render (`<servicio>.onrender.com`) con proxy activo (**Proxied / nube naranja**) y SSL en modo **Full (strict)**.
4. Render enruta el tráfico hacia el contenedor Docker de la API en el puerto **`8080`**.
5. La API procesa la solicitud, valida JWT/CORS/Rate Limiting y se conecta a:
   * **Supabase** mediante PostgreSQL (usando el *Session Pooler* en el puerto `5432`).
   * **Cloudinary** para obtener o subir imágenes (redirigiendo o entregando desde `res.cloudinary.com`).

> **Nota sobre subdominios:** El dominio raíz (`ayvino.com.ar`) y el subdominio `api.ayvino.com.ar` deben mantenerse separados porque un mismo host no puede apuntar simultáneamente al frontend (Cloudflare) y al backend (Render).

---

## 3. Configuración del Backend (Render + Docker)

* **Tipo de servicio:** Web Service (Plan Free).
* **Entorno:** `Docker` (compilación multi-stage usando el SDK de .NET 10 para publicar en `Release` y una imagen liviana de ASP.NET Core 10 para ejecución).
* **Rama:** `main`.
* **Root Directory:** `src/backend/AyVino.Api`.
* **Puerto:** `8080` (detectado automáticamente por Render).
* **Región:** Misma región que el proyecto de Supabase para minimizar la latencia entre la API y la base de datos.

### Variables de entorno requeridas (solo nombres)
En producción, las credenciales no se guardan en el código ni en `appsettings.json`; se configuran en el panel de Render usando doble guion bajo (`__`) para mapear las secciones de .NET:

* `ASPNETCORE_ENVIRONMENT` (`Production`)
* `ConnectionStrings__DefaultConnection` (cadena de conexión de Supabase usando *Session Pooler* puerto `5432`, sin comillas en los extremos)
* `Jwt__SecretKey` (clave secreta para firma de tokens)
* `Cloudinary__CloudName`
* `Cloudinary__ApiKey`
* `Cloudinary__ApiSecret`
* `Cloudinary__Environment` (debe coincidir con la carpeta/entorno donde están subidos los archivos)

### Consideraciones técnicas del despliegue
* **Dependencia `Microsoft.OpenApi`:** Se fijó en versión `2.0.1` en `AyVino.Api.csproj` para evitar el error de compilación `CS0200` durante `dotnet publish` en Release.
* **Cold start (capa gratuita):** El plan gratuito de Render suspende el contenedor tras un período de inactividad. La primera petición luego de ese reposo puede tardar entre 30 y 50 segundos en responder.
* **Raíz `/` de la API:** Es normal recibir un `404 Not Found` en formato JSON al entrar directo a `https://api.ayvino.com.ar/`, ya que todos los endpoints están mapeados bajo `/api/...`.

---

## 4. Configuración del Frontend y Seguridad (Cloudflare)

* **Despliegue continuo:** Conectado a la rama `main` del repositorio en GitHub.
* **Resolución de URL de imágenes:** El frontend construye las URLs de imágenes usando `VITE_API_URL` normalizada (sin duplicar `/api`), asegurando que todas las variantes (`card`, `detail`, `logo`) apunten a `https://api.ayvino.com.ar/api/images/...` y no al dominio del frontend.
* **Política CSP (`public/_headers`):** Se configuró la directiva `img-src` para permitir:
  * `'self' data: blob:`
  * `https://res.cloudinary.com` (entrega de imágenes desde Cloudinary)
  * `https://api.ayvino.com.ar` (endpoints proxy/redirect de imágenes del backend)
  * `https://api.dicebear.com` (avatares de usuario)
  * `https://*.tile.openstreetmap.org` (mapas)

### Hardening de seguridad aplicado en la API
* Configuración de `ForwardedHeaders` para respetar las IPs reales detrás del proxy de Cloudflare/Render.
* Implementación de `Rate Limiting` y límites en Kestrel.
* Gestión estricta de CORS para permitir únicamente los orígenes autorizados del frontend.
* Validación y expiración de tokens JWT.
* Actualización de paquetes NuGet críticos.

---

## 5. Checklist de Problemas Resueltos (Referencia Futura)

* **Error `CS0200` en Docker build:** Ocurrió cuando la versión fijada de `Microsoft.OpenApi` (`2.0.1`) estaba en local pero no se había pusheado a `origin/main`.
* **Error `Format of the initialization string` al iniciar:** Causado por formato inválido en `ConnectionStrings__DefaultConnection` (verificar que no haya comillas simples/dobles ni errores en la clave con doble guion bajo `__`).
* **`dnsNotFound` / falso error de `CORS Failed` en el navegador:** Ocurrió antes de que se propagara el `CNAME` `api` en la caché DNS local/ISP. Se confirmó resolución real consultando el DoH de Cloudflare (`1.1.1.1`) y se validó que Render tuviera el dominio en estado **Verified** y **Certificate Issued** antes de activar el proxy (**Full (strict)**).
* **Imágenes que devolvían HTML o `CSP blocked`:**
  1. Si una petición de imagen devuelve `html` (`1.8 kB`), significa que se pidió al dominio del frontend (`ayvino.com.ar`) en vez de a `api.ayvino.com.ar`.
  2. Si en consola figura `CSP`, verificar que el dominio esté incluido en `img-src` dentro de `public/_headers`.
