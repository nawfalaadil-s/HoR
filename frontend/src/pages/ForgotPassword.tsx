/**
 * Forgot Password Page
 * @route /forgot-password
 * Allows users to request a password reset email via Supabase Auth.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState } from 'react';
import { supabase } from "@/services/supabaseClient";
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, Sparkles, Shield } from 'lucide-react';
import { GlassCard } from '@/components/GlassCard';
import { GlassButton } from '@/components/GlassButton';
import { BackgroundStars, FloatingOrbs } from '@/components/BackgroundElements';

export function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;

      setMessage('Password reset email sent! Check your inbox.');
      setEmail('');
    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft size={16} />
            Back to Sign In
          </button>

          <GlassCard className="p-6 sm:p-8" hover={false}>
            <div className="text-center mb-6 space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center">
                <Mail size={22} />
              </div>
              <h1 className="font-display text-2xl font-bold text-foreground">Reset Password</h1>
              <p className="text-muted-foreground text-sm">
                Enter your email to receive a password reset link
              </p>
            </div>

            {message && (
              <div role="status" className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-start gap-2.5">
                <Sparkles size={16} className="mt-0.5 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 p-3.5 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="forgot-email" className="block text-xs font-medium text-foreground">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-10"
                    placeholder="reader@example.com"
                  />
                </div>
              </div>

              <GlassButton
                type="submit"
                variant="primary"
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-cosmic-space border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </div>
                ) : (
                  "Send Reset Link"
                )}
              </GlassButton>
            </form>

            {/* Links */}
            <div className="mt-6 text-center">
              <Link 
                to="/login" 
 className="text-muted-foreground hover:text-cosmic-gold text-xs font-sans tabular-nums transition-colors"
              >
                New Subscriber? Create Account
              </Link>
            </div>

            {/* Footer Quote */}
            <div className="mt-8 pt-6 border-t border-border text-center">
              <div className="flex items-center justify-center gap-1 mb-2">
                <Shield size={10} className="text-cosmic-gold/40" />
                <span className="text-muted-foreground text-[11px] font-sans tabular-nums ">PRIVACY FIRST</span>
                <Shield size={10} className="text-cosmic-gold/40" />
              </div>
              <p className="text-muted-foreground text-[11px] italic font-sans tabular-nums leading-relaxed">
                "A free press is the guardian of a free people."
              </p>
 <p className="text-muted-foreground text-[11px] font-sans tabular-nums mt-1">
                — THE HOUSE OF RAVANA Credo
              </p>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}