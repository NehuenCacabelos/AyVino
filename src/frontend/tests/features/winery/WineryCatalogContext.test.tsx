import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WineryCatalogProvider, useWineryCatalog } from '@/features/winery/context/WineryCatalogContext';
import { WineryProvider } from '@/features/winery/context/WineryContext';
import * as wineryCatalogApi from '@/features/winery/api/wineryCatalogApi';
import type { WineryCatalogResponseDto, WineryResponseDto } from '@/features/winery/types';

vi.mock('@/features/winery/api/wineryCatalogApi', () => ({
  getMyCatalog: vi.fn(),
}));

const mockWinery: WineryResponseDto = {
  id: 10,
  name: 'Luigi Bosca',
  description: null,
  locationId: 1,
  foundationYear: 1901,
  website: null,
  userId: 5,
  status: 'Pending',
  registerDate: '2026-01-01',
};

function CatalogConsumer() {
  const { catalog, isLoading, reload } = useWineryCatalog();
  return (
    <div>
      <span data-testid="loading-state">{isLoading ? 'loading' : 'ready'}</span>
      <span data-testid="labels-count">{catalog?.totals.labels ?? 0}</span>
      <ul>
        {(catalog?.wines ?? []).map((w) => (
          <li key={w.id}>{w.name}</li>
        ))}
      </ul>
      <button type="button" onClick={() => void reload()}>
        Reload catalog
      </button>
    </div>
  );
}

describe('WineryCatalogContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('refreshes catalog data silently when reload() is called after adding a new wine', async () => {
    const initialCatalog: WineryCatalogResponseDto = {
      wineryId: 10,
      wineryStatus: 'Pending',
      totals: {
        labels: 1,
        vintages: 1,
        vintagesApproved: 1,
        vintagesPending: 0,
        vintagesRejected: 0,
        labelsIncomplete: 0,
      },
      hasMore: false,
      wines: [
        {
          id: 101,
          name: 'De Sangre Malbec',
          description: null,
          wineType: 'Red',
          sourceType: 'Official',
          averageRating: null,
          reviewCount: 0,
          vintages: [],
          missingData: [],
          isComplete: true,
        },
      ],
    };

    const updatedCatalog: WineryCatalogResponseDto = {
      ...initialCatalog,
      totals: {
        ...initialCatalog.totals,
        labels: 2,
        vintages: 2,
        vintagesApproved: 2,
      },
      wines: [
        ...initialCatalog.wines,
        {
          id: 102,
          name: 'Finca Los Nobles',
          description: null,
          wineType: 'Red',
          sourceType: 'Official',
          averageRating: null,
          reviewCount: 0,
          vintages: [],
          missingData: [],
          isComplete: true,
        },
      ],
    };

    vi.mocked(wineryCatalogApi.getMyCatalog)
      .mockResolvedValueOnce(initialCatalog)
      .mockResolvedValueOnce(updatedCatalog);

    render(
      <WineryProvider
        value={{
          winery: mockWinery,
          isLoading: false,
          error: null,
          isNotFound: false,
          isPending: true,
          isApproved: false,
          isRejected: false,
          reload: vi.fn().mockResolvedValue(undefined),
          updateLocalWinery: vi.fn(),
        }}
      >
        <WineryCatalogProvider>
          <CatalogConsumer />
        </WineryCatalogProvider>
      </WineryProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('labels-count')).toHaveTextContent('1');
      expect(screen.getByText('De Sangre Malbec')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /reload catalog/i }));

    // Silent refresh keeps ready state while updating to the newly created wine
    expect(screen.getByTestId('loading-state')).toHaveTextContent('ready');

    await waitFor(() => {
      expect(screen.getByTestId('labels-count')).toHaveTextContent('2');
      expect(screen.getByText('Finca Los Nobles')).toBeInTheDocument();
    });
  });
});
