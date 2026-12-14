import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { router } from '@/routes/AppRoutes';
import { ayvinoTheme } from '@/theme/ayvinoTheme';
import * as authModule from '@/features/auth';
import * as useMyWineryHook from '@/features/winery/hooks/useMyWinery';
import * as ratingsApi from '@/features/winery/api/ratingsApi';
import * as wineryCatalogHook from '@/features/winery/context/WineryCatalogContext';

const mockUseAuth = vi.fn();

vi.mock('@/features/auth/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/features/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof authModule>();
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
  };
});

vi.mock('@/features/winery/api/ratingsApi', () => ({
  getRatingsOverview: vi.fn(),
}));

describe('Ruta /bodega/puntajes', () => {
  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  beforeEach(() => {
    vi.clearAllMocks();

    vi.spyOn(useMyWineryHook, 'useMyWinery').mockReturnValue({
      winery: {
        id: 42,
        name: 'Bodega El Terruño',
        description: 'Historia centenaria.',
        locationId: 10,
        foundationYear: 1910,
        website: 'https://elterruno.com.ar',
        userId: 5,
        status: 'Approved',
        registerDate: '2026-01-01',
      },
      isLoading: false,
      error: null,
      isNotFound: false,
      isPending: false,
      isApproved: true,
      isRejected: false,
      reload: vi.fn(),
      updateLocalWinery: vi.fn(),
    });

    vi.spyOn(wineryCatalogHook, 'useWineryCatalog').mockReturnValue({
      catalog: null,
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });
  });

  it('renderiza WineryRatingsPage para una bodega autenticada', async () => {
    mockUseAuth.mockReturnValue({
      user: { id: 5, username: 'bodega_terruno', email: 'hola@terruno.com', role: 'Winery' },
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });

    vi.mocked(ratingsApi.getRatingsOverview).mockResolvedValue({
      summary: { averageRating: 4.5, totalReviews: 8, reviewsLast30Days: 3, reviewedWines: 2 },
      distribution: [
        { stars: 5, count: 5 },
        { stars: 4, count: 2 },
        { stars: 3, count: 1 },
        { stars: 2, count: 0 },
        { stars: 1, count: 0 },
      ],
      reviewsByWeek: [{ weekStart: '2026-12-07', count: 3 }],
      topRated: [],
      mostReviewed: [],
      latestReviews: [],
      mostInCellars: [],
    });

    const memoryRouter = createMemoryRouter(router.routes, {
      initialEntries: ['/bodega/puntajes'],
    });

    render(
      <ThemeProvider theme={ayvinoTheme}>
        <RouterProvider router={memoryRouter} />
      </ThemeProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Puntajes y reseñas' }, { timeout: 10000 }),
    ).toBeInTheDocument();
  }, 15000);
});
