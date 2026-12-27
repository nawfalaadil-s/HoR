/**
 * Atmospheric celestial starfield and soft astral nebula layers for House of Ravana.
 * Respects reduced-motion and simplified-interface accessibility preferences via CSS.
 * @developer Nawfal Aadil S (Co-Founder)
 */

export function BackgroundStars() {
  return (
    <div className="stars-container pointer-events-none" aria-hidden="true">
      <div className="star star-1" />
      <div className="star star-2" />
      <div className="star star-3" />
      <div className="star star-4" />
      <div className="star star-5" />
    </div>
  );
}

export function FloatingOrbs() {
  return (
    <div className="astral-orbs pointer-events-none" aria-hidden="true">
      <div className="astral-orb astral-orb-burgundy" />
      <div className="astral-orb astral-orb-gold" />
    </div>
  );
}
