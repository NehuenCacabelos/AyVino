import { useMemo, type SyntheticEvent } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import {
  FOOD_FAMILIES,
  FOOD_FAMILIES_MAP,
  getDishesByFamily,
  type FoodFamilyId,
} from '../../../data/pairingsData';

interface PairingFoodSelectorProps {
  selectedFamilyId: FoodFamilyId;
  selectedDishId: string | null;
  onSelectCategory: (familyId: FoodFamilyId) => void;
  onSelectDish: (dishId: string) => void;
}

const FAMILY_ICON: Record<string, string> = {
  fuegos: '🔥',
  'ollas-y-guisos': '🥘',
  pastas: '🍝',
  'rio-y-mar': '🐟',
  'clasicos-urbanos': '🫓',
  'quesos-charcuteria': '🧀',
};

/**
 * PairingFoodSelector Component
 * Selector de categorías gastronómicas con MUI Tabs y grilla de platos con imagen 4:3
 * homologada al formato de PairingWineSelector.
 */
export default function PairingFoodSelector({
  selectedFamilyId,
  selectedDishId,
  onSelectCategory,
  onSelectDish,
}: PairingFoodSelectorProps) {
  const categoryDishes = useMemo(
    () => getDishesByFamily(selectedFamilyId),
    [selectedFamilyId]
  );

  const familyTitle = FOOD_FAMILIES_MAP[selectedFamilyId]?.title ?? '';

  const handleCategoryChange = (_event: SyntheticEvent, value: FoodFamilyId) => {
    onSelectCategory(value);
  };

  return (
    <Stack spacing={2.5} sx={{ width: '100%' }}>
      <Tabs
        value={selectedFamilyId}
        onChange={handleCategoryChange}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Categorías gastronómicas"
        sx={{
          minHeight: 42,
          borderBottom: '1px solid',
          borderColor: 'divider',
          '& .MuiTabs-indicator': {
            backgroundColor: 'rgba(180, 140, 54, 0.75)',
            height: 2,
          },
        }}
      >
        {FOOD_FAMILIES.map((fam) => {
          const icon = FAMILY_ICON[fam.id] ?? '🍽️';
          return (
            <Tab
              key={fam.id}
              value={fam.id as FoodFamilyId}
              label={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography component="span" aria-hidden="true" sx={{ fontSize: '0.9rem' }}>
                    {icon}
                  </Typography>
                  <Typography
                    component="span"
                    sx={{
                      fontSize: '0.84rem',
                      fontWeight: 500,
                    }}
                  >
                    {fam.title}
                  </Typography>
                </Stack>
              }
              sx={{
                minHeight: 44,
                py: 1,
                px: 2,
                color: '#a8a0a4',
                '&.Mui-selected': {
                  color: 'text.primary',
                },
              }}
            />
          );
        })}
      </Tabs>

      {/* Opción general de categoría */}
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <Typography
          variant="caption"
          sx={{
            color: '#9d9498',
            fontSize: '0.78rem',
            fontWeight: 500,
            mr: 0.5,
          }}
        >
          Afinar plato:
        </Typography>

        <Chip
          clickable
          size="small"
          label="Toda la categoría"
          onClick={() => onSelectCategory(selectedFamilyId)}
          variant="outlined"
          sx={{
            borderRadius: 1,
            fontSize: '0.8125rem',
            height: 30,
            borderColor:
              selectedDishId === null
                ? 'rgba(180, 140, 54, 0.5)'
                : 'divider',
            bgcolor:
              selectedDishId === null
                ? 'rgba(180, 140, 54, 0.12)'
                : 'transparent',
            color:
              selectedDishId === null ? '#ece0c4' : '#b4acb0',
            '&:hover': {
              bgcolor: 'rgba(255, 255, 255, 0.04)',
            },
          }}
        />
      </Stack>

      {/* Galería de platos con formato idéntico al selector de cepas */}
      <Box
        role="listbox"
        aria-label="Selector de plato"
        sx={{
          display: { xs: 'flex', lg: 'grid' },
          gridTemplateColumns: { lg: 'repeat(7, minmax(0, 1fr))' },
          gap: 1.5,
          overflowX: { xs: 'auto', lg: 'visible' },
          pb: { xs: 1, lg: 0 },
        }}
      >
        {categoryDishes.map((dish) => {
          const isSelected = dish.id === selectedDishId;

          return (
            <ButtonBase
              key={dish.id}
              role="option"
              aria-selected={isSelected}
              onClick={() => onSelectDish(dish.id)}
              sx={{
                minWidth: { xs: 146, sm: 158, lg: 0 },
                p: 1.25,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'space-between',
                textAlign: 'left',
                borderRadius: 1,
                border: '1px solid',
                borderColor: isSelected
                  ? 'rgba(180, 140, 54, 0.55)'
                  : 'divider',
                bgcolor: isSelected ? 'background.paper' : 'transparent',
                transition: 'border-color 180ms ease, background-color 180ms ease',
                '&:hover': {
                  borderColor: isSelected
                    ? 'rgba(180, 140, 54, 0.75)'
                    : 'rgba(255, 255, 255, 0.2)',
                  bgcolor: 'rgba(255, 255, 255, 0.02)',
                },
              }}
            >
              <Box
                sx={{
                  width: '100%',
                  aspectRatio: '4 / 3',
                  overflow: 'hidden',
                  borderRadius: 0.75,
                  bgcolor: 'rgba(255, 255, 255, 0.03)',
                  mb: 1.25,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {dish.foodImageUrl ? (
                  <Box
                    component="img"
                    src={dish.foodImageUrl}
                    alt={dish.name}
                    loading="lazy"
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: isSelected ? 'none' : 'grayscale(20%)',
                      transition: 'filter 200ms ease',
                    }}
                  />
                ) : (
                  <Typography
                    variant="h4"
                    sx={{ color: 'text.secondary', fontWeight: 500 }}
                  >
                    {dish.name.slice(0, 1)}
                  </Typography>
                )}
              </Box>

              <Stack spacing={0.35} sx={{ minWidth: 0 }}>
                <Typography
                  variant="body1"
                  sx={{
                    fontFamily: 'h1.fontFamily',
                    fontSize: '1rem',
                    fontWeight: isSelected ? 600 : 500,
                    color: 'text.primary',
                    lineHeight: 1.25,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {dish.name}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: '0.72rem',
                    color: isSelected
                      ? 'rgba(251, 191, 36, 0.86)'
                      : '#9d9498',
                    lineHeight: 1.3,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {familyTitle}
                </Typography>
              </Stack>
            </ButtonBase>
          );
        })}
      </Box>
    </Stack>
  );
}
