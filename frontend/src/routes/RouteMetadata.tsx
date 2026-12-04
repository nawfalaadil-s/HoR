import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const META: Record<string, { title: string; description: string }> = {
  "/":               { title: "House of Ravana – Digital Sanctuary", description: "Enter a digital sanctuary where you belong, grow, and thrive." },
  "/home":           { title: "Sanctuary · House of Ravana",      description: "Your daily command center." },
  "/explore":        { title: "Explore · House of Ravana",        description: "Discover creations and people." },
  "/messages":       { title: "Messages · House of Ravana",       description: "Your conversations." },
  "/notifications":  { title: "Daily Briefing · House of Ravana", description: "Your organized daily summary." },
  "/profile":        { title: "My Profile · House of Ravana",     description: "Your House of Ravana profile." },
  "/settings":       { title: "Settings · House of Ravana",       description: "Manage your account." },
  "/cassie":         { title: "Cassie · House of Ravana",         description: "Your trusted guide in the sanctuary." },
  "/games":          { title: "Games · House of Ravana",          description: "Play and earn achievements." },
  "/friends":        { title: "Relationships · House of Ravana",  description: "Nurture meaningful connections." },
  "/search":         { title: "Search · House of Ravana",         description: "Search creations and people." },
  "/about":          { title: "About · House of Ravana",          description: "Learn about House of Ravana." },
  "/terms":          { title: "Terms of Service · House of Ravana", description: "Our terms of service." },
  "/privacy-policy": { title: "Privacy Policy · House of Ravana", description: "How we protect your data." },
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
