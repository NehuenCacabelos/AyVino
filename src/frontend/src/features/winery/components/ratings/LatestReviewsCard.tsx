import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Rating,
  Stack,
  Typography,
} from '@mui/material';
import type { WineryLatestReviewDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
  ratingsCardTitleSx,
} from '../../utils/ratingsChartTheme';

export interface LatestReviewsCardProps {
  latestReviews: WineryLatestReviewDto[];
  totalReviews?: number;
}

const INITIAL_VISIBLE_REVIEWS = 3;

const relativeTimeFormatter = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

function formatRelativeDateEs(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  const diffSeconds = Math.round((parsed.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 60) {
    return relativeTimeFormatter.format(diffSeconds, 'second');
  }
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) {
    return relativeTimeFormatter.format(diffMinutes, 'minute');
  }
  const diffHours = Math.round(diffSeconds / 3600);
  if (Math.abs(diffHours) < 24) {
    return relativeTimeFormatter.format(diffHours, 'hour');
  }
  const diffDays = Math.round(diffSeconds / 86400);
  if (Math.abs(diffDays) < 30) {
    return relativeTimeFormatter.format(diffDays, 'day');
  }
  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return relativeTimeFormatter.format(diffMonths, 'month');
  }
  const diffYears = Math.round(diffDays / 365);
  return relativeTimeFormatter.format(diffYears, 'year');
}

function getUserInitial(username: string): string {
  const trimmed = username.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

/**
 * Tarjeta que muestra un tope inicial de reseñas y permite expandir a un contenedor
 * con desplazamiento interno ("Ver más") para no estirar la columna.
 */
export default function LatestReviewsCard({
  latestReviews,
  totalReviews,
}: LatestReviewsCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const allItems = latestReviews.slice(0, 10);
  const hasToggle = allItems.length > INITIAL_VISIBLE_REVIEWS;
  const visibleItems = isExpanded ? allItems : allItems.slice(0, INITIAL_VISIBLE_REVIEWS);
  const effectiveTotal = Math.max(totalReviews ?? allItems.length, allItems.length);

  return (
    <Card sx={ratingsCardSx}>
      <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column' }}>
        <Typography component="h2" sx={{ ...ratingsCardTitleSx, mb: 2 }}>
          Últimas reseñas
        </Typography>

        {allItems.length === 0 ? (
          <Typography
            variant="body2"
            sx={{ py: 3, textAlign: 'center', color: RATINGS_CHART_COLORS.textMuted }}
          >
            Todavía no recibiste reseñas.
          </Typography>
        ) : (
          <>
            <Box
              data-testid="latest-reviews-scroll-area"
              sx={
                isExpanded
                  ? {
                      maxHeight: 380,
                      overflowY: 'auto',
                      pr: 0.75,
                      scrollbarWidth: 'thin',
                      scrollbarColor: `${RATINGS_CHART_COLORS.baseline} transparent`,
                      '&::-webkit-scrollbar': { width: 6 },
                      '&::-webkit-scrollbar-track': { background: 'transparent' },
                      '&::-webkit-scrollbar-thumb': {
                        backgroundColor: RATINGS_CHART_COLORS.baseline,
                        borderRadius: 3,
                      },
                    }
                  : undefined
              }
            >
              <Stack spacing={2} divider={<Divider sx={{ borderColor: RATINGS_CHART_COLORS.grid }} />}>
                {visibleItems.map((review) => {
                  const wineLabel = review.vintageYear
                    ? `${review.wineName} · ${review.vintageYear}`
                    : review.wineName;
                  const commentText = review.comment?.trim();

                  return (
                    <Stack key={review.reviewId} spacing={1}>
                      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                        <Avatar
                          sx={{
                            width: 32,
                            height: 32,
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            bgcolor: RATINGS_CHART_COLORS.wineAvatar,
                            color: RATINGS_CHART_COLORS.rose,
                          }}
                        >
                          {getUserInitial(review.userName)}
                        </Avatar>

                        <Stack sx={{ flex: 1, minWidth: 0 }} spacing={0.25}>
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}
                          >
                            <Typography
                              noWrap
                              sx={{
                                fontSize: '0.8125rem',
                                fontWeight: 500,
                                color: RATINGS_CHART_COLORS.textPrimary,
                              }}
                            >
                              {review.userName}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                fontFamily: RATINGS_CHART_FONTS.mono,
                                fontSize: '0.6875rem',
                                color: RATINGS_CHART_COLORS.textMuted,
                                flexShrink: 0,
                              }}
                            >
                              {formatRelativeDateEs(review.createdAt)}
                            </Typography>
                          </Stack>

                          <Typography
                            component={Link}
                            to={`/bodega/vinos/${review.wineId}`}
                            noWrap
                            sx={{
                              display: 'block',
                              fontSize: '0.75rem',
                              color: RATINGS_CHART_COLORS.textSecondary,
                              textDecoration: 'none',
                              '&:hover': {
                                textDecoration: 'underline',
                                color: RATINGS_CHART_COLORS.textPrimary,
                              },
                            }}
                          >
                            {wineLabel}
                          </Typography>
                        </Stack>
                      </Stack>

                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Rating
                          value={review.rating}
                          precision={0.5}
                          readOnly
                          size="small"
                          aria-label={`Puntaje ${review.rating.toFixed(1)} de 5`}
                          sx={{
                            '& .MuiRating-iconFilled': { color: RATINGS_CHART_COLORS.champagne },
                            '& .MuiRating-iconEmpty': { color: RATINGS_CHART_COLORS.starEmpty },
                          }}
                        />
                        <Typography
                          variant="caption"
                          sx={{
                            fontFamily: RATINGS_CHART_FONTS.mono,
                            fontSize: '0.6875rem',
                            color: RATINGS_CHART_COLORS.textSecondary,
                          }}
                        >
                          {review.rating.toFixed(1)}
                        </Typography>
                      </Stack>

                      {commentText && (
                        <Typography
                          sx={{
                            color: RATINGS_CHART_COLORS.textBody,
                            fontSize: '0.8125rem',
                            lineHeight: 1.45,
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {commentText}
                        </Typography>
                      )}
                    </Stack>
                  );
                })}
              </Stack>
            </Box>

            {hasToggle && (
              <>
                <Divider sx={{ borderColor: RATINGS_CHART_COLORS.grid, mt: 2 }} />
                <Stack spacing={0.5} sx={{ pt: 1.5, alignItems: 'center' }}>
                  <Button
                    type="button"
                    variant="text"
                    size="small"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    aria-expanded={isExpanded}
                    sx={{
                      color: RATINGS_CHART_COLORS.rose,
                      fontWeight: 500,
                      textTransform: 'none',
                      fontSize: '0.8125rem',
                      '&:hover': {
                        bgcolor: 'rgba(253, 164, 175, 0.08)',
                      },
                    }}
                  >
                    {isExpanded ? 'Ver menos' : `Ver más · ${effectiveTotal} reseñas`}
                  </Button>
                  {isExpanded && effectiveTotal > allItems.length && (
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: RATINGS_CHART_FONTS.mono,
                        fontSize: '0.6875rem',
                        color: RATINGS_CHART_COLORS.textMuted,
                      }}
                    >
                      Mostrando las {allItems.length} reseñas más recientes
                    </Typography>
                  )}
                </Stack>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
