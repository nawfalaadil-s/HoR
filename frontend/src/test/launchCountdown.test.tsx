// Developer: Nawfal Aadil S (Co-Founder)
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "@/App";
import LaunchCountdown from "@/components/LaunchCountdown";
import { getCountdownBreakdown, isLaunchOpen } from "@/config/launchGate";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("01.01.2027 Grand Launch Gate & Countdown UI", () => {
  it("keeps website locked before 2027-01-01 06:00 PM IST and opens automatically at launch time", () => {
    const targetMs = Date.parse("2027-01-01T18:00:00+05:30");
    const preLaunchMs = Date.parse("2027-01-01T14:15:30+05:30");
    expect(isLaunchOpen(preLaunchMs, targetMs)).toBe(false);

    const breakdown = getCountdownBreakdown(preLaunchMs, targetMs);
    expect(breakdown).toMatchObject({
      days: 0,
      hours: 3,
      minutes: 44,
      seconds: 30,
      isOpen: false,
    });

    expect(isLaunchOpen(targetMs, targetMs)).toBe(true);
    expect(isLaunchOpen(targetMs + 60_000, targetMs)).toBe(true);
  });

  it("blocks main website routes inside <App /> before launch and displays live 01.01.2027 countdown", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2027-01-01T13:30:00+05:30"));

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <App />
      </QueryClientProvider>,
    );

    const gate = await screen.findByTestId("launch-countdown-gate");
    expect(gate).toBeInTheDocument();
    expect(screen.getByText(/Grand Opening · 01 · 01 · 2027 · 6:00 PM IST/i)).toBeInTheDocument();
    expect(screen.getByText(/Current IST:/i)).toBeInTheDocument();
    expect(screen.getByTestId("countdown-hours")).toHaveTextContent("04");
    expect(screen.getByTestId("countdown-minutes")).toHaveTextContent("30");
    expect(screen.getByRole("button", { name: /Add Opening to Calendar/i })).toBeInTheDocument();
  });

  it("transitions to unlocked callback when live countdown reaches 01.01.2027 06:00 PM IST", () => {
    vi.useFakeTimers();
    const targetMs = Date.parse("2027-01-01T18:00:00+05:30");
    vi.setSystemTime(targetMs - 1_500);
    const onUnlocked = vi.fn();

    render(<LaunchCountdown targetMs={targetMs} onUnlocked={onUnlocked} />);
    expect(screen.getByTestId("countdown-seconds")).toHaveTextContent("01");
    expect(onUnlocked).not.toHaveBeenCalled();

    // Advance past target launch timestamp so interval switches countdown.isOpen -> true
    act(() => {
      vi.advanceTimersByTime(2_100);
    });
    expect(screen.getByText(/The Sanctuary Doors Are Opening/i)).toBeInTheDocument();

    // Advance past 950ms unlock transition timer
    act(() => {
      vi.advanceTimersByTime(1_050);
    });
    expect(onUnlocked).toHaveBeenCalledTimes(1);
  });

  it("downloads .ics launch reminder and supports sound toggle", () => {
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const createMock = vi.fn(() => "blob:hor-launch");
    const revokeMock = vi.fn();
    URL.createObjectURL = createMock;
    URL.revokeObjectURL = revokeMock;

    try {
      const targetMs = Date.parse("2027-01-01T18:00:00+05:30");
      vi.useFakeTimers();
      vi.setSystemTime(targetMs - 60_000);

      render(<LaunchCountdown targetMs={targetMs} />);
      fireEvent.click(screen.getByRole("button", { name: /Enable launch chime/i }));
      expect(screen.getByRole("button", { name: /Mute launch chime/i })).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: /Add Opening to Calendar/i }));
      expect(createMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Calendar Invite Downloaded/i)).toBeInTheDocument();
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  });
});
