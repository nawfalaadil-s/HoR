import { useTheme } from "@/contexts/ThemeContext";
import { Check } from "lucide-react";

const THEMES = [
  { id: "dark",     label: "Cosmic Dark",  desc: "Deep space with cyan neon",   preview: "from-[#0a0c10] to-[#0a1a1a]", accent: "bg-cyan-400" },
  { id: "light",    label: "Clean Light",  desc: "Minimal and bright",          preview: "from-[#f8fafc] to-[#f0fafa]", accent: "bg-teal-500" },
  { id: "midnight", label: "Midnight",     desc: "Pure indigo darkness",        preview: "from-[#0d0d1f] to-[#0d0820]", accent: "bg-indigo-400" },
  { id: "aurora",   label: "Aurora",       desc: "Northern lights inspired",    preview: "from-[#051a14] to-[#05101a]", accent: "bg-emerald-400" },
  { id: "sakura",   label: "Sakura",       desc: "Cherry blossom nights",       preview: "from-[#1a0a10] to-[#1a0a18]", accent: "bg-pink-400" },
] as const;

export default function ThemeSelector() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-2">Themes</h1>
      <p className="text-muted-foreground text-sm mb-6">Choose your visual style. Changes apply instantly.</p>

      <div className="space-y-3">
        {THEMES.map(t => (
          <button key={t.id} onClick={() => setTheme(t.id)}
            className={`w-full flex items-center gap-4 post-card p-4 hover:border-primary/40 transition-all
              ${theme === t.id ? "border-primary/50 bg-primary/5" : ""}`}>
            {/* Preview swatch */}
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${t.preview} border border-white/10 flex items-center justify-center shrink-0`}>
              <div className={`w-4 h-4 rounded-full ${t.accent}`} />
            </div>
            <div className="flex-1 text-left">
              <p className="font-semibold text-sm">{t.label}</p>
              <p className="text-xs text-muted-foreground">{t.desc}</p>
            </div>
            {theme === t.id && (
              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                <Check size={14} className="text-black" />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
