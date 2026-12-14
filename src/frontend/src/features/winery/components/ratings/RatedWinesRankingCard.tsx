import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  LinearProgress,
  Rating,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import WineBarIcon from '@mui/icons-material/WineBar';
import { imageUrl } from '../../../../lib/image';
import { getRealWineTypeLabel } from '../../../wines/utils/wineTypeUtils';
import type { WineryRankedWineDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
} from '../../utils/ratingsChartTheme';
import { resolveRankingTab, type RankingTabValue } from '../../utils/ratingsHelpers';

export interface RatedWinesRankingCardProps {
  topRated: WineryRankedWineDto[];
  mostReviewed: WineryRankedWineDto[];
}

interface WineThumbnailProps {
  imageId: string | null;
  name: string;
}

function WineThumbnail({ imageId, name }: WineThumbnailProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const src = !hasImageError ? imageUrl(imageId, 'bottle') : null;

  return (
    <Box
      sx={{
        width: 44,
        height: 44,
        borderRadius: 2,
        bgcolor: RATINGS_CHART_COLORS.thumbBg,
        border: `1px solid ${RATINGS_CHART_COLORS.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        p: 0.5,
      }}
    >
      {src ? (
        <Box
          component="img"
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setHasImageError(true)}
          sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      ) : (
        <Box role="img" aria-label={name} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <WineBarIcon
            sx={{ fontSize: 20, color: RATINGS_CHART_COLORS.textSecondary }}
          />
        </Box>
      )}
    </Box>
  );
}

/**
 * Tarjeta con pestañas "Mejor puntuados" y "Más reseñados" (hasta 10 etiquetas).
 * La pestaña inicial se deriva de si existen vinos con >= 5 reseñas.
 */
export default function RatedWinesRankingCard({
  topRated,
  mostReviewed,
}: RatedWinesRankingCardProps) {
  const [selectedTab, setSelectedTab] = useState<RankingTabValue | null>(null);
  const activeTab = resolveRankingTab(selectedTab, topRated);

  const items = (activeTab === 'top' ? topRated : mostReviewed).slice(0, 10);
  const isTopTab = activeTab === 'top';
  const hasTopRated = topRated.length > 0;

  return (
    <Card sx={ratingsCardSx}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            mb: 1.5,
          }}
        >
          <Box>
            <Typography component="h2" sx={ratingsCardTitleSx}>
              Ranking de etiquetas
            </Typography>
            {!hasTopRated ? (
              <Typography
                variant="caption"
                sx={{ color: RATINGS_CHART_COLORS.textMuted, display: 'block', mt: 0.5 }}
              >
                Ningún vino llegó a 5 reseñas, así que no hay promedio todavía.
              </Typography>
            ) : isTopTab ? (
              <Typography
                variant="caption"
                sx={{ color: RATINGS_CHART_COLORS.textMuted, display: 'block', mt: 0.5 }}
              >
                Solo vinos con al menos 5 reseñas
              </Typography>
            ) : null}
          </Box>

          <Tabs
            value={activeTab}
            onChange={(_, next: RankingTabValue) => setSelectedTab(next)}
            aria-label="Ranking de vinos de la bodega"
            sx={{
              minHeight: 34,
              '& .MuiTabs-indicator': {
                bgcolor: RATINGS_CHART_COLORS.wineAvatar,
              },
              '& .MuiTab-root': {
                minHeight: 34,
                py: 0.5,
                px: 1.5,
                fontSize: '0.75rem',
                color: RATINGS_CHART_COLORS.textMuted,
                '&.Mui-selected': {
                  color: RATINGS_CHART_COLORS.rose,
                },
              },
            }}
          >
            <Tab label="Mejor puntuados" value="top" />
            <Tab label="Más reseñados" value="most" />
          </Tabs>
        </Stack>

        {items.length === 0 ? (
          <Typography
            variant="body2"
            sx={{ py: 3, textAlign: 'center', color: RATINGS_CHART_COLORS.textMuted }}
          >
            {isTopTab
              ? 'Todavía ningún vino alcanzó 5 reseñas. Mirá la pestaña Más reseñados.'
              : 'Todavía ningún vino recibió reseñas.'}
          </Typography>
        ) : (
          <Stack spacing={1.25}>
            {items.map((wine, index) => {
              const position = index + 1;
              const isLeader = position === 1;
              const typeLabel = getRealWineTypeLabel(wine.wineType);
              const metaLine = wine.year ? `${typeLabel} · ${wine.year}` : typeLabel;
              const hasAverage = wine.averageRating !== null;
              const progressValue = hasAverage
                ? Math.min(100, Math.max(0, ((wine.averageRating ?? 0) / 5) * 100))
                : 0;
              const reviewsLabel = `${wine.reviewCount} ${wine.reviewCount === 1 ? 'reseña' : 'reseñas'}`;

              return (
                <Box
                  key={wine.wineId}
                  component={Link}
                  to={`/bodega/vinos/${wine.wineId}`}
                  sx={{
                    display: 'block',
                    textDecoration: 'none',
                    color: 'inherit',
                    p: 1.5,
                    borderRadius: 2.5,
                    border: `1px solid ${RATINGS_CHART_COLORS.grid}`,
                    bgcolor: 'rgba(255, 255, 255, 0.015)',
                    transition: 'border-color 0.2s, background-color 0.2s',
                    '&:hover': {
                      borderColor: 'rgba(255, 255, 255, 0.2)',
                      bgcolor: 'rgba(255, 255, 255, 0.03)',
                    },
                    '&:focus-visible': {
                      outline: `2px solid ${RATINGS_CHART_COLORS.rose}`,
                      outlineOffset: 2,
                    },
                  }}
                >
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Typography
                      component="span"
                      sx={{
                        width: 24,
                        textAlign: 'center',
                        fontFamily: RATINGS_CHART_FONTS.serif,
                        fontSize: '1.35rem',
                        fontWeight: 600,
                        lineHeight: 1,
                        color: isLeader
                          ? RATINGS_CHART_COLORS.champagne
                          : RATINGS_CHART_COLORS.textMuted,
                        flexShrink: 0,
                      }}
                    >
                      {position}
                    </Typography>

                    <WineThumbnail imageId={wine.imageId} name={wine.name} />

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        noWrap
                        sx={{
                          fontFamily: RATINGS_CHART_FONTS.serif,
                          fontSize: '1.05rem',
                          fontWeight: 600,
                          color: RATINGS_CHART_COLORS.textPrimary,
                        }}
                      >
                        {wine.name}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: RATINGS_CHART_FONTS.mono,
                          fontSize: '0.6875rem',
                          color: RATINGS_CHART_COLORS.textMuted,
                          display: 'block',
                        }}
                      >
                        {metaLine}
                      </Typography>
                    </Box>

                    <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }} spacing={0.25}>
                      {isTopTab ? (
                        <>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                            <Rating
                              value={wine.averageRating ?? 0}
                              precision={0.1}
                              readOnly
                              size="small"
                              sx={{
                                '& .MuiRating-iconFilled': { color: RATINGS_CHART_COLORS.champagne },
                                '& .MuiRating-iconEmpty': { color: RATINGS_CHART_COLORS.starEmpty },
                              }}
                            />
                            <Typography
                              component="span"
                              sx={{
                                fontFamily: RATINGS_CHART_FONTS.serif,
                                fontSize: '1.15rem',
                                fontWeight: 600,
                                color: RATINGS_CHART_COLORS.textPrimary,
                              }}
                            >
                              {hasAverage ? wine.averageRating!.toFixed(1) : 'promedio —'}
                            </Typography>
                          </Stack>
                          <Typography
                            variant="caption"
                            sx={{ color: RATINGS_CHART_COLORS.champagne }}
                          >
                            {reviewsLabel}
                          </Typography>
                        </>
                      ) : (
                        <>
                          <Typography
                            component="span"
                            sx={{
                              fontFamily: RATINGS_CHART_FONTS.serif,
                              fontSize: '1.05rem',
                              fontWeight: 600,
                              color: RATINGS_CHART_COLORS.champagne,
                            }}
                          >
                            {reviewsLabel}
                          </Typography>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                            <Rating
                              value={wine.averageRating ?? 0}
                              precision={0.1}
                              readOnly
                              size="small"
                              sx={{
                                '& .MuiRating-iconFilled': { color: RATINGS_CHART_COLORS.champagne },
                                '& .MuiRating-iconEmpty': { color: RATINGS_CHART_COLORS.starEmpty },
                              }}
                            />
                            <Typography
                              component="span"
                              sx={{
                                fontFamily: RATINGS_CHART_FONTS.mono,
                                fontSize: '0.75rem',
                                color: hasAverage
                                  ? RATINGS_CHART_COLORS.textPrimary
                                  : RATINGS_CHART_COLORS.textMuted,
                              }}
                            >
                              {hasAverage ? wine.averageRating!.toFixed(1) : 'promedio —'}
                            </Typography>
                          </Stack>
                        </>
                      )}
                    </Stack>
                  </Stack>

                  <LinearProgress
                    variant="determinate"
                    value={progressValue}
                    aria-label={`Valoración de ${wine.name}`}
                    sx={{
                      mt: 1.25,
                      height: 3,
                      borderRadius: 2,
                      bgcolor: RATINGS_CHART_COLORS.track,
                      '& .MuiLinearProgress-bar': {
                        bgcolor: RATINGS_CHART_COLORS.gold,
                        borderRadius: 2,
                      },
                    }}
                  />
                </Box>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
