// Developer: Nawfal Aadil S (Co-Founder)
import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import type { Mood, Intent, MoodState, MoodResponse } from "@/types/happiness";
import { getMoodResponse } from "@/types/happiness";

const STORAGE_KEY = "hor_happiness_state";

const EMPTY_STATE: MoodState = {
  currentMood: null,
  currentIntent: null,
  lastUpdated: null,
  history: [],
};

function readStoredMood(): MoodState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<MoodState>;
    return {
      currentMood: parsed.currentMood ?? null,
      currentIntent: parsed.currentIntent ?? null,
      lastUpdated: parsed.lastUpdated ?? null,
      history: Array.isArray(parsed.history) ? parsed.history.slice(-50) : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

interface HappinessContextType {
  moodState: MoodState;
  moodResponse: MoodResponse | null;
  setMood: (mood: Mood) => void;
  setIntent: (intent: Intent | null) => void;
  clearMood: () => void;
  hasActiveMood: boolean;
}

const HappinessContext = createContext<HappinessContextType>({
  moodState: EMPTY_STATE,
  moodResponse: null,
  setMood: () => {},
  setIntent: () => {},
  clearMood: () => {},
  hasActiveMood: false,
});

export const useHappiness = () => useContext(HappinessContext);

export function HappinessProvider({ children }: { children: ReactNode }) {
  const [moodState, setMoodState] = useState<MoodState>(readStoredMood);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(moodState));
    } catch {
      // Non-fatal if storage restricted
    }
  }, [moodState]);

  const moodResponse = moodState.currentMood
    ? getMoodResponse(moodState.currentMood, moodState.currentIntent)
    : null;

  const setMood = useCallback((mood: Mood) => {
    setMoodState((prev) => ({
      ...prev,
      currentMood: mood,
      lastUpdated: new Date().toISOString(),
      history: [
        ...prev.history.slice(-49),
        { mood, intent: prev.currentIntent, timestamp: new Date().toISOString(), context: null },
      ],
    }));
  }, []);

  const setIntent = useCallback((intent: Intent | null) => {
    setMoodState((prev) => ({
      ...prev,
      currentIntent: intent,
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const clearMood = useCallback(() => {
    setMoodState((prev) => ({
      ...prev,
      currentMood: null,
      currentIntent: null,
      lastUpdated: null,
    }));
  }, []);

  return (
    <HappinessContext.Provider
      value={{
        moodState,
        moodResponse,
        setMood,
        setIntent,
        clearMood,
        hasActiveMood: moodState.currentMood !== null,
      }}
    >
      {children}
    </HappinessContext.Provider>
  );
}
