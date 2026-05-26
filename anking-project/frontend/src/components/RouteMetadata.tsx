import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const META: Record<string, { title: string; description: string }> = {
  "/":               { title: "AnKing – Privacy-First Social Platform", description: "Join AnKing, the privacy-first social platform." },
  "/home":           { title: "Home · AnKing",           description: "Your personalized feed." },
  "/explore":        { title: "Explore · AnKing",        description: "Discover posts and people." },
  "/messages":       { title: "Messages · AnKing",       description: "Your conversations." },
  "/notifications":  { title: "Notifications · AnKing",  description: "Your latest activity." },
  "/profile":        { title: "My Profile · AnKing",     description: "Your AnKing profile." },
  "/settings":       { title: "Settings · AnKing",       description: "Manage your account." },
  "/cassie":         { title: "Cassie AI · AnKing",      description: "Chat with your AI assistant." },
  "/games":          { title: "Games · AnKing",          description: "Play and earn achievements." },
  "/friends":        { title: "Friends · AnKing",        description: "Manage your connections." },
  "/search":         { title: "Search · AnKing",         description: "Search posts and people." },
  "/about":          { title: "About · AnKing",          description: "Learn about AnKing." },
  "/terms":          { title: "Terms of Service · AnKing", description: "Our terms of service." },
  "/privacy-policy": { title: "Privacy Policy · AnKing", description: "How we protect your data." },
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
