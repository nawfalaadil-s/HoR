import { useState, useEffect, useCallback, type ChangeEvent } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Save, Upload, Loader2, Trash2, Palette } from "lucide-react";
import { toast } from "sonner";

interface ProfileForm {
  display_name: string;
  bio: string;
  website: string;
}

export default function ProfileSettings() {
  const { profile, refreshProfile } = useAuth();
  const [form, setForm] = useState<ProfileForm>({
    display_name: "",
    bio: "",
    website: "",
  });
  const [busy, setBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [cropModalOpen, setCropModalOpen] = useState(false);

  // Sync form once profile loads from Supabase
  useEffect(() => {
    if (!profile) return;
    setForm({
      display_name: profile.display_name ?? "",
      bio: profile.bio ?? "",
      website: profile.website ?? "",
    });
  }, [profile]);

  // Cleanup object URL to prevent memory leaks
  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const setField = useCallback(<K extends keyof ProfileForm>(key: K, value: string) => {
    setForm(f => ({ ...f, [key]: value }));
  }, []);

  const save = useCallback(async (): Promise<void> => {
    if (!profile) return;

    // Minimal validation (avoid runtime/DB errors if website is malformed)
    const website = form.website.trim();
    if (website) {
      try {
        new URL(website);
      } catch {
        toast.error("Website must be a valid URL (e.g. https://your-site.com).");
        return;
      }
    }

    setBusy(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          ...form,
          website: website || null,
        })
        .eq("user_id", profile.user_id);

      if (error) toast.error(error.message);
      else {
        await refreshProfile();
        toast.success("Profile updated!");
      }
    } catch {
      toast.error("Failed to save. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [profile, form, refreshProfile]);

  // Crop image to square (center crop) using canvas
  const cropToSquare = useCallback((file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;

        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;

        const outputSize = 256;
        canvas.width = outputSize;
        canvas.height = outputSize;

        // White background for transparent images
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, outputSize, outputSize);

        ctx.drawImage(img, sx, sy, size, size, 0, 0, outputSize, outputSize);

        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Failed to crop image'));
          },
          'image/jpeg',
          0.9
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to load image'));
      };
      img.src = objectUrl;
    });
  }, []);

  // Handle file selection from input
  const handleFileSelect = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    // Validate type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid file type. Use JPG, PNG, or WebP.');
      return;
    }

    // Validate size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB.');
      return;
    }

    // Create preview and open crop modal
    setAvatarFile(file);
    setAvatarPreview(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setCropModalOpen(true);

    // Reset input so same file can be selected again
    e.target.value = '';
  }, [profile]);

  // Confirm and upload cropped avatar
  const confirmAvatarUpload = useCallback(async () => {
    if (!avatarFile || !profile) return;

    setBusy(true);

    try {
      // Crop to square
      const croppedBlob = await cropToSquare(avatarFile);

      // Delete old avatar from storage
      if (profile.avatar_url) {
        const oldPath = profile.avatar_url.split('/').pop();
        if (oldPath) {
          await supabase.storage.from('avatars').remove([oldPath]);
        }
      }

      // Upload new avatar
      const fileName = `${profile.user_id}-${Date.now()}.jpg`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, croppedBlob, {
          contentType: 'image/jpeg',
        });

      if (uploadError) throw uploadError;

      // Update profile with new avatar URL
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: data.publicUrl })
        .eq('user_id', profile.user_id);

      if (updateError) throw updateError;

      await refreshProfile();
      toast.success('Avatar updated!');

      // Close modal and clear state on success
      setCropModalOpen(false);
      setAvatarPreview(null);
      setAvatarFile(null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to upload avatar';
      toast.error(message);
      // Keep modal open on error so user can retry
    } finally {
      setBusy(false);
    }
  }, [avatarFile, profile, cropToSquare, refreshProfile]);

  // Remove avatar
  const handleRemoveAvatar = useCallback(async () => {
    if (!profile?.avatar_url) return;

    setBusy(true);
    try {
      // Try to remove old file from storage (non-critical)
      const oldPath = profile.avatar_url.split('/').pop();
      if (oldPath) {
        await supabase.storage.from('avatars').remove([oldPath]);
      }

      // Clear avatar URL from profile
      await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('user_id', profile.user_id);

      await refreshProfile();
      toast.success('Avatar removed.');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to remove avatar';
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }, [profile, refreshProfile]);

  const closeCropModal = useCallback(() => {
    setCropModalOpen(false);
    setAvatarPreview(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setAvatarFile(null);
  }, []);

  const themes = [
    { value: "cosmic", label: "Cosmic (Default)" },
    { value: "ocean", label: "Ocean Depths" },
    { value: "forest", label: "Enchanted Forest" },
    { value: "sunset", label: "Golden Sunset" },
    { value: "midnight", label: "Midnight Galaxy" },
    { value: "aurora", label: "Aurora Borealis" },
  ];

  const handleThemeChange = useCallback(async (theme: string) => {
    if (!profile) return;
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ theme })
        .eq("user_id", profile.user_id);
      if (error) throw error;
      await refreshProfile();
      toast.success("Theme updated!");
    } catch {
      toast.error("Failed to update theme.");
    }
  }, [profile, refreshProfile]);

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-6 text-foreground">Edit Profile</h1>
      <div className="post-card p-5 space-y-4">
        {/* Avatar preview */}
        <div className="flex items-center gap-4 mb-2">
          <div className="w-16 h-16 rounded-full bg-primary/20 overflow-hidden border-2 border-primary/30">
            {profile?.avatar_url
              ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="Your avatar" />
              : <div className="w-full h-full flex items-center justify-center text-primary text-2xl font-bold">
                  {profile?.username?.[0]?.toUpperCase()}
                </div>
            }
          </div>
          <div>
            <p className="font-semibold text-foreground">@{profile?.username}</p>
            <div className="flex items-center gap-2 mt-1">
              <label className="text-xs text-primary cursor-pointer hover:underline flex items-center gap-1 opacity-80 hover:opacity-100 transition-opacity">
                {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                {busy ? "Uploading..." : "Change Photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileSelect}
                  disabled={busy}
                />
              </label>
              {profile?.avatar_url && !busy && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="text-xs text-cosmic-terracotta/60 hover:text-cosmic-terracotta flex items-center gap-1 transition-colors"
                >
                  <Trash2 size={12} />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Display name */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="display_name">Display Name</label>
          <input
            id="display_name"
            value={form.display_name}
            onChange={e => setField("display_name", e.target.value)}
            placeholder="Your name"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground placeholder:text-muted-foreground caret-cosmic-gold focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* Bio */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="bio">Bio</label>
          <textarea
            id="bio"
            value={form.bio}
            onChange={e => setField("bio", e.target.value)}
            placeholder="Tell people about yourself…"
            rows={3}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground placeholder:text-muted-foreground caret-cosmic-gold resize-none focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* Website */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="website">Website</label>
          <input
            id="website"
            type="url"
            value={form.website}
            onChange={e => setField("website", e.target.value)}
            placeholder="https://your-site.com"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground placeholder:text-muted-foreground caret-cosmic-gold focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* Theme */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium flex items-center gap-2 text-foreground">
            <Palette size={14} /> Theme
          </label>
          <select
            value={profile?.theme || "cosmic"}
            onChange={e => handleThemeChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
          >
            {themes.map(t => (
              <option key={t.value} value={t.value} className="text-foreground bg-background">
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={save}
          disabled={busy}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-background font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
        >
          <Save size={16} /> {busy ? "Saving…" : "Save Changes"}
        </button>
      </div>

      {/* Crop Modal */}
      {cropModalOpen && avatarPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cosmic-space/80 backdrop-blur-sm" onClick={closeCropModal}>
          <div className="bg-cosmic-card border border-cosmic-gold/20 rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-orbitron text-lg font-bold text-cosmic-text text-center mb-4">Crop Avatar</h3>

            <div className="flex justify-center mb-4">
              <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-cosmic-gold/30 shadow-lg">
                <img src={avatarPreview} alt="Cropped preview" className="w-full h-full object-cover" />
              </div>
            </div>

            <p className="text-xs text-cosmic-text/40 text-center mb-5">
              Your avatar will be cropped to a square from the center.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={closeCropModal}
                className="flex-1 px-4 py-2.5 rounded-xl border border-cosmic-gold/20 text-sm text-cosmic-text/60 hover:text-cosmic-text hover:border-cosmic-gold/40 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAvatarUpload}
                disabled={busy}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {busy ? 'Uploading...' : 'Set as Avatar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}