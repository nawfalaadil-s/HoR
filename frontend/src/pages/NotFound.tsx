/**
 * Not Found Page
 * @route *
 * Fallback 404 page with navigation back to the sanctuary.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useNavigate } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import { GlassButton } from "@/components/GlassButton";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen cosmic-bg flex flex-col items-center justify-center text-center px-6 py-12">
      <div className="max-w-md w-full rounded-2xl bg-card border border-border/80 p-8 sm:p-10 space-y-5 shadow-lg">
        <p className="font-mono text-xs uppercase tracking-widest text-secondary">404 · Route Not Found</p>
        <div className="font-display text-6xl sm:text-7xl font-bold tracking-tight text-primary tabular-nums select-none">
          404
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-foreground">Page not found</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            This page doesn&apos;t exist or was moved. Let&apos;s get you back to the sanctuary.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <GlassButton onClick={() => navigate(-1)} variant="outline" className="w-full sm:w-auto">
            <ArrowLeft size={16} /> Go Back
          </GlassButton>
          <GlassButton onClick={() => navigate("/home")} variant="primary" className="w-full sm:w-auto">
            <Home size={16} /> Go Home
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
