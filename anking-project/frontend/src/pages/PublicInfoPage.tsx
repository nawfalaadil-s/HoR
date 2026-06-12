import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Sparkles, Shield, FileText, HelpCircle, AlertTriangle, Globe, Lock, Users, Heart } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { useState, useEffect } from "react";

const CONTENT: Record<string, { 
  title: string; 
  body: string; 
  icon: any;
  color: string;
  sections?: { title: string; content: string }[];
}> = {
  about: {
    title: "About House of Ravana",
    icon: Sparkles,
    color: "from-cosmic-terracotta to-cosmic-gold",
    body: `House of Ravana is a privacy-first social platform built for the modern web. We believe social media should be a place for genuine human connection — without ads, without tracking, and without selling your data.\n\nBuilt with love in India 🇮🇳, House of Ravana supports multilingual communication, PWA installation on all devices, and an AI companion called Cassie to help you make the most of your experience.\n\nOur mission: give people a social space that respects their dignity, privacy, and time.`,
    sections: [
      { title: "Our Vision", content: "Create a digital public square where everyone can express themselves freely without fear of surveillance or manipulation." },
      { title: "Core Values", content: "Privacy, Transparency, Community, Innovation, and Accessibility for all users worldwide." },
      { title: "Open Source", content: "House of Ravana is built on open-source technologies and we believe in transparency at every level." }
    ]
  },
  terms: {
    title: "Terms of Service",
    icon: FileText,
    color: "from-blue-500 to-cyan-500",
    body: `By using House of Ravana, you agree to use the platform responsibly and lawfully. You must be at least 13 years old. You retain ownership of your content. We reserve the right to suspend accounts that violate community guidelines including spam, harassment, or illegal activity.\n\nHouse of Ravana is provided "as is" without warranties. We may update these terms with notice.`,
    sections: [
      { title: "User Responsibilities", content: "Respect other users, don't spam, don't post illegal content, and follow community guidelines." },
      { title: "Content Ownership", content: "You retain all rights to your content. We only need permission to display it on our platform." },
      { title: "Account Termination", content: "We reserve the right to suspend or terminate accounts that violate our terms." }
    ]
  },
  "privacy-policy": {
    title: "Privacy Policy",
    icon: Shield,
    color: "from-emerald-500 to-teal-500",
    body: `House of Ravana collects only the data needed to operate the platform: your email (for authentication), profile information you provide, and content you post.\n\nWe do not sell your data. We do not run ads. We do not track you across the web.\n\nYour data is stored securely via Supabase (hosted on AWS) and is encrypted at rest and in transit. You can delete your account and all associated data at any time from Settings.`,
    sections: [
      { title: "Data Collection", content: "We only collect essential data: email, profile info, and your posts." },
      { title: "Data Usage", content: "Your data is used only to provide and improve the platform experience." },
      { title: "Your Rights", content: "You can access, modify, or delete your data at any time from your settings." }
    ]
  },
  help: {
    title: "Help & Support",
    icon: HelpCircle,
    color: "from-purple-500 to-pink-500",
    body: `Having trouble? Here are some common questions:\n\n• Can't log in? Try resetting your password from the login page.\n• Want to change your username? Usernames are set on signup — contact support to request a change.\n• How do I delete my account? Go to Settings → Security → Delete Account.\n• How does Cassie AI work? Cassie uses Claude (by Anthropic) to provide helpful responses. Conversations are not stored permanently.\n\nFor more help, use the Report page to contact our team.`,
    sections: [
      { title: "Account Issues", content: "Reset password via login page or contact support for username changes." },
      { title: "Cassie AI", content: "Your AI companion is available 24/7 to help with platform questions." },
      { title: "Technical Support", content: "Email support@houseofravana.app for technical assistance." }
    ]
  },
  report: {
    title: "Report an Issue",
    icon: AlertTriangle,
    color: "from-red-500 to-orange-500",
    body: `To report a bug, abusive content, or a safety concern:\n\n1. Describe the issue clearly.\n2. Include the username or post URL if applicable.\n3. Send your report to: support@houseofravana.app\n\nWe take all reports seriously and will respond within 48 hours.`,
    sections: [
      { title: "Report Categories", content: "Bug reports, abusive content, safety concerns, and policy violations." },
      { title: "Response Time", content: "We aim to respond to all reports within 48 hours." },
      { title: "Confidentiality", content: "All reports are handled confidentially by our moderation team." }
    ]
  },
};

function InfoSection({ title, content }: { title: string; content: string }) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className="p-4 rounded-xl glass-morphism transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ borderColor: isHovered ? 'rgba(232, 220, 196, 0.3)' : 'rgba(232, 220, 196, 0.08)' }}
    >
      <h3 className="font-orbitron text-sm font-semibold text-cosmic-text mb-2">{title}</h3>
      <p className="text-cosmic-text/60 text-xs leading-relaxed">{content}</p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className="text-center p-4 rounded-xl glass-morphism transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ transform: isHovered ? 'translateY(-2px)' : 'none' }}
    >
      <Icon size={24} className="text-cosmic-gold mx-auto mb-2 opacity-70" />
      <p className="font-orbitron text-xl font-bold text-cosmic-text">{value}</p>
      <p className="text-cosmic-text/40 text-[9px] font-mono tracking-wider">{label}</p>
    </div>
  );
}

export default function PublicInfoPage({ section }: { section: keyof typeof CONTENT }) {
  const navigate = useNavigate();
  const location = useLocation();
  const page = CONTENT[section] ?? { 
    title: "Not Found", 
    body: "Page not found.", 
    icon: AlertTriangle,
    color: "from-gray-500 to-gray-600",
    sections: [] 
  };
  const [isLoaded, setIsLoaded] = useState(false);
  const Icon = page.icon;

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  const stats = [
    { icon: Users, label: "ACTIVE USERS", value: "10K+" },
    { icon: Globe, label: "COUNTRIES", value: "50+" },
    { icon: Lock, label: "PRIVACY FIRST", value: "100%" },
    { icon: Heart, label: "COMMUNITY", value: "GROWING" },
  ];

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Glass Header */}
      <header className={`relative z-20 mx-6 mt-6 transition-all duration-700 ${isLoaded ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
        <GlassCard className="px-6 py-3">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Icon size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  {page.title}
                </span>
                <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                  INFORMATION
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                </p>
              </div>
            </div>
            <GlassButton variant="secondary" onClick={() => navigate(-1)}>
              <ArrowLeft size={14} />
              Back
            </GlassButton>
          </div>
        </GlassCard>
      </header>

      {/* Main Content */}
      <div className={`relative z-10 max-w-4xl mx-auto px-6 py-8 transition-all duration-700 delay-100 ${isLoaded ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
        
        {/* Hero Section */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-morphism mb-4">
            <Icon size={12} className="text-cosmic-gold" />
            <span className="text-[10px] font-mono text-cosmic-text/60 tracking-wider uppercase">
              {section === "about" ? "Our Story" : section === "terms" ? "Legal" : section === "privacy-policy" ? "Privacy" : section === "help" ? "FAQ" : "Support"}
            </span>
          </div>
          <h1 className="font-orbitron text-3xl md:text-4xl font-bold gradient-text mb-4">
            {page.title}
          </h1>
          <div className="w-20 h-1 bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold rounded-full mx-auto" />
        </div>

        {/* Stats Section (only for About page) */}
        {section === "about" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            {stats.map((stat, idx) => (
              <StatCard key={idx} {...stat} />
            ))}
          </div>
        )}

        {/* Main Content Card */}
        <GlassCard className="p-6 md:p-8 mb-6" glow>
          <div className="prose prose-invert max-w-none">
            <div className="text-cosmic-text/80 text-sm leading-relaxed whitespace-pre-wrap space-y-4">
              {page.body.split('\n\n').map((paragraph, idx) => (
                <p key={idx} className="leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </GlassCard>

        {/* Additional Sections */}
        {page.sections && page.sections.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-4 rounded-full bg-cosmic-gold" />
              <h2 className="font-orbitron text-sm tracking-wider text-cosmic-gold uppercase">Additional Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {page.sections.map((section, idx) => (
                <InfoSection key={idx} title={section.title} content={section.content} />
              ))}
            </div>
          </div>
        )}

        {/* Contact Section (for Help and Report pages) */}
        {(section === "help" || section === "report") && (
          <GlassCard className="p-6 text-center" hover>
            <div className="flex items-center justify-center gap-2 mb-3">
              <Sparkles size={16} className="text-cosmic-gold" />
              <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Need More Help?</span>
            </div>
            <p className="text-cosmic-text/50 text-sm mb-4">
              Can't find what you're looking for? Reach out to our support team.
            </p>
            <GlassButton variant="gradient" onClick={() => window.location.href = "mailto:support@houseofravana.app"}>
              Contact Support
              <ArrowLeft size={14} className="rotate-180" />
            </GlassButton>
          </GlassCard>
        )}

        {/* Last Updated (for Terms and Privacy) */}
        {(section === "terms" || section === "privacy-policy") && (
          <div className="text-center mt-6">
            <p className="text-cosmic-text/30 text-[9px] font-mono">
              Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        )}
      </div>

      {/* Glass Footer */}
      <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-6 mt-8">
        <div className="max-w-4xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-mono text-[8px] tracking-wider text-cosmic-text/30 uppercase flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
            {page.title}
            <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
          </span>
          <span className="font-mono text-[8px] text-cosmic-text/30">
            © {new Date().getFullYear()} House of Ravana
          </span>
        </div>
      </footer>
    </div>
  );
}