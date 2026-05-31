import { AnimatedGIF } from './AnimatedGIF';

export function BackgroundStars() {
  return (
    <>
      {/* Photorealistic starfield GIF background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-40 mix-blend-overlay">
        <AnimatedGIF src="https://media.giphy.com/media/l0HlQJi1PkzMVfP9K/giphy.gif" alt="starfield" className="w-full h-full object-cover" />
      </div>
      {/* Procedural twinkling stars overlay */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="absolute bg-white rounded-full animate-twinkle"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              width: `${Math.random() * 2 + 0.5}px`,
              height: `${Math.random() * 2 + 0.5}px`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${Math.random() * 3 + 2}s`,
              opacity: Math.random() * 0.6 + 0.2,
              boxShadow: '0 0 3px rgba(232, 220, 196, 0.8)',
            }}
          />
        ))}
      </div>
    </>
  );
}

export function FloatingOrbs() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {/* Ultra-realistic nebula background at very low opacity */}
      <div className="absolute inset-0 opacity-10 mix-blend-screen pointer-events-none">
        <AnimatedGIF src="https://media.giphy.com/media/l0HlMpH1eFGhBIpvC/giphy.gif" alt="nebula" className="w-full h-full object-cover" cinematic />
      </div>
      
      {/* Cinematic particle orbs with enhanced glow */}
      <div className="absolute top-20 -left-20 w-96 h-96 rounded-full bg-gradient-to-br from-cosmic-terracotta/12 to-cosmic-terracotta/4 blur-3xl animate-float-slow shadow-[0_0_80px_rgba(201,122,99,0.2)]" />
      <div className="absolute bottom-20 -right-20 w-96 h-96 rounded-full bg-gradient-to-br from-cosmic-gold/12 to-cosmic-gold/4 blur-3xl animate-float-slow shadow-[0_0_80px_rgba(232,220,196,0.2)]" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-cosmic-terracotta/5 to-transparent blur-3xl animate-pulse shadow-[inset_0_0_60px_rgba(201,122,99,0.1)]" />
      <div className="absolute bottom-1/3 left-1/4 w-80 h-80 rounded-full bg-gradient-to-br from-cosmic-gold/8 to-transparent blur-3xl animate-pulse shadow-[0_0_60px_rgba(232,220,196,0.1)]" style={{ animationDelay: '3s' }} />
      <div className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full bg-gradient-to-br from-cosmic-terracotta/6 to-transparent blur-3xl animate-float shadow-[0_0_60px_rgba(201,122,99,0.12)]" style={{ animationDelay: '1s' }} />
      
      {/* Realistic planet silhouette for depth */}
      <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full opacity-20 animate-rotate-slow" style={{ background: 'radial-gradient(circle at 30% 30%, rgba(232, 220, 196, 0.2), transparent 70%)' }} />
    </div>
  );
}