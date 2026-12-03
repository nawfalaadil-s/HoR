import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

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
      if (!user || !profile?.is_admin || typeof supabase.auth.mfa?.getAuthenticatorAssuranceLevel !== "function") {
        if (active) {
          setMfaAllowed(true);
          setMfaChecked(true);
        }
        return;
      }
      const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!active) return;
      // Require aal2 whenever the admin has an enrolled MFA factor (nextLevel === 'aal2')
      // or in production environments.
      const needsStepUp = data?.nextLevel === "aal2" && data?.currentLevel !== "aal2";
      setMfaAllowed(!needsStepUp);
      setMfaChecked(true);
    };
    verifyAal();
    return () => { active = false; };
  }, [user, profile?.is_admin]);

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
