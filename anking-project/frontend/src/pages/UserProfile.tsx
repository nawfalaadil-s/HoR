import { useState } from "react";
import { useParams } from "react-router-dom";
import { useProfile, useUserPosts, useFollow } from "@/hooks";
import { useAuth } from "@/contexts/AuthContext";
import { formatRelativeTime } from "@/lib/utils";
import { Heart, Flag } from "lucide-react";
import ReportModal from "@/components/ReportModal";
import type { Post } from "@/types";

export default function UserProfile() {
  const { userId }  = useParams<{ userId: string }>();
  const { user }    = useAuth();
  const { data: profile, isLoading } = useProfile(userId);
  const { data: posts }              = useUserPosts(userId);
  const { isFollowing, toggle, busy } = useFollow(userId);
  const [reporting, setReporting]    = useState(false);

  if (isLoading) return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex gap-4 mb-6">
        <div className="skeleton w-16 h-16 rounded-full shrink-0" />
        <div className="flex-1 space-y-3 pt-1">
          <div className="skeleton h-5 w-40" />
          <div className="skeleton h-3 w-24" />
        </div>
      </div>
    </div>
  );

  if (!profile) return (
    <div className="p-6 text-center text-muted-foreground">User not found.</div>
  );

  const isSelf = user?.id === userId;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 overflow-hidden border-2 border-primary/30">
            {profile.avatar_url
              ? <img src={profile.avatar_url} className="w-full h-full object-cover"
                  alt={`${profile.username}'s avatar`} />
              : <div className="w-full h-full flex items-center justify-center text-primary text-2xl font-bold">
                  {profile.username[0].toUpperCase()}
                </div>
            }
          </div>
          <div>
            <h1 className="text-xl font-bold">
              {profile.display_name || profile.username}
              {profile.is_verified && <span className="ml-2 text-primary text-sm">✓</span>}
            </h1>
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
            {profile.bio && <p className="text-sm mt-1 max-w-xs">{profile.bio}</p>}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {user && !isSelf && (
            <>
              <button onClick={() => toggle()} disabled={busy}
                aria-label={isFollowing ? "Unfollow" : "Follow"}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all disabled:opacity-60
                  ${isFollowing
                    ? "border border-border text-foreground hover:bg-muted"
                    : "bg-primary text-black hover:bg-primary/90"}`}>
                {busy ? "…" : isFollowing ? "Following" : "Follow"}
              </button>
              <button onClick={() => setReporting(true)}
                aria-label="Report user"
                className="p-2 rounded-xl border border-border/50 text-muted-foreground hover:text-red-400 hover:border-red-400/50 hover:bg-red-400/5 transition-colors">
                <Flag size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-6 mb-6">
        {[
          { label: "Posts",     value: profile.posts_count },
          { label: "Followers", value: profile.followers_count },
          { label: "Following", value: profile.following_count },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col text-center">
            <span className="text-xl font-bold">{value.toLocaleString()}</span>
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>

      {/* Posts */}
      <div className="space-y-3">
        {!posts?.length && (
          <p className="text-muted-foreground text-sm text-center py-8">No posts yet.</p>
        )}
        {posts?.map((post: Post) => (
          <div key={post.id} className="post-card p-4 text-sm">
            {post.is_removed ? (
              <p className="text-muted-foreground italic text-xs">
                This post was removed for violating community guidelines.
              </p>
            ) : (
              <>
                <p className="leading-relaxed mb-2">{post.content}</p>
                {post.image_url && (
                  <img src={post.image_url} alt=""
                    className="w-full rounded-xl object-cover max-h-48 mb-2 border border-border/40" />
                )}
                <div className="flex items-center gap-3 text-muted-foreground text-xs">
                  <span className="flex items-center gap-1">
                    <Heart size={12} aria-hidden="true" /> {post.likes_count}
                  </span>
                  <span>{formatRelativeTime(post.created_at)}</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Report modal */}
      {reporting && (
        <ReportModal userId={userId} onClose={() => setReporting(false)} />
      )}
    </div>
  );
}
