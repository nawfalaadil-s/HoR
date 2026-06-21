import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useLike } from '@/hooks';

// Mock the supabase client
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(),
        })),
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(),
        })),
      })),
      insert: vi.fn(() => ({
        eq: vi.fn(),
      })),
    })),
    channel: vi.fn(() => ({
      on: vi.fn(() => ({
        subscribe: vi.fn(),
      })),
    })),
    removeChannel: vi.fn(),
  },
}));

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = createTestQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

describe('useLike', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with liked=false when no user', async () => {
    const { result } = renderHook(() => useLike('post-123'), { wrapper });
    expect(result.current.liked).toBe(false);
  });

  it('should toggle like state', async () => {
    const { result } = renderHook(() => useLike('post-123'), { wrapper });
    
    // Initial state
    expect(result.current.liked).toBe(false);
    
    // Toggle like
    act(() => {
      result.current.toggle();
    });
    
    // Should be true after toggle
    await waitFor(() => {
      expect(result.current.liked).toBe(true);
    });
  });
});