import { Box, Card, CardContent, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import type { AxisValueFormatterContext } from '@mui/x-charts/models';
import type { WineryCellarWineDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
  ratingsChartAxisSx,
  ratingsChartTooltipSlotProps,
} from '../../utils/ratingsChartTheme';
import { getAxisMax, getLeaderIndexes } from '../../utils/ratingsHelpers';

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
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down('sm'));
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const items = mostInCellars.slice(0, 10);
  const labelMaxLength = isCompact ? 15 : 22;
  const yAxisWidth = isCompact ? 122 : 175;

  const wineById = new Map<string, WineryCellarWineDto>();
  items.forEach((item) => {
    wineById.set(String(item.wineId), item);
  });

  const categoryIds = items.map((item) => String(item.wineId));
  const counts = items.map((item) => item.usersCount);
  const axisMax = getAxisMax(counts, isCompact ? 0.85 : 0.35);
  const leaderIndexes = new Set(getLeaderIndexes(counts));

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
          <Typography component="h2" sx={ratingsCardTitleSx}>
            Más elegidos en cavas
          </Typography>
          <Typography variant="body2" sx={{ color: RATINGS_CHART_COLORS.textMuted }}>
            Usuarios que tienen el vino en su cava. Solo se muestran totales.
          </Typography>
        </Stack>

        {items.length === 0 ? (
          <Typography
            variant="body2"
            sx={{ py: 3, textAlign: 'center', color: RATINGS_CHART_COLORS.textMuted }}
          >
            Todavía no hay vinos tuyos en cavas de usuarios.
          </Typography>
        ) : (
          <>
            <Box sx={{ width: '100%' }}>
              <BarChart
                layout="horizontal"
                height={chartHeight}
                hideLegend
                borderRadius={4}
                grid={{ vertical: true }}
                skipAnimation={prefersReducedMotion}
                margin={{ top: 8, right: isCompact ? 12 : 24, bottom: 8, left: 4 }}
                yAxis={[
                  {
                    scaleType: 'band',
                    data: categoryIds,
                    width: yAxisWidth,
                    disableLine: true,
                    disableTicks: true,
                    categoryGapRatio: 0.48,
                    colorMap: {
                      type: 'ordinal',
                      values: categoryIds,
                      colors: categoryIds.map((_, idx) =>
                        leaderIndexes.has(idx)
                          ? RATINGS_CHART_COLORS.wineLight
                          : RATINGS_CHART_COLORS.wine,
                      ),
                    },
                    valueFormatter: (value: string, context: AxisValueFormatterContext<'band'>) => {
                      const entry = wineById.get(String(value));
                      if (!entry) return String(value);
                      return context.location === 'tick'
                        ? truncateLabel(entry.name, labelMaxLength)
                        : entry.name;
                    },
                  },
                ]}
                xAxis={[{ min: 0, max: axisMax, position: 'none' }]}
                series={[
                  {
                    data: counts,
                    barLabel: (item) => {
                      const n = item.value ?? 0;
                      return `${n} ${n === 1 ? 'usuario' : 'usuarios'}`;
                    },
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
                    fill: RATINGS_CHART_COLORS.textSecondary,
                    fontFamily: RATINGS_CHART_FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                  },
                }}
              />
            </Box>

            <Box component="span" className="sr-only">
              {summaryText}
            </Box>
          </>
        )}
      </CardContent>
    </Card>
  );
}
