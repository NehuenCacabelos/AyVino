import { Box, Card, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import type { AxisValueFormatterContext } from '@mui/x-charts/models';
import type { WineryCellarWineDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsChartAxisSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';

export interface CellarsRankingCardProps {
  mostInCellars: WineryCellarWineDto[];
}

function truncateLabel(text: string, maxLength = 22): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1)}…`;
}

/**
 * Tarjeta de barras horizontales con los vinos más presentes en cavas de usuarios.
 * Por privacidad, solo expone totales agregados de usuarios distintos y botellas.
 */
export default function CellarsRankingCard({ mostInCellars }: CellarsRankingCardProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const items = mostInCellars.slice(0, 10);

  const wineById = new Map<string, WineryCellarWineDto>();
  items.forEach((item) => {
    wineById.set(String(item.wineId), item);
  });

  const chartHeight = Math.max(140, items.length * 36 + 48);
  const summaryText = items
    .map((item) => `${item.name}: ${item.usersCount} usuarios · ${item.bottlesCount} botellas`)
    .join('; ');
  const chartDescription = items.length
    ? `Vinos más elegidos en cavas de usuarios: ${summaryText}.`
    : 'Todavía no hay vinos tuyos en cavas de usuarios.';

  return (
    <Card sx={ratingsCardSx}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack spacing={0.5} sx={{ mb: 2 }}>
          <Typography
            component="h2"
            sx={{
              fontFamily: RATINGS_CHART_FONTS.mono,
              fontSize: '0.625rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: RATINGS_CHART_COLORS.textMuted,
              fontWeight: 500,
            }}
          >
            Más elegidos en cavas
          </Typography>
          <Typography variant="body2" sx={{ color: RATINGS_CHART_COLORS.textMuted }}>
            Usuarios que tienen el vino en su cava. Solo se muestran totales.
          </Typography>
        </Stack>

        {items.length === 0 ? (
          <Box
            sx={{
              py: 5,
              px: 2,
              borderRadius: 2,
              border: `1px dashed ${RATINGS_CHART_COLORS.border}`,
              textAlign: 'center',
            }}
          >
            <Typography variant="body2" sx={{ color: RATINGS_CHART_COLORS.textMuted }}>
              Todavía no hay vinos tuyos en cavas de usuarios.
            </Typography>
          </Box>
        ) : (
          <>
            <Box sx={{ width: '100%' }}>
              <BarChart
                layout="horizontal"
                height={chartHeight}
                hideLegend
                borderRadius={6}
                grid={{ vertical: true }}
                skipAnimation={prefersReducedMotion}
                margin={{ top: 8, right: 40, bottom: 8, left: 8 }}
                yAxis={[
                  {
                    scaleType: 'band',
                    data: items.map((item) => String(item.wineId)),
                    width: 175,
                    disableLine: true,
                    disableTicks: true,
                    valueFormatter: (value: string, context: AxisValueFormatterContext<'band'>) => {
                      const entry = wineById.get(String(value));
                      if (!entry) return String(value);
                      return context.location === 'tick' ? truncateLabel(entry.name, 22) : entry.name;
                    },
                  },
                ]}
                xAxis={[{ position: 'none' }]}
                series={[
                  {
                    data: items.map((item) => item.usersCount),
                    color: RATINGS_CHART_COLORS.wine,
                    barLabel: (item) => String(item.value ?? 0),
                    barLabelPlacement: 'outside',
                    valueFormatter: (value, context) => {
                      const entry = items[context.dataIndex];
                      if (!entry) return String(value ?? 0);
                      const usersLabel = entry.usersCount === 1 ? 'usuario' : 'usuarios';
                      const bottlesLabel = entry.bottlesCount === 1 ? 'botella' : 'botellas';
                      return `${entry.usersCount} ${usersLabel} · ${entry.bottlesCount} ${bottlesLabel}`;
                    },
                  },
                ]}
                slotProps={ratingsChartTooltipSlotProps}
                aria-label={chartDescription}
                title="Más elegidos en cavas"
                desc={chartDescription}
                sx={{
                  ...ratingsChartAxisSx,
                  '& .MuiBarLabel-root': {
                    fill: RATINGS_CHART_COLORS.rose,
                    fontFamily: RATINGS_CHART_FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                  },
                }}
              />
            </Box>

            <Typography
              variant="caption"
              sx={{
                fontFamily: RATINGS_CHART_FONTS.mono,
                fontSize: '0.6875rem',
                color: RATINGS_CHART_COLORS.textMuted,
                display: 'block',
                mt: 1,
              }}
            >
              {summaryText}
            </Typography>
          </>
        )}
      </CardContent>
    </Card>
  );
}
