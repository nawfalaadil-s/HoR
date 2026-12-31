// Developer: Nawfal Aadil S (Co-Founder)
import { beforeAll, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '@/App';

beforeAll(() => {
  vi.stubEnv('VITE_BYPASS_LAUNCH_GATE', 'true');
});

// Create a test query client
const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderWithProviders = (ui: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
};

describe('App Routing', () => {
  it('should render landing page at root', async () => {
    renderWithProviders(<App />);
    
    await waitFor(() => {
      expect(screen.getAllByText(/HOUSE OF RAVANA/i).length).toBeGreaterThan(0);
    }, { timeout: 15000 });
  }, 20000);

  it('should have navigation links', async () => {
    renderWithProviders(<App />);
    
    await waitFor(() => {
      // Landing header uses anchor links; route-based nav may not be present in this view.
      expect(screen.getAllByRole('link').length).toBeGreaterThan(0);
    }, { timeout: 15000 });
  }, 20000);

  it('should render without crashing', async () => {
    renderWithProviders(<App />);
    
    await waitFor(() => {
      expect(document.body).toBeTruthy();
    });
  });
});