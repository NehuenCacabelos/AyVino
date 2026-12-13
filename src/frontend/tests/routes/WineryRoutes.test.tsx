import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, Outlet } from 'react-router-dom';
import { router as appRouter } from '@/routes/AppRoutes';

const mockUseAuth = vi.fn();

vi.mock('@/features/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/auth')>();
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
    ProtectedRoute: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

vi.mock('@/features/winery/components/WineryLayout', () => ({
  default: () => (
    <div>
      <span>Winery Layout Mock</span>
      <Outlet />
    </div>
  ),
}));

vi.mock('@/pages/WineryDashboardPage', () => ({
  default: () => <h1>Dashboard Bodega</h1>,
}));

vi.mock('@/pages/PairingPage', () => ({
  default: () => <h1>El Arte del Maridaje</h1>,
}));

describe('WineryRoutes - redirección de /maridaje', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirige a /bodega/dashboard cuando un usuario con rol Winery entra a /maridaje', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 10,
        username: 'bodega_test',
        email: 'bodega@test.com',
        role: 'Winery',
      },
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });

    const memoryRouter = createMemoryRouter(appRouter.routes, {
      initialEntries: ['/maridaje'],
    });

    render(<RouterProvider router={memoryRouter} />);

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/bodega/dashboard');
    });
    expect(await screen.findByRole('heading', { name: 'Dashboard Bodega' })).toBeInTheDocument();
  });
});
