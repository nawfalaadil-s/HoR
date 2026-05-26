// ─── PublicInfoPage.tsx ────────────────────────
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const CONTENT: Record<string, { title: string; body: string }> = {
  about: {
    title: "About AnKing",
    body: `AnKing is a privacy-first social platform built for the modern web. We believe social media should be a place for genuine human connection — without ads, without tracking, and without selling your data.\n\nBuilt with love in India 🇮🇳, AnKing supports multilingual communication, PWA installation on all devices, and an AI companion called Cassie to help you make the most of your experience.\n\nOur mission: give people a social space that respects their dignity, privacy, and time.`,
  },
  terms: {
    title: "Terms of Service",
    body: `By using AnKing, you agree to use the platform responsibly and lawfully. You must be at least 13 years old. You retain ownership of your content. We reserve the right to suspend accounts that violate community guidelines including spam, harassment, or illegal activity.\n\nAnKing is provided "as is" without warranties. We may update these terms with notice.`,
  },
  "privacy-policy": {
    title: "Privacy Policy",
    body: `AnKing collects only the data needed to operate the platform: your email (for authentication), profile information you provide, and content you post.\n\nWe do not sell your data. We do not run ads. We do not track you across the web.\n\nYour data is stored securely via Supabase (hosted on AWS) and is encrypted at rest and in transit. You can delete your account and all associated data at any time from Settings.`,
  },
  help: {
    title: "Help & Support",
    body: `Having trouble? Here are some common questions:\n\n• Can't log in? Try resetting your password from the login page.\n• Want to change your username? Usernames are set on signup — contact support to request a change.\n• How do I delete my account? Go to Settings → Security → Delete Account.\n• How does Cassie AI work? Cassie uses Claude (by Anthropic) to provide helpful responses. Conversations are not stored permanently.\n\nFor more help, use the Report page to contact our team.`,
  },
  report: {
    title: "Report an Issue",
    body: `To report a bug, abusive content, or a safety concern:\n\n1. Describe the issue clearly.\n2. Include the username or post URL if applicable.\n3. Send your report to: support@anking.app\n\nWe take all reports seriously and will respond within 48 hours.`,
  },
};

export default function PublicInfoPage({ section }: { section: keyof typeof CONTENT }) {
  const navigate = useNavigate();
  const page = CONTENT[section] ?? { title: "Not Found", body: "Page not found." };

  return (
    <div className="min-h-screen bg-background px-4 py-8 max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm mb-6 transition-colors">
        <ArrowLeft size={16} /> Back
      </button>
      <h1 className="text-2xl font-bold mb-6">{page.title}</h1>
      <div className="post-card p-6 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
        {page.body}
      </div>
    </div>
  );
}
