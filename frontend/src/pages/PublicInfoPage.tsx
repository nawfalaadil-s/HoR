/**
 * Public Info Page
 * @route /help, /report, /terms, /privacy-policy, /about
 * Renders public help, reporting, terms, privacy policy, and about sections.
 */

import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles, Shield, FileText, HelpCircle, AlertTriangle, Globe, Lock, Users, Heart, type LucideIcon } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { useState, useEffect } from "react";

const CONTENT: Record<string, { 
  title: string; 
  body: string; 
  icon: LucideIcon;
  color: string;
  sections?: { title: string; content: string }[];
}> = {
  about: {
    title: "About House of Ravana",
    icon: Sparkles,
    color: "bg-cosmic-terracotta",
    body: `House of Ravana is a privacy-first social platform built for the modern web. We believe social media should be a place for genuine human connection — without ads, without tracking, and without selling your data.\n\nBuilt with love in India , House of Ravana supports multilingual communication, PWA installation on all devices, and an AI companion called Cassie to help you make the most of your experience.\n\nOur mission: give people a social space that respects their dignity, privacy, and time.`,
    sections: [
      { title: "Our Vision", content: "Create a digital public square where everyone can express themselves freely without fear of surveillance or manipulation." },
      { title: "Core Values", content: "Privacy, Transparency, Community, Innovation, and Accessibility for all users worldwide." },
      { title: "Open Source", content: "House of Ravana is built on open-source technologies and we believe in transparency at every level." }
    ]
  },
  terms: {
    title: "Terms of Service",
    icon: FileText,
    color: "bg-blue-500",
    body: `By using House of Ravana, you agree to use the platform responsibly and lawfully. For our invite-only India beta, you must be at least 18 years old (or hold verifiable parental/guardian consent under applicable Indian law, subject to legal counsel review). You retain ownership of your content. We reserve the right to suspend accounts that violate community guidelines including spam, harassment, or illegal activity.\n\nHouse of Ravana is provided "as is" without warranties. We may update these terms with notice.`,
    sections: [
      { title: "Eligibility & Beta Scope", content: "Invite-only India beta is intended for adults 18+; minors require verifiable parental/guardian consent where applicable." },
      { title: "User Responsibilities", content: "Respect other users, don't spam, don't post illegal content, and follow community guidelines." },
      { title: "Content Ownership & Termination", content: "You retain rights to your content. Accounts violating safety or abuse rules may be suspended." }
    ]
  },
  "privacy-policy": {
    title: "Privacy Policy",
    icon: Shield,
    color: "bg-emerald-500",
    body: `House of Ravana collects only the data needed to operate the platform: your email (for authentication), profile information you provide, and content you post.\n\nWe do not sell your data. We do not run ads. We do not track you across third-party sites.\n\nYour data is protected in transit over HTTPS/TLS, encrypted at rest by managed PostgreSQL storage, and protected by row-level access policies. Direct messages are access-controlled by conversation membership (not end-to-end encrypted). When you chat with Cassie AI, your prompts are processed via OpenAI (gpt-4o-mini); persistent conversation memory is opt-in and subject to your chosen retention limit.\n\nUnder India's Digital Personal Data Protection framework (DPDPA), you can review consent settings, download a JSON copy of your personal data, clear stored Cassie conversations, or permanently delete your account from Privacy & Security settings. Grievance & privacy contact: support@houseofravana.app.`,
    sections: [
      { title: "Data Collection & AI", content: "Essential account/social data plus opt-in Cassie memory processed by OpenAI (gpt-4o-mini)." },
      { title: "Data Principal Rights", content: "Consent management, JSON export, Cassie history deletion, and self-service account erasure." },
      { title: "Grievance & Security Contact", content: "Contact support@houseofravana.app for privacy grievances, consent withdrawal help, or security reports." }
    ]
  },
  help: {
    title: "Help & Support",
    icon: HelpCircle,
    color: "bg-cosmic-terracotta",
    body: `Having trouble? Here are some common questions:\n\n• Can't log in? Try resetting your password from the login page.\n• Want to download your data? Go to Settings → Privacy → Download My Data (JSON).\n• How do I delete my account? Go to Settings → Security → Delete Account and confirm permanent removal.\n• How does Cassie AI work? Cassie uses OpenAI (gpt-4o-mini) to assist you. Persistent history is stored only if you opt in under Privacy settings, and can be cleared anytime. Cassie is an AI companion — not a medical professional or therapist.\n\nFor more help, use the Report page to contact our team.`,
    sections: [
      { title: "Account Issues", content: "Reset your password via login, or export/delete your account from Security settings." },
      { title: "Cassie AI", content: "Powered by OpenAI (gpt-4o-mini) with opt-in memory and clear non-clinical safety boundaries." },
      { title: "Technical Support", content: "Email support@houseofravana.app for technical assistance." }
    ]
  },
  report: {
    title: "Report an Issue",
    icon: AlertTriangle,
    color: "bg-red-500",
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
      <p className="text-muted-foreground text-xs leading-relaxed">{content}</p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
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
      <p className="text-muted-foreground text-[11px] font-sans tabular-nums ">{label}</p>
    </div>
  );
}

export default function PublicInfoPage({ section }: { section: keyof typeof CONTENT }) {
  const navigate = useNavigate();
  const page = CONTENT[section] ?? { 
    title: "Not Found", 
    body: "Page not found.", 
    icon: AlertTriangle,
    color: "bg-gray-500",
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
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                <div className="relative w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                  <Icon size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  {page.title}
                </span>
                <p className="text-[11px] text-muted-foreground font-sans tabular-nums  flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                  INFORMATION
                  <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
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
            <span className="text-[11px] font-sans tabular-nums text-muted-foreground  ">
              {section === "about" ? "Our Story" : section === "terms" ? "Legal" : section === "privacy-policy" ? "Privacy" : section === "help" ? "FAQ" : "Support"}
            </span>
          </div>
          <h1 className="font-orbitron text-3xl md:text-4xl font-bold gradient-text mb-4">
            {page.title}
          </h1>
          <div className="w-20 h-1 bg-cosmic-terracotta rounded-full mx-auto" />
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
 <h2 className="font-orbitron text-sm text-cosmic-gold ">Additional Information</h2>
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
 <span className="font-orbitron text-xs text-cosmic-gold ">Need More Help?</span>
            </div>
            <p className="text-muted-foreground text-sm mb-4">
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
            <p className="text-muted-foreground text-[11px] font-sans tabular-nums">
              Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        )}
      </div>

      {/* Glass Footer */}
      <footer className="relative z-10 border-t border-border py-5 px-6 mt-8">
        <div className="max-w-4xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-sans tabular-nums text-[11px]  text-muted-foreground  flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
            {page.title}
            <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
          </span>
          <span className="font-sans tabular-nums text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} House of Ravana
          </span>
        </div>
      </footer>
    </div>
  );
}