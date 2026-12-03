import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  getWineVariety,
  getDishPairing,
  getFoodFamily,
} from '../../../data/pairingsData';
import { usePairingParams, type PairingHubMode } from '../hooks/usePairingParams';
import PairingModeSelector from './PairingModeSelector';
import PairingWineSelector from './PairingWineSelector';
import PairingFoodSelector from './PairingFoodSelector';
import PairingDossierView from './PairingDossierView';

export type HubMode = PairingHubMode;

interface PairingInteractiveHubProps {
  currentMode?: HubMode;
  onModeChange?: (mode: HubMode) => void;
}

/**
 * PairingInteractiveHub Component
 * Orquestador editorial del Hub de Maridaje de AyVino con diseño continuo sin cajas anidadas.
 */
export default function PairingInteractiveHub({
  currentMode: externalMode,
  onModeChange: externalOnModeChange,
}: PairingInteractiveHubProps = {}) {
  const {
    mode: hookMode,
    activeFamilyId,
    activeDishId,
    wineId,
    styleAnchor,
    sourceContext,
    setMode,
    selectCategory,
    selectDish,
    selectFood,
    selectWine,
    clearSourceContext,
  } = usePairingParams();

  const mode = externalMode ?? hookMode;
  const handleModeChange = (newMode: HubMode) => {
    setMode(newMode);
    externalOnModeChange?.(newMode);
  };

  const activeWine = getWineVariety(wineId);
  const activeDishOrFamily = activeDishId
    ? getDishPairing(activeDishId)
    : getFoodFamily(activeFamilyId);

  return (
    <Stack spacing={6} sx={{ width: '100%' }}>
      {/* 1. Cabecera Editorial Abierta */}
      <Stack spacing={3.5}>
        <Stack spacing={1.25} sx={{ maxWidth: 680 }}>
          <Typography
            variant="overline"
            sx={{ color: 'text.secondary', display: 'block', letterSpacing: '0.14em' }}
          >
            Cuaderno Enogastronómico AyVino
          </Typography>
          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: '2rem', sm: '2.4rem', md: '2.75rem' },
              lineHeight: 1.12,
              color: 'text.primary',
            }}
          >
            El Arte del Maridaje
          </Typography>
          <Typography
            variant="body1"
            sx={{
              fontSize: { xs: '0.975rem', sm: '1.05rem' },
              color: '#b4acb0',
              lineHeight: 1.7,
              pt: 0.25,
            }}
          >
            El vino correcto cambia cualquier plato. Elegí qué vas a descorchar o qué vas a poner en la mesa y te mostramos las mejores combinaciones, por afinidad o contraste.
          </Typography>
        </Stack>

        {/* 2. Selector de Modo a ancho completo */}
        <Box sx={{ width: '100%' }}>
          <PairingModeSelector
            currentMode={mode}
            onModeChange={handleModeChange}
          />
        </Box>
      </Stack>

      <Divider />

      {/* 3. Índice de Selección Progresivo */}
      <Box
        component="section"
        id="pairing-panel"
        aria-label="Índice de selección tipográfico"
        sx={{ width: '100%' }}
      >
        {mode === 'wine' ? (
          <PairingWineSelector
            selectedWineId={wineId}
            onSelectWine={(id) => selectWine(id)}
          />
        ) : (
          <PairingFoodSelector
            selectedFamilyId={activeFamilyId}
            selectedDishId={activeDishId}
            onSelectCategory={selectCategory}
            onSelectDish={selectDish}
          />
        )}
      </Box>

      <Divider />

      {/* 4. Ficha Técnica y Dossier del Sommelier */}
      <Box
        component="section"
        id="pairing-dossier"
        aria-label="Ficha técnica de maridaje"
        sx={{ width: '100%' }}
      >
        <PairingDossierView
          key={mode === 'wine' ? (wineId ?? 'wine') : (activeDishId ?? activeFamilyId ?? 'food')}
          mode={mode}
          wine={activeWine}
          dish={activeDishOrFamily}
          styleAnchor={styleAnchor}
          sourceContext={sourceContext}
          onClearSourceContext={clearSourceContext}
          onSelectWine={selectWine}
          onSelectFood={selectFood}
        />
      </Box>
    </Stack>
  );
}
