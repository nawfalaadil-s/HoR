// Developer: Nawfal Aadil S (Co-Founder)
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

interface RouteMetaEntry {
  title: string;
  description: string;
  indexable?: boolean;
}

const SITE_URL = "https://ho-r-kohl.vercel.app";

const META: Record<string, RouteMetaEntry> = {
  "/": {
    title: "House of Ravana – Privacy-First Social Platform & Living Realm",
    description:
      "Build visible reputation through creations, guilds, games, and consent-first Cassie AI—without ads or tracking.",
    indexable: true,
  },
  "/landing": {
    title: "House of Ravana – Privacy-First Social Platform & Living Realm",
    description:
      "Build visible reputation through creations, guilds, games, and consent-first Cassie AI—without ads or tracking.",
    indexable: true,
  },
  "/about": {
    title: "About · House of Ravana",
    description: "Learn about House of Ravana's mission, Indian origin, and privacy-first community principles.",
    indexable: true,
  },
  "/terms": {
    title: "Terms of Service · House of Ravana",
    description: "Terms of service, invite-only beta eligibility, and community conduct standards for House of Ravana.",
    indexable: true,
  },
  "/privacy-policy": {
    title: "Privacy Policy · House of Ravana",
    description:
      "How House of Ravana protects account privacy, row-level data access, and opt-in Cassie AI memory under India DPDPA.",
    indexable: true,
  },
  "/help": {
    title: "Help & Support · House of Ravana",
    description: "Answers on sign-in, JSON data export, account deletion, and Cassie AI boundaries.",
    indexable: true,
  },
  "/report": {
    title: "Report an Issue · House of Ravana",
    description: "Report safety concerns, abuse, or technical issues confidentially to the House of Ravana team.",
    indexable: true,
  },
  "/login": {
    title: "Sign In · House of Ravana",
    description: "Sign in or create an anonymous handle with Google or passwordless email verification.",
  },
  "/forgot-password": {
    title: "Recover Password · House of Ravana",
    description: "Request a secure password reset email for your House of Ravana account.",
  },
  "/reset-password": {
    title: "Reset Password · House of Ravana",
    description: "Complete password recovery for your House of Ravana account.",
  },
  "/admin/login": {
    title: "Administrator Sign In · House of Ravana",
    description: "MFA-enforced administrator access portal.",
  },
  "/home": { title: "Sanctuary · House of Ravana", description: "Your personalized daily command center." },
  "/dashboard": { title: "Dashboard · House of Ravana", description: "Your customizable sanctuary widgets and community feed." },
  "/explore": { title: "Explore · House of Ravana", description: "Discover paths, creations, and community members." },
  "/creations": { title: "Creations · House of Ravana", description: "Share and explore community creations." },
  "/feed": { title: "Feed & Stories · House of Ravana", description: "Share 24-hour stories and multi-image posts with the House of Ravana community." },
  "/messages": { title: "Messages · House of Ravana", description: "Private membership-checked conversations." },
  "/notifications": { title: "Daily Briefing · House of Ravana", description: "Your organized daily summary." },
  "/profile": { title: "My Legacy Profile · House of Ravana", description: "Your anonymous identity and personal legacy." },
  "/journey": { title: "Living Journey · House of Ravana", description: "Your personal legacy progression, milestones, and timeline." },
  "/legacy": { title: "Personal Legacy · House of Ravana", description: "Your personal legacy progression, milestones, and timeline." },
  "/impact": { title: "Personal Impact · House of Ravana", description: "Track your contributions and legacy growth." },
  "/kingdom": { title: "Living Kingdom · House of Ravana", description: "Explore the regions and seasons of the sanctuary." },
  "/guilds": { title: "Guilds · House of Ravana", description: "Join or build purpose-driven community guilds." },
  "/settings": { title: "Settings · House of Ravana", description: "Manage your anonymous identity, privacy, and preferences." },
  "/settings/profile": { title: "Identity Settings · House of Ravana", description: "Customize your anonymous username, avatar, and legacy title." },
  "/theme": { title: "Appearance & Personalization · House of Ravana", description: "Customize themes, colors, and layout." },
  "/cassie": { title: "Cassie · House of Ravana", description: "Your AI companion with consent-based living memory." },
  "/cassie-guide": { title: "Cassie Guide · House of Ravana", description: "Converse privately with Cassie." },
  "/games": { title: "Games · House of Ravana", description: "Play and earn verified achievements." },
  "/friends": { title: "Relationships · House of Ravana", description: "Nurture meaningful connections." },
  "/time-well-spent": { title: "Time Well Spent · House of Ravana", description: "Mindful wellbeing and daily reflections." },
  "/admin": { title: "Admin Dashboard · House of Ravana", description: "Privacy-preserving platform oversight and moderation." },
  "/search": { title: "Search · House of Ravana", description: "Search creations and people." },
};

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export default function RouteMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const entry = META[pathname] || META["/"];
    const isPublic = Boolean(META[pathname]?.indexable);
    const canonicalPath = pathname === "/landing" ? "/" : pathname;
    const origin =
      typeof window !== "undefined" && window.location.origin.startsWith("http")
        ? window.location.origin
        : SITE_URL;
    const fullUrl = `${origin}${canonicalPath}`;

    document.title = entry.title;
    upsertMeta("name", "description", entry.description);
    upsertMeta("name", "robots", isPublic ? "index, follow" : "noindex, nofollow");
    upsertMeta("property", "og:title", entry.title);
    upsertMeta("property", "og:description", entry.description);
    upsertMeta("property", "og:url", fullUrl);
    upsertMeta("name", "twitter:title", entry.title);
    upsertMeta("name", "twitter:description", entry.description);
    upsertMeta("name", "twitter:url", fullUrl);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", fullUrl);
  }, [pathname]);

  return null;
}
