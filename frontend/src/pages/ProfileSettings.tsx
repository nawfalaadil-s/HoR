/**
 * Profile Settings Page
 * @route /settings/profile
 * Allows updating anonymous identity, procedural avatar, legacy title, bio, website, and theme.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { usePersonalization } from "@/context/PersonalizationContext";
import { supabase } from "@/services/supabaseClient";
import {
  checkUsernameAvailability,
  fetchMyIdentity,
  generateAnonymousUsernames,
  updateMyIdentity,
} from "@/services/identityApi";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import {
  AVATAR_EMBLEMS,
  AVATAR_FRAMES,
  AVATAR_PALETTES,
  AVATAR_STYLES,
  decodeAvatarUrl,
  encodeAvatarUrl,
  randomAvatarSeed,
  type AvatarConfig,
  type AvatarPaletteId,
  type AvatarStyle,
} from "@/utils/avatarGenerator";
import { validateUsername } from "@/utils/username";
import { Save, Upload, Loader2, Trash2, Palette, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface ProfileForm {
  username: string;
  display_name: string;
  legacy_title: string;
  bio: string;
  website: string;
}

function avatarPathFromPublicUrl(publicUrl: string): string | null {
  const cleanUrl = publicUrl.split("?")[0];
  const marker = "/avatars/";
  const index = cleanUrl.indexOf(marker);
  if (index === -1) return null;
  const path = cleanUrl.slice(index + marker.length);
  return path ? decodeURIComponent(path) : null;
}

export default function ProfileSettings() {
  const { profile, refreshProfile, updateTheme } = useAuth();
  const { selectTheme } = usePersonalization();
  const [form, setForm] = useState<ProfileForm>({
    username: "",
    display_name: "",
    legacy_title: "Initiate of the Sanctuary",
    bio: "",
    website: "",
  });
  const [publicId, setPublicId] = useState<string>("");
  const [anonymityNotice, setAnonymityNotice] = useState<string>("");
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyle>("cosmic");
  const [avatarSeed, setAvatarSeed] = useState<string>("ravana-sanctuary");
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>({
    palette: "cosmic_gold",
    frame: "ring",
    emblem: "star",
  });
  const [usernameStatus, setUsernameStatus] = useState<{ checking: boolean; message: string; valid: boolean }>({
    checking: false,
    message: "",
    valid: true,
  });
  const [busy, setBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [cropModalOpen, setCropModalOpen] = useState(false);

  // Sync form from Supabase profile and FastAPI isolated identity
  useEffect(() => {
    if (!profile) return;
    const decoded = decodeAvatarUrl(profile.avatar_url);
    if (decoded) {
      setAvatarStyle(decoded.style);
      setAvatarSeed(decoded.seed);
      setAvatarConfig(decoded.config);
    }
    setForm((prev) => ({
      ...prev,
      username: profile.username ?? "",
      display_name: profile.display_name ?? "",
      bio: profile.bio ?? "",
      website: profile.website ?? "",
    }));

    fetchMyIdentity()
      .then((ident) => {
        setPublicId(ident.public_id);
        setAnonymityNotice(ident.anonymity_notice || "");
        if (ident.legacy_title) {
          setForm((prev) => ({ ...prev, legacy_title: ident.legacy_title }));
        }
        if (ident.avatar_style && !decoded) setAvatarStyle(ident.avatar_style);
        if (ident.avatar_seed && !decoded) setAvatarSeed(ident.avatar_seed);
        if (ident.avatar_config && !decoded) {
          setAvatarConfig({
            palette: ident.avatar_config.palette || "cosmic_gold",
            frame: ident.avatar_config.frame || "ring",
            emblem: ident.avatar_config.emblem || "star",
          });
        }
      })
      .catch(() => {
        // Non-fatal if FastAPI identity service is offline
      });
  }, [profile]);

  // Cleanup object URL to prevent memory leaks
  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const setField = useCallback(<K extends keyof ProfileForm>(key: K, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
  }, []);

  // Debounced availability check when username is edited
  useEffect(() => {
    const trimmed = form.username.trim();
    if (!profile || !trimmed || trimmed.toLowerCase() === (profile.username || "").toLowerCase()) {
      setUsernameStatus({ checking: false, message: "", valid: true });
      return;
    }
    const localCheck = validateUsername(trimmed);
    if (!localCheck.valid) {
      setUsernameStatus({ checking: false, message: localCheck.reason || "Invalid username", valid: false });
      return;
    }
    setUsernameStatus({ checking: true, message: "Checking availability...", valid: true });
    const timer = setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(trimmed);
        setUsernameStatus({
          checking: false,
          valid: res.valid && res.available,
          message: res.available ? "Handle is available" : (res.reason || "Handle is already taken"),
        });
      } catch {
        setUsernameStatus({ checking: false, valid: true, message: "" });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [form.username, profile]);

  const handleGenerateUsername = useCallback(async () => {
    try {
      const suggestions = await generateAnonymousUsernames(1);
      if (suggestions[0]) {
        setField("username", suggestions[0]);
        return;
      }
    } catch {
      // Fallback handled below
    }
    const { generateUsername } = await import("@/utils/username");
    setField("username", generateUsername());
  }, [setField]);

  const saveProceduralAvatar = useCallback(
    async (nextStyle = avatarStyle, nextSeed = avatarSeed, nextConfig = avatarConfig) => {
      if (!profile) return;
      setBusy(true);
      try {
        const encodedUrl = encodeAvatarUrl(nextStyle, nextSeed, nextConfig);
        await updateMyIdentity({
          avatar_style: nextStyle,
          avatar_seed: nextSeed,
          avatar_config: nextConfig,
        }).catch(() => null);

        const { error } = await supabase
          .from("profiles")
          .update({ avatar_url: encodedUrl })
          .eq("user_id", profile.user_id);

        if (error) throw new Error(error.message);
        await refreshProfile();
        toast.success("Anonymous avatar saved!");
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to save avatar.");
      } finally {
        setBusy(false);
      }
    },
    [profile, avatarStyle, avatarSeed, avatarConfig, refreshProfile],
  );

  const save = useCallback(async (): Promise<void> => {
    if (!profile) return;
    const trimmedUsername = form.username.trim();
    const isChangingUsername = trimmedUsername.toLowerCase() !== (profile.username || "").toLowerCase();

    if (isChangingUsername) {
      const v = validateUsername(trimmedUsername);
      if (!v.valid) {
        toast.error(v.reason || "Invalid username");
        return;
      }
      if (!usernameStatus.valid) {
        toast.error(usernameStatus.message || "Username is unavailable");
        return;
      }
    }

    setBusy(true);
    try {
      await updateMyIdentity({
        ...(isChangingUsername ? { username: trimmedUsername } : {}),
        legacy_title: form.legacy_title.trim() || "Initiate of the Sanctuary",
        bio: form.bio.trim(),
      }).catch((err) => {
        if (isChangingUsername) throw err;
      });

      const updatePayload: Record<string, string | null> = {
        display_name: form.display_name.trim() || null,
        bio: form.bio.trim() || null,
        website: form.website.trim() || null,
      };
      if (isChangingUsername) {
        updatePayload.username = trimmedUsername;
      }

      const { error } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("user_id", profile.user_id);

      if (error) {
        toast.error(error.message);
      } else {
        await refreshProfile();
        toast.success("Identity & profile updated!");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [profile, form, usernameStatus, refreshProfile]);

  const cropToSquare = useCallback((file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;
        const outputSize = 256;
        canvas.width = outputSize;
        canvas.height = outputSize;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, outputSize, outputSize);
        ctx.drawImage(img, sx, sy, size, size, 0, 0, outputSize, outputSize);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Failed to crop image"));
          },
          "image/jpeg",
          0.9,
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Failed to load image"));
      };
      img.src = objectUrl;
    });
  }, []);

  const handleFileSelect = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !profile) return;

      const validTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!validTypes.includes(file.type)) {
        toast.error("Invalid file type. Use JPG, PNG, or WebP.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be under 5MB.");
        return;
      }

      setAvatarFile(file);
      setAvatarPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      setCropModalOpen(true);
      e.target.value = "";
    },
    [profile],
  );

  // Safe ordering: upload new file & update profile BEFORE deleting old storage asset
  const confirmAvatarUpload = useCallback(async () => {
    if (!avatarFile || !profile) return;
    setBusy(true);
    const oldPath = profile.avatar_url ? avatarPathFromPublicUrl(profile.avatar_url) : null;

    try {
      const croppedBlob = await cropToSquare(avatarFile);
      const fileName = `${profile.user_id}-${Date.now()}.jpg`;
      const filePath = `${profile.user_id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, croppedBlob, { contentType: "image/jpeg" });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: data.publicUrl })
        .eq("user_id", profile.user_id);
      if (updateError) throw updateError;

      if (oldPath && oldPath !== filePath) {
        await supabase.storage.from("avatars").remove([oldPath]).catch(() => {});
      }

      await refreshProfile();
      toast.success("Avatar updated!");
      setCropModalOpen(false);
      setAvatarPreview(null);
      setAvatarFile(null);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to upload avatar");
    } finally {
      setBusy(false);
    }
  }, [avatarFile, profile, cropToSquare, refreshProfile]);

  const handleRemoveAvatar = useCallback(async () => {
    if (!profile?.avatar_url) return;
    setBusy(true);
    try {
      const encodedDefault = encodeAvatarUrl(avatarStyle, avatarSeed, avatarConfig);
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: encodedDefault })
        .eq("user_id", profile.user_id);
      if (updateError) throw updateError;

      const oldPath = avatarPathFromPublicUrl(profile.avatar_url);
      if (oldPath) {
        await supabase.storage.from("avatars").remove([oldPath]).catch(() => {});
      }
      await refreshProfile();
      toast.success("Reverted to procedural anonymous avatar.");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update avatar");
    } finally {
      setBusy(false);
    }
  }, [profile, avatarStyle, avatarSeed, avatarConfig, refreshProfile]);

  const closeCropModal = useCallback(() => {
    setCropModalOpen(false);
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setAvatarFile(null);
  }, []);

  const handleThemeChange = useCallback(
    async (value: string) => {
      try {
        await selectTheme(value);
        await updateTheme(value);
        toast.success("Theme updated!");
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Unable to save theme");
      }
    },
    [selectTheme, updateTheme],
  );

  const themes = [
    { value: "cosmic", label: "Cosmic Dark" },
    { value: "dark", label: "Midnight Slate" },
    { value: "light", label: "Cosmic Light" },
    { value: "aurora", label: "Aurora" },
    { value: "sakura", label: "Sakura" },
    { value: "royal", label: "Royal" },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-orbitron font-bold text-foreground">Anonymous Identity & Profile</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Your public identity is isolated from your private credentials.
          </p>
        </div>
        {publicId && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-mono text-cosmic-gold">
            <ShieldCheck size={14} /> Public ID: {publicId}
          </span>
        )}
      </div>

      <div className="post-card p-5 space-y-6">
        {/* ── Procedural Anonymous Avatar Studio ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-5 border-b border-border/30">
          <AnonymousAvatar
            username={form.username || profile?.username}
            avatarUrl={
              profile?.avatar_url && !profile.avatar_url.startsWith("hor-avatar://")
                ? profile.avatar_url
                : undefined
            }
            style={avatarStyle}
            seed={avatarSeed}
            config={avatarConfig}
            size={80}
          />
          <div className="flex-1 min-w-0 space-y-2">
            <p className="font-semibold text-foreground text-lg truncate">@{form.username || profile?.username}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const newSeed = randomAvatarSeed();
                  setAvatarSeed(newSeed);
                  void saveProceduralAvatar(avatarStyle, newSeed, avatarConfig);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-cosmic-gold hover:border-cosmic-gold/50 transition-colors"
              >
                <RefreshCw size={12} /> Regenerate Avatar
              </button>
              <label className="text-xs text-primary cursor-pointer hover:underline inline-flex items-center gap-1 px-2 py-1.5">
                {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                {busy ? "Working..." : "Upload Custom Image (Optional)"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileSelect}
                  disabled={busy}
                />
              </label>
              {profile?.avatar_url && !profile.avatar_url.startsWith("hor-avatar://") && !busy && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="text-xs text-cosmic-terracotta hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 size={12} /> Use Procedural Avatar
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Avatar Customization Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-border/50 bg-muted/40 p-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Avatar Style</label>
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setAvatarStyle(s.id)}
                  className={`rounded-md px-2.5 py-1 text-xs border transition-colors ${
                    avatarStyle === s.id
                      ? "border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Palette</label>
            <select
              value={avatarConfig.palette}
              onChange={(e) =>
                setAvatarConfig((c) => ({ ...c, palette: e.target.value as AvatarPaletteId }))
              }
              className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground"
            >
              {Object.entries(AVATAR_PALETTES).map(([id, pal]) => (
                <option key={id} value={id}>
                  {pal.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Emblem</label>
            <select
              value={avatarConfig.emblem}
              onChange={(e) =>
                setAvatarConfig((c) => ({ ...c, emblem: e.target.value as AvatarConfig["emblem"] }))
              }
              className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground capitalize"
            >
              {AVATAR_EMBLEMS.map((em) => (
                <option key={em} value={em}>
                  {em}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Frame</label>
            <div className="flex gap-1.5">
              {AVATAR_FRAMES.map((fr) => (
                <button
                  key={fr}
                  type="button"
                  onClick={() => setAvatarConfig((c) => ({ ...c, frame: fr }))}
                  className={`flex-1 rounded-md px-2 py-1 text-xs border capitalize ${
                    avatarConfig.frame === fr
                      ? "border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {fr}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() => void saveProceduralAvatar(avatarStyle, avatarSeed, avatarConfig)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cosmic-terracotta/20 border border-cosmic-terracotta/40 px-3 py-1.5 text-xs font-medium text-cosmic-gold hover:bg-cosmic-terracotta/30"
            >
              <Sparkles size={12} /> Apply Avatar Customization
            </button>
          </div>
        </div>

        {/* ── Anonymous Username ── */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-foreground" htmlFor="username">
              Public Anonymous Username
            </label>
            <button
              type="button"
              onClick={handleGenerateUsername}
              className="text-xs text-cosmic-gold hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw size={11} /> Suggest Unique Handle
            </button>
          </div>
          <input
            id="username"
            value={form.username}
            onChange={(e) => setField("username", e.target.value)}
            placeholder="SilentPhoenix"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground"
          />
          {usernameStatus.message && (
            <p className={`text-xs ${usernameStatus.valid ? "text-cosmic-gold" : "text-cosmic-terracotta"}`}>
              {usernameStatus.message}
            </p>
          )}
        </div>

        {/* ── Legacy Title ── */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="legacy_title">
            Legacy Title
          </label>
          <input
            id="legacy_title"
            value={form.legacy_title}
            onChange={(e) => setField("legacy_title", e.target.value)}
            placeholder="Keeper of the Quiet Lantern"
            maxLength={80}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground"
          />
        </div>

        {/* ── Optional Alias / Display Name ── */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="display_name">
            Public Alias (Optional — never needs your real name)
          </label>
          <input
            id="display_name"
            value={form.display_name}
            onChange={(e) => setField("display_name", e.target.value)}
            placeholder="Optional persona title"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground placeholder:text-muted-foreground caret-primary focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* ── Bio ── */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="bio">
            Bio
          </label>
          <textarea
            id="bio"
            value={form.bio}
            onChange={(e) => setField("bio", e.target.value)}
            placeholder="Share what your digital sanctuary stands for…"
            rows={3}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground placeholder:text-muted-foreground caret-primary resize-none focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* ── Website ── */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="website">
            Website or Portfolio (Optional)
          </label>
          <input
            id="website"
            type="url"
            value={form.website}
            onChange={(e) => setField("website", e.target.value)}
            placeholder="https://example.com"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground"
          />
        </div>

        {/* ── Quick Theme Selector + Studio Link ── */}
        <div className="space-y-1.5 pb-5 border-b border-border/30">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium flex items-center gap-2 text-foreground">
              <Palette size={14} /> Theme
            </label>
            <Link to="/theme" className="text-xs text-cosmic-gold hover:underline">
              Open Full Color & Layout Studio →
            </Link>
          </div>
          <select
            value={profile?.theme || "cosmic"}
            onChange={(e) => void handleThemeChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
          >
            {themes.map((t) => (
              <option key={t.value} value={t.value} className="text-foreground bg-background">
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {anonymityNotice && (
          <p className="text-[11px] leading-relaxed text-muted-foreground rounded-lg border border-border/40 bg-muted/30 p-3">
            {anonymityNotice}
          </p>
        )}

        {/* ── Save ── */}
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
        >
          <Save size={16} /> {busy ? "Saving…" : "Save Changes"}
        </button>
      </div>

      {/* Crop Modal */}
      {cropModalOpen && avatarPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80" onClick={closeCropModal}>
          <div className="bg-card border border-primary/20 rounded-2xl p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-orbitron text-lg font-bold text-foreground text-center mb-4">Crop Avatar</h3>
            <div className="flex justify-center mb-4">
              <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-primary/30">
                <img src={avatarPreview} alt="Cropped preview" className="w-full h-full object-cover" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center mb-5">
              Your avatar will be cropped to a square from the center.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={closeCropModal}
                className="flex-1 px-4 py-2.5 rounded-xl border border-primary/20 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAvatarUpload}
                disabled={busy}
                className="flex-1 px-4 py-2.5 rounded-xl bg-secondary text-secondary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {busy ? "Uploading..." : "Set as Avatar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
