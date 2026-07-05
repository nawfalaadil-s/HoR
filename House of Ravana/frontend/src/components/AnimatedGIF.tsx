import type { CSSProperties } from 'react';



interface AnimatedGIFProps {
  src: string;
  alt: string;
  className?: string;
  onLoad?: () => void;
  cinematic?: boolean;
  blendMode?: 'normal' | 'screen' | 'overlay' | 'multiply' | 'color-dodge';
}

export function AnimatedGIF({ src, alt, className = '', onLoad, cinematic = false, blendMode = 'normal' }: AnimatedGIFProps) {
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
