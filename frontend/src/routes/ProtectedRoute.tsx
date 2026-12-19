// Developer: Nawfal Aadil S (Co-Founder)
import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/services/supabaseClient";

const Spinner = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <>{children}</>;
};

export const AdminRoute = ({ children }: { children: ReactNode }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const [mfaChecked, setMfaChecked] = useState(false);
  const [mfaAllowed, setMfaAllowed] = useState(true);

  useEffect(() => {
    let active = true;
    const verifyAal = async () => {
      if (!user || (!profile?.is_admin && !profile?.is_moderator) || typeof supabase.auth.mfa?.getAuthenticatorAssuranceLevel !== "function") {
        if (active) {
          setMfaAllowed(true);
          setMfaChecked(true);
        }
        return;
      }
      const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!active) return;
      // Fail closed for both administrators and moderators: AAL2 MFA is required.
      setMfaAllowed(data?.currentLevel === "aal2");
      setMfaChecked(true);
    };
    verifyAal();
    return () => { active = false; };
  }, [user, profile?.is_admin, profile?.is_moderator]);

  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/admin/login" state={{ from: location }} replace />;
  if (!profile) return <Spinner />;
  if (!profile.is_admin && !profile.is_moderator) {
    return <Navigate to="/admin/login" replace />;
  }
  if (!mfaChecked) return <Spinner />;
  if (!mfaAllowed) return <Navigate to="/admin/login" state={{ from: location }} replace />;
  return <>{children}</>;
};
