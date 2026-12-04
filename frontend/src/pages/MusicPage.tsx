import { Music } from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { GlassCard } from "@/components/GlassCard";

export default function MusicPage() {
  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg flex items-center justify-center p-6">
        <BackgroundStars />
        <FloatingOrbs />
        <GlassCard className="max-w-md w-full p-8 text-center" glow cinematic>
          <div className="w-16 h-16 rounded-full bg-cosmic-terracotta/20 flex items-center justify-center mx-auto mb-6">
            <Music size={32} className="text-cosmic-terracotta" />
          </div>
          <h1 className="font-orbitron text-2xl font-bold text-cosmic-text mb-4">Cosmic Radio</h1>
          <p className="text-muted-foreground mb-6 leading-relaxed">
            The frequencies are still calibrating. Music and audio sharing features will be available in an upcoming transmission.
          </p>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-cosmic-gold/5 px-4 py-2">
            <div className="w-2 h-2 rounded-full bg-cosmic-gold " />
            <span className="font-sans tabular-nums text-[11px]  text-cosmic-gold ">Coming Soon</span>
          </div>
        </GlassCard>
      </div>
    </MotionWrapper>
  );
}
