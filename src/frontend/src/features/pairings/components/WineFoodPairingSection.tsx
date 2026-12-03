import { useState, type SyntheticEvent } from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type {
  EnrichedFoodRecommendation,
  EnrichedChemicalClash,
} from '../../../data/pairingsData';
import { FeaturedPairingCard } from './FeaturedPairingCard';
import { SecondaryPairingCard } from './SecondaryPairingCard';
import { PairingAlertCard } from './PairingAlertCard';

interface WineFoodPairingSectionProps {
  affinities: EnrichedFoodRecommendation[];
  contrasts: EnrichedFoodRecommendation[];
  clashes: EnrichedChemicalClash[];
  wineName: string;
  affinityLegend?: string;
  onSelectWine: (id: string, anchor?: string, fromLabel?: string) => void;
  onSelectFood: (id: string, fromLabel?: string) => void;
}

type MobileTab = 'affinity' | 'contrast';

/**
 * WineFoodPairingSection Component
 * Sección editorial abierta de armonizaciones gastronómicas (Afinidad y Contraste)
 * más Accordion minimalista de combinaciones desaconsejadas.
 */
export function WineFoodPairingSection({
  affinities,
  contrasts,
  clashes,
  wineName,
  affinityLegend,
  onSelectWine,
  onSelectFood,
}: WineFoodPairingSectionProps) {
  const [activeTab, setActiveTab] = useState<MobileTab>('affinity');

  const featuredAffinity = affinities.find((a) => a.isFeatured) ?? affinities[0];
  const secondaryAffinities = affinities.filter((a) => a.id !== featuredAffinity?.id);

  const featuredContrast = contrasts.find((c) => c.isFeatured) ?? contrasts[0];
  const secondaryContrasts = contrasts.filter((c) => c.id !== featuredContrast?.id);

  const handleMobileTabChange = (_event: SyntheticEvent, value: MobileTab) => {
    setActiveTab(value);
  };

  const renderAffinityColumn = () => (
    <Stack spacing={2.5}>
      <Stack spacing={0.5}>
        <Typography
          variant="h4"
          sx={{ fontSize: '1.25rem', color: '#f4f1f3', fontWeight: 600 }}
        >
          Por afinidad
        </Typography>
        <Typography variant="body2" sx={{ color: '#a8a0a4', fontSize: '0.9rem', lineHeight: 1.55 }}>
          {affinityLegend || 'Platos con sabores e intensidad parecidos a los del vino.'}
        </Typography>
      </Stack>

      <Divider />

      {featuredAffinity && (
        <FeaturedPairingCard
          item={featuredAffinity}
          wineName={wineName}
          onSelectFood={onSelectFood}
          variant="affinity"
        />
      )}

      {secondaryAffinities.length > 0 && (
        <Stack divider={<Divider />}>
          {secondaryAffinities.map((item) => (
            <SecondaryPairingCard
              key={item.id}
              item={item}
              wineName={wineName}
              onSelectFood={onSelectFood}
              variant="affinity"
            />
          ))}
        </Stack>
      )}
    </Stack>
  );

  const renderContrastColumn = () => (
    <Stack spacing={2.5}>
      <Stack spacing={0.5}>
        <Typography
          variant="h4"
          sx={{ fontSize: '1.25rem', color: '#f4f1f3', fontWeight: 600 }}
        >
          Por contraste
        </Typography>
        <Typography variant="body2" sx={{ color: '#a8a0a4', fontSize: '0.9rem', lineHeight: 1.55 }}>
          Opciones frescas que equilibran comidas pesadas o grasosas.
        </Typography>
      </Stack>

      <Divider />

      {featuredContrast && (
        <FeaturedPairingCard
          item={featuredContrast}
          wineName={wineName}
          onSelectFood={onSelectFood}
          variant="contrast"
        />
      )}

      {secondaryContrasts.length > 0 && (
        <Stack divider={<Divider />}>
          {secondaryContrasts.map((item) => (
            <SecondaryPairingCard
              key={item.id}
              item={item}
              wineName={wineName}
              onSelectFood={onSelectFood}
              variant="contrast"
            />
          ))}
        </Stack>
      )}
    </Stack>
  );

  return (
    <Stack
      component="section"
      aria-label="Qué comer con este vino"
      spacing={4}
    >
      {/* Cabecera Editorial Abierta y Continua */}
      <Stack spacing={0.75}>
        <Typography
          variant="h3"
          sx={{ fontSize: { xs: '1.85rem', sm: '2.25rem' }, color: '#f4f1f3' }}
        >
          Qué comer con este vino
        </Typography>
        <Typography variant="body2" sx={{ fontSize: '0.95rem', color: '#b4acb0', maxWidth: 560, lineHeight: 1.6 }}>
          Platos que acompañan muy bien a este vino, tanto por parecido como por contraste.
        </Typography>
      </Stack>

      {/* Tabs Mobile/Tablet (< md) */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        <Tabs
          value={activeTab}
          onChange={handleMobileTabChange}
          variant="fullWidth"
          aria-label="Categorías de Maridaje"
          sx={{
            mb: 3,
            borderBottom: '1px solid',
            borderColor: 'divider',
            '& .MuiTabs-indicator': {
              backgroundColor: 'rgba(180, 140, 54, 0.75)',
            },
          }}
        >
          <Tab
            value="affinity"
            label="Afinidad"
            sx={{
              fontSize: '0.85rem',
              fontWeight: 500,
            }}
          />
          <Tab
            value="contrast"
            label="Contraste"
            sx={{
              fontSize: '0.85rem',
              fontWeight: 500,
            }}
          />
        </Tabs>

        {activeTab === 'affinity' ? renderAffinityColumn() : renderContrastColumn()}
      </Box>

      {/* Grid Desktop 2 Columnas (>= md) */}
      <Box
        sx={{
          display: { xs: 'none', md: 'grid' },
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          alignItems: 'start',
        }}
      >
        {renderAffinityColumn()}
        {renderContrastColumn()}
      </Box>

      {/* Combinaciones desaconsejadas: Accordion con acento cálido sutil */}
      {clashes.length > 0 && (
        <Accordion
          variant="outlined"
          disableGutters
          sx={{
            bgcolor: 'rgba(114, 47, 55, 0.045)',
            borderColor: 'rgba(159, 18, 57, 0.28)',
            borderRadius: '8px !important',
            boxShadow: 'none',
            '&:before': { display: 'none' },
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreIcon sx={{ color: '#b8adb1' }} />}
            sx={{
              px: { xs: 2, sm: 2.5 },
              py: 1.35,
              '&:hover': { bgcolor: 'rgba(114, 47, 55, 0.08)' },
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ minWidth: 0, alignItems: 'center' }}>
              <WarningAmberIcon sx={{ fontSize: 19, color: 'rgba(251, 191, 36, 0.78)', flexShrink: 0 }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" sx={{ fontSize: '0.975rem', fontWeight: 600, color: '#f1edf0' }}>
                  Combinaciones desaconsejadas ({clashes.length})
                </Typography>
                <Typography variant="body2" sx={{ color: '#b4acb0', fontSize: '0.875rem' }}>
                  Platos que suelen tapar los sabores del vino o resultar pesados
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>

          <AccordionDetails sx={{ px: { xs: 2, sm: 2.5 }, pt: 0, pb: 2.25 }}>
            <Divider sx={{ mb: 1.75, borderColor: 'rgba(255, 255, 255, 0.06)' }} />
            <Stack spacing={1.5}>
              {clashes.map((clash) => (
                <PairingAlertCard
                  key={clash.target}
                  clash={clash}
                  onSelectWine={onSelectWine}
                />
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}
    </Stack>
  );
}

export default WineFoodPairingSection;
