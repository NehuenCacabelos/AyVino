import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import WineryReadOnlyMap from '@/features/winery/components/WineryReadOnlyMap';
import RegionPicker from '@/features/winery/components/RegionPicker';
import * as locationApi from '@/features/winery/api/locationApi';
import type { ResolvedLocationResponseDto } from '@/features/winery/types';

let lastMapContainerProps: Record<string, unknown> | null = null;

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children, ...props }: { children: ReactNode } & Record<string, unknown>) => {
    lastMapContainerProps = props;
    return <div data-testid="mock-leaflet-map">{children}</div>;
  },
  TileLayer: () => <div data-testid="mock-tile-layer" />,
  Marker: () => <div data-testid="mock-marker" />,
  useMap: () => ({
    panTo: vi.fn(),
    setView: vi.fn(),
    getZoom: () => 13,
  }),
  useMapEvents: () => null,
}));

describe('WineryReadOnlyMap (mapa interactivo y enlace a Google Maps)', () => {
  beforeEach(() => {
    lastMapContainerProps = null;
  });

  it('habilita arrastre/zoom, muestra dirección y link gratuito a Google Maps', () => {
    render(
      <WineryReadOnlyMap
        latitude={-33.0421}
        longitude={-68.8912}
        locationLabel="Luján de Cuyo, Mendoza"
        address="Ruta Provincial 15 km 32, Agrelo"
      />,
    );

    expect(screen.getByTestId('winery-map-container')).toBeInTheDocument();
    expect(lastMapContainerProps?.dragging).toBe(true);
    expect(lastMapContainerProps?.zoomControl).toBe(true);
    expect(screen.getByText('Ruta Provincial 15 km 32, Agrelo')).toBeInTheDocument();

    const googleMapsLink = screen.getByRole('link', { name: /ver en google maps/i });
    expect(googleMapsLink).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=-33.0421,-68.8912',
    );
    expect(googleMapsLink).toHaveAttribute('target', '_blank');
  });

  it('muestra fallback elegante con dirección cuando no hay coordenadas', () => {
    render(
      <WineryReadOnlyMap
        latitude={null}
        longitude={null}
        locationLabel="Cafayate, Salta"
        address="Ruta Nacional 40 km 4340"
      />,
    );

    expect(screen.getByTestId('winery-map-fallback')).toBeInTheDocument();
    expect(screen.getByText('Cafayate, Salta')).toBeInTheDocument();
    expect(screen.getByText('Ruta Nacional 40 km 4340')).toBeInTheDocument();
  });
});

describe('RegionPicker (búsqueda automática de dirección sin API key)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('busca la dirección en Nominatim, ubica el pin y resuelve la región en Georef', async () => {
    vi.spyOn(locationApi, 'searchAddressSuggestions').mockResolvedValue([
      {
        id: 'osm-1',
        displayName: 'Ruta 15 km 32, Agrelo, Luján de Cuyo, Mendoza, Argentina',
        latitude: -33.1125,
        longitude: -68.9211,
      },
    ]);

    const resolvedMock: ResolvedLocationResponseDto = {
      locationId: 12,
      stateId: 13,
      stateName: 'Mendoza',
      regionId: 12,
      regionName: 'Luján de Cuyo',
      municipalityName: 'Agrelo',
    };
    vi.spyOn(locationApi, 'resolveLocation').mockResolvedValue(resolvedMock);

    const handleChange = vi.fn();
    render(<RegionPicker onChange={handleChange} />);

    const addressInput = screen.getByLabelText('Dirección de la bodega');
    fireEvent.change(addressInput, { target: { value: 'Ruta 15 km 32, Agrelo' } });

    const locateBtn = screen.getByRole('button', { name: /ubicar/i });
    fireEvent.click(locateBtn);

    await waitFor(() => {
      expect(locationApi.searchAddressSuggestions).toHaveBeenCalledWith('Ruta 15 km 32, Agrelo');
      expect(locationApi.resolveLocation).toHaveBeenCalledWith(-33.1125, -68.9211);
      expect(handleChange).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'map',
          latitude: -33.1125,
          longitude: -68.9211,
          locationId: 12,
          address: 'Ruta 15 km 32, Agrelo, Luján de Cuyo, Mendoza, Argentina',
          regionName: 'Luján de Cuyo',
          stateName: 'Mendoza',
        }),
      );
    });
  });
});
