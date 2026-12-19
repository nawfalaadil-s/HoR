// Developer: Nawfal Aadil S (Co-Founder)
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Lock, Download, Trash2, Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchPrivacyPreferences,
  updatePrivacyPreferences,
  exportMyData,
  deleteMyAccount,
  type AllowMessagesPolicy,
  type PrivacyPreferences,
} from "@/services/privacyApi";
import { deleteCassieHistory } from "@/services/cassieApi";

interface Props {
  mode: "privacy" | "security";
}

export function PrivacySecuritySettings({ mode }: Props) {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState<PrivacyPreferences>({
    is_private: false,
    allow_messages_from: "everyone",
    cassie_memory_consent: false,
    cassie_retention_days: 30,
    ai_provider_disclosure_accepted: false,
    updated_at: null,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [clearingCassie, setClearingCassie] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadPrefs = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchPrivacyPreferences();
      setPrefs(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load privacy preferences.";
      setLoadError(msg);
      setStatusMsg({ type: "err", text: msg });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);

  const savePatch = async (patch: Partial<Omit<PrivacyPreferences, "updated_at">>) => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const updated = await updatePrivacyPreferences(patch);
      setPrefs(updated);
      setStatusMsg({ type: "ok", text: "Preferences saved." });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save preferences.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setStatusMsg(null);
    try {
      const { blob, filename } = await exportMyData();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setStatusMsg({ type: "ok", text: `Downloaded ${filename}` });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Data export failed.",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleClearCassie = async () => {
    setClearingCassie(true);
    setStatusMsg(null);
    try {
      await deleteCassieHistory();
      setStatusMsg({ type: "ok", text: "All stored Cassie chat history has been deleted." });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not delete Cassie history.",
      });
    } finally {
      setClearingCassie(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText.trim() !== "DELETE") {
      setStatusMsg({ type: "err", text: "Type DELETE exactly to confirm permanent deletion." });
      return;
    }
    setDeleting(true);
    setStatusMsg(null);
    try {
      await deleteMyAccount({
        confirm_text: confirmText.trim(),
        password: password || undefined,
      });
      await signOut();
      navigate("/");
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Account deletion failed.",
      });
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-cosmic-gold/15 border border-border flex items-center justify-center">
          {mode === "privacy" ? (
            <Shield size={18} className="text-cosmic-gold" />
          ) : (
            <Lock size={18} className="text-cosmic-gold" />
          )}
        </div>
        <div>
          <h1 className="text-xl font-bold font-orbitron">
            {mode === "privacy" ? "Privacy & AI Controls" : "Account Security & Data Rights"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {user?.email ? `Signed in as ${user.email}` : "Manage how your data and messages are handled"}
          </p>
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            statusMsg.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-300"
          }`}
        >
          {statusMsg.type === "ok" ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {loadError && (
        <div className="post-card p-4 border-red-500/30 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-red-300">
            Controls are locked until your saved preferences finish loading.
          </p>
          <button
            type="button"
            onClick={() => void loadPrefs()}
            className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:border-cosmic-gold"
          >
            Retry
          </button>
        </div>
      )}

      {mode === "security" && (
        <div className="post-card p-5 space-y-2 border-cosmic-gold/30">
          <div className="flex items-center gap-2 text-cosmic-gold">
            <Lock size={15} />
            <h2 className="text-sm font-semibold font-orbitron">Session & Account Protection</h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your authentication credentials remain isolated from your public anonymous profile.
            Use Data Export and Account Deletion below to exercise your data portability and erasure rights.
          </p>
          <button
            type="button"
            onClick={() => navigate("/reset-password")}
            className="px-3.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:border-cosmic-gold"
          >
            Update / Reset Password
          </button>
        </div>
      )}

      {/* Privacy & Messaging Controls */}
      <div className="post-card p-5 space-y-4">
        <h2 className="text-sm font-semibold font-orbitron text-cosmic-gold">Profile & Messaging Privacy</h2>

        <label className="flex items-start justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium">Private account</p>
            <p className="text-xs text-muted-foreground">
              When enabled, only approved followers and connected users can see your profile posts in RLS queries.
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.is_private}
            disabled={loading || saving || Boolean(loadError)}
            onChange={(e) => void savePatch({ is_private: e.target.checked })}
            className="mt-1 h-4 w-4 accent-amber-400"
            aria-label="Private account"
          />
        </label>

        <div className="pt-3 border-t border-border/40">
          <label htmlFor="allow-messages-select" className="block text-sm font-medium mb-1">
            Who can start a direct message conversation with you
          </label>
          <select
            id="allow-messages-select"
            value={prefs.allow_messages_from}
            disabled={loading || saving || Boolean(loadError)}
            onChange={(e) =>
              void savePatch({ allow_messages_from: e.target.value as AllowMessagesPolicy })
            }
            className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
          >
            <option value="everyone">Everyone</option>
            <option value="followers">People you follow</option>
            <option value="friends">Accepted friends only</option>
            <option value="none">Nobody</option>
          </select>
          <p className="text-[11px] text-muted-foreground mt-1.5">
            Direct messages are protected over TLS in transit and isolated by conversation membership; they are not end-to-end encrypted.
          </p>
        </div>
      </div>

      {/* Cassie AI Memory & Disclosure */}
      <div className="post-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-cosmic-gold" />
          <h2 className="text-sm font-semibold font-orbitron text-cosmic-gold">Cassie AI Privacy & Consent</h2>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          Cassie sends your active prompt and recent session turns to <strong>OpenAI (gpt-4o-mini)</strong> to generate responses.
          Cassie is an AI assistant, not a medical professional or licensed therapist.
        </p>

        <label className="flex items-start justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium">Save Cassie conversation history</p>
            <p className="text-xs text-muted-foreground">
              Opt in to persist Cassie chat history across visits. Off by default.
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.cassie_memory_consent}
            disabled={loading || saving || Boolean(loadError)}
            onChange={(e) =>
              void savePatch({
                cassie_memory_consent: e.target.checked,
                ...(e.target.checked ? { ai_provider_disclosure_accepted: true } : {}),
              })
            }
            className="mt-1 h-4 w-4 accent-amber-400"
            aria-label="Save Cassie conversation history"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40">
          <div>
            <label htmlFor="cassie-retention-select" className="text-sm font-medium block">
              History retention window
            </label>
            <p className="text-xs text-muted-foreground">Older turns are pruned automatically.</p>
          </div>
          <select
            id="cassie-retention-select"
            value={prefs.cassie_retention_days}
            disabled={loading || saving || Boolean(loadError)}
            onChange={(e) => void savePatch({ cassie_retention_days: Number(e.target.value) })}
            className="px-3 py-2 rounded-lg bg-card border border-border text-sm"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
            <option value={365}>365 days</option>
          </select>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => void handleClearCassie()}
            disabled={clearingCassie}
            className="px-4 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            {clearingCassie ? "Clearing..." : "Clear Stored Cassie History"}
          </button>
        </div>
      </div>

      {/* Data Export */}
      <div className="post-card p-5 space-y-3">
        <h2 className="text-sm font-semibold font-orbitron text-cosmic-gold">Export Your Data</h2>
        <p className="text-xs text-muted-foreground">
          Download a JSON archive of your profile, posts, comments, bookmarks, relationships, quests, wellbeing logs, and Cassie chats.
        </p>
        <button
          type="button"
          onClick={() => void handleExport()}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-black font-semibold text-xs disabled:opacity-50"
        >
          <Download size={14} />
          {exporting ? "Preparing Export..." : "Download My Data (JSON)"}
        </button>
      </div>

      {/* Permanent Account Deletion */}
      <div className="post-card p-5 border-red-500/30 space-y-3">
        <div className="flex items-center gap-2 text-red-400">
          <Trash2 size={16} />
          <h2 className="text-sm font-semibold font-orbitron">Delete Account Permanently</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          This permanently deletes your profile, posts, comments, follows, sent messages, Cassie chats, and quest/wellbeing history across both application stores. This cannot be undone.
        </p>

        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="px-4 py-2 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-semibold hover:bg-red-500/25 transition-colors"
          >
            Request Account Deletion
          </button>
        ) : (
          <div className="space-y-3 pt-2 border-t border-red-500/20">
            <div>
              <label htmlFor="delete-confirm-input" className="block text-xs font-medium mb-1">
                Type <code>DELETE</code> to confirm
              </label>
              <input
                id="delete-confirm-input"
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>
            <div>
              <label htmlFor="delete-password-input" className="block text-xs font-medium mb-1">
                Password (required for local password accounts; leave blank if signed in with Supabase OAuth/Magic Link)
              </label>
              <input
                id="delete-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Current password (if set)"
                className="w-full px-3 py-2 rounded-lg bg-card border border-border text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDeleteAccount()}
                disabled={deleting || confirmText.trim() !== "DELETE"}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-50"
              >
                {deleting ? "Deleting Account..." : "Permanently Delete My Account"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setConfirmText("");
                  setPassword("");
                }}
                className="px-4 py-2 rounded-lg border border-border text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
