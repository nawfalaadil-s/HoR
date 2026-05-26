// ─── Profile.tsx ───────────────────────────────
import { useAuth } from "@/contexts/AuthContext";
import { useUserPosts } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { Edit3, Heart } from "lucide-react";

export default function Profile() {
  const { profile } = useAuth();
  const { data: posts } = useUserPosts(profile?.user_id);
  const navigate = useNavigate();

  if (!profile) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 overflow-hidden border-2 border-primary/30">
            {profile.avatar_url
              ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
              : <div className="w-full h-full flex items-center justify-center text-primary text-2xl font-bold">{profile.username[0].toUpperCase()}</div>
            }
          </div>
          <div>
            <h1 className="text-xl font-bold">{profile.display_name || profile.username}</h1>
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
            {profile.bio && <p className="text-sm mt-1 max-w-xs">{profile.bio}</p>}
          </div>
        </div>
        <button onClick={() => navigate("/settings/profile")}
          className="p-2 rounded-xl border border-border/50 hover:bg-muted transition-colors">
          <Edit3 size={16} />
        </button>
      </div>

      {/* Stats */}
      <div className="flex gap-6 mb-6 text-center">
        {[
          { label: "Posts",     val: profile.posts_count },
          { label: "Followers", val: profile.followers_count, to: `/followers/${profile.user_id}` },
          { label: "Following", val: profile.following_count },
        ].map(({ label, val, to }) => (
          <button key={label} onClick={() => to && navigate(to)} className={`flex flex-col ${to ? "cursor-pointer hover:text-primary" : ""} transition-colors`}>
            <span className="text-xl font-bold">{val}</span>
            <span className="text-xs text-muted-foreground">{label}</span>
          </button>
        ))}
      </div>

      {/* Posts */}
      <div className="space-y-3">
        <h2 className="font-semibold">Posts</h2>
        {posts?.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">No posts yet.</p>}
        {posts?.map(post => (
          <div key={post.id} className="post-card p-4 text-sm">
            <p className="leading-relaxed mb-2">{post.content}</p>
            <div className="flex items-center gap-3 text-muted-foreground text-xs">
              <span className="flex items-center gap-1"><Heart size={12} /> {post.likes_count}</span>
              <span>{formatRelativeTime(post.created_at)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
