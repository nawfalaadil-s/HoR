export function FloatingOrbs() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="absolute top-20 -left-20 w-96 h-96 rounded-full bg-cosmic-terracotta/10 blur-3xl animate-float-slow" />
      <div className="absolute bottom-20 -right-20 w-96 h-96 rounded-full bg-cosmic-gold/10 blur-3xl animate-float-slow" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-cosmic-terracotta/5 blur-3xl animate-pulse" />
      <div className="absolute bottom-1/3 left-1/4 w-64 h-64 rounded-full bg-cosmic-gold/5 blur-3xl animate-pulse" style={{ animationDelay: '3s' }} />
    </div>
  );
}