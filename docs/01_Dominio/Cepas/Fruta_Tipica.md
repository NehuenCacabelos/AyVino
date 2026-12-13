# Fruta Típica por Cepa (`typical_fruit`)

Documentación del eje sensorial **Fruta** calculado a partir de la composición varietal.

## Escala (`TypicalFruit`)

Los valores numéricos siguen la misma escala discreta con saltos de 10 que `TypicalBody`, `TypicalTannins` y `TypicalAcidity` (al promediarse en `SensoryProfileCalculator` se dividen por `10`, proyectando al rango `1.0 – 5.0` redondeado a 1 decimal):

| Enum (`TypicalFruit`) | Valor en BD (`short`) | Escala sensorial (1–5) |
| --- | :---: | :---: |
| `Low` | `10` | `1.0` |
| `MediumLow` | `20` | `2.0` |
| `Medium` | `30` | `3.0` |
| `MediumHigh` | `40` | `4.0` |
| `High` | `50` | `5.0` |

## Valores por cepa (seed `M20261213003_SeedGrapeTypicalFruit`)

| Cepa | `typical_fruit` | Nivel |
| --- | :---: | --- |
| Torrontés Riojano | 50 | `High` |
| Torrontés Sanjuanino | 50 | `High` |
| Torrontés Mendocino | 50 | `High` |
| Moscatel de Alejandría | 50 | `High` |
| Moscatel Rosado | 50 | `High` |
| Gewürztraminer | 50 | `High` |
| Viognier | 50 | `High` |
| Sauvignon Blanc | 50 | `High` |
| Malbec | 40 | `MediumHigh` |
| Syrah | 40 | `MediumHigh` |
| Merlot | 40 | `MediumHigh` |
| Pinot Noir | 40 | `MediumHigh` |
| Garnacha | 40 | `MediumHigh` |
| Marselan | 40 | `MediumHigh` |
| Barbera | 40 | `MediumHigh` |
| Touriga Nacional | 40 | `MediumHigh` |
| Riesling | 40 | `MediumHigh` |
| Albariño | 40 | `MediumHigh` |
| Verdejo | 40 | `MediumHigh` |
| Cabernet Sauvignon | 30 | `Medium` |
| Cabernet Franc | 30 | `Medium` |
| Bonarda | 30 | `Medium` |
| Tempranillo | 30 | `Medium` |
| Sangiovese | 30 | `Medium` |
| Pinot Meunier | 30 | `Medium` |
| Ancellotta | 30 | `Medium` |
| Tannat | 30 | `Medium` |
| Petit Verdot | 30 | `Medium` |
| Chardonnay | 30 | `Medium` |
| Pinot Gris | 30 | `Medium` |
| Chenin Blanc | 30 | `Medium` |
| Semillón | 30 | `Medium` |
| Criolla Grande | 30 | `Medium` |
| Cereza | 30 | `Medium` |
| Pedro Giménez | 20 | `MediumLow` |

> **Nota**: Crianza (`oak`) y Persistencia (`persistence`) continúan sin cálculo automático desde cepas (`null` hasta que la bodega los cargue manualmente).
