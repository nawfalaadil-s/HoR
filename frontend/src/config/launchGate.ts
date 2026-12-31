// Developer: Nawfal Aadil S (Co-Founder)

export const DEFAULT_LAUNCH_AT_ISO = "2027-01-01T18:00:00+05:30";
export const LAUNCH_TIMEZONE_LABEL = "01 Jan 2027 · 06:00 PM IST";

export interface CountdownBreakdown {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Progress (0-100) across the final 24 hours leading into launch */
  finalDayProgressPercent: number;
  isOpen: boolean;
}

export function getLaunchAtIso(): string {
  const raw = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_LAUNCH_AT?.trim();
  if (raw) {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) {
      return raw;
    }
  }
  return DEFAULT_LAUNCH_AT_ISO;
}

export function getLaunchTargetMs(): number {
  const parsed = Date.parse(getLaunchAtIso());
  if (Number.isFinite(parsed)) return parsed;
  return Date.parse(DEFAULT_LAUNCH_AT_ISO);
}

export function isLaunchGateBypassed(): boolean {
  return (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_BYPASS_LAUNCH_GATE === "true";
}

export function isLaunchOpen(nowMs: number = Date.now(), targetMs: number = getLaunchTargetMs()): boolean {
  if (isLaunchGateBypassed()) return true;
  return nowMs >= targetMs;
}

export function getCountdownBreakdown(
  nowMs: number = Date.now(),
  targetMs: number = getLaunchTargetMs(),
): CountdownBreakdown {
  const remaining = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  const dayMs = 86_400_000;
  const clampedFinalDayRemaining = Math.min(dayMs, remaining);
  const finalDayProgressPercent =
    remaining === 0 ? 100 : Math.max(4, Math.min(99.5, ((dayMs - clampedFinalDayRemaining) / dayMs) * 100));

  return {
    totalMs: remaining,
    days,
    hours,
    minutes,
    seconds,
    finalDayProgressPercent: Number(finalDayProgressPercent.toFixed(1)),
    isOpen: remaining <= 0,
  };
}

export function padTwoDigits(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}

export function downloadLaunchCalendarIcs(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const targetMs = getLaunchTargetMs();
  const startUtc = new Date(targetMs)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
  const endUtc = new Date(targetMs + 3_600_000)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//House of Ravana//Launch Gate//EN",
    "BEGIN:VEVENT",
    `UID:hor-launch-20270101@houseofravana.com`,
    `DTSTAMP:${startUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    "SUMMARY:House of Ravana — Grand Living Realm Opening",
    "DESCRIPTION:House of Ravana opens at 06:00 PM IST on 01 Jan 2027. Visit https://ho-r-kohl.vercel.app/",
    "URL:https://ho-r-kohl.vercel.app/",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  if (typeof URL.createObjectURL !== "function") return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "house-of-ravana-opening-01-01-2027.ics";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (typeof URL.revokeObjectURL === "function") {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
