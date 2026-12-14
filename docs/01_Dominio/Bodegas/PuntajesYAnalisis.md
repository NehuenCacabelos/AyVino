# Puntajes y Análisis de Bodega

Documentación del dominio y contrato del endpoint de análisis de puntajes para bodegas (`Features/WineryInsights`).

---

## Reglas de negocio y alcance

- **Alcance de datos**:
  - Se consideran exclusivamente vinos pertenecientes a la bodega autenticada (`wines.winery_id = @WineryId`) que no sean duplicados (`wines.duplicate_of_wine_id IS NULL`).
  - Solo se incluyen cosechas no rechazadas (`wine_vintages.approval_status != 3`, es decir, `Pending` o `Approved`).
  - Los cálculos se ejecutan en vivo mediante SQL (Dapper) sin tablas ni columnas materializadas adicionales, salvo los rollups existentes en `wines` (`rating_sum`, `review_count`) utilizados en los rankings de etiquetas.
- **Umbral mínimo de reseñas (`WineryCatalogConstants.MinReviewsForAverage = 5`)**:
  - El promedio general (`summary.averageRating`) y el promedio por vino en rankings (`averageRating`) se informan redondeados a 1 decimal únicamente cuando el recurso alcanza **5 o más reseñas**.
  - Por debajo de 5 reseñas, `averageRating` es `null`.
- **Agrupación de puntajes por estrella**:
  - `reviews.rating` se almacena como `numeric(2,1)` en el rango `[1.0, 5.0]`. Para la distribución por estrellas (5 a 1), cada calificación se redondea al entero más cercano acotado al rango `[1, 5]` (`LEAST(5, GREATEST(1, ROUND(r.rating)::int))`).
- **Privacidad de cavas ("Más elegidos")**:
  - La métrica `mostInCellars` cuenta **usuarios distintos** (`COUNT(DISTINCT cellars.user_id)`) que tienen alguna cosecha del vino en su cava y la suma total de botellas (`SUM(cellar_items.quantity)`).
  - **Nunca** se devuelven `userId`, nombres de usuario ni ningún identificador de dueños de cavas.
- **Estado de aprobación de la bodega**:
  - Si el usuario autenticado no posee una bodega asociada, se responde `404 Not Found` (`NotFoundException`).
  - Si la bodega no está aprobada o no tiene reseñas, el endpoint responde `200 OK` con ceros y listas vacías (y distribución de 5 estrellas con conteo 0 y 12 semanas en cero).

---

## Definición de métricas

| Sección / Campo | Definición |
|---|---|
| `summary.averageRating` | Promedio con 1 decimal sobre todas las reseñas en alcance; `null` si `totalReviews < 5`. |
| `summary.totalReviews` | Cantidad total de reseñas sobre cosechas no rechazadas de la bodega. |
| `summary.reviewsLast30Days` | Reseñas creadas en los últimos 30 días (UTC). |
| `summary.reviewedWines` | Cantidad de vinos distintos de la bodega con al menos una reseña en alcance. |
| `distribution` | Lista fija de 5 elementos (`stars`: 5, 4, 3, 2, 1) con la cantidad de reseñas redondeadas a cada estrella, incluyendo ceros. |
| `reviewsByWeek` | Serie continua de las últimas 12 semanas (incluyendo la semana actual) generada con `generate_series`, ordenada de más antigua a más reciente (`weekStart` ISO `YYYY-MM-DD`, `count`). |
| `topRated` | Hasta 10 vinos con `review_count >= 5`, ordenados por promedio descendente, `review_count` descendente y nombre ascendente. |
| `mostReviewed` | Hasta 10 vinos con `review_count > 0`, ordenados por `review_count` descendente, promedio descendente y nombre ascendente (`averageRating` es `null` si `review_count < 5`). |
| `latestReviews` | Hasta 10 reseñas más recientes ordenadas por `created_at` descendente e `id` descendente. |
| `mostInCellars` | Hasta 10 vinos con presencia en cavas (`quantity > 0`), ordenados por `usersCount` descendente y `bottlesCount` descendente. |

En `topRated`, `mostReviewed` y `mostInCellars`, `year` e `imageId` corresponden a la cosecha más reciente no rechazada del vino (`ORDER BY year DESC NULLS LAST, id DESC`), pudiendo ser `null`.

---

## Contrato del endpoint

- **Método y ruta**: `GET /api/wineries/me/ratings-overview`
- **Autorización**: Política `AppPolicies.RequireWinery` (rol `Winery`).
- **Respuesta `200 OK`** (`WineryRatingsOverviewDto`, camelCase):

```json
{
  "summary": {
    "averageRating": 4.7,
    "totalReviews": 25,
    "reviewsLast30Days": 8,
    "reviewedWines": 4
  },
  "distribution": [
    { "stars": 5, "count": 14 },
    { "stars": 4, "count": 7 },
    { "stars": 3, "count": 3 },
    { "stars": 2, "count": 1 },
    { "stars": 1, "count": 0 }
  ],
  "reviewsByWeek": [
    { "weekStart": "2026-09-28", "count": 0 },
    { "weekStart": "2026-12-14", "count": 3 }
  ],
  "topRated": [
    {
      "wineId": 101,
      "name": "Gran Malbec Reserva",
      "wineType": "Red",
      "year": 2021,
      "imageId": "11111111-2222-3333-4444-555555555555",
      "averageRating": 4.8,
      "reviewCount": 12
    }
  ],
  "mostReviewed": [
    {
      "wineId": 102,
      "name": "Torrontés de Altura",
      "wineType": "White",
      "year": 2023,
      "imageId": null,
      "averageRating": null,
      "reviewCount": 4
    }
  ],
  "latestReviews": [
    {
      "reviewId": 501,
      "userName": "sommelier_ar",
      "rating": 5.0,
      "comment": "Fruta roja intensa y taninos sedosos.",
      "createdAt": "2026-12-12T20:15:00Z",
      "wineId": 101,
      "wineName": "Gran Malbec Reserva",
      "vintageYear": 2021
    }
  ],
  "mostInCellars": [
    {
      "wineId": 101,
      "name": "Gran Malbec Reserva",
      "wineType": "Red",
      "year": 2021,
      "imageId": "11111111-2222-3333-4444-555555555555",
      "usersCount": 18,
      "bottlesCount": 42
    }
  ]
}
```
