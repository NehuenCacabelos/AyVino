import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import type { EnrichedFoodRecommendation } from '../../../data/pairingsData';
import { EditorialDishImage } from './EditorialDishImage';

interface FeaturedPairingCardProps {
  item: EnrichedFoodRecommendation;
  wineName: string;
  onSelectFood: (id: string, fromLabel?: string) => void;
  variant?: 'affinity' | 'contrast';
}

/**
 * FeaturedPairingCard Component
 * Sugerencia principal de maridaje gastronómico compuesta con MUI y tipografía legible.
 */
export function FeaturedPairingCard({
  item,
  wineName,
  onSelectFood,
  variant = 'affinity',
}: FeaturedPairingCardProps) {
  const accentHoverBorder =
    variant === 'affinity'
      ? 'rgba(180, 140, 54, 0.4)'
      : 'rgba(255, 255, 255, 0.22)';

  const handleClick = () => {
    onSelectFood(item.id, wineName);
  };

  return (
    <ButtonBase
      onClick={handleClick}
      sx={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        textAlign: 'left',
        borderRadius: 1.5,
        overflow: 'hidden',
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: 'none',
        transition: 'border-color 180ms ease, background-color 180ms ease',
        '&:hover': {
          borderColor: accentHoverBorder,
          bgcolor: '#18181c',
        },
      }}
    >
      <EditorialDishImage
        src={item.imageUrl}
        alt={item.title}
        badge={item.badge}
      />

      <Stack spacing={1.75} sx={{ p: { xs: 2.25, sm: 2.75 }, width: '100%' }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
        >
          <Typography
            variant="h4"
            sx={{
              fontSize: { xs: '1.35rem', sm: '1.5rem' },
              lineHeight: 1.25,
              color: '#f4f1f3',
              fontWeight: 600,
            }}
          >
            {item.title}
          </Typography>
          <ArrowForwardIcon
            sx={{ fontSize: 18, color: '#a8a0a4', mt: 0.4, flexShrink: 0 }}
          />
        </Stack>

        <Typography
          variant="body1"
          sx={{ fontSize: '0.95rem', color: '#cbc4c8', lineHeight: 1.65 }}
        >
          {item.description}
        </Typography>
      </Stack>
    </ButtonBase>
  );
}

export default FeaturedPairingCard;
