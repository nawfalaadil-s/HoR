/**
 * Cosmic Radio Page
 * @route /music
 * Offers ambient focus soundscapes and audio playback controls.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { Music, Play, Pause, Volume2, Clock, Sparkles, Waves } from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { GlassCard } from "@/components/GlassCard";

interface SoundscapeChannel {
  id: string;
  name: string;
  subtitle: string;
  baseHz: number;
  harmonicHz: number;
  noiseLevel: number;
}

const CHANNELS: SoundscapeChannel[] = [
  {
    id: "cosmic-drone",
    name: "Cosmic Drone",
    subtitle: "136.1 Hz deep planetary resonance",
    baseHz: 136.1,
    harmonicHz: 204.15,
    noiseLevel: 0.015,
  },
  {
    id: "deep-focus",
    name: "Deep Focus",
    subtitle: "Warm binaural harmonic hum for writing",
    baseHz: 174,
    harmonicHz: 180,
    noiseLevel: 0.01,
  },
  {
    id: "rain-mist",
    name: "Sanctuary Rain",
    subtitle: "Soft filtered rainfall ambiance",
    baseHz: 110,
    harmonicHz: 165,
    noiseLevel: 0.055,
  },
  {
    id: "evening-calm",
    name: "Evening Starlight",
    subtitle: "Gentle 432 Hz calm chord",
    baseHz: 216,
    harmonicHz: 324,
    noiseLevel: 0.008,
  },
];

const TIMER_OPTIONS = [
  { label: "15m", minutes: 15 },
  { label: "25m", minutes: 25 },
  { label: "45m", minutes: 45 },
  { label: "Endless", minutes: 0 },
];

export default function MusicPage() {
  const [selectedId, setSelectedId] = useState<string>(CHANNELS[0].id);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [timerMinutes, setTimerMinutes] = useState<number>(25);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const stopNodesRef = useRef<(() => void) | null>(null);

  const channel = CHANNELS.find((c) => c.id === selectedId) ?? CHANNELS[0];

  const stopAudio = useCallback(() => {
    if (stopNodesRef.current) {
      stopNodesRef.current();
      stopNodesRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "running") {
      void audioCtxRef.current.suspend();
    }
    setPlaying(false);
    setRemainingSeconds(null);
  }, []);

  const startChannel = useCallback(
    async (target: SoundscapeChannel) => {
      try {
        setAudioError(null);
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) {
          setAudioError("Web Audio API is not supported in this browser.");
          return;
        }

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          await ctx.resume();
        }

        if (stopNodesRef.current) {
          stopNodesRef.current();
          stopNodesRef.current = null;
        }

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(volume * 0.25, ctx.currentTime);
        masterGain.connect(ctx.destination);
        masterGainRef.current = masterGain;

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(target.baseHz, ctx.currentTime);
        osc2.frequency.setValueAtTime(target.harmonicHz, ctx.currentTime);
        oscGain.gain.setValueAtTime(0.45, ctx.currentTime);
        osc1.connect(oscGain);
        osc2.connect(oscGain);
        oscGain.connect(masterGain);
        osc1.start();
        osc2.start();

        // Soft filtered brown-like noise texture
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.03 * white) / 1.03;
          lastOut = output[i];
          output[i] *= 2.2;
        }
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;
        noiseSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(420, ctx.currentTime);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(target.noiseLevel, ctx.currentTime);
        noiseSource.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(masterGain);
        noiseSource.start();

        stopNodesRef.current = () => {
          try {
            osc1.stop();
            osc2.stop();
            noiseSource.stop();
            osc1.disconnect();
            osc2.disconnect();
            noiseSource.disconnect();
            masterGain.disconnect();
          } catch {
            // Audio nodes already stopped
          }
        };

        setPlaying(true);
        setRemainingSeconds(timerMinutes > 0 ? timerMinutes * 60 : null);
      } catch {
        setAudioError("Could not start audio playback. Click Play again to allow browser audio.");
        setPlaying(false);
      }
    },
    [timerMinutes, volume]
  );

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(volume * 0.25, audioCtxRef.current.currentTime, 0.05);
    }
  }, [volume]);

  useEffect(() => {
    if (!playing || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      stopAudio();
      return;
    }
    const id = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearInterval(id);
  }, [playing, remainingSeconds, stopAudio]);

  useEffect(() => {
    return () => {
      if (stopNodesRef.current) stopNodesRef.current();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  const handleTogglePlay = () => {
    if (playing) {
      stopAudio();
    } else {
      void startChannel(channel);
    }
  };

  const handleSelectChannel = (ch: SoundscapeChannel) => {
    setSelectedId(ch.id);
    if (playing) {
      void startChannel(ch);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg relative py-5 sm:py-10 px-3 sm:px-4">
        <BackgroundStars />
        <FloatingOrbs />
        <div className="max-w-2xl mx-auto relative z-10 space-y-6">
          <GlassCard className="p-4 sm:p-6" glow>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-cosmic-terracotta/20 border border-cosmic-terracotta/40 flex items-center justify-center">
                  <Music size={24} className="text-cosmic-terracotta" />
                </div>
                <div>
                  <h1 className="font-orbitron text-2xl font-bold text-cosmic-text">Cosmic Radio</h1>
                  <p className="text-xs text-muted-foreground">
                    Live ambient focus soundscapes synthesized locally in your browser
                  </p>
                </div>
              </div>
              {playing && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cosmic-gold/40 bg-cosmic-gold/10 px-3 py-1 text-xs text-cosmic-gold">
                  <Waves size={13} />
                  {remainingSeconds !== null ? `Focusing · ${formatTimer(remainingSeconds)}` : "Playing"}
                </span>
              )}
            </div>

            {audioError && (
              <p className="mb-4 text-xs text-cosmic-terracotta bg-cosmic-terracotta/10 border border-cosmic-terracotta/30 rounded-xl p-3">
                {audioError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {CHANNELS.map((ch) => {
                const active = ch.id === selectedId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChannel(ch)}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      active
                        ? "border-cosmic-gold bg-cosmic-gold/10"
                        : "border-border bg-card hover:border-cosmic-gold/40"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-sm text-cosmic-text">{ch.name}</span>
                      {active && playing && <Sparkles size={14} className="text-cosmic-gold" />}
                    </div>
                    <p className="text-xs text-muted-foreground">{ch.subtitle}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-4 pt-4 border-t border-border">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-cosmic-terracotta text-cosmic-space text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                {playing ? <Pause size={16} /> : <Play size={16} />}
                {playing ? "Pause Soundscape" : "Start Listening"}
              </button>

              <div className="flex items-center gap-2">
                <Volume2 size={15} className="text-muted-foreground shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Soundscape volume"
                  className="flex-1 sm:w-28 accent-cosmic-gold"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Clock size={14} className="text-muted-foreground mr-1" aria-hidden="true" />
                {TIMER_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setTimerMinutes(opt.minutes);
                      if (playing) {
                        setRemainingSeconds(opt.minutes > 0 ? opt.minutes * 60 : null);
                      }
                    }}
                    className={`min-h-[38px] px-3 py-1 rounded-lg text-xs border transition-colors ${
                      timerMinutes === opt.minutes
                        ? "border-cosmic-gold text-cosmic-gold bg-cosmic-gold/10"
                        : "border-border text-muted-foreground hover:text-cosmic-text"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </MotionWrapper>
  );
}
