import { useState, useCallback, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Flag, X, CheckCircle } from "lucide-react";
import type { ReportReason } from "@/types";

interface Props {
  creationId?: string;
  userId?:    string;
  commentId?: string;
  onClose:    () => void;
}

const REASONS: { value: ReportReason; label: string; desc: string }[] = [
  { value: "spam",           label: "Spam",           desc: "Repetitive, irrelevant or promotional content" },
  { value: "harassment",     label: "Harassment",     desc: "Targeting, bullying or threatening someone" },
  { value: "hate_speech",    label: "Hate Speech",    desc: "Content that promotes hatred or discrimination" },
  { value: "misinformation", label: "Misinformation", desc: "False or misleading factual claims" },
  { value: "adult_content",  label: "Adult Content",  desc: "Explicit or sexual content" },
  { value: "violence",       label: "Violence",       desc: "Graphic violence or threats of harm" },
  { value: "other",          label: "Other",          desc: "Something else not listed above" },
];

export default function ReportModal({ creationId, userId, commentId, onClose }: Props) {
  const { user } = useAuth();
  const [reason, setReason]       = useState<ReportReason | "">("");
  const [description, setDescription] = useState("");
  const [busy, setBusy]           = useState(false);
  const [done, setDone]           = useState(false);
  const [error, setError]         = useState("");

  const submit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!reason || !user) return;
    setBusy(true); setError("");
    try {
      const { error } = await supabase.from("reports").insert({
        reporter_id:         user.id,
        reported_post_id:    creationId    ?? null,
        reported_user_id:    userId    ?? null,
        reported_comment_id: commentId ?? null,
        reason,
        description: description.trim() || null,
      });
      if (error) throw error;
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit report.");
    } finally {
      setBusy(false);
    }
  }, [reason, description, user, creationId, userId, commentId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog" aria-modal="true" aria-label="Report content">
      <div className="bg-card border border-border/50 rounded-2xl w-full max-w-md shadow-2xl animate-fade-in">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Flag size={16} className="text-red-400" />
            <h2 className="font-semibold text-sm">
              Report {creationId ? "Creation" : userId ? "User" : "Comment"}
            </h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Success state */}
        {done ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
            <CheckCircle size={40} className="text-emerald-400" />
            <h3 className="font-semibold">Report submitted</h3>
            <p className="text-sm text-muted-foreground">
              Our moderation team will review this and take action within 48 hours.
            </p>
            <button onClick={onClose}
              className="mt-2 px-5 py-2 rounded-full bg-primary text-black text-sm font-semibold hover:bg-primary/90 transition-colors">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="px-5 py-4 space-y-4">
            {/* Reason selection */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                Select a reason
              </p>
              <div className="space-y-1.5">
                {REASONS.map(r => (
                  <label key={r.value}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      reason === r.value
                        ? "border-primary/50 bg-primary/5"
                        : "border-border/50 hover:border-border hover:bg-muted/50"
                    }`}>
                    <input type="radio" name="reason" value={r.value}
                      checked={reason === r.value}
                      onChange={() => setReason(r.value as ReportReason)}
                      className="mt-0.5 accent-primary" />
                    <div>
                      <p className="text-sm font-medium">{r.label}</p>
                      <p className="text-xs text-muted-foreground">{r.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Optional description */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wider">
                Additional details (optional)
              </label>
              <textarea value={description} onChange={e => setDescription(e.target.value)}
                rows={3} maxLength={500} placeholder="Describe the issue in more detail…"
                className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border/50 text-sm resize-none focus:outline-none focus:border-primary/50 transition-colors" />
              <p className="text-right text-xs text-muted-foreground mt-1">
                {description.length}/500
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-border/50 text-sm font-medium hover:bg-muted transition-colors">
                Cancel
              </button>
              <button type="submit" disabled={!reason || busy}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 disabled:opacity-50 transition-colors">
                {busy ? "Submitting…" : "Submit Report"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
