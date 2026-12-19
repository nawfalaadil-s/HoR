// Developer: Nawfal Aadil S (Co-Founder)
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const META: Record<string, { title: string; description: string }> = {
  "/":               { title: "House of Ravana – Digital Sanctuary", description: "Enter a privacy-first anonymous digital sanctuary where you belong, grow, and craft your legacy." },
  "/landing":        { title: "House of Ravana – Digital Sanctuary", description: "Privacy-first anonymous social platform and living kingdom." },
  "/login":          { title: "Sign In · House of Ravana",           description: "Enter the sanctuary with your anonymous identity." },
  "/home":           { title: "Sanctuary · House of Ravana",         description: "Your personalized daily command center." },
  "/dashboard":      { title: "Dashboard · House of Ravana",         description: "Your customizable sanctuary widgets and community feed." },
  "/explore":        { title: "Explore · House of Ravana",           description: "Discover paths, creations, and community members." },
  "/creations":      { title: "Creations · House of Ravana",         description: "Share and explore community creations." },
  "/messages":       { title: "Messages · House of Ravana",          description: "Private encrypted-in-transit conversations." },
  "/notifications":  { title: "Daily Briefing · House of Ravana",    description: "Your organized daily summary." },
  "/profile":        { title: "My Legacy Profile · House of Ravana", description: "Your anonymous identity and personal legacy." },
  "/journey":        { title: "Living Journey · House of Ravana",    description: "Your personal legacy progression, milestones, and timeline." },
  "/legacy":         { title: "Personal Legacy · House of Ravana",   description: "Your personal legacy progression, milestones, and timeline." },
  "/impact":         { title: "Personal Impact · House of Ravana",   description: "Track your contributions and legacy growth." },
  "/kingdom":        { title: "Living Kingdom · House of Ravana",    description: "Explore the regions and seasons of the sanctuary." },
  "/guilds":         { title: "Guilds · House of Ravana",            description: "Join or build purpose-driven community guilds." },
  "/settings":       { title: "Settings · House of Ravana",          description: "Manage your anonymous identity, privacy, and preferences." },
  "/settings/profile": { title: "Identity Settings · House of Ravana", description: "Customize your anonymous username, avatar, and legacy title." },
  "/theme":          { title: "Appearance & Personalization · House of Ravana", description: "Customize themes, colors, and layout." },
  "/cassie":         { title: "Cassie · House of Ravana",            description: "Your AI companion with consent-based living memory." },
  "/cassie-guide":   { title: "Cassie Guide · House of Ravana",      description: "Converse privately with Cassie." },
  "/games":          { title: "Games · House of Ravana",             description: "Play and earn achievements." },
  "/friends":        { title: "Relationships · House of Ravana",     description: "Nurture meaningful connections." },
  "/time-well-spent":{ title: "Time Well Spent · House of Ravana",   description: "Mindful wellbeing and daily reflections." },
  "/admin":          { title: "Admin Dashboard · House of Ravana",   description: "Privacy-preserving platform oversight and moderation." },
  "/search":         { title: "Search · House of Ravana",            description: "Search creations and people." },
  "/about":          { title: "About · House of Ravana",             description: "Learn about House of Ravana." },
  "/terms":          { title: "Terms of Service · House of Ravana",  description: "Our terms of service." },
  "/privacy-policy": { title: "Privacy Policy · House of Ravana",    description: "How we protect your anonymity and data." },
};

export default function RouteMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = META[pathname] || META["/"];
    document.title = meta.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", meta.description);
  }, [pathname]);

  return null;
}
