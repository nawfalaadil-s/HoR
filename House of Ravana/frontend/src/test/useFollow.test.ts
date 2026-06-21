import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFollow } from '@/hooks';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn(),
          })),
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

describe('useFollow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with isFollowing=false', async () => {
    const { result } = renderHook(() => useFollow('user-456'));
    expect(result.current.isFollowing).toBe(false);
  });

  it('should toggle follow state', async () => {
    const { result } = renderHook(() => useFollow('user-456'));
    
    expect(result.current.isFollowing).toBe(false);
    
    act(() => {
      result.current.toggle();
    });
    
    await expect(result.current.isFollowing).toBe(true);
  });

  it('should not allow following self', async () => {
    const { result } = renderHook(() => useFollow('self-user-id'));
    expect(result.current.isFollowing).toBe(false);
  });
});