import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import type { CellarVitals, OldestVintageWineRef } from '../types';

interface VaultVitalsProps {
  vitals: CellarVitals;
  onOldestVintageClick?: () => void;
}

function formatOldestVintageLegend(wines: OldestVintageWineRef[]): string {
  if (wines.length === 0) return 'Sin botellas en estiba';
  if (wines.length === 1) return wines[0].name;
  if (wines.length === 2) return `${wines[0].name} y ${wines[1].name}`;
  return `${wines[0].name} y ${wines.length - 1} más`;
}

/**
 * VaultVitals Component
 * Matriz de 3 cards métricas enológicas construidas con MUI:
 * - Total en Cava (incluyendo Rosados explícitamente)
 * - Varietal Dominante (barra apilada MUI con colores dinámicos por cepa/tipo)
 * - Añada Más Antigua (interactiva: scroll + resaltado en grilla)
 */
export default function VaultVitals({ vitals, onOldestVintageClick }: VaultVitalsProps) {
  const hasBottles = vitals.totalBottles > 0;
  const hasSegments = hasBottles && vitals.varietalSegments && vitals.varietalSegments.length > 0;
  const canJumpToOldest = Boolean(vitals.oldestVintage && vitals.oldestVintageWines.length > 0 && onOldestVintageClick);

  const cardSx = {
    height: '100%',
    bgcolor: '#121216',
    borderRadius: 3,
    border: '1px solid rgba(255, 255, 255, 0.08)',
    transition: 'border-color 0.2s ease, transform 0.2s ease',
    '&:hover': {
      borderColor: 'rgba(255, 255, 255, 0.16)',
    },
  };

  return (
    <Box component="section" sx={{ pt: 1 }}>
      <Grid container spacing={2}>
        {/* Stat 1: Total en Cava */}
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card sx={cardSx}>
            <CardContent sx={{ p: { xs: 2.25, sm: 2.75 }, '&:last-child': { pb: { xs: 2.25, sm: 2.75 } } }}>
              <Stack spacing={1.25}>
                <Typography
                  variant="overline"
                  sx={{ color: 'text.secondary', letterSpacing: '0.14em' }}
                >
                  Total en Cava
                </Typography>

                <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
                  <Typography
                    variant="h2"
                    sx={{
                      fontSize: { xs: '2rem', sm: '2.35rem' },
                      color: 'text.primary',
                      lineHeight: 1,
                    }}
                  >
                    {vitals.totalBottles}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {vitals.totalBottles === 1 ? 'botella' : 'botellas'}
                  </Typography>
                </Stack>

                <Stack
                  direction="row"
                  sx={{
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 0.75,
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '0.6875rem',
                    pt: 0.25,
                  }}
                >
                  <Box component="span" sx={{ color: '#d48a94', fontWeight: 600 }}>
                    {vitals.redsCount} Tintos
                  </Box>
                  <Box component="span" sx={{ color: 'text.secondary' }}>·</Box>
                  <Box component="span" sx={{ color: '#C5B358', fontWeight: 600 }}>
                    {vitals.whitesCount} Blancos
                  </Box>
                  <Box component="span" sx={{ color: 'text.secondary' }}>·</Box>
                  <Box component="span" sx={{ color: '#C47D84', fontWeight: 600 }}>
                    {vitals.roseCount} Rosados
                  </Box>
                  <Box component="span" sx={{ color: 'text.secondary' }}>·</Box>
                  <Box component="span" sx={{ color: '#C9A96E', fontWeight: 600 }}>
                    {vitals.sparklingCount} Esp.
                  </Box>
                  {vitals.othersCount !== undefined && vitals.othersCount > 0 && (
                    <>
                      <Box component="span" sx={{ color: 'text.secondary' }}>·</Box>
                      <Box component="span" sx={{ color: '#a3a3a3', fontWeight: 500 }}>
                        {vitals.othersCount} Otros
                      </Box>
                    </>
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Stat 2: Varietal Dominante */}
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card sx={cardSx}>
            <CardContent sx={{ p: { xs: 2.25, sm: 2.75 }, '&:last-child': { pb: { xs: 2.25, sm: 2.75 } } }}>
              <Stack spacing={1.25}>
                <Typography
                  variant="overline"
                  sx={{ color: 'text.secondary', letterSpacing: '0.14em' }}
                >
                  Varietal Dominante
                </Typography>

                <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Typography
                    variant="h3"
                    noWrap
                    title={vitals.dominantVarietal}
                    sx={{
                      fontSize: { xs: '1.5rem', sm: '1.85rem' },
                      color: 'text.primary',
                      lineHeight: 1.15,
                      minWidth: 0,
                    }}
                  >
                    {vitals.dominantVarietal}
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: { xs: '0.8rem', sm: '0.875rem' },
                      fontWeight: 700,
                      color: '#ffb2b8',
                      flexShrink: 0,
                    }}
                  >
                    {hasBottles && vitals.dominantVarietal !== '—'
                      ? `${vitals.dominantVarietalPercentage}%`
                      : '—'}
                  </Typography>
                </Stack>

                {/* Barra apilada MUI con segmentos por cepa/tipo */}
                <Box
                  role="progressbar"
                  aria-label="Distribución por varietal"
                  aria-valuenow={vitals.dominantVarietalPercentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  sx={{
                    width: '100%',
                    height: 8,
                    bgcolor: '#201f25',
                    borderRadius: 999,
                    overflow: 'hidden',
                    display: 'flex',
                    gap: '1px',
                  }}
                >
                  {hasSegments ? (
                    vitals.varietalSegments.map((seg) => (
                      <Tooltip
                        key={`bar-${seg.name}`}
                        title={`${seg.name}: ${seg.percentage}% (${seg.bottleCount} ${seg.bottleCount === 1 ? 'botella' : 'botellas'})`}
                        arrow
                      >
                        <Box
                          sx={{
                            width: `${seg.percentage}%`,
                            minWidth: seg.percentage > 0 ? 4 : 0,
                            height: '100%',
                            bgcolor: seg.color,
                            opacity: seg.opacity ?? 1,
                            transition: 'width 0.4s ease',
                          }}
                        />
                      </Tooltip>
                    ))
                  ) : (
                    <Box sx={{ width: '100%', height: '100%', bgcolor: 'rgba(255,255,255,0.06)' }} />
                  )}
                </Box>

                {/* Desglose completo de cepas */}
                {hasSegments && (
                  <Stack
                    direction="row"
                    sx={{ flexWrap: 'wrap', gap: 1.25, pt: 0.25 }}
                  >
                    {vitals.varietalSegments.map((seg) => (
                      <Stack
                        key={`legend-${seg.name}`}
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: 'center' }}
                      >
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: seg.color,
                            opacity: seg.opacity ?? 1,
                            flexShrink: 0,
                          }}
                        />
                        <Typography
                          sx={{
                            fontFamily: '"JetBrains Mono", monospace',
                            fontSize: '0.65rem',
                            color: 'text.secondary',
                          }}
                        >
                          {seg.name} {seg.percentage}%
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                )}

                {hasBottles && vitals.undeclaredGrapeBottles > 0 && (
                  <Typography
                    sx={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '0.65rem',
                      color: 'text.secondary',
                      opacity: 0.8,
                    }}
                  >
                    {vitals.undeclaredGrapeBottles}{' '}
                    {vitals.undeclaredGrapeBottles === 1
                      ? 'botella sin uva declarada'
                      : 'botellas sin uva declarada'}
                  </Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Stat 3: Añada Más Antigua (Interactiva) */}
        <Grid size={{ xs: 12, sm: 12, md: 4 }}>
          <Card
            sx={{
              ...cardSx,
              borderColor: canJumpToOldest ? 'rgba(251, 191, 36, 0.22)' : 'rgba(255, 255, 255, 0.08)',
              '&:hover': canJumpToOldest
                ? {
                    borderColor: 'rgba(251, 191, 36, 0.55)',
                    transform: 'translateY(-2px)',
                  }
                : cardSx['&:hover'],
            }}
          >
            {canJumpToOldest ? (
              <CardActionArea
                onClick={onOldestVintageClick}
                aria-label={`Ir a la añada más antigua (${vitals.oldestVintage}) en tu cava`}
                sx={{ height: '100%', display: 'flex', alignItems: 'stretch' }}
              >
                <CardContent
                  sx={{
                    width: '100%',
                    p: { xs: 2.25, sm: 2.75 },
                    '&:last-child': { pb: { xs: 2.25, sm: 2.75 } },
                  }}
                >
                  <OldestVintageContent vitals={vitals} interactive />
                </CardContent>
              </CardActionArea>
            ) : (
              <CardContent sx={{ p: { xs: 2.25, sm: 2.75 }, '&:last-child': { pb: { xs: 2.25, sm: 2.75 } } }}>
                <OldestVintageContent vitals={vitals} interactive={false} />
              </CardContent>
            )}
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

function OldestVintageContent({
  vitals,
  interactive,
}: {
  vitals: CellarVitals;
  interactive: boolean;
}) {
  const legendText = formatOldestVintageLegend(vitals.oldestVintageWines);

  return (
    <Stack spacing={1.1} sx={{ justifyContent: 'space-between', height: '100%' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography
          variant="overline"
          sx={{ color: 'text.secondary', letterSpacing: '0.14em' }}
        >
          Añada Más Antigua
        </Typography>
        {interactive && (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'secondary.main' }}>
            <Typography
              sx={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '0.625rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              Ubicar
            </Typography>
            <ArrowForwardIcon sx={{ fontSize: 13 }} />
          </Stack>
        )}
      </Stack>

      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'baseline' }}>
        <Typography
          variant="h2"
          sx={{
            fontSize: { xs: '2rem', sm: '2.35rem' },
            color: 'text.primary',
            lineHeight: 1,
          }}
        >
          {vitals.oldestVintage ? vitals.oldestVintage : '—'}
        </Typography>
        {vitals.oldestVintage && (
          <Typography
            sx={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.65rem',
              color: '#ffb2b8',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            {vitals.oldestVintageAgingYears} {vitals.oldestVintageAgingYears === 1 ? 'AÑO' : 'AÑOS'}
          </Typography>
        )}
      </Stack>

      <Typography
        variant="body2"
        noWrap
        title={legendText}
        sx={{
          fontSize: '0.8rem',
          color: vitals.oldestVintage ? 'secondary.light' : 'text.secondary',
          fontWeight: vitals.oldestVintage ? 500 : 400,
        }}
      >
        {legendText}
      </Typography>
    </Stack>
  );
}
