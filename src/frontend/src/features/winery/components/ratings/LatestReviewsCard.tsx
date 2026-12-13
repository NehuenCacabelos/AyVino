import { Link } from 'react-router-dom';
import { Avatar, Box, Card, CardContent, Divider, Rating, Stack, Typography } from '@mui/material';
import type { WineryLatestReviewDto } from '../../types/ratings';
import {
  RATINGS_CHART_COLORS,
  RATINGS_CHART_FONTS,
  ratingsCardSx,
} from '../../utils/ratingsChartTheme';

export interface LatestReviewsCardProps {
  latestReviews: WineryLatestReviewDto[];
}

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
 * Tarjeta que lista hasta las 10 reseñas más recientes recibidas por los vinos de la bodega.
 */
export default function LatestReviewsCard({ latestReviews }: LatestReviewsCardProps) {
  const items = latestReviews.slice(0, 10);

  return (
    <Card sx={ratingsCardSx}>
      <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Typography
          component="h2"
          sx={{
            fontFamily: RATINGS_CHART_FONTS.mono,
            fontSize: '0.625rem',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: RATINGS_CHART_COLORS.textMuted,
            fontWeight: 500,
            mb: 2,
          }}
        >
          Últimas reseñas
        </Typography>

        {items.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              minHeight: 220,
              borderRadius: 2,
              border: `1px dashed ${RATINGS_CHART_COLORS.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              px: 2,
              textAlign: 'center',
            }}
          >
            <Typography variant="body2" sx={{ color: RATINGS_CHART_COLORS.textMuted }}>
              Todavía no recibiste reseñas.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={2} divider={<Divider sx={{ borderColor: RATINGS_CHART_COLORS.grid }} />}>
            {items.map((review) => {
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
                        bgcolor: RATINGS_CHART_COLORS.wineDeep,
                        color: '#f5f5f5',
                      }}
                    >
                      {getUserInitial(review.userName)}
                    </Avatar>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}
                      >
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ fontWeight: 600, color: 'text.primary' }}
                        >
                          {review.userName}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            fontFamily: RATINGS_CHART_FONTS.mono,
                            fontSize: '0.65rem',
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
                          color: RATINGS_CHART_COLORS.goldSoft,
                          textDecoration: 'none',
                          '&:hover': { textDecoration: 'underline' },
                        }}
                      >
                        {wineLabel}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                    <Rating
                      value={review.rating}
                      precision={0.5}
                      readOnly
                      size="small"
                      aria-label={`Puntaje ${review.rating.toFixed(1)} de 5`}
                      sx={{
                        '& .MuiRating-iconFilled': { color: RATINGS_CHART_COLORS.gold },
                        '& .MuiRating-iconEmpty': { color: 'rgba(255, 255, 255, 0.15)' },
                      }}
                    />
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: RATINGS_CHART_FONTS.mono,
                        fontSize: '0.7rem',
                        color: RATINGS_CHART_COLORS.gold,
                      }}
                    >
                      {review.rating.toFixed(1)}
                    </Typography>
                  </Stack>

                  {commentText && (
                    <Typography
                      variant="body2"
                      sx={{
                        color: 'text.secondary',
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
        )}
      </CardContent>
    </Card>
  );
}
