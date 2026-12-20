import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Box, Button, Stack, Typography } from '@mui/material';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

// Configuración de íconos de Leaflet en Vite
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export interface WineryReadOnlyMapProps {
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string;
  address?: string | null;
  className?: string;
}

/**
 * Componente de mapa interactivo para el perfil de la bodega.
 * Si cuenta con coordenadas, muestra el pin en OpenStreetMap con zoom/arrastre
 * y un acceso directo gratuito para abrir la ubicación en Google Maps.
 */
export default function WineryReadOnlyMap({
  latitude,
  longitude,
  locationLabel = 'Argentina',
  address,
  className,
}: WineryReadOnlyMapProps) {
  const hasCoordinates =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude);

  if (hasCoordinates) {
    const lat = Number(latitude);
    const lon = Number(longitude);
    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;

    return (
      <Box
        data-testid="winery-map-container"
        className={className}
        sx={{
          borderRadius: 3,
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          bgcolor: '#121015',
        }}
      >
        <Box sx={{ width: '100%', height: { xs: 208, sm: 232 }, position: 'relative' }}>
          <MapContainer
            key={`${lat},${lon}`}
            center={[lat, lon]}
            zoom={13}
            scrollWheelZoom={false}
            dragging={true}
            touchZoom={true}
            doubleClickZoom={true}
            zoomControl={true}
            attributionControl={true}
            style={{ width: '100%', height: '100%', zIndex: 0 }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[lat, lon]} />
          </MapContainer>
        </Box>

        <Stack
          spacing={1}
          sx={{
            px: 1.75,
            py: 1.25,
            bgcolor: '#121015',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          {address && (
            <Typography
              variant="caption"
              sx={{
                color: 'grey.200',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 0.75,
                lineHeight: 1.4,
              }}
            >
              <LocationOnOutlinedIcon sx={{ fontSize: 15, color: 'primary.light', mt: '1px', flexShrink: 0 }} />
              <span>{address}</span>
            </Typography>
          )}

          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Typography
              variant="caption"
              noWrap
              sx={{
                fontFamily: 'monospace',
                fontSize: 11,
                color: 'grey.400',
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
              }}
            >
              {!address && (
                <LocationOnOutlinedIcon sx={{ fontSize: 14, color: 'primary.light', flexShrink: 0 }} />
              )}
              <span>{locationLabel}</span>
            </Typography>

            <Button
              component="a"
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="small"
              variant="outlined"
              endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
              sx={{
                flexShrink: 0,
                fontSize: 11,
                py: 0.35,
                px: 1.1,
                borderColor: 'rgba(255,255,255,0.16)',
                color: 'grey.200',
                textTransform: 'none',
                '&:hover': {
                  borderColor: 'rgba(255,255,255,0.35)',
                  bgcolor: 'rgba(255,255,255,0.05)',
                },
              }}
            >
              Ver en Google Maps
            </Button>
          </Stack>
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      data-testid="winery-map-fallback"
      className={className}
      sx={{
        p: 3,
        borderRadius: 3,
        bgcolor: 'rgba(18, 16, 21, 0.6)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 140,
        gap: 1,
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: '50%',
          bgcolor: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LocationOnOutlinedIcon sx={{ fontSize: 20, color: 'primary.light' }} />
      </Box>
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.200' }}>
          {locationLabel}
        </Typography>
        {address && (
          <Typography variant="caption" sx={{ color: 'grey.300', display: 'block', mt: 0.5 }}>
            {address}
          </Typography>
        )}
        <Typography variant="caption" sx={{ color: 'grey.500', display: 'block', mt: 0.5 }}>
          Esta bodega no tiene coordenadas geográficas exactas registradas.
        </Typography>
      </Box>
    </Box>
  );
}
