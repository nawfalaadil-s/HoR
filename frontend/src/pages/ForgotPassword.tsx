/**
 * Forgot Password Page
 * @route /forgot-password
 * Allows users to request a password reset email via Supabase Auth.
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
          {/* Back Button */}
          <button 
            onClick={() => navigate("/login")}
            className="flex items-center gap-2 text-muted-foreground hover:text-cosmic-gold transition-colors mb-6 group"
          >
            <ArrowLeft size={16} className=" transition-transform" />
            Back to Sign In
          </button>

          <GlassCard className="p-8" glow>
            {/* Header */}
            <div className="text-center mb-6">
              <div className="relative w-16 h-16 mx-auto mb-4">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                <div className="absolute inset-0 rounded-full border border-border " />
                <div className="relative w-16 h-16 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                  <Mail size={24} className="text-cosmic-space" />
                </div>
              </div>
              <h1 className="font-orbitron text-2xl font-bold gradient-text">Reset Password</h1>
              <p className="text-muted-foreground text-sm mt-2">
                Enter your email to receive a password reset link
              </p>
            </div>

            {/* Success Message */}
            {message && (
              <div className="mb-4 p-3 rounded-xl bg-cosmic-gold/20 border border-border text-cosmic-gold text-sm flex items-start gap-2">
                <Sparkles size={14} className="mt-0.5" />
                <span>{message}</span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-cosmic-terracotta/20 border border-cosmic-terracotta/50 text-cosmic-terracotta text-sm flex items-start gap-2">
                <span></span>
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleResetPassword} className="space-y-5">
              <div>
                <label htmlFor="forgot-email" className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl glass-input"
                    placeholder="reader@example.com"
                  />
                </div>
              </div>

              <GlassButton 
                type="submit" 
                variant="gradient" 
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