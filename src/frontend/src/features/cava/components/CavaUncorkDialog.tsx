import { useEffect, useState, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import RemoveIcon from '@mui/icons-material/Remove';
import WineBarIcon from '@mui/icons-material/WineBar';
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Rating,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { getMyVintageReview, type ReviewResponseDto } from '../../wines';
import { formatRating, normalizeRating } from '../../../lib/formatRating';
import type { CellarWine } from '../types';

export interface CavaUncorkConfirmPayload {
  wine: CellarWine;
  quantity: number;
  rating: number | null;
  tastingNotes: string;
  hasExistingReview: boolean;
}

interface CavaUncorkDialogProps {
  wine: CellarWine | null;
  userName?: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (payload: CavaUncorkConfirmPayload) => Promise<void> | void;
}

/**
 * CavaUncorkDialog Component
 * Modal minimalista de descorche exclusivo para /cava construido con MUI:
 * - Selector de cantidad de botellas a descontar del stock.
 * - Prueba piloto de <Rating precision={0.5} /> de MUI + valor numérico.
 * - Control de reseñas duplicadas: si el usuario ya calificó esta añada, muestra su
 *   reseña existente en modo solo lectura con el formato de WineDetailView.
 */
export default function CavaUncorkDialog({
  wine,
  userName,
  isSubmitting = false,
  onClose,
  onConfirm,
}: CavaUncorkDialogProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [rating, setRating] = useState<number | null>(null);
  const [tastingNotes, setTastingNotes] = useState<string>('');
  const [existingReview, setExistingReview] = useState<ReviewResponseDto | null>(null);
  const [isLoadingReview, setIsLoadingReview] = useState<boolean>(false);

  const maxUnits = Math.max(1, wine?.units ?? 1);
  const vintageId = wine?.wineVintageId ?? Number(wine?.id ? wine.id.replace('api-item-', '') : NaN);

  useEffect(() => {
    let isMounted = true;

    if (!wine || isNaN(vintageId) || vintageId <= 0 || typeof getMyVintageReview !== 'function') {
      return () => {
        isMounted = false;
      };
    }

    Promise.resolve()
      .then(() => {
        if (!isMounted) return null;
        setIsLoadingReview(true);
        return getMyVintageReview(vintageId);
      })
      .then((review) => {
        if (!isMounted) return;
        setExistingReview(review ?? null);
      })
      .catch(() => {
        if (!isMounted) return;
        setExistingReview(null);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingReview(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [wine, vintageId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!wine || isSubmitting) return;

    const normalizedRating =
      !existingReview && rating !== null && rating > 0 ? normalizeRating(rating) : null;

    await onConfirm({
      wine,
      quantity,
      rating: normalizedRating,
      tastingNotes: normalizedRating !== null ? tastingNotes.trim() : '',
      hasExistingReview: Boolean(existingReview),
    });
  };

  return (
    <Dialog
      open={Boolean(wine)}
      onClose={isSubmitting ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="cava-uncork-dialog-title"
      slotProps={{
        paper: {
          sx: {
            bgcolor: '#141417',
            borderRadius: 3,
            border: '1px solid rgba(255, 255, 255, 0.1)',
          },
        },
      }}
    >
      {wine && (
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle
            id="cava-uncork-dialog-title"
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 1.5,
              pb: 1.5,
              borderBottom: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                <WineBarIcon sx={{ fontSize: 16, color: 'secondary.main' }} />
                <Typography
                  variant="overline"
                  sx={{ color: 'secondary.main', letterSpacing: '0.14em' }}
                >
                  Registrar descorche
                </Typography>
              </Stack>
              <Typography variant="h4" sx={{ fontSize: '1.25rem', color: 'text.primary' }}>
                {wine.name}
                {wine.vintage ? ` · ${wine.vintage}` : ''}
              </Typography>
            </Box>

            <IconButton
              aria-label="Cerrar modal de descorche"
              onClick={onClose}
              disabled={isSubmitting}
              size="small"
              sx={{ color: 'text.secondary' }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={{ pt: 2.5, pb: 1.5 }}>
            <Stack spacing={2.5}>
              {/* Selector de cantidad de botellas a descontar */}
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 2,
                  bgcolor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      Botellas a descorchar
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      Stock disponible: {maxUnits} {maxUnits === 1 ? 'botella' : 'botellas'}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <IconButton
                      type="button"
                      size="small"
                      aria-label="Disminuir cantidad"
                      disabled={quantity <= 1 || isSubmitting}
                      onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                      sx={{
                        border: '1px solid rgba(255, 255, 255, 0.14)',
                        borderRadius: 1.5,
                      }}
                    >
                      <RemoveIcon fontSize="small" />
                    </IconButton>

                    <Typography
                      data-testid="uncork-quantity-value"
                      sx={{
                        minWidth: 28,
                        textAlign: 'center',
                        fontFamily: '"JetBrains Mono", monospace',
                        fontWeight: 700,
                        fontSize: '1rem',
                        color: 'text.primary',
                      }}
                    >
                      {quantity}
                    </Typography>

                    <IconButton
                      type="button"
                      size="small"
                      aria-label="Aumentar cantidad"
                      disabled={quantity >= maxUnits || isSubmitting}
                      onClick={() => setQuantity((prev) => Math.min(maxUnits, prev + 1))}
                      sx={{
                        border: '1px solid rgba(255, 255, 255, 0.14)',
                        borderRadius: 1.5,
                      }}
                    >
                      <AddIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
              </Box>

              {/* Sección de reseña / calificación */}
              {isLoadingReview ? (
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 1 }}>
                  <CircularProgress size={18} color="secondary" />
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Verificando tu historial de reseñas...
                  </Typography>
                </Stack>
              ) : existingReview ? (
                <Box
                  data-testid="existing-review-readonly"
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(251, 191, 36, 0.22)',
                  }}
                >
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: '#722f37',
                        color: '#fce7f3',
                        fontSize: '0.8rem',
                        fontFamily: 'serif',
                        fontWeight: 700,
                      }}
                    >
                      {(userName || existingReview.userName || 'T').charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: '#f5f5f5' }}>
                          Tu opinión
                        </Typography>
                        {wine.vintage > 0 && (
                          <Typography sx={{ fontSize: '0.7rem', fontFamily: 'monospace', color: '#a3a3a3' }}>
                            · Cosecha {wine.vintage}
                          </Typography>
                        )}
                      </Stack>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.25 }}>
                        <Rating
                          value={existingReview.rating}
                          precision={0.5}
                          readOnly
                          size="small"
                          sx={{
                            color: '#fbbf24',
                            '& .MuiRating-iconEmpty': { color: 'rgba(255,255,255,0.16)' },
                          }}
                        />
                        <Typography sx={{ fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 600, color: '#fcd34d' }}>
                          {formatRating(existingReview.rating)}
                        </Typography>
                      </Stack>
                    </Box>
                  </Stack>

                  {existingReview.comment && (
                    <Typography sx={{ mt: 1.5, fontSize: '0.875rem', color: '#d4d4d4', lineHeight: 1.6 }}>
                      {existingReview.comment}
                    </Typography>
                  )}

                  <Alert
                    severity="info"
                    variant="outlined"
                    sx={{
                      mt: 1.5,
                      py: 0.25,
                      fontSize: '0.75rem',
                      borderColor: 'rgba(255, 255, 255, 0.12)',
                      color: 'text.secondary',
                      '& .MuiAlert-icon': { color: 'secondary.main', fontSize: 18 },
                    }}
                  >
                    Ya calificaste esta añada previamente. El descorche descontará el stock sin duplicar tu reseña.
                  </Alert>
                </Box>
              ) : (
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', mb: 1 }}>
                      Tu puntuación (opcional)
                    </Typography>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Rating
                        name="cava-uncork-rating"
                        value={rating}
                        precision={0.5}
                        size="large"
                        disabled={isSubmitting}
                        onChange={(_, newValue) => setRating(newValue)}
                        sx={{
                          color: '#fbbf24',
                          '& .MuiRating-iconEmpty': { color: 'rgba(255,255,255,0.18)' },
                        }}
                      />
                      <Typography
                        data-testid="uncork-rating-numeric"
                        sx={{
                          fontFamily: '"JetBrains Mono", monospace',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          color: rating !== null && rating > 0 ? '#fcd34d' : 'text.secondary',
                        }}
                      >
                        {rating !== null && rating > 0 ? formatRating(rating) : 'Sin puntaje'}
                      </Typography>
                    </Stack>
                  </Box>

                  <TextField
                    label="Notas de cata / comentario"
                    placeholder="Aromas, textura, maridaje o impresiones..."
                    multiline
                    rows={3}
                    fullWidth
                    value={tastingNotes}
                    onChange={(e) => setTastingNotes(e.target.value)}
                    disabled={isSubmitting}
                    size="small"
                  />
                </Stack>
              )}
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 1 }}>
            <Button
              type="button"
              variant="text"
              onClick={onClose}
              disabled={isSubmitting}
              sx={{ color: 'text.secondary' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={isSubmitting}
              startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : <WineBarIcon />}
            >
              {isSubmitting ? 'Registrando...' : 'Confirmar descorche'}
            </Button>
          </DialogActions>
        </Box>
      )}
    </Dialog>
  );
}
