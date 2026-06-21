import { useNotifications } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import { Bell, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Notification } from "@/types";

const TYPE_ICONS: Record<Notification["type"], string> = {
  like: "❤️", comment: "💬", friend_request: "👥", follow: "➕", mention: "📣",
};

const TYPE_TEXT: Record<Notification["type"], string> = {
  like: "appreciated your creation",
  comment: "responded to your creation",
  friend_request: "wants to connect with you",
  follow: "added you as a companion",
  mention: "referenced you",
};

export default function Notifications() {
  const { data, isLoading, unreadCount, markAllRead } = useNotifications();
  const navigate = useNavigate();

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Bell size={22} className="text-primary" />
          <h1 className="text-xl font-bold">Notifications</h1>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary text-black text-xs font-bold">{unreadCount}</span>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors">
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      {isLoading && Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-3 p-4 rounded-xl">
          <div className="skeleton w-9 h-9 rounded-full shrink-0" />
          <div className="flex-1 space-y-2"><div className="skeleton h-3 w-3/4" /><div className="skeleton h-2 w-1/3" /></div>
        </div>
      ))}

      {!isLoading && !data?.length && (
        <div className="text-center py-16 text-muted-foreground">
          <Bell size={32} className="mx-auto mb-3 opacity-30" />
          <p>No notifications yet.</p>
        </div>
      )}

      <div className="space-y-1">
        {data?.map(n => (
          <div key={n.id}
            className={`flex items-start gap-3 p-3 rounded-xl transition-colors cursor-pointer ${!n.read ? "bg-primary/5 border border-primary/10" : "hover:bg-muted"}`}
            onClick={() => n.post_id && navigate("/home")}
            role="button" aria-label={`Notification: ${TYPE_TEXT[n.type]}`}>
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full bg-muted overflow-hidden">
                {n.actor?.avatar_url
                  ? <img src={n.actor.avatar_url} className="w-full h-full object-cover" alt="" />
                  : <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">
                      {n.actor?.username?.[0]?.toUpperCase()}
                    </div>}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 text-sm leading-none">{TYPE_ICONS[n.type]}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm leading-snug">
                <span className="font-semibold">@{n.actor?.username}</span>{" "}{TYPE_TEXT[n.type]}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{formatRelativeTime(n.created_at)}</p>
            </div>
            {!n.read && <span className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />}
          </div>
        ))}
      </div>
    </div>
  );
}
