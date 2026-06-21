import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { Mood, Intent, MoodState, MoodResponse } from "@/types/happiness";
import { getMoodResponse } from "@/types/happiness";

interface HappinessContextType {
  moodState: MoodState;
  moodResponse: MoodResponse | null;
  setMood: (mood: Mood) => void;
  setIntent: (intent: Intent | null) => void;
  clearMood: () => void;
  hasActiveMood: boolean;
}

const HappinessContext = createContext<HappinessContextType>({
  moodState: { currentMood: null, currentIntent: null, lastUpdated: null, history: [] },
  moodResponse: null,
  setMood: () => {},
  setIntent: () => {},
  clearMood: () => {},
  hasActiveMood: false,
});

export const useHappiness = () => useContext(HappinessContext);

export function HappinessProvider({ children }: { children: ReactNode }) {
  const [moodState, setMoodState] = useState<MoodState>({
    currentMood: null,
    currentIntent: null,
    lastUpdated: null,
    history: [],
  });

  const moodResponse = moodState.currentMood
    ? getMoodResponse(moodState.currentMood, moodState.currentIntent)
    : null;

  const setMood = useCallback((mood: Mood) => {
    setMoodState((prev) => ({
      ...prev,
      currentMood: mood,
      lastUpdated: new Date().toISOString(),
      history: [
        ...prev.history,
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