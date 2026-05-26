import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Users, Check, X } from "lucide-react";
import type { FriendRequest } from "@/types";

export default function FriendRequests() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: requests } = useQuery({
    queryKey: ["friend-requests", user?.id],
    staleTime: 30_000,
    queryFn: async (): Promise<FriendRequest[]> => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("friend_requests")
        .select("*, sender:profiles!sender_id(username, display_name, avatar_url)")
        .eq("receiver_id", user.id)
        .eq("status", "pending");
      if (error) throw error;
      return (data ?? []) as FriendRequest[];
    },
    enabled: !!user,
  });

  const respond = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "accepted" | "rejected" }): Promise<void> => {
      const { error } = await supabase.from("friend_requests").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friend-requests"] }),
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center gap-2 mb-6">
        <Users size={22} className="text-primary" />
        <h1 className="text-xl font-bold">Friend Requests</h1>
        {requests && requests.length > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-primary text-black text-xs font-bold">{requests.length}</span>
        )}
      </div>
      {requests?.length === 0 && (
        <p className="text-center text-muted-foreground py-16 text-sm">No pending requests.</p>
      )}
      <div className="space-y-3">
        {requests?.map(r => (
          <div key={r.id} className="post-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 overflow-hidden shrink-0">
              {r.sender?.avatar_url
                ? <img src={r.sender.avatar_url} className="w-full h-full object-cover" alt="" />
                : <div className="w-full h-full flex items-center justify-center text-primary font-bold">
                    {r.sender?.username?.[0]?.toUpperCase()}
                  </div>}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{r.sender?.display_name || r.sender?.username}</p>
              <p className="text-xs text-muted-foreground">@{r.sender?.username}</p>
            </div>
            <button onClick={() => respond.mutate({ id: r.id, status: "accepted" })}
              disabled={respond.isPending} aria-label="Accept request"
              className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
              <Check size={16} />
            </button>
            <button onClick={() => respond.mutate({ id: r.id, status: "rejected" })}
              disabled={respond.isPending} aria-label="Reject request"
              className="p-2 rounded-xl bg-red-400/10 text-red-400 hover:bg-red-400/20 transition-colors">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
