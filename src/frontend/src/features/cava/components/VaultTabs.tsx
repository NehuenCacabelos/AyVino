import ClearIcon from '@mui/icons-material/Clear';
import FilterListIcon from '@mui/icons-material/FilterList';
import SortIcon from '@mui/icons-material/Sort';
import {
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import type { WineSortOption } from '../types';

export type CavaWineTypeFilter = 'all' | 'Red' | 'White' | 'Rose' | 'Sparkling';

interface VaultTabsProps {
  totalCount: number;
  filteredCount: number;
  sortOption: WineSortOption;
  onSortChange: (sort: WineSortOption) => void;
  grapeFilter: string;
  onGrapeFilterChange: (grape: string) => void;
  vintageFilter: string;
  onVintageFilterChange: (vintage: string) => void;
  typeFilter: CavaWineTypeFilter;
  onTypeFilterChange: (type: CavaWineTypeFilter) => void;
  availableGrapes: string[];
  availableVintages: number[];
  onClearFilters: () => void;
}

const WINE_TYPE_OPTIONS: { value: CavaWineTypeFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'Red', label: 'Tinto' },
  { value: 'White', label: 'Blanco' },
  { value: 'Rose', label: 'Rosado' },
  { value: 'Sparkling', label: 'Espumante' },
];

/**
 * VaultTabs Component
 * Encabezado de "Tus botellas" y barra de filtros nativa de /cava construida con MUI.
 */
export default function VaultTabs({
  totalCount,
  filteredCount,
  sortOption,
  onSortChange,
  grapeFilter,
  onGrapeFilterChange,
  vintageFilter,
  onVintageFilterChange,
  typeFilter,
  onTypeFilterChange,
  availableGrapes,
  availableVintages,
  onClearFilters,
}: VaultTabsProps) {
  const hasActiveFilters =
    grapeFilter !== 'all' || vintageFilter !== 'all' || typeFilter !== 'all';

  return (
    <Box component="section" sx={{ pt: 1 }}>
      <Stack spacing={2.5}>
        {/* Título de sección sin texto redundante */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            pb: 1.5,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Typography
              variant="h2"
              sx={{
                fontSize: { xs: '1.65rem', sm: '2rem' },
                color: 'text.primary',
              }}
            >
              Tus botellas
            </Typography>
            <Chip
              size="small"
              label={
                hasActiveFilters
                  ? `${filteredCount} de ${totalCount}`
                  : `${totalCount} ${totalCount === 1 ? 'etiqueta' : 'etiquetas'}`
              }
              sx={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '0.7rem',
                bgcolor: 'rgba(255, 255, 255, 0.06)',
                color: 'text.secondary',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            />
          </Stack>

          {hasActiveFilters && (
            <Button
              size="small"
              variant="text"
              color="secondary"
              startIcon={<ClearIcon fontSize="small" />}
              onClick={onClearFilters}
              sx={{ fontSize: '0.78rem' }}
            >
              Limpiar filtros
            </Button>
          )}
        </Stack>

        {/* Barra de filtros MUI + Ordenamiento */}
        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={2}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'stretch', lg: 'center' },
          }}
        >
          {/* Chips de Color / Tipo */}
          <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <FilterListIcon sx={{ fontSize: 18, color: 'text.secondary', mr: 0.5 }} />
            {WINE_TYPE_OPTIONS.map((opt) => {
              const isSelected = typeFilter === opt.value;
              return (
                <Chip
                  key={opt.value}
                  label={opt.label}
                  clickable
                  onClick={() => onTypeFilterChange(opt.value)}
                  variant={isSelected ? 'filled' : 'outlined'}
                  color={isSelected ? 'primary' : 'default'}
                  sx={{
                    fontSize: '0.78rem',
                    fontWeight: isSelected ? 600 : 400,
                    borderColor: isSelected
                      ? 'rgba(244, 63, 94, 0.45)'
                      : 'rgba(255, 255, 255, 0.12)',
                    bgcolor: isSelected ? 'primary.main' : 'rgba(18, 18, 22, 0.8)',
                    color: isSelected ? 'primary.contrastText' : 'text.primary',
                    '&:hover': {
                      bgcolor: isSelected ? 'primary.dark' : 'rgba(255, 255, 255, 0.08)',
                    },
                  }}
                />
              );
            })}
          </Stack>

          {/* Selects de Uva, Añada y Ordenamiento */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
          >
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel id="cava-filter-grape-label">Uva / Varietal</InputLabel>
              <Select
                labelId="cava-filter-grape-label"
                id="cava-filter-grape"
                value={grapeFilter}
                label="Uva / Varietal"
                onChange={(e) => onGrapeFilterChange(e.target.value)}
                sx={{ bgcolor: '#121216', fontSize: '0.825rem' }}
              >
                <MenuItem value="all">Todas las cepas</MenuItem>
                {availableGrapes.map((grape) => (
                  <MenuItem key={grape} value={grape}>
                    {grape}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel id="cava-filter-vintage-label">Añada</InputLabel>
              <Select
                labelId="cava-filter-vintage-label"
                id="cava-filter-vintage"
                value={vintageFilter}
                label="Añada"
                onChange={(e) => onVintageFilterChange(e.target.value)}
                sx={{ bgcolor: '#121216', fontSize: '0.825rem' }}
              >
                <MenuItem value="all">Todas</MenuItem>
                {availableVintages.map((year) => (
                  <MenuItem key={year} value={String(year)}>
                    {year}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 165 }}>
              <InputLabel id="cava-sort-vintage-label">
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <SortIcon sx={{ fontSize: 15 }} />
                  <span>Ordenar</span>
                </Stack>
              </InputLabel>
              <Select
                labelId="cava-sort-vintage-label"
                id="cava-sort-vintage"
                value={sortOption}
                label="Ordenar"
                onChange={(e) => onSortChange(e.target.value as WineSortOption)}
                sx={{ bgcolor: '#121216', fontSize: '0.825rem' }}
              >
                <MenuItem value="default">Orden original</MenuItem>
                <MenuItem value="vintage-desc">Más recientes</MenuItem>
                <MenuItem value="vintage-asc">Más antiguas</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Stack>
      </Stack>
    </Box>
  );
}
