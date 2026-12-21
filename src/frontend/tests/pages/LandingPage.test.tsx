import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Landing from '@/pages/Landing';
import * as catalogApi from '@/features/dashboard/api/catalogApi';
import * as wineApi from '@/features/winery/api/wineApi';

vi.mock('@/features/auth', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    user: null,
  }),
}));

vi.mock('@/features/dashboard/api/catalogApi', async (importOriginal) => {
  const actual = await importOriginal<typeof catalogApi>();
  return {
    ...actual,
    getCatalogFeed: vi.fn(),
  };
});

vi.mock('@/features/winery/api/wineApi', async (importOriginal) => {
  const actual = await importOriginal<typeof wineApi>();
  return {
    ...actual,
    getWineVintages: vi.fn(),
  };
});

describe('Landing Page (/ - Espacio para Bodegas y Footer)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(catalogApi.getCatalogFeed).mockResolvedValue({
      blocks: [],
      pageNumber: 1,
      pageSize: 4,
      totalWineryBlocks: 0,
      hasMore: false,
      seed: 'test-seed',
    });
    vi.mocked(wineApi.getWineVintages).mockResolvedValue([]);
  });

  it('renderiza la franja rediseñada para bodegas con jerarquía secundaria y enlaces correctos', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );

    // Eyebrow y textos
    expect(screen.getByText(/Espacio para Bodegas y Productores/i)).toBeInTheDocument();
    expect(
      screen.getByText('¿Tenés una bodega o producís vinos en Argentina?')
    ).toBeInTheDocument();

    // Botón principal hacia /bodegas/registro
    const ctaButton = screen.getByRole('link', { name: /Registrar mi bodega/i });
    expect(ctaButton).toBeInTheDocument();
    expect(ctaButton.getAttribute('href')).toBe('/bodegas/registro');

    // Enlace secundario hacia /login
    const loginLink = screen.getByRole('link', { name: /¿Ya tenés cuenta\? Ingresar/i });
    expect(loginLink).toBeInTheDocument();
    expect(loginLink.getAttribute('href')).toBe('/login');

    // El enlace "Para Bodegas" no debe mostrarse en el navbar ni en el footer de la landing
    expect(screen.queryByRole('link', { name: /Para Bodegas/i })).not.toBeInTheDocument();
  });

  it('carga hasta 4 vinos reales aleatorios desde el feed público y abre el modal al hacer click', async () => {
    vi.mocked(catalogApi.getCatalogFeed).mockResolvedValue({
      blocks: [
        {
          id: 'winery-10',
          title: 'Bodega Aleanna',
          region: 'Mendoza',
          wineryId: 10,
          logoImageId: null,
          isCommunity: false,
          totalWines: 1,
          wines: [
            {
              id: 501,
              wineryId: 10,
              wineryNameText: null,
              wineryName: 'Bodega Aleanna',
              name: 'Gran Enemigo Real',
              description: 'Corte de Gualtallary.',
              wineType: 'Red',
              locationId: 1,
              regionName: 'Gualtallary, Mendoza',
              varietal: 'Cabernet Franc',
              vintage: 2021,
              imageId: null,
              imageUrl: null,
              sourceType: 'Official',
              duplicateOfWineId: null,
              averageRating: 4.8,
              reviewCount: 15,
            },
          ],
        },
      ],
      pageNumber: 1,
      pageSize: 4,
      totalWineryBlocks: 1,
      hasMore: false,
      seed: 'test-seed',
    });

    vi.mocked(wineApi.getWineVintages).mockResolvedValue([
      {
        id: 901,
        wineId: 501,
        year: 2021,
        alcoholContent: 13.8,
        servingTemperature: 16,
        agingAdvice: '15 meses en foudre',
        imageId: null,
        approvalStatus: 'Approved',
        uploadedByUserId: 1,
        registerDate: '2026-01-01',
        averageRating: 4.8,
        reviewCount: 15,
        grapes: [],
      },
    ]);

    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Gran Enemigo Real')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Gran Enemigo Real'));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('13.8% Vol.')).toBeInTheDocument();
    });
  });
});
