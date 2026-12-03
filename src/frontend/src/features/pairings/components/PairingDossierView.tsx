import { useState, useEffect, useMemo, type MouseEvent } from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ScheduleIcon from '@mui/icons-material/Schedule';
import ScienceIcon from '@mui/icons-material/Science';
import TipsAndUpdatesIcon from '@mui/icons-material/TipsAndUpdates';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { DashboardWineCard } from '../../dashboard';
import { searchCatalogWines } from '../../dashboard/api/catalogApi';
import type { CatalogWineItemDto } from '../../../types/wine';
import { usePairingRealWines } from '../hooks/usePairingRealWines';
import {
  resolveCatalogSearchTerm,
  selectPairingWines,
} from '../utils/witnessWineSelection';
import {
  WineGlassSilhouette,
  detectGlassType,
  getGlassDisplayName,
} from './WineGlassSilhouette';
import { WineFoodPairingSection } from './WineFoodPairingSection';
import { EditorialDishImage } from './EditorialDishImage';
import {
  type WineVarietyEntry,
  type DishPairingEntry,
  type FoodFamilyInfo,
  type WineStyleProfile,
  type WitnessBottle,
  type PairingLink,
  getAffinitySummary,
  getEnrichedAffinities,
  getEnrichedContrasts,
  getEnrichedClashes,
} from '../../../data/pairingsData';

interface PairingDossierViewProps {
  mode: 'wine' | 'food';
  wine?: WineVarietyEntry;
  dish?: DishPairingEntry | FoodFamilyInfo;
  styleAnchor?: string | null;
  sourceContext?: string | null;
  onClearSourceContext?: () => void;
  onSelectWine: (id: string, anchor?: string, fromLabel?: string) => void;
  onSelectFood: (id: string, fromLabel?: string) => void;
}

function formatTemperature(tempStr: string): string {
  return tempStr.replace(/\s*°C/g, '°C');
}

function SourceContextBanner({
  sourceContext,
  onClear,
}: {
  sourceContext: string;
  onClear?: () => void;
}) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        px: 2.25,
        py: 1.25,
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'rgba(255, 255, 255, 0.02)',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Typography variant="body2" sx={{ color: '#b4acb0', fontSize: '0.875rem' }}>
        Sugerencia derivada desde:{' '}
        <Typography component="span" variant="body2" sx={{ color: 'text.primary', fontWeight: 600 }}>
          “{sourceContext}”
        </Typography>
      </Typography>
      {onClear && (
        <Button
          size="small"
          color="inherit"
          startIcon={<CloseIcon sx={{ fontSize: 15 }} />}
          onClick={onClear}
          sx={{
            color: '#b4acb0',
            fontSize: '0.8rem',
            fontWeight: 500,
            flexShrink: 0,
          }}
        >
          Limpiar
        </Button>
      )}
    </Stack>
  );
}

interface MetricCellProps {
  label: string;
  value: string;
  subValue?: string;
  icon?: React.ReactNode;
  centered?: boolean;
}

function MetricCell({
  label,
  value,
  subValue,
  icon,
  centered = false,
}: MetricCellProps) {
  return (
    <Stack
      spacing={0.6}
      sx={{
        minWidth: 0,
        alignItems: centered ? 'center' : 'flex-start',
        textAlign: centered ? 'center' : 'left',
      }}
    >
      <Typography
        variant="caption"
        sx={{ color: '#9d9498', fontSize: '0.78rem', fontWeight: 500 }}
      >
        {label}
      </Typography>
      <Stack
        direction="row"
        spacing={1.25}
        sx={{
          alignItems: 'center',
          justifyContent: centered ? 'center' : 'flex-start',
        }}
      >
        {icon}
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="body1"
            sx={{
              color: '#f2eef0',
              fontSize: '1.05rem',
              fontWeight: 600,
              lineHeight: 1.35,
            }}
          >
            {value}
          </Typography>
          {subValue && (
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                color: '#a8a0a4',
                fontSize: '0.78rem',
                mt: 0.25,
              }}
            >
              {subValue}
            </Typography>
          )}
        </Box>
      </Stack>
    </Stack>
  );
}

function WitnessBottleList({
  bottles,
  varietalName,
  selectionSeed,
}: {
  bottles: WitnessBottle[];
  varietalName?: string;
  selectionSeed: string;
}) {
  const searchTerm = resolveCatalogSearchTerm(varietalName);
  const { realWines } = usePairingRealWines(searchTerm, 4);
  const [catalogPool, setCatalogPool] = useState<CatalogWineItemDto[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    searchCatalogWines({ pageSize: 24 }, controller.signal)
      .then((items) => {
        setCatalogPool(Array.isArray(items) ? items : []);
      })
      .catch((err: unknown) => {
        if (
          (err instanceof DOMException && err.name === 'AbortError') ||
          (typeof err === 'object' &&
            err !== null &&
            'code' in err &&
            (err as { code: string }).code === 'ERR_CANCELED')
        ) {
          return;
        }
        setCatalogPool([]);
      });

    return () => {
      controller.abort();
    };
  }, []);

  const dashboardWines = useMemo(
    () =>
      selectPairingWines({
        realWines,
        catalogPool,
        preferredBottles: bottles,
        varietalName,
        selectionSeed,
        limit: 4,
      }),
    [realWines, catalogPool, bottles, varietalName, selectionSeed]
  );

  if (dashboardWines.length === 0) {
    return null;
  }

  const includesCatalogWine = dashboardWines.some((item) => Boolean(item.id));

  return (
    <Stack spacing={3.5}>
      <Divider />
      <Stack spacing={0.75}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Typography
            variant="h3"
            sx={{ fontSize: { xs: '1.75rem', sm: '2.1rem' }, color: '#f4f1f3' }}
          >
            Etiquetas de la Cava ({dashboardWines.length})
          </Typography>
          {includesCatalogWine && (
            <Typography
              variant="caption"
              sx={{
                color: 'rgba(251, 191, 36, 0.85)',
                fontSize: '0.78rem',
                fontWeight: 500,
              }}
            >
              · Catálogo real
            </Typography>
          )}
        </Stack>
        <Typography variant="body2" sx={{ fontSize: '0.925rem', color: '#b4acb0', maxWidth: 460, lineHeight: 1.6 }}>
          {includesCatalogWine
            ? 'Botellas reales del catálogo y etiquetas recomendadas de esta cepa.'
            : 'Botellas recomendadas para probar esta cepa.'}
        </Typography>
      </Stack>

      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          p: 0,
          m: 0,
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(4, minmax(0, 1fr))',
          },
          gap: 2.5,
        }}
      >
        {dashboardWines.map((wineItem) => (
          <DashboardWineCard
            key={wineItem.id ? `real-wine-${wineItem.id}` : `${wineItem.winery}-${wineItem.name}`}
            wine={wineItem}
            hideQuickActions
          />
        ))}
      </Box>
    </Stack>
  );
}

function DishWineSuggestions({
  affinities,
  contrasts,
  clashes,
  currentName,
  onSelectWine,
}: {
  affinities: PairingLink[];
  contrasts: PairingLink[];
  clashes: { target: string; reason: string }[];
  currentName: string;
  onSelectWine: (id: string, anchor?: string, fromLabel?: string) => void;
}) {
  const renderList = (
    title: string,
    subtitle: string,
    links: PairingLink[]
  ) => (
    <Stack spacing={2.25}>
      <Stack spacing={0.5}>
        <Typography variant="h4" sx={{ fontSize: '1.25rem', color: '#f4f1f3', fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: '#a8a0a4', fontSize: '0.9rem', lineHeight: 1.55 }}>
          {subtitle}
        </Typography>
      </Stack>

      <Divider />

      <Stack divider={<Divider />}>
        {links.map((link) => (
          <ButtonBase
            key={link.id}
            onClick={() => onSelectWine(link.id, link.styleAnchor, currentName)}
            sx={{
              width: '100%',
              py: 2,
              px: 1,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              textAlign: 'left',
              gap: 2,
              borderRadius: 0.75,
              transition: 'background-color 150ms ease',
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.025)',
              },
            }}
          >
            <Typography variant="body1" sx={{ fontSize: '1rem', color: '#f1edf0', fontWeight: 500 }}>
              {link.label}
            </Typography>
            <ArrowForwardIcon sx={{ fontSize: 16, color: '#9d9498', flexShrink: 0 }} />
          </ButtonBase>
        ))}
      </Stack>
    </Stack>
  );

  return (
    <Stack spacing={4}>
      <Stack spacing={0.75}>
        <Typography
          variant="h3"
          sx={{ fontSize: { xs: '1.85rem', sm: '2.25rem' }, color: '#f4f1f3' }}
        >
          Vinos sugeridos para este plato
        </Typography>
        <Typography variant="body2" sx={{ fontSize: '0.95rem', color: '#b4acb0', maxWidth: 560, lineHeight: 1.6 }}>
          Estilos que acompañan muy bien esta comida, ya sea sumando cuerpo o aportando frescura.
        </Typography>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 6,
          alignItems: 'start',
        }}
      >
        {renderList(
          'Por afinidad',
          'Vinos con cuerpo y carácter que acompañan la intensidad del plato.',
          affinities
        )}
        {renderList(
          'Por contraste',
          'Vinos frescos que alivianan el plato y limpian el paladar.',
          contrasts
        )}
      </Box>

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
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <WarningAmberIcon sx={{ fontSize: 19, color: 'rgba(251, 191, 36, 0.78)' }} />
              <Typography variant="subtitle1" sx={{ fontSize: '0.975rem', fontWeight: 600, color: '#f1edf0' }}>
                Combinaciones desaconsejadas ({clashes.length})
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails sx={{ px: { xs: 2, sm: 2.5 }, pt: 0, pb: 2.25 }}>
            <Divider sx={{ mb: 1.75, borderColor: 'rgba(255, 255, 255, 0.06)' }} />
            <Stack spacing={1.5}>
              {clashes.map((clash) => (
                <Stack
                  key={clash.target}
                  spacing={0.5}
                  sx={{
                    p: { xs: 1.75, sm: 2 },
                    borderRadius: 1.25,
                    bgcolor: 'rgba(20, 20, 23, 0.65)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderLeft: '3px solid rgba(159, 18, 57, 0.62)',
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontSize: '1rem', fontWeight: 600, color: '#f4f1f3' }}>
                    {clash.target}
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.9375rem', color: '#cfc8cc', lineHeight: 1.65 }}>
                    {clash.reason.charAt(0).toUpperCase() + clash.reason.slice(1)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}
    </Stack>
  );
}

/**
 * PairingDossierView Component
 * Ficha técnica abierta de Maridaje compuesta con MUI (Modo Vino y Modo Plato).
 */
export default function PairingDossierView({
  mode,
  wine,
  dish,
  styleAnchor,
  sourceContext,
  onClearSourceContext,
  onSelectWine,
  onSelectFood,
}: PairingDossierViewProps) {
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(
    styleAnchor ?? null
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // MODO PLATO — "¿Qué vas a comer?"
  // ─────────────────────────────────────────────────────────────────────────────
  if (mode === 'food' && dish) {
    const foodImageUrl = 'foodImageUrl' in dish ? dish.foodImageUrl : undefined;
    const categoryLabel =
      'familyId' in dish ? 'Plato Específico' : 'Categoría Gastronómica';

    return (
      <Stack component="article" spacing={{ xs: 5, md: 6.5 }}>
        {sourceContext && (
          <SourceContextBanner
            sourceContext={sourceContext}
            onClear={onClearSourceContext}
          />
        )}

        <Stack
          spacing={1.5}
          sx={{
            borderLeft: '2px solid rgba(180, 140, 54, 0.55)',
            pl: { xs: 2, sm: 3 },
          }}
        >
          <Typography
            variant="overline"
            sx={{ color: 'rgba(251, 191, 36, 0.85)', letterSpacing: '0.14em' }}
          >
            {categoryLabel}
          </Typography>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2.4rem', sm: '3.15rem', md: '3.5rem' },
              lineHeight: 1.06,
              color: '#f4f1f3',
            }}
          >
            {dish.name}
          </Typography>
          <Typography
            variant="body1"
            sx={{
              fontFamily: 'h1.fontFamily',
              fontStyle: 'italic',
              fontSize: { xs: '1.1rem', sm: '1.225rem' },
              color: '#c8c0c4',
              maxWidth: 740,
              lineHeight: 1.65,
            }}
          >
            {dish.tagline}
          </Typography>
        </Stack>

        {foodImageUrl && (
          <Box
            sx={{
              borderRadius: 1.5,
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <EditorialDishImage
              src={foodImageUrl}
              alt={dish.name}
              height={{ xs: 220, sm: 300 }}
            />
          </Box>
        )}

        {/* Métricas técnicas delimitadas por Divider */}
        <Box>
          <Divider />
          <Box
            sx={{
              py: 3,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
              gap: 3.5,
            }}
          >
            <MetricCell label="Temperatura de servicio" value={formatTemperature(dish.servingTemperature)} />
            <MetricCell
              label="Copa recomendada"
              value={dish.glassware}
              subValue={getGlassDisplayName(detectGlassType(dish.glassware))}
              icon={
                <WineGlassSilhouette
                  glassware={dish.glassware}
                  className="w-5 h-7 text-amber-300/75 shrink-0"
                />
              }
            />
          </Box>
          <Divider />
        </Box>

        {/* Cierre integrado: Fundamento & Voz del Sommelier */}
        <Box
          sx={{
            bgcolor: 'rgba(20, 20, 23, 0.55)',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            p: { xs: 2.75, sm: 4 },
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.2fr auto 1fr' },
            gap: { xs: 3.5, md: 5 },
            alignItems: 'stretch',
          }}
        >
          <Stack spacing={1.75}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <ScienceIcon sx={{ fontSize: 17, color: 'rgba(251, 191, 36, 0.82)' }} />
              <Typography variant="overline" sx={{ color: 'rgba(251, 191, 36, 0.85)', letterSpacing: '0.14em' }}>
                Por qué funciona esta combinación
              </Typography>
            </Stack>
            <Typography
              variant="body1"
              sx={{ fontSize: '1rem', color: '#d8d2d6', lineHeight: 1.75 }}
            >
              {dish.chemicalRationale}
            </Typography>
          </Stack>

          <Divider
            orientation="vertical"
            flexItem
            sx={{ display: { xs: 'none', md: 'block' } }}
          />
          <Divider sx={{ display: { xs: 'block', md: 'none' } }} />

          <Stack spacing={1.75}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <TipsAndUpdatesIcon sx={{ fontSize: 17, color: 'rgba(251, 191, 36, 0.82)' }} />
              <Typography variant="overline" sx={{ color: 'rgba(251, 191, 36, 0.85)', letterSpacing: '0.14em' }}>
                Voz del Sommelier
              </Typography>
            </Stack>
            <Typography variant="body1" sx={{ fontSize: '1rem', color: '#e5e0e3', lineHeight: 1.75 }}>
              {dish.serviceTip}
            </Typography>
          </Stack>
        </Box>

        <DishWineSuggestions
          affinities={dish.affinities}
          contrasts={dish.contrasts}
          clashes={dish.clashes}
          currentName={dish.name}
          onSelectWine={onSelectWine}
        />

        <WitnessBottleList
          bottles={dish.witnessBottles}
          varietalName={dish.affinities?.[0]?.label || dish.name}
          selectionSeed={`food:${dish.id}`}
        />
      </Stack>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // MODO CEPA — "¿Qué vas a tomar?"
  // ─────────────────────────────────────────────────────────────────────────────
  if (mode === 'wine' && wine) {
    const hasMultipleStyles = wine.styles.length > 1;
    const activeStyle: WineStyleProfile =
      wine.styles.find((s) => s.styleId === selectedStyleId) ?? wine.styles[0];

    const serviceMeta = activeStyle.serviceMetadata ?? {
      label: 'Temperatura recomendada',
      value: activeStyle.servingTemperature,
    };

    const tipTitle = activeStyle.serviceTipTitle ?? 'Consejo de Servicio';
    const rationaleQuestion =
      activeStyle.rationaleQuestion ??
      `¿Por qué el ${wine.name} funciona en este registro?`;

    const handleStyleChange = (
      _event: MouseEvent<HTMLElement>,
      nextStyleId: string | null
    ) => {
      if (nextStyleId !== null) {
        setSelectedStyleId(nextStyleId);
      }
    };

    const originText =
      wine.id === 'malbec'
        ? `Varietal insignia · ${wine.originNote || 'Primera Zona y Valle de Uco'}`
        : wine.originNote || 'Terruño Argentino';

    return (
      <Stack component="article" spacing={{ xs: 5, md: 6.5 }}>
        {sourceContext && (
          <SourceContextBanner
            sourceContext={sourceContext}
            onClear={onClearSourceContext}
          />
        )}

        {/* 1. Bloque principal del varietal continuo con sus características */}
        <Box>
          <Stack
            spacing={3.5}
            sx={{
              borderLeft: '2px solid rgba(114, 47, 55, 0.72)',
              pl: { xs: 2, sm: 3 },
              pb: 3.5,
            }}
          >
            <Stack spacing={2.75}>
              <Stack spacing={1.25}>
                <Typography
                  variant="overline"
                  sx={{ color: 'rgba(251, 191, 36, 0.85)', letterSpacing: '0.14em' }}
                >
                  {originText}
                </Typography>

                <Typography
                  variant="h2"
                  sx={{
                    fontSize: { xs: '2.5rem', sm: '3.25rem', md: '3.6rem' },
                    lineHeight: 1.05,
                    color: '#f4f1f3',
                  }}
                >
                  {wine.name}
                </Typography>

                <Typography
                  variant="body1"
                  sx={{
                    fontFamily: 'h1.fontFamily',
                    fontStyle: 'italic',
                    fontSize: { xs: '1.1rem', sm: '1.25rem' },
                    color: '#c8c0c4',
                    maxWidth: 740,
                    lineHeight: 1.65,
                  }}
                >
                  {wine.tagline}
                </Typography>
              </Stack>

              {hasMultipleStyles && (
                <Box>
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    value={activeStyle.styleId}
                    onChange={handleStyleChange}
                    aria-label="Estilos del varietal"
                    sx={{
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      p: 0.5,
                      gap: 0.5,
                      '& .MuiToggleButtonGroup-grouped': {
                        borderRadius: 0.75,
                        border: '1px solid transparent',
                        m: 0,
                      },
                    }}
                  >
                    {wine.styles.map((s) => (
                      <ToggleButton
                        key={s.styleId}
                        value={s.styleId}
                        sx={{
                          px: 2.25,
                          py: 0.85,
                          textTransform: 'none',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          color: '#a8a0a4',
                          '&:hover': {
                            bgcolor: 'rgba(255, 255, 255, 0.04)',
                            color: 'text.primary',
                          },
                          '&.Mui-selected': {
                            bgcolor: 'rgba(114, 47, 55, 0.28)',
                            borderColor: 'rgba(159, 18, 57, 0.36)',
                            color: '#ebd8db',
                          },
                          '&.Mui-selected:hover': {
                            bgcolor: 'rgba(114, 47, 55, 0.36)',
                          },
                        }}
                      >
                        {s.styleName}
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </Box>
              )}
            </Stack>

            {/* Características del vino integradas en la misma pieza */}
            <Box
              sx={{
                pt: 0.5,
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(2, minmax(0, 1fr))',
                  sm: activeStyle.tannins
                    ? 'repeat(4, minmax(0, 1fr))'
                    : 'repeat(3, minmax(0, 1fr))',
                },
                gap: 3.5,
                justifyItems: 'center',
              }}
            >
              <MetricCell
                centered
                label="Temperatura de servicio"
                value={formatTemperature(activeStyle.servingTemperature)}
              />
              <MetricCell centered label="Acidez" value={activeStyle.acidity} />
              <MetricCell centered label="Cuerpo / Densidad" value={activeStyle.body} />
              {activeStyle.tannins && (
                <MetricCell centered label="Taninos" value={activeStyle.tannins} />
              )}
            </Box>
          </Stack>
          <Divider />
        </Box>

        {/* 2. Qué comer con este vino */}
        <WineFoodPairingSection
          affinities={getEnrichedAffinities(activeStyle)}
          contrasts={getEnrichedContrasts(activeStyle)}
          clashes={getEnrichedClashes(activeStyle)}
          wineName={wine.name}
          affinityLegend={getAffinitySummary(wine.id, activeStyle)}
          onSelectWine={onSelectWine}
          onSelectFood={onSelectFood}
        />

        {/* 3. Etiquetas de la Cava */}
        <WitnessBottleList
          bottles={activeStyle.witnessBottles}
          varietalName={wine.name}
          selectionSeed={`wine:${wine.id}:${activeStyle.styleId}`}
        />

        {/* 5. Cierre integrado: Fundamento & Voz del Sommelier */}
        <Box
          sx={{
            bgcolor: 'rgba(20, 20, 23, 0.55)',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            p: { xs: 2.75, sm: 4 },
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.25fr auto 1fr' },
            gap: { xs: 3.5, md: 5 },
            alignItems: 'stretch',
          }}
        >
          {/* Columna Izquierda: Fundamento */}
          <Stack spacing={1.75}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <ScienceIcon sx={{ fontSize: 17, color: 'rgba(251, 191, 36, 0.85)' }} />
              <Typography variant="overline" sx={{ color: 'rgba(251, 191, 36, 0.85)', letterSpacing: '0.14em' }}>
                Por qué funciona · Fundamento
              </Typography>
            </Stack>
            <Typography
              variant="h4"
              sx={{
                fontSize: { xs: '1.45rem', sm: '1.7rem' },
                color: '#f4f1f3',
                lineHeight: 1.28,
              }}
            >
              {rationaleQuestion}
            </Typography>
            <Typography
              variant="body1"
              sx={{ fontSize: '1rem', color: '#d8d2d6', lineHeight: 1.75 }}
            >
              {activeStyle.chemicalRationale}
            </Typography>
          </Stack>

          <Divider
            orientation="vertical"
            flexItem
            sx={{ display: { xs: 'none', md: 'block' } }}
          />
          <Divider sx={{ display: { xs: 'block', md: 'none' } }} />

          {/* Columna Derecha: Voz del Sommelier integrada en la misma pieza */}
          <Stack
            spacing={2.25}
            sx={{
              justifyContent: 'space-between',
            }}
          >
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <TipsAndUpdatesIcon sx={{ fontSize: 17, color: 'rgba(251, 191, 36, 0.85)' }} />
                <Typography variant="overline" sx={{ color: 'rgba(251, 191, 36, 0.85)', letterSpacing: '0.14em' }}>
                  Voz del Sommelier
                </Typography>
              </Stack>

              {tipTitle && (
                <Typography
                  variant="h5"
                  sx={{ fontFamily: 'h1.fontFamily', fontSize: '1.25rem', fontWeight: 600, color: '#f4f1f3' }}
                >
                  {tipTitle}
                </Typography>
              )}

              <Typography variant="body1" sx={{ fontSize: '0.985rem', color: '#e5e0e3', lineHeight: 1.72 }}>
                {activeStyle.serviceTip}
              </Typography>

              {activeStyle.practicalTip && (
                <Typography variant="body2" sx={{ fontSize: '0.9375rem', color: '#b8afb3', lineHeight: 1.65 }}>
                  <Typography
                    component="span"
                    variant="body2"
                    sx={{ fontSize: '0.9375rem', color: 'rgba(251, 191, 36, 0.88)', fontWeight: 600 }}
                  >
                    En la práctica:{' '}
                  </Typography>
                  {activeStyle.practicalTip}
                </Typography>
              )}
            </Stack>

            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                pt: 1.75,
                borderTop: '1px solid',
                borderColor: 'divider',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Stack direction="row" spacing={0.75} sx={{ minWidth: 0, alignItems: 'center' }}>
                <ScheduleIcon sx={{ fontSize: 16, color: '#9d9498', flexShrink: 0 }} />
                <Typography
                  variant="caption"
                  sx={{
                    color: '#a8a0a4',
                    fontSize: '0.8rem',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {serviceMeta.label}
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                sx={{ color: 'rgba(251, 191, 36, 0.88)', fontSize: '0.85rem', fontWeight: 600, flexShrink: 0 }}
              >
                {serviceMeta.value}
              </Typography>
            </Stack>
          </Stack>
        </Box>
      </Stack>
    );
  }

  return null;
}
