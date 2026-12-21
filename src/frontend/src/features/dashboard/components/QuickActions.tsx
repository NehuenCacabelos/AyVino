import { useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';

interface QuickActionsProps {
  /** Valor controlado opcional del término de búsqueda */
  value?: string;
  /** Callback en tiempo real al escribir o limpiar */
  onSearch?: (query: string) => void;
  /** Callback opcional al presionar Enter */
  onSubmit?: (query: string) => void;
}

/**
 * QuickActions Component (Buscador Minimalista · Material UI)
 * Barra de búsqueda limpia y respirada compuesta con TextField + InputAdornment + IconButton de MUI.
 * Sin selectores redundantes ni popovers que tapen la grilla inferior: el filtrado se refleja en vivo en #catalogo.
 */
export default function QuickActions({
  value: controlledValue,
  onSearch,
  onSubmit,
}: QuickActionsProps) {
  const [internalQuery, setInternalQuery] = useState('');
  const query = controlledValue ?? internalQuery;

  const handleChange = (nextValue: string) => {
    if (controlledValue === undefined) {
      setInternalQuery(nextValue);
    }
    onSearch?.(nextValue);
  };

  const handleClear = () => {
    handleChange('');
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit?.(query);
    onSearch?.(query);
  };

  return (
    <Box
      component="form"
      role="search"
      onSubmit={handleFormSubmit}
      sx={{ width: '100%', maxWidth: 680, mx: 'auto' }}
    >
      <TextField
        id="wine-search"
        variant="outlined"
        fullWidth
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Buscar por vino, bodega, cepa, región o año..."
        autoComplete="off"
        slotProps={{
          htmlInput: {
            autoComplete: 'off',
            'aria-label': 'Buscar por vino, bodega, cepa, región o año',
          },
          input: {
            startAdornment: (
              <InputAdornment position="start" sx={{ mr: 1 }}>
                <SearchIcon
                  sx={{ fontSize: 20, color: '#a8a29e' }}
                  aria-hidden="true"
                />
              </InputAdornment>
            ),
            endAdornment:
              query.length > 0 ? (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    size="small"
                    aria-label="Limpiar búsqueda"
                    onClick={handleClear}
                    sx={{
                      color: '#a8a29e',
                      '&:hover': {
                        color: '#f5f5f4',
                        bgcolor: 'rgba(255, 255, 255, 0.08)',
                      },
                    }}
                  >
                    <CloseIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </InputAdornment>
              ) : null,
          },
        }}
        sx={{
          '& .MuiOutlinedInput-root': {
            height: { xs: 48, sm: 52 },
            borderRadius: '9999px',
            bgcolor: 'rgba(24, 24, 28, 0.82)',
            backdropFilter: 'blur(14px)',
            color: '#f5f5f4',
            px: 1.5,
            boxShadow: '0 12px 32px -14px rgba(0, 0, 0, 0.6)',
            transition:
              'border-color 180ms ease, background-color 180ms ease, box-shadow 180ms ease',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: 'rgba(255, 255, 255, 0.11)',
              borderWidth: '1px',
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: 'rgba(255, 255, 255, 0.2)',
            },
            '&.Mui-focused': {
              bgcolor: 'rgba(28, 28, 34, 0.96)',
              boxShadow: '0 14px 36px -14px rgba(114, 47, 55, 0.45)',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: 'rgba(244, 63, 94, 0.45)',
              borderWidth: '1px',
            },
          },
          '& .MuiOutlinedInput-input': {
            py: 1.25,
            fontSize: { xs: '0.88rem', sm: '0.95rem' },
            outline: 'none',
            '&::placeholder': {
              color: '#78716c',
              opacity: 1,
            },
          },
        }}
      />
    </Box>
  );
}
