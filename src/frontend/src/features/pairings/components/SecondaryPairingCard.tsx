import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import type { EnrichedFoodRecommendation } from '../../../data/pairingsData';

interface SecondaryPairingCardProps {
  item: EnrichedFoodRecommendation;
  wineName: string;
  onSelectFood: (id: string, fromLabel?: string) => void;
  variant?: 'affinity' | 'contrast';
}

/**
 * SecondaryPairingCard Component
 * Fila editorial limpia sin caja individual (pensada para apilarse con Divider).
 */
export function SecondaryPairingCard({
  item,
  wineName,
  onSelectFood,
  variant = 'affinity',
}: SecondaryPairingCardProps) {
  const metricColor =
    variant === 'affinity'
      ? 'rgba(251, 191, 36, 0.85)'
      : '#b4acb0';

  const handleClick = () => {
    onSelectFood(item.id, wineName);
  };

  return (
    <ButtonBase
      onClick={handleClick}
      sx={{
        width: '100%',
        py: 2,
        px: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        textAlign: 'left',
        borderRadius: 0.75,
        transition: 'background-color 150ms ease',
        '&:hover': {
          bgcolor: 'rgba(255, 255, 255, 0.025)',
        },
      }}
    >
      <Stack spacing={0.75} sx={{ width: '100%' }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}
        >
          <Typography
            variant="subtitle1"
            sx={{ color: '#f1edf0', fontWeight: 600, fontSize: '1rem', lineHeight: 1.35 }}
          >
            {item.title}
          </Typography>
          {item.matchPercentage && (
            <Typography
              variant="body2"
              sx={{
                fontSize: '0.84rem',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
                color: metricColor,
                flexShrink: 0,
              }}
            >
              {item.matchPercentage}
            </Typography>
          )}
        </Stack>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{ justifyContent: 'space-between', alignItems: 'flex-end' }}
        >
          <Typography
            variant="body2"
            sx={{
              fontSize: '0.9rem',
              color: '#b0a8ac',
              lineHeight: 1.6,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.description}
          </Typography>
          <ArrowForwardIcon
            sx={{ fontSize: 16, color: '#9d9498', flexShrink: 0, mb: 0.25 }}
          />
        </Stack>
      </Stack>
    </ButtonBase>
  );
}

export default SecondaryPairingCard;
