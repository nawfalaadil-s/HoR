import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatedGIF } from "@/components/AnimatedGIF";

export default function CassieBubble() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pulse, setPulse] = useState(true);

  // Don't show on cassie page or public pages
  const hidden = ["/cassie", "/login", "/", "/about", "/terms", "/privacy-policy", "/help"].includes(location.pathname);
  if (!user || hidden) return null;

  return (
    <button
      onClick={() => { setPulse(false); navigate("/cassie"); }}
      className="fixed bottom-20 right-4 z-50 md:bottom-8 md:right-6 group"
      aria-label="Open Cassie AI assistant"
    >
      {/* Glow ring */}
      {pulse && (
        <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
      )}
      <span className="absolute inset-0 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors" />

      {/* Avatar */}
      <div className="relative w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-primary shadow-lg shadow-primary/30 group-hover:scale-110 transition-transform cinematic-lighting">
        <AnimatedGIF
          src="https://media.giphy.com/media/l0HlRnQ2ESbR84azy/giphy.gif"
          alt="Cassie"
          className="w-full h-full object-cover"
          cinematic
        />
      </div>

      {/* Tooltip */}
      <span className="absolute bottom-full right-0 mb-2 px-3 py-1 bg-card border border-border text-foreground text-xs rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-lg pointer-events-none font-mono">
        Ask Cassie ✨
      </span>
    </button>
  );
}
