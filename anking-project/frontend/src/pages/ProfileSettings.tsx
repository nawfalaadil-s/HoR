import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Save, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ProfileForm {
  display_name: string;
  bio:          string;
  website:      string;
}

export default function ProfileSettings() {
  const { profile, refreshProfile } = useAuth();
  const [form, setForm] = useState<ProfileForm>({
    display_name: "", bio: "", website: "",
  });
  const [busy, setBusy] = useState(false);

  // Sync form once profile loads from Supabase
  useEffect(() => {
    if (!profile) return;
    setForm({
      display_name: profile.display_name ?? "",
      bio:          profile.bio          ?? "",
      website:      profile.website      ?? "",
    });
  }, [profile?.user_id]); // run once per user, not on every profile update

  const setField = useCallback(<K extends keyof ProfileForm>(key: K, value: string) => {
    setForm(f => ({ ...f, [key]: value }));
  }, []);

  const save = useCallback(async (): Promise<void> => {
    if (!profile) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update(form)
        .eq("user_id", profile.user_id);
      if (error) toast.error(error.message);
      else { await refreshProfile(); toast.success("Profile updated!"); }
    } catch {
      toast.error("Failed to save. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [profile, form, refreshProfile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    
    setBusy(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile.user_id}-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: data.publicUrl })
        .eq('user_id', profile.user_id);

      if (updateError) throw updateError;
      
      await refreshProfile();
      toast.success("Avatar updated successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to upload avatar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-6">Edit Profile</h1>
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
            <p className="font-semibold">@{profile?.username}</p>
            <label className="text-xs text-primary cursor-pointer hover:underline flex items-center gap-1 mt-1 opacity-80 hover:opacity-100 transition-opacity">
              {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
              {busy ? "Uploading..." : "Change Photo"}
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={busy} />
            </label>
          </div>
        </div>

        {/* Display name */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="display_name">Display Name</label>
          <input id="display_name" value={form.display_name}
            onChange={e => setField("display_name", e.target.value)}
            placeholder="Your name"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm focus:outline-none focus:border-primary/50 transition-colors" />
        </div>

        {/* Bio */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="bio">Bio</label>
          <textarea id="bio" value={form.bio}
            onChange={e => setField("bio", e.target.value)}
            placeholder="Tell people about yourself…" rows={3}
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm resize-none focus:outline-none focus:border-primary/50 transition-colors" />
        </div>

        {/* Website */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="website">Website</label>
          <input id="website" type="url" value={form.website}
            onChange={e => setField("website", e.target.value)}
            placeholder="https://yoursite.com"
            className="w-full px-4 py-2.5 rounded-xl bg-muted border border-border/50 text-sm focus:outline-none focus:border-primary/50 transition-colors" />
        </div>

        <button onClick={save} disabled={busy}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors">
          <Save size={16} /> {busy ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
