import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const META: Record<string, { title: string; description: string }> = {
  "/":               { title: "House of Ravana – Privacy-First Social Platform", description: "Join House of Ravana, the privacy-first social platform." },
  "/home":           { title: "Home · House of Ravana",           description: "Your personalized feed." },
  "/explore":        { title: "Explore · House of Ravana",        description: "Discover posts and people." },
  "/messages":       { title: "Messages · House of Ravana",       description: "Your conversations." },
  "/notifications":  { title: "Notifications · House of Ravana",  description: "Your latest activity." },
  "/profile":        { title: "My Profile · House of Ravana",     description: "Your House of Ravana profile." },
  "/settings":       { title: "Settings · House of Ravana",       description: "Manage your account." },
  "/cassie":         { title: "Cassie AI · House of Ravana",      description: "Chat with your AI assistant." },
  "/games":          { title: "Games · House of Ravana",          description: "Play and earn achievements." },
  "/friends":        { title: "Friends · House of Ravana",        description: "Manage your connections." },
  "/search":         { title: "Search · House of Ravana",         description: "Search posts and people." },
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
