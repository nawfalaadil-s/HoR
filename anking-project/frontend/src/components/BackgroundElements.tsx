export function BackgroundStars() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {[...Array(80)].map((_, i) => (
        <div
          key={i}
          className="absolute bg-white rounded-full animate-twinkle"
          style={{
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            width: `${Math.random() * 3 + 1}px`,
            height: `${Math.random() * 3 + 1}px`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${Math.random() * 3 + 2}s`,
            opacity: Math.random() * 0.7 + 0.3,
          }}
        />
      ))}
    </div>
  );
}

export function FloatingOrbs() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="absolute top-20 -left-20 w-96 h-96 rounded-full bg-cosmic-terracotta/8 blur-3xl animate-float-slow" />
      <div className="absolute bottom-20 -right-20 w-96 h-96 rounded-full bg-cosmic-gold/8 blur-3xl animate-float-slow" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-cosmic-terracotta/3 blur-3xl animate-pulse" />
      <div className="absolute bottom-1/3 left-1/4 w-64 h-64 rounded-full bg-cosmic-gold/5 blur-3xl animate-pulse" style={{ animationDelay: '3s' }} />
      <div className="absolute top-1/4 right-1/4 w-72 h-72 rounded-full bg-cosmic-terracotta/4 blur-3xl animate-float" style={{ animationDelay: '1s' }} />
    </div>
  );
}