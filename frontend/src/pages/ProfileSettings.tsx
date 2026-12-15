import { useState, useEffect, useCallback, type ChangeEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/services/supabaseClient";
import { isNativeCameraAvailable, pickNativeImageFile } from "@/services/nativeCamera";
import { triggerSuccessHaptic } from "@/services/haptics";
import { Save, Upload, Loader2, Trash2, Palette, Camera } from "lucide-react";
import { toast } from "sonner";

interface ProfileForm {
  display_name: string;
  bio: string;
}

function avatarPathFromPublicUrl(publicUrl: string): string | null {
  const marker = "/avatars/";
  const index = publicUrl.indexOf(marker);
  if (index === -1) return null;
  const path = publicUrl.slice(index + marker.length);
  return path ? decodeURIComponent(path) : null;
}

export default function ProfileSettings() {
  const { profile, refreshProfile, updateTheme } = useAuth();
  const [form, setForm] = useState<ProfileForm>({
    display_name: "",
    bio: "",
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

    setBusy(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: form.display_name.trim() || null,
          bio: form.bio.trim() || null,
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

  const processSelectedAvatarFile = useCallback((file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid file type. Use JPG, PNG, or WebP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB.');
      return;
    }

    setAvatarFile(file);
    setAvatarPreview(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setCropModalOpen(true);
  }, []);

  // Handle file selection from input
  const handleFileSelect = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    processSelectedAvatarFile(file);
    e.target.value = '';
  }, [profile, processSelectedAvatarFile]);

  const handleNativePhotoPick = useCallback(async () => {
    if (!profile || busy) return;
    try {
      const file = await pickNativeImageFile("avatar");
      if (file) processSelectedAvatarFile(file);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open camera or photo library.");
    }
  }, [profile, busy, processSelectedAvatarFile]);

  // Confirm and upload cropped avatar
  const confirmAvatarUpload = useCallback(async () => {
    if (!avatarFile || !profile) return;

    setBusy(true);

    try {
      // Crop to square
      const croppedBlob = await cropToSquare(avatarFile);

      // Delete old avatar from storage
      if (profile.avatar_url) {
        const oldPath = avatarPathFromPublicUrl(profile.avatar_url);
        if (oldPath) {
          await supabase.storage.from('avatars').remove([oldPath]);
        }
      }

      // Upload new avatar
      const fileName = `${profile.user_id}-${Date.now()}.jpg`;
      const filePath = `${profile.user_id}/${fileName}`;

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
      void triggerSuccessHaptic();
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
      const oldPath = avatarPathFromPublicUrl(profile.avatar_url);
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
    { value: "cosmic", label: "Cosmic" },
    { value: "dark", label: "Dark" },
    { value: "light", label: "Light" },
    { value: "aurora", label: "Aurora" },
    { value: "sakura", label: "Sakura" },
  ];

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-6 text-foreground">Profile Settings</h1>
      <div className="post-card p-5 space-y-5">

        {/* ── Avatar + Username row ── */}
        <div className="flex items-center gap-5 pb-5 border-b border-border/30">
          <div className="w-20 h-20 rounded-full bg-primary/20 overflow-hidden border-2 border-primary/30 shrink-0">
            {profile?.avatar_url
              ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="Your avatar" />
              : <div className="w-full h-full flex items-center justify-center text-primary text-3xl font-bold">
                  {profile?.username?.[0]?.toUpperCase()}
                </div>
            }
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-lg truncate">@{profile?.username}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              {isNativeCameraAvailable() ? (
                <button
                  type="button"
                  onClick={() => void handleNativePhotoPick()}
                  disabled={busy}
                  className="text-xs text-primary hover:underline flex items-center gap-1 min-h-[36px] disabled:opacity-50"
                >
                  {busy ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
                  {busy ? "Uploading..." : "Take or Choose Photo"}
                </button>
              ) : (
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
              )}
              {profile?.avatar_url && !busy && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="text-xs text-secondary/60 hover:text-secondary flex items-center gap-1 transition-colors"
                >
                  <Trash2 size={12} />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── Display Name ── */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="display_name">Display Name</label>
          <input
            id="display_name"
            value={form.display_name}
            onChange={e => setField("display_name", e.target.value)}
            placeholder="Your name"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground placeholder:text-muted-foreground caret-primary focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* ── Bio ── */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground" htmlFor="bio">Bio</label>
          <textarea
            id="bio"
            value={form.bio}
            onChange={e => setField("bio", e.target.value)}
            placeholder="Tell people about yourself…"
            rows={3}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground placeholder:text-muted-foreground caret-primary resize-none focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* ── Theme ── */}
        <div className="space-y-1.5 pb-5 border-b border-border/30">
          <label className="text-sm font-medium flex items-center gap-2 text-foreground">
            <Palette size={14} /> Theme
          </label>
          <select
            value={profile?.theme || "cosmic"}
            onChange={e => updateTheme(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
          >
            {themes.map(t => (
              <option key={t.value} value={t.value} className="text-foreground bg-background">
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* ── Save ── */}
        <button
          onClick={save}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-background font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
        >
          <Save size={16} /> {busy ? "Saving…" : "Save Changes"}
        </button>
      </div>

       {/* Crop Modal */}
       {cropModalOpen && avatarPreview && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 " onClick={closeCropModal}>
           <div className="bg-card border border-primary/20 rounded-2xl p-6 max-w-sm w-full " onClick={e => e.stopPropagation()}>
             <h3 className="font-orbitron text-lg font-bold text-foreground text-center mb-4">Crop Avatar</h3>

             <div className="flex justify-center mb-4">
               <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-primary/30 ">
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
                 className="flex-1 px-4 py-2.5 rounded-xl bg-secondary text-background text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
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
