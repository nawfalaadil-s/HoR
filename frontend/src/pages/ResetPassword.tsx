/**
 * Reset Password Page
 * @route /reset-password
 * Allows setting a new password after opening a recovery link.
 */

import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/services/supabaseClient';
import { Lock, Shield, Sparkles, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/GlassCard';
import { GlassButton } from '@/components/GlassButton';
import { BackgroundStars, FloatingOrbs } from '@/components/BackgroundElements';

export function ResetPassword() {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [checkingToken, setCheckingToken] = useState(true);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const checkRecoverySession = async () => {
      try {
        // Check the current URL hash for a recovery token
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const type = hashParams.get('type');
        const accessToken = hashParams.get('access_token');
        const hasRecoveryHash = type === 'recovery' && !!accessToken;

        if (hasRecoveryHash) {
          // Set session from hash so AuthContext and updateUser work
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: hashParams.get('refresh_token') || '',
          });
          if (!cancelled) {
            if (sessionError) {
              setError('Invalid or expired reset link. Please request a new one.');
            } else {
              setIsRecoveryMode(true);
            }
            setCheckingToken(false);
          }
          return;
        }

        // No hash — check if URL has ?type=recovery or session was established via recovery flow.
        const searchParams = new URLSearchParams(window.location.search);
        const isRecoveryQuery = searchParams.get("type") === "recovery" || searchParams.has("code");
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && isRecoveryQuery) {
          if (!cancelled) {
            setIsRecoveryMode(true);
            setCheckingToken(false);
          }
          return;
        }

        // No hash, no session — user navigated here without a reset link
        if (!cancelled) {
          setError('No reset token found. Please request a new password reset link.');
          setCheckingToken(false);
        }
      } catch {
        if (!cancelled) {
          setError('Failed to verify reset link. Please request a new one.');
          setCheckingToken(false);
        }
      }
    };

    checkRecoverySession();

    return () => {
      cancelled = true;
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setIsLoading(true);

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setMessage('Password updated successfully! Redirecting to sign in...');
      // Sign out after successful password update so user can log in with new password
      redirectTimerRef.current = setTimeout(async () => {
        await supabase.auth.signOut();
        navigate('/login');
      }, 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setIsLoading(false);
    }
  };

  if (checkingToken) {
    return (
      <div className="min-h-screen cosmic-bg overflow-hidden">
        <BackgroundStars />
        <FloatingOrbs />
        <div className="relative z-10 min-h-screen flex items-center justify-center px-4">
          <GlassCard className="p-8 text-center">
            <div className="w-10 h-10 border-2 border-border border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground text-sm">Verifying reset link...</p>
          </GlassCard>
        </div>
      </div>
    );
  }

  if (!isRecoveryMode) {
    return (
      <div className="min-h-screen cosmic-bg overflow-hidden">
        <BackgroundStars />
        <FloatingOrbs />
        <div className="relative z-10 min-h-screen flex items-center justify-center px-4">
          <div className="max-w-md w-full">
            <GlassCard className="p-8 text-center">
              <div className="text-5xl mb-4"></div>
              <h1 className="font-orbitron text-xl font-bold gradient-text mb-2">Invalid Reset Link</h1>
              <p className="text-muted-foreground text-sm mb-6">{error || 'Invalid or expired reset link.'}</p>
              <Link to="/forgot-password" className="inline-block px-5 py-2 rounded-full bg-cosmic-terracotta text-cosmic-space font-semibold text-sm hover:opacity-90 transition-opacity">
                Request New Link
              </Link>
              <div className="mt-4">
 <Link to="/login" className="text-muted-foreground hover:text-cosmic-gold text-xs font-sans tabular-nums transition-colors">
                  ← Back to Sign In
                </Link>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />
      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <GlassCard className="p-8" glow>
            {/* Header */}
            <div className="text-center mb-6">
              <div className="relative w-16 h-16 mx-auto mb-4">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                <div className="relative w-16 h-16 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                  <Lock size={24} className="text-cosmic-space" />
                </div>
              </div>
              <h1 className="font-orbitron text-2xl font-bold gradient-text">Create New Password</h1>
              <p className="text-muted-foreground text-sm mt-2">Enter your new password below</p>
            </div>

            {message && (
              <div className="mb-4 p-3 rounded-xl bg-cosmic-gold/20 border border-border text-cosmic-gold text-sm">
                <Sparkles size={14} className="inline mr-1" />{message}
              </div>
            )}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-cosmic-terracotta/20 border border-cosmic-terracotta/30 text-cosmic-terracotta text-sm">
                <AlertTriangle size={14} className="inline mr-1" aria-hidden="true" />{error}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-5">
              <div>
                <label className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold mb-2">New Password</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} required value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="w-full pl-4 pr-12 py-3 rounded-xl glass-input"
                    placeholder="At least 6 characters" autoComplete="new-password" />
                  <button type="button" onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-cosmic-gold transition-colors">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold mb-2">Confirm New Password</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} required value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    className="w-full pl-4 pr-12 py-3 rounded-xl glass-input"
                    placeholder="Re-enter new password" autoComplete="new-password" />
                </div>
              </div>

              <GlassButton type="submit" variant="gradient" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-cosmic-space border-t-transparent rounded-full animate-spin" />
                    Updating...
                  </div>
                ) : "Update Password"}
              </GlassButton>
            </form>

            <div className="mt-6 pt-6 border-t border-border text-center">
              <div className="flex items-center justify-center gap-1 mb-2">
                <Shield size={10} className="text-cosmic-gold/40" />
                <span className="text-muted-foreground text-[11px] font-sans tabular-nums ">SECURE CONNECTION</span>
                <Shield size={10} className="text-cosmic-gold/40" />
              </div>
 <Link to="/login" className="text-muted-foreground hover:text-cosmic-gold text-xs font-sans tabular-nums transition-colors">
                ← Back to Sign In
              </Link>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}