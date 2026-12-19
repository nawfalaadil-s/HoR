// Developer: Nawfal Aadil S (Co-Founder)
import { afterEach, describe, expect, it, vi } from "vitest";
import { getRelationships } from "@/services/onboardingApi";

const SUPABASE_USER_ID = "7f6c0f2e-3a4b-4c5d-8e9f-0123456789ab";

describe("getRelationships", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("passes the authenticated Supabase user id through to the relationships endpoint", async () => {
    const relationships = [
      {
        id: "relationship-1",
        partner_id: 2,
        partner_username: "cassie",
        partner_display_name: "Cassie",
        partner_avatar_url: null,
        relationship_type: "companion",
        trust_level: "friend",
        trust_score: 42,
        total_interactions: 3,
        times_helped_each_other: 1,
        collaborations_completed: 0,
        last_interaction: null,
        is_mutual: true,
        created_at: "2026-01-01T00:00:00.000Z",
      },
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ relationships }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await getRelationships(SUPABASE_USER_ID);

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/cassie/relationships?user_id=${SUPABASE_USER_ID}`,
      expect.objectContaining({ headers: expect.any(Object) }),
    );
    expect(result).toEqual(relationships);
  });
});
