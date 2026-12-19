// Developer: Nawfal Aadil S (Co-Founder)
import { supabase } from "@/services/supabaseClient";

export interface GameXpResult {
  attemptedXp: number;
  awardedXp: number;
  status: "awarded" | "already_awarded" | "cooldown" | "daily_cap" | "unconfirmed";
  message: string;
}

export function createGameSessionId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function findSessionAward(userId: string, sessionId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from("xp_transactions")
    .select("xp_awarded")
    .eq("user_id", userId)
    .eq("action_type", "game")
    .eq("reference_id", sessionId)
    .maybeSingle();

  if (error) return null;
  return typeof data?.xp_awarded === "number" ? data.xp_awarded : null;
}

export async function submitGameXp(
  userId: string,
  gameName: "snake" | "memory" | "trivia" | "simon" | "runner" | "goat" | "goose" | "meme",
  attemptedXp: number,
  sessionId: string,
): Promise<GameXpResult> {
  if (attemptedXp <= 0) {
    return {
      attemptedXp,
      awardedXp: 0,
      status: "unconfirmed",
      message: "No XP was attempted for this round.",
    };
  }

  try {
    const rpcGameName =
      gameName === "simon" ? "memory"
      : gameName === "runner" || gameName === "goat" ? "snake"
      : gameName === "goose" || gameName === "meme" ? "trivia"
      : gameName;
    const { error } = await supabase.rpc("award_game_xp", {
      p_user_id: userId,
      p_game_name: rpcGameName,
      p_score: attemptedXp,
      p_session_id: sessionId,
    });

    if (!error) {
      const awardedXp = await findSessionAward(userId, sessionId);
      if (awardedXp !== null) {
        return {
          attemptedXp,
          awardedXp,
          status: "awarded",
          message: `${awardedXp} XP awarded.`,
        };
      }

      return {
        attemptedXp,
        awardedXp: 0,
        status: "daily_cap",
        message: "Attempted XP was not awarded because the daily 500 XP game limit is reached.",
      };
    }

    const confirmedXp = await findSessionAward(userId, sessionId);
    if (confirmedXp !== null) {
      return {
        attemptedXp,
        awardedXp: confirmedXp,
        status: "already_awarded",
        message: `${confirmedXp} XP was already awarded for this round.`,
      };
    }

    const message = error.message?.toLowerCase() ?? "";
    if (message.includes("cooldown")) {
      return {
        attemptedXp,
        awardedXp: 0,
        status: "cooldown",
        message: "XP was not awarded: the 10-second game cooldown is active.",
      };
    }

    return {
      attemptedXp,
      awardedXp: 0,
      status: "unconfirmed",
      message: "XP award could not be confirmed. Retry this result; it is protected against duplicate awards.",
    };
  } catch {
    const confirmedXp = await findSessionAward(userId, sessionId);
    if (confirmedXp !== null) {
      return {
        attemptedXp,
        awardedXp: confirmedXp,
        status: "already_awarded",
        message: `${confirmedXp} XP was already awarded for this round.`,
      };
    }
    return {
      attemptedXp,
      awardedXp: 0,
      status: "unconfirmed",
      message: "XP award could not be confirmed. Retry this result; it is protected against duplicate awards.",
    };
  }
}
