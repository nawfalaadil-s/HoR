// Apply saved theme immediately to prevent flicker (externalized for strict CSP without 'unsafe-inline')
(function () {
  try {
    var theme = localStorage.getItem("theme") || "cosmic";
    var root = document.documentElement;
    root.classList.remove("light", "dark", "cosmic", "aurora", "sakura");
    root.classList.add(theme);
    if (theme === "light") {
      root.style.setProperty("--background", "0 0% 100%");
      root.style.setProperty("--foreground", "222 20% 6%");
      root.style.setProperty("--cosmic-space", "#F7F4EF");
      root.style.setProperty("--cosmic-text", "#0B0C10");
      root.style.setProperty("--cosmic-terracotta", "#C97A63");
      root.style.setProperty("--cosmic-gold", "#E8DCC4");
    } else if (theme === "dark") {
      root.style.setProperty("--background", "222 20% 6%");
      root.style.setProperty("--foreground", "210 40% 96%");
      root.style.setProperty("--cosmic-space", "#0B0C10");
      root.style.setProperty("--cosmic-text", "#F7F4EF");
      root.style.setProperty("--cosmic-terracotta", "#C97A63");
      root.style.setProperty("--cosmic-gold", "#E8DCC4");
    } else if (theme === "cosmic") {
      root.classList.add("dark");
      root.style.setProperty("--background", "222 20% 6%");
      root.style.setProperty("--foreground", "210 40% 96%");
      root.style.setProperty("--cosmic-space", "#0B0C10");
      root.style.setProperty("--cosmic-terracotta", "#C97A63");
      root.style.setProperty("--cosmic-gold", "#E8DCC4");
      root.style.setProperty("--cosmic-text", "#F7F4EF");
    } else if (theme === "aurora") {
      root.style.setProperty("--background", "160 30% 6%");
      root.style.setProperty("--foreground", "150 20% 92%");
      root.style.setProperty("--cosmic-space", "#0A1A10");
      root.style.setProperty("--cosmic-terracotta", "#5B8C6A");
      root.style.setProperty("--cosmic-gold", "#A8E6C0");
      root.style.setProperty("--cosmic-text", "#E0F0E4");
    } else if (theme === "sakura") {
      root.style.setProperty("--background", "330 25% 8%");
      root.style.setProperty("--foreground", "340 15% 92%");
      root.style.setProperty("--cosmic-space", "#1A0A12");
      root.style.setProperty("--cosmic-terracotta", "#D4748A");
      root.style.setProperty("--cosmic-gold", "#F4A8B8");
      root.style.setProperty("--cosmic-text", "#FCE4EC");
    }
  } catch (_e) {
    // Non-fatal fallback if storage is unavailable
  }
})();
