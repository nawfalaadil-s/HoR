import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '@/App';

// Create a test query client
const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const renderWithProviders = (ui: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {ui}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('App Routing', () => {
  it('should render landing page at root', async () => {
    renderWithProviders(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/HOUSE OF RAVANA/i)).toBeTruthy();
    });
  });

  it('should have navigation links', async () => {
    renderWithProviders(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/Home/i)).toBeTruthy();
      expect(screen.getByText(/Explore/i)).toBeTruthy();
    });
  });

  it('should render without crashing', async () => {
    renderWithProviders(<App />);
    
    await waitFor(() => {
      expect(document.body).toBeTruthy();
    });
  });
});