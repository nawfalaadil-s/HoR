/**
 * Not Found Page
 * @route *
 * Fallback 404 page with navigation back to the sanctuary.
 */

import { useNavigate } from "react-router-dom";
import { Home } from "lucide-react";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center px-6">
      <div className="relative mb-6">
        <div className="text-[8rem] font-bold leading-none gradient-text select-none">404</div>
        <div className="absolute inset-0 text-[8rem] font-bold leading-none text-primary/5  select-none">404</div>
      </div>
      <h1 className="text-2xl font-bold mb-2">Page not found</h1>
      <p className="text-muted-foreground mb-8 max-w-xs">This page doesn't exist or was moved. Let's get you back on track.</p>
      <button onClick={() => navigate("/home")}
        className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary text-black font-semibold hover:bg-primary/90 transition-colors">
        <Home size={16} /> Go Home
      </button>
    </div>
  );
}
