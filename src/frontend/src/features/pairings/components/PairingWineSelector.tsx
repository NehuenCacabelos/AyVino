import { useState, useMemo, type SyntheticEvent } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import {
  getAllWineVarieties,
  MAIN_WINE_IDS,
  type WineVarietyEntry,
} from '../../../data/pairingsData';

type WineFilterTab = 'main' | 'tinto' | 'blanco' | 'rosado-naranjo';

interface PairingWineSelectorProps {
  selectedWineId: string;
  onSelectWine: (id: string) => void;
}

/**
 * PairingWineSelector Component
 * Selector minimalista de varietales con Tabs y grilla limpia en MUI.
 */
export default function PairingWineSelector({
  selectedWineId,
  onSelectWine,
}: PairingWineSelectorProps) {
  const [activeTab, setActiveTab] = useState<WineFilterTab>('main');
  const allVarieties = useMemo(() => getAllWineVarieties(), []);

  const mainCount = MAIN_WINE_IDS.length;
  const tintoCount = useMemo(
    () => allVarieties.filter((w) => w.category === 'tinto').length,
    [allVarieties]
  );
  const blancoCount = useMemo(
    () => allVarieties.filter((w) => w.category === 'blanco').length,
    [allVarieties]
  );
  const rosadoNaranjoCount = useMemo(
    () =>
      allVarieties.filter(
        (w) => w.category === 'rosado' || w.category === 'naranjo'
      ).length,
    [allVarieties]
  );

  const filterTabs: readonly { label: string; value: WineFilterTab }[] = [
    { label: `Principales (${mainCount})`, value: 'main' },
    { label: `Tintos (${tintoCount})`, value: 'tinto' },
    { label: `Blancos (${blancoCount})`, value: 'blanco' },
    { label: `Rosados & Naranjos (${rosadoNaranjoCount})`, value: 'rosado-naranjo' },
  ];

  const filteredVarieties = useMemo<WineVarietyEntry[]>(() => {
    switch (activeTab) {
      case 'main':
        return allVarieties.filter(
          (w) => MAIN_WINE_IDS.includes(w.id) || w.id === selectedWineId
        );
      case 'tinto':
        return allVarieties.filter((w) => w.category === 'tinto');
      case 'blanco':
        return allVarieties.filter((w) => w.category === 'blanco');
      case 'rosado-naranjo':
        return allVarieties.filter(
          (w) => w.category === 'rosado' || w.category === 'naranjo'
        );
      default:
        return allVarieties;
    }
  }, [activeTab, allVarieties, selectedWineId]);

  const handleTabChange = (_event: SyntheticEvent, value: WineFilterTab) => {
    setActiveTab(value);
  };

  return (
    <Stack spacing={2.5} sx={{ width: '100%' }}>
      {/* 1. Tabs de filtro sobrios */}
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Filtro de varietales"
        sx={{
          minHeight: 38,
          borderBottom: '1px solid',
          borderColor: 'divider',
          '& .MuiTabs-indicator': {
            backgroundColor: 'rgba(180, 140, 54, 0.75)',
            height: 2,
          },
        }}
      >
        {filterTabs.map((tab) => (
          <Tab
            key={tab.value}
            value={tab.value}
            label={tab.label}
            sx={{
              minHeight: 42,
              py: 1,
              px: 2,
              fontSize: '0.84rem',
              fontWeight: 500,
              letterSpacing: '0.01em',
              color: '#a8a0a4',
              '&.Mui-selected': {
                color: 'text.primary',
                fontWeight: 600,
              },
            }}
          />
        ))}
      </Tabs>

      {/* 2. Galería limpia de varietales */}
      <Box
        role="listbox"
        aria-label="Selector de varietal"
        sx={{
          display: { xs: 'flex', lg: 'grid' },
          gridTemplateColumns: { lg: 'repeat(7, minmax(0, 1fr))' },
          gap: 1.5,
          overflowX: { xs: 'auto', lg: 'visible' },
          pb: { xs: 1, lg: 0 },
        }}
      >
        {filteredVarieties.map((wine) => {
          const isSelected = wine.id === selectedWineId;

          return (
            <ButtonBase
              key={wine.id}
              role="option"
              aria-selected={isSelected}
              onClick={() => onSelectWine(wine.id)}
              sx={{
                minWidth: { xs: 136, sm: 148, lg: 0 },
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
                {wine.grapeImageUrl ? (
                  <Box
                    component="img"
                    src={wine.grapeImageUrl}
                    alt={wine.name}
                    loading="lazy"
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: isSelected ? 'none' : 'grayscale(25%)',
                      transition: 'filter 200ms ease',
                    }}
                  />
                ) : (
                  <Typography
                    variant="h4"
                    sx={{ color: 'text.secondary', fontWeight: 500 }}
                  >
                    {wine.name.slice(0, 1)}
                  </Typography>
                )}
              </Box>

              <Stack spacing={0.35} sx={{ minWidth: 0 }}>
                <Typography
                  variant="body1"
                  sx={{
                    fontFamily: 'h1.fontFamily',
                    fontSize: '1.05rem',
                    fontWeight: isSelected ? 600 : 500,
                    color: 'text.primary',
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {wine.name}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: '0.75rem',
                    color: isSelected
                      ? 'rgba(251, 191, 36, 0.86)'
                      : '#9d9498',
                    lineHeight: 1.3,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {wine.shortTag || wine.category}
                </Typography>
              </Stack>
            </ButtonBase>
          );
        })}
      </Box>
    </Stack>
  );
}
