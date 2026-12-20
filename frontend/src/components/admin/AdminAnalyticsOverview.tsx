// Developer: Nawfal Aadil S (Co-Founder)
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  FileText,
  Gauge,
  ScrollText,
  ShieldCheck,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";

function useCountUp(target: number, duration = 700) {
  // Start from the known target: an already-loaded value must never flash zero.
  // When a value arrives later (loading -> data) or a refresh changes it, only
  // the delta from the last displayed value is animated.
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);

  useEffect(() => {
    const reduce =
      typeof window === "undefined" ||
      duration <= 0 ||
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    if (reduce) {
      fromRef.current = target;
      setValue(target);
      return;
    }

    const from = fromRef.current;
    if (from === target) return;

    let raf = 0;
    let cancelled = false;
    const start = performance.now();

    const tick = (now: number) => {
      if (cancelled) return;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      const next = t === 1 ? target : Math.round(from + (target - from) * eased);
      fromRef.current = next;
      setValue(next);
      if (t < 1) raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [target, duration]);

  return value;
}

function AdminStateText({ children }: { children: string }) {
  return <div className="p-6 text-center text-sm text-muted-foreground">{children}</div>;
}

export function MiniBarChart({
  data,
  tone = "gold",
}: {
  data: number[];
  tone?: "gold" | "terracotta" | "green";
}) {
  const gradient =
    tone === "terracotta"
      ? "bg-cosmic-terracotta"
      : tone === "green"
        ? "bg-emerald-400"
        : "bg-cosmic-gold";

  return (
    <div className="flex h-28 items-end gap-2">
      {data.length === 0 ? (
        <div className="flex-1 rounded-full bg-card flex items-center justify-center">
          <AdminStateText>No Data</AdminStateText>
        </div>
      ) : (
        data.map((value, index) => (
          <div key={`${value}-${index}`} className="flex-1 rounded-full bg-card overflow-hidden flex items-end">
            <div
              className={`admin-bar-fill w-full rounded-full ${gradient}`}
              style={{ height: `${Math.max(0, value)}%`, animationDelay: `${index * 70}ms` }}
            />
          </div>
        ))
      )}
    </div>
  );
}

export function RingMetric({
  value,
  label,
  icon: Icon,
}: {
  value: number;
  label: string;
  icon: LucideIcon;
}) {
  const display = useCountUp(value, 800);
  return (
    <div className="admin-ring rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <div
          className="h-16 w-16 rounded-full grid place-items-center transition-[background] duration-700"
          style={{
            background: `conic-gradient(#E8DCC4 ${display * 3.6}deg, rgba(255,255,255,0.08) 0deg)`,
          }}
        >
          <div className="h-12 w-12 rounded-full bg-cosmic-space/95 grid place-items-center">
            <Icon size={18} className="text-cosmic-gold" />
          </div>
        </div>
        <div>
          <p className="admin-metric-value font-orbitron text-2xl text-cosmic-text">{display}%</p>
          <p className="text-[11px] font-sans tabular-nums text-muted-foreground">{label}</p>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, val, icon: Icon, status, delay }: { label: string; val: number; icon: LucideIcon; status: string; delay: number }) {
  const display = useCountUp(val, 850);
  return (
    <GlassCard className="admin-kpi-card hor-stagger-item p-6 group luxury-hover" glow>
      <div className="flex items-start justify-between gap-3">
        <Icon size={22} className="text-cosmic-gold opacity-80 transition-transform duration-200 group-hover:scale-105" />
        <span className="rounded-full border border-border bg-cosmic-gold/10 px-2 py-1 text-[11px] font-sans tabular-nums text-cosmic-gold">
          {status}
        </span>
      </div>
      <p className="admin-metric-value font-orbitron text-3xl font-bold gradient-text mt-4" style={{ animationDelay: `${delay}ms` }}>{display.toLocaleString()}</p>
      <p className="font-sans tabular-nums text-[11px] text-muted-foreground mt-2">{label}</p>
    </GlassCard>
  );
}

export function AdminAnalyticsOverview({
  liveUsers,
  livePosts,
  liveNotifications,
  liveReports,
  growthSeries,
  activitySeries,
  engagementSeries,
  safetyScore,
  engagementScore,
  velocityScore,
}: {
  liveUsers: number;
  livePosts: number;
  liveNotifications: number;
  liveReports: number;
  growthSeries: number[];
  activitySeries: number[];
  engagementSeries: number[];
  safetyScore: number;
  engagementScore: number;
  velocityScore: number;
}) {
  const kpis = [
    { label: "Correspondents", val: liveUsers, icon: Users, status: "Verified DB" },
    { label: "Creations", val: livePosts, icon: FileText, status: "Published" },
    { label: "Unread Notifs", val: liveNotifications, icon: ScrollText, status: "Live" },
    { label: "Pending Reports", val: liveReports, icon: AlertTriangle, status: liveReports > 0 ? "Review" : "Clear" },
  ];

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 hor-stagger">
        {kpis.map(({ label, val, icon, status }, i) => (
          <KpiCard key={label} label={label} val={val} icon={icon} status={status} delay={i * 60} />
        ))}
      </div>

      <div className="grid xl:grid-cols-[1.2fr_0.8fr] gap-6 mb-8 hor-stagger">
        <GlassCard className="admin-health-card hor-stagger-item p-6" glow>
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="font-sans tabular-nums text-[11px] text-cosmic-gold">Growth Intelligence</p>
              <h2 className="font-orbitron text-xl text-cosmic-text mt-1">User growth, activity, engagement</h2>
            </div>
            <BarChart3 className="text-cosmic-gold" />
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <p className="mb-3 text-xs font-sans tabular-nums text-muted-foreground">User Growth</p>
              <MiniBarChart data={growthSeries} />
            </div>
            <div>
              <p className="mb-3 text-xs font-sans tabular-nums text-muted-foreground">Activity</p>
              <MiniBarChart data={activitySeries} tone="terracotta" />
            </div>
            <div>
              <p className="mb-3 text-xs font-sans tabular-nums text-muted-foreground">Engagement</p>
              <MiniBarChart data={engagementSeries} tone="green" />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="admin-health-card hor-stagger-item p-6" glow>
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="font-sans tabular-nums text-[11px] text-cosmic-gold">Platform Posture</p>
              <h2 className="font-orbitron text-xl text-cosmic-text mt-1">Security and trust pulse</h2>
            </div>
            <Gauge className="text-cosmic-gold" />
          </div>
          <div className="grid sm:grid-cols-3 xl:grid-cols-1 gap-3 hor-stagger">
            <RingMetric value={safetyScore} label="Safety" icon={ShieldCheck} />
            <RingMetric value={engagementScore} label="Engagement" icon={TrendingUp} />
            <RingMetric value={velocityScore} label="Velocity" icon={Activity} />
          </div>
        </GlassCard>
      </div>
    </>
  );
}
