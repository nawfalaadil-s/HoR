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

function isReducedMotionPreferred() {
  if (typeof window === "undefined") return true;
  if (document.documentElement.classList.contains("a11y-reduced-motion")) return true;
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
}

function useCountUp(target: number, duration = 650) {
  // Start from the known target: an already-loaded value must never flash zero.
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);

  useEffect(() => {
    if (duration <= 0 || isReducedMotionPreferred()) {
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
      const eased = 1 - Math.pow(1 - t, 3);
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
  return <div className="p-4 text-center text-xs text-[#D8CEC0]">{children}</div>;
}

export function MiniBarChart({
  data,
  tone = "gold",
  ariaLabel = "7-day trend chart",
}: {
  data: number[];
  tone?: "gold" | "terracotta" | "green";
  ariaLabel?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const barFill =
    tone === "terracotta"
      ? "bg-[#FF5C6A]"
      : tone === "green"
        ? "bg-[#F5F0E9]/85"
        : "bg-[#B5122A]";

  const dayLabel = (idx: number, total: number) => {
    const offset = total - 1 - idx;
    return offset === 0 ? "Today" : `-${offset}d`;
  };

  return (
    <div role="region" aria-label={ariaLabel}>
      {data.length === 0 ? (
        <div className="flex h-28 items-center justify-center rounded-xl border border-border/70 bg-background/40">
          <AdminStateText>No trend data recorded</AdminStateText>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex h-24 items-end gap-1.5 border-b border-border/70 pb-1.5">
            {data.map((value, index) => {
              const clamped = Math.max(4, Math.min(100, value));
              const isSelected = activeIdx === index;
              return (
                <button
                  key={`${value}-${index}`}
                  type="button"
                  onMouseEnter={() => setActiveIdx(index)}
                  onMouseLeave={() => setActiveIdx(null)}
                  onFocus={() => setActiveIdx(index)}
                  onBlur={() => setActiveIdx(null)}
                  aria-label={`${dayLabel(index, data.length)}: ${Math.round(value)}%`}
                  className="group relative flex h-full flex-1 items-end rounded-t bg-[#171719] px-0.5 focus-visible:ring-1 focus-visible:ring-[#E32636]"
                >
                  <div
                    className={`admin-bar-fill w-full rounded-t transition-opacity ${barFill} ${
                      activeIdx !== null && !isSelected ? "opacity-45" : "opacity-100"
                    }`}
                    style={{ height: `${clamped}%`, animationDelay: `${index * 45}ms` }}
                  />
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#D8CEC0]">
            <span>{dayLabel(0, data.length)}</span>
            <span className="text-[#F5F0E6]">
              {activeIdx !== null ? `${dayLabel(activeIdx, data.length)}: ${Math.round(data[activeIdx])}%` : `Latest: ${Math.round(data[data.length - 1])}%`}
            </span>
          </div>
        </div>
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
  const display = useCountUp(value, 650);
  return (
    <div className="admin-ring rounded-xl border border-white/10 bg-[#101012]/90 p-4">
      <div className="flex items-center gap-3.5">
        <div
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(#E32636 ${display * 3.6}deg, rgba(245,240,233,0.12) 0deg)`,
          }}
        >
          <div className="grid h-9 w-9 place-items-center rounded-full bg-[#080809]">
            <Icon size={16} className="text-[#F5F0E9]" aria-hidden="true" />
          </div>
        </div>
        <div className="min-w-0">
          <p className="admin-metric-value font-display text-2xl font-bold text-[#F5F0E6]">{display}%</p>
          <p className="font-mono text-xs uppercase tracking-wider text-[#D8CEC0]">{label}</p>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  val,
  icon: Icon,
  status,
  emphasis = false,
}: {
  label: string;
  val: number;
  icon: LucideIcon;
  status: string;
  emphasis?: boolean;
}) {
  const display = useCountUp(val, 650);
  return (
    <GlassCard
      className={`admin-kpi-card hor-stagger-item p-5 ${
        emphasis ? "border-[#E58B7B]/45" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs uppercase tracking-wider text-[#D8CEC0]">{label}</span>
        <Icon
          size={16}
          className={emphasis ? "text-[#E58B7B]" : "text-[#B68A48]"}
          aria-hidden="true"
        />
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p className="admin-metric-value font-display text-3xl font-bold tracking-tight text-[#F5F0E6]">
          {display.toLocaleString()}
        </p>
        <span
          className={`rounded-md border px-2 py-0.5 font-mono text-xs ${
            emphasis
              ? "border-[#E58B7B]/40 bg-[#641E36]/40 text-[#F5F0E6]"
              : "border-border bg-[#1D121D] text-[#D8CEC0]"
          }`}
        >
          {status}
        </span>
      </div>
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
    { label: "Correspondents", val: liveUsers, icon: Users, status: "Verified DB", emphasis: false },
    { label: "Creations", val: livePosts, icon: FileText, status: "Published", emphasis: false },
    { label: "Unread Notifs", val: liveNotifications, icon: ScrollText, status: "Live", emphasis: false },
    { label: "Pending Reports", val: liveReports, icon: AlertTriangle, status: liveReports > 0 ? "Review" : "Clear", emphasis: liveReports > 0 },
  ];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 hor-stagger">
        {kpis.map(({ label, val, icon, status, emphasis }) => (
          <KpiCard key={label} label={label} val={val} icon={icon} status={status} emphasis={emphasis} />
        ))}
      </div>

      <div className="grid xl:grid-cols-[1.25fr_0.75fr] gap-6 mb-6 hor-stagger">
        <GlassCard className="admin-health-card hor-stagger-item p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4 mb-5 border-b border-border pb-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#B68A48]">Growth Intelligence</p>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F5F0E6] mt-1">
                User growth, activity, and engagement
              </h2>
            </div>
            <BarChart3 className="text-[#B68A48] shrink-0" size={20} aria-hidden="true" />
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <p className="mb-2.5 text-xs font-medium text-[#F5F0E6]">User Growth</p>
              <MiniBarChart data={growthSeries} ariaLabel="User growth 7-day trend" />
            </div>
            <div>
              <p className="mb-2.5 text-xs font-medium text-[#F5F0E6]">Active Users</p>
              <MiniBarChart data={activitySeries} tone="terracotta" ariaLabel="Active users 7-day trend" />
            </div>
            <div>
              <p className="mb-2.5 text-xs font-medium text-[#F5F0E6]">Creations</p>
              <MiniBarChart data={engagementSeries} tone="green" ariaLabel="Creations 7-day trend" />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="admin-health-card hor-stagger-item p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4 mb-5 border-b border-border pb-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#B68A48]">Platform Posture</p>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F5F0E6] mt-1">
                Security and trust pulse
              </h2>
            </div>
            <Gauge className="text-[#B68A48] shrink-0" size={20} aria-hidden="true" />
          </div>
          <div className="grid sm:grid-cols-3 xl:grid-cols-1 gap-3 hor-stagger">
            <RingMetric value={safetyScore} label="Safety Clear" icon={ShieldCheck} />
            <RingMetric value={engagementScore} label="WAU Ratio" icon={TrendingUp} />
            <RingMetric value={velocityScore} label="Active Ratio" icon={Activity} />
          </div>
        </GlassCard>
      </div>
    </>
  );
}
