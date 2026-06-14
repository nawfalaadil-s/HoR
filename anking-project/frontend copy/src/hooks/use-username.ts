import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { generateUsername, generateUsernames, validateUsername } from "@/lib/username";
import { useAuth } from "@/contexts/AuthContext";
import type { UsernameOptions } from "@/lib/username";

interface UsernameState {
  suggestions: string[];
  checking: boolean;
  available: boolean | null;
  error: string | null;
}

/**
 * Hook for username availability checking, generation, and change
 */
export function useUsername() {
  const { user, refreshProfile } = useAuth();
  const [state, setState] = useState<UsernameState>({
    suggestions: [],
    checking: false,
    available: null,
    error: null,
  });

  // ─── DB availability check ──────────────────────────────────────────────
  const checkAvailability = useCallback(async (username: string): Promise<boolean> => {
    const validation = validateUsername(username);
    if (!validation.valid) {
      setState(prev => ({ ...prev, available: false, error: validation.reason || null }));
      return false;
    }

    setState(prev => ({ ...prev, checking: true, error: null }));
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("username", username)
        .maybeSingle();

      const available = !error && !data;
      setState(prev => ({ ...prev, available, checking: false }));
      return available;
    } catch {
      setState(prev => ({ ...prev, available: null, checking: false }));
      return false;
    }
  }, []);

  // ─── Generate suggestions (with DB dedup) ───────────────────────────────
  const generateSuggestions = useCallback(async (count = 5, options?: UsernameOptions) => {
    setState(prev => ({ ...prev, checking: true, error: null }));

    const candidates = generateUsernames(count * 3, options);
    const available: string[] = [];

    for (const candidate of candidates) {
      if (available.length >= count) break;
      try {
        const { data } = await supabase
          .from("profiles")
          .select("user_id")
          .eq("username", candidate)
          .maybeSingle();
        if (!data) available.push(candidate);
      } catch {
        // skip failed checks
      }
    }

    setState(prev => ({
      ...prev,
      suggestions: available.slice(0, count),
      checking: false,
    }));

    return available.slice(0, count);
  }, []);

  // ─── Change username ────────────────────────────────────────────────────
  const changeUsername = useCallback(async (newUsername: string): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: "Not authenticated" };

    const validation = validateUsername(newUsername);
    if (!validation.valid) return { success: false, error: validation.reason };

    // Check availability
    const available = await checkAvailability(newUsername);
    if (!available) return { success: false, error: "Username is taken or invalid" };

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ username: newUsername })
        .eq("user_id", user.id);

      if (error) return { success: false, error: error.message };

      await refreshProfile();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to update username" };
    }
  }, [user, checkAvailability, refreshProfile]);

  // ─── Generate a single guaranteed-unique username for signup ────────────
  const getUniqueUsername = useCallback(async (options?: UsernameOptions): Promise<string | null> => {
    for (let attempt = 0; attempt < 20; attempt++) {
      const candidate = generateUsername(options);
      if (validateUsername(candidate).valid) {
        try {
          const { data } = await supabase
            .from("profiles")
            .select("user_id")
            .eq("username", candidate)
            .maybeSingle();
          if (!data) return candidate;
        } catch {
          // continue to next candidate
        }
      }
    }
    // Fallback: noun + large random number
    return `${generateUsername({ style: "noun-number" })}${Math.floor(Math.random() * 10000)}`;
  }, []);

  return {
    ...state,
    checkAvailability,
    generateSuggestions,
    changeUsername,
    getUniqueUsername,
  };
}