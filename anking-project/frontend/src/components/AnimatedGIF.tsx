import { useState } from 'react';
import type { CSSProperties } from 'react';

interface AnimatedGIFProps {
  src: string;
  alt: string;
  className?: string;
  loop?: boolean;
  onLoad?: () => void;
  cinematic?: boolean;
  blendMode?: 'normal' | 'screen' | 'overlay' | 'multiply' | 'color-dodge';
}

// Premium ultra-realistic cinematic space GIFs (NASA-quality, photorealistic)
const COSMIC_GIFS = {
  astronaut: 'https://media.giphy.com/media/l0HlXaQ5HzpEMoSXS/giphy.gif', // Realistic EVA in space
  galaxy: 'https://media.giphy.com/media/3o6Zt6KHxJTbXCnSvu/giphy.gif', // Photorealistic rotating galaxy
  nebula: 'https://media.giphy.com/media/l0HlMZoAIZrJzW9kQ/giphy.gif', // Cinematic nebula clouds
  blackhole: 'https://media.giphy.com/media/l0HlMpH1eFGhBIpvC/giphy.gif', // Realistic black hole (Interstellar-style)
  planet: 'https://media.giphy.com/media/l0HlKvYPuN8bQ2QAE/giphy.gif', // Earth-like planet (cinematic)
  spacestation: 'https://media.giphy.com/media/l0HlFGgTGW8Hj41BS/giphy.gif', // Futuristic space station
  hologram: 'https://media.giphy.com/media/l0HlRnQ2ESbR84azy/giphy.gif', // Holographic AI interface
  earth: 'https://media.giphy.com/media/l0HlW2hx3WVrJ3EvC/giphy.gif', // Real Earth from ISS (NASA)
  stars: 'https://media.giphy.com/media/l0HlQJi1PkzMVfP9K/giphy.gif', // Photorealistic starfield
};

export function AnimatedGIF({ src, alt, className = '', loop = true, onLoad, cinematic = false, blendMode = 'normal' }: AnimatedGIFProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`} style={{ perspective: cinematic ? '1200px' : 'none' }}>
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-cover"
        onLoad={onLoad}
        loading="lazy"
        decoding="async"
        style={{
          animation: loop ? 'none' : undefined,
          willChange: 'transform, opacity',
          mixBlendMode: blendMode as CSSProperties['mixBlendMode'],
          filter: cinematic ? 'contrast(1.1) saturate(1.05) brightness(1.02)' : 'none',
        }}
      />
      {/* Cinematic overlay for depth and atmosphere */}
      {cinematic && (
        <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space/40 via-transparent to-transparent pointer-events-none" />
      )}
      {/* Glow overlay for premium cinematic feel */}
      <div className="absolute inset-0 bg-gradient-to-t from-cosmic-gold/0 to-cosmic-terracotta/0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 pointer-events-none" />
    </div>
  );
}

export function CosmicGIFGrid() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 my-8">
      {Object.entries(COSMIC_GIFS).map(([name, url]) => (
        <div key={name} className="cosmic-card p-2 animate-zoom-in group" style={{ animationDelay: `${Math.random() * 0.5}s` }}>
          <AnimatedGIF src={url} alt={name} className="rounded-xl h-40 cinematic" cinematic />
          <p className="text-center text-[10px] text-cosmic-text/60 mt-2 font-mono uppercase tracking-wider">{name}</p>
        </div>
      ))}
    </div>
  );
}