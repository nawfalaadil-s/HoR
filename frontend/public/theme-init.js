// Developer: Nawfal Aadil S (Co-Founder)
// Apply saved Living Realm theme immediately to prevent flicker (externalized for strict CSP without 'unsafe-inline')
(function () {
  try {
    var theme = localStorage.getItem("theme") || "cosmic";
    var root = document.documentElement;
    root.classList.remove("light", "dark", "cosmic", "aurora", "sakura", "royal", "custom");
    root.classList.add(theme);
    if (theme === "light") {
      root.style.setProperty("--cosmic-space", "#F5F0E6");
      root.style.setProperty("--cosmic-text", "#251725");
      root.style.setProperty("--cosmic-terracotta", "#641E36");
      root.style.setProperty("--cosmic-gold", "#8F6A29");
    } else {
      root.classList.add("dark");
      if (theme === "aurora") {
        root.style.setProperty("--cosmic-space", "#0A1A10");
        root.style.setProperty("--cosmic-terracotta", "#4EA87E");
        root.style.setProperty("--cosmic-gold", "#A8E6C0");
        root.style.setProperty("--cosmic-text", "#E0F0E4");
      } else if (theme === "sakura") {
        root.style.setProperty("--cosmic-space", "#1A0A12");
        root.style.setProperty("--cosmic-terracotta", "#D4748A");
        root.style.setProperty("--cosmic-gold", "#F4A8B8");
        root.style.setProperty("--cosmic-text", "#FCE4EC");
      } else if (theme === "royal") {
        root.style.setProperty("--cosmic-space", "#110B1C");
        root.style.setProperty("--cosmic-terracotta", "#B8860B");
        root.style.setProperty("--cosmic-gold", "#F3D98B");
        root.style.setProperty("--cosmic-text", "#FAF5E8");
      } else {
        root.style.setProperty("--cosmic-space", "#251725");
        root.style.setProperty("--cosmic-text", "#F5F0E6");
        root.style.setProperty("--cosmic-terracotta", "#A97883");
        root.style.setProperty("--cosmic-gold", "#C6A15B");
      }
    }
  } catch (_e) {
    // Non-fatal fallback if storage is unavailable
  }
})();
