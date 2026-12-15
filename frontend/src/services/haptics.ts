import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

const HAPTICS_STORAGE_KEY = "hor_haptics_enabled";

export function isHapticsEnabled(): boolean {
  try {
    if (localStorage.getItem(HAPTICS_STORAGE_KEY) === "false") return false;
    const rawA11y = localStorage.getItem("hor_a11y_prefs");
    if (rawA11y) {
      const parsed = JSON.parse(rawA11y) as { reduced_motion?: boolean };
      if (parsed.reduced_motion) return false;
    }
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return false;
    }
  } catch {
    // default to enabled on native
  }
  return true;
}

export function setHapticsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(HAPTICS_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // non-fatal
  }
}

function canUseHaptics(): boolean {
  try {
    return Capacitor.isNativePlatform() && isHapticsEnabled();
  } catch {
    return false;
  }
}

export async function triggerTapHaptic(): Promise<void> {
  if (!canUseHaptics()) return;
  await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}

export async function triggerSuccessHaptic(): Promise<void> {
  if (!canUseHaptics()) return;
  await Haptics.notification({ type: NotificationType.Success }).catch(() => {});
}

export async function triggerAchievementHaptic(): Promise<void> {
  if (!canUseHaptics()) return;
  await Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  await Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
}

export async function triggerErrorHaptic(): Promise<void> {
  if (!canUseHaptics()) return;
  await Haptics.notification({ type: NotificationType.Error }).catch(() => {});
}
