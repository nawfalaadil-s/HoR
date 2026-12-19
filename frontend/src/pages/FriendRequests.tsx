/**
 * Friend Requests Page
 * @route /friend-requests
 * Displays incoming connection requests with accept and decline actions.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { Users, Check, X, ArrowRight } from "lucide-react";
import type { FriendRequest } from "@/types";

export default function FriendRequests() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: incoming, isLoading: incomingLoading, isError: incomingError } = useQuery({
    queryKey: ["friend-requests", "incoming", user?.id],
    staleTime: 30_000,
    queryFn: async (): Promise<FriendRequest[]> => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("friend_requests")
        .select("id, sender_id, receiver_id, status, created_at, sender:profiles!sender_id(user_id, username, display_name, avatar_url)")
        .eq("receiver_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as FriendRequest[];
    },
    enabled: !!user,
  });

  const { data: outgoing, isLoading: outgoingLoading, isError: outgoingError } = useQuery({
    queryKey: ["friend-requests", "outgoing", user?.id],
    staleTime: 30_000,
    queryFn: async (): Promise<FriendRequest[]> => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("friend_requests")
        .select("id, sender_id, receiver_id, status, created_at, receiver:profiles!receiver_id(user_id, username, display_name, avatar_url)")
        .eq("sender_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as FriendRequest[];
    },
    enabled: !!user,
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["friend-requests"] });
    qc.invalidateQueries({ queryKey: ["friends-list"] });
    qc.invalidateQueries({ queryKey: ["friend-status"] });
  };

  const respond = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "accepted" | "rejected" }): Promise<void> => {
      const { error } = await supabase.from("friend_requests").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      toast.success(vars.status === "accepted" ? "Friend request accepted" : "Friend request declined");
      invalidateAll();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : "Failed to update request"),
  });

  const cancelSent = useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from("friend_requests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Pending request cancelled");
      invalidateAll();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : "Could not cancel request"),
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users size={22} className="text-primary" />
          <h1 className="text-xl font-bold">Friend Requests</h1>
          {incoming && incoming.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary text-black text-xs font-bold">
              {incoming.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => navigate("/friends")}
          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          View Friends <ArrowRight size={13} />
        </button>
      </div>

      {/* Incoming */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Received
        </h2>
        {incomingLoading && <p className="text-xs text-muted-foreground py-4">Loading…</p>}
        {incomingError && <p className="text-xs text-cosmic-terracotta py-4">Failed to load incoming requests.</p>}
        {!incomingLoading && !incomingError && (!incoming || incoming.length === 0) && (
          <p className="text-center text-muted-foreground py-8 text-sm">No incoming requests.</p>
        )}
        {incoming?.map((r) => (
          <div key={r.id} className="post-card p-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/profile/${r.sender_id}`)}
              className="flex items-center gap-3 flex-1 text-left"
            >
              <div className="w-10 h-10 rounded-full bg-primary/20 overflow-hidden shrink-0">
                {r.sender?.avatar_url ? (
                  <img src={r.sender.avatar_url} className="w-full h-full object-cover" alt={r.sender.username} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-primary font-bold">
                    {r.sender?.username?.[0]?.toUpperCase()}
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">{r.sender?.display_name || r.sender?.username}</p>
                <p className="text-xs text-muted-foreground">@{r.sender?.username}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => respond.mutate({ id: r.id, status: "accepted" })}
              disabled={respond.isPending}
              aria-label="Accept request"
              className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
            >
              <Check size={16} />
            </button>
            <button
              type="button"
              onClick={() => respond.mutate({ id: r.id, status: "rejected" })}
              disabled={respond.isPending}
              aria-label="Reject request"
              className="p-2 rounded-xl bg-red-400/10 text-red-400 hover:bg-red-400/20 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </section>

      {/* Outgoing */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Sent Requests
        </h2>
        {outgoingLoading && <p className="text-xs text-muted-foreground py-4">Loading…</p>}
        {outgoingError && <p className="text-xs text-cosmic-terracotta py-4">Failed to load sent requests.</p>}
        {!outgoingLoading && (!outgoing || outgoing.length === 0) && (
          <p className="text-center text-muted-foreground py-6 text-sm">No pending sent requests.</p>
        )}
        {outgoing?.map((r) => (
          <div key={r.id} className="post-card p-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/profile/${r.receiver_id}`)}
              className="flex items-center gap-3 flex-1 text-left"
            >
              <div className="w-10 h-10 rounded-full bg-primary/20 overflow-hidden shrink-0">
                {r.receiver?.avatar_url ? (
                  <img src={r.receiver.avatar_url} className="w-full h-full object-cover" alt={r.receiver.username} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-primary font-bold">
                    {r.receiver?.username?.[0]?.toUpperCase() || "?"}
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">{r.receiver?.display_name || r.receiver?.username || "Citizen"}</p>
                <p className="text-xs text-muted-foreground">@{r.receiver?.username || "user"} · Pending</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => cancelSent.mutate(r.id)}
              disabled={cancelSent.isPending}
              className="px-3 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:text-red-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
