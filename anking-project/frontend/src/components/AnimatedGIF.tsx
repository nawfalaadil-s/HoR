import { useEffect, useState } from 'react';

interface AnimatedGIFProps {
  src: string;
  alt: string;
  className?: string;
  loop?: boolean;
  onLoad?: () => void;
}

// Free cosmic-themed GIFs (replace with your actual GIF URLs)
const COSMIC_GIFS = {
  galaxy: 'https://media.giphy.com/media/3o7abB06u9bNzA8LC8/giphy.gif',
  stars: 'https://media.giphy.com/media/26BRv0ThflBHCx1Yw/giphy.gif',
  neon: 'https://media.giphy.com/media/xT9IgzoKnwFNmISR8/giphy.gif',
  space: 'https://media.giphy.com/media/3o7abB06u9bNzA8LC8/giphy.gif',
  abstract: 'https://media.giphy.com/media/l0MYEqEzwMWFCg8rm/giphy.gif',
};

export function AnimatedGIF({ src, alt, className = '', loop = true, onLoad }: AnimatedGIFProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}>
      <img 
        src={src} 
        alt={alt}
        className="w-full h-full object-cover"
        onLoad={onLoad}
        style={{ animation: loop ? 'none' : undefined }}
      />
      {/* Glass overlay for blending */}
      <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space/60 to-transparent pointer-events-none" />
    </div>
  );
}

export function CosmicGIFGrid() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-8">
      {Object.entries(COSMIC_GIFS).map(([name, url]) => (
        <div key={name} className="cosmic-card p-2 animate-zoom-in" style={{ animationDelay: `${Math.random() * 0.5}s` }}>
          <AnimatedGIF src={url} alt={name} className="rounded-xl h-32" />
          <p className="text-center text-xs text-cosmic-text/60 mt-2 font-mono">{name}</p>
        </div>
      ))}
    </div>
  );
}