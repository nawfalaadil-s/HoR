// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/services/apiClient";
import {
  acceptCallSession,
  declineCallSession,
  endCallSession,
  initiateCallSession,
  type CallSessionRecord,
} from "@/services/callsApi";
import type { PublicUserSummary } from "@/services/messagesApi";
import { supabase } from "@/services/supabaseClient";

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
];

export function parseIceServersConfig(): RTCIceServer[] {
  const raw = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_ICE_SERVERS;
  if (!raw || !raw.trim()) return DEFAULT_ICE_SERVERS;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as RTCIceServer[];
    }
  } catch {
    // Fallback cleanly to default STUN when VITE_ICE_SERVERS is malformed
  }
  return DEFAULT_ICE_SERVERS;
}

export type CallPhase = "idle" | "outgoing" | "incoming" | "connecting" | "active";

interface SignalingEnvelope {
  type: "ring" | "accept" | "decline" | "hangup" | "offer" | "answer" | "ice-candidate";
  call: CallSessionRecord;
  fromBackendUserId: number;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

export function useWebRTCCall() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [backendUserId, setBackendUserId] = useState<number | null>(null);
  const [phase, setPhase] = useState<CallPhase>("idle");
  const [activeCall, setActiveCall] = useState<CallSessionRecord | null>(null);
  const [remotePeer, setRemotePeer] = useState<PublicUserSummary | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const activeCallRef = useRef<CallSessionRecord | null>(null);
  activeCallRef.current = activeCall;

  // Fetch caller's numeric backend user id for call signaling topics
  useEffect(() => {
    let active = true;
    if (!userId) {
      setBackendUserId(null);
      return;
    }
    void apiRequest<{ user?: { id?: number } }>("/auth/me")
      .then((res) => {
        if (active && typeof res?.user?.id === "number") {
          setBackendUserId(res.user.id);
        }
      })
      .catch(() => {
        // Non-fatal in unit tests / offline preview
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const cleanupMediaAndPeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    pendingOfferRef.current = null;
    pendingIceRef.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setMuted(false);
    setCameraOff(false);
    setScreenSharing(false);
    setElapsedSeconds(0);
    setPhase("idle");
    setActiveCall(null);
    setRemotePeer(null);
  }, []);

  const sendSignal = useCallback(
    async (targetBackendId: number, payload: SignalingEnvelope) => {
      if (typeof supabase.channel !== "function") return;
      const topic = `call:user:${targetBackendId}`;
      const ch = supabase.channel(topic);
      try {
        await ch.send({ type: "broadcast", event: payload.type, payload });
      } catch {
        // Ignore signaling errors if channel closes
      } finally {
        if (typeof supabase.removeChannel === "function") {
          void supabase.removeChannel(ch);
        }
      }
    },
    [],
  );

  const ensurePeerConnection = useCallback(
    async (call: CallSessionRecord, targetBackendId: number): Promise<RTCPeerConnection> => {
      if (pcRef.current) return pcRef.current;

      const pc = new RTCPeerConnection({ iceServers: parseIceServersConfig() });
      pcRef.current = pc;

      const incomingMedia = new MediaStream();
      setRemoteStream(incomingMedia);

      pc.ontrack = (ev) => {
        ev.streams[0]?.getTracks().forEach((tr) => incomingMedia.addTrack(tr));
        if (ev.track && incomingMedia.getTracks().every((t) => t.id !== ev.track.id)) {
          incomingMedia.addTrack(ev.track);
        }
        setRemoteStream(new MediaStream(incomingMedia.getTracks()));
      };

      pc.onicecandidate = (ev) => {
        if (ev.candidate && backendUserId !== null) {
          void sendSignal(targetBackendId, {
            type: "ice-candidate",
            call,
            fromBackendUserId: backendUserId,
            candidate: ev.candidate.toJSON(),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setPhase("active");
        } else if (pc.connectionState === "failed") {
          toast.error("Call media connection failed. Check ICE/TURN connectivity.");
          cleanupMediaAndPeer();
        } else if (pc.connectionState === "closed") {
          cleanupMediaAndPeer();
        }
      };

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: call.call_type === "video",
          });
          localStreamRef.current = stream;
          setLocalStream(stream);
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
        } catch {
          toast.error("Could not access microphone/camera. Call running without local media.");
        }
      }

      return pc;
    },
    [backendUserId, cleanupMediaAndPeer, sendSignal],
  );

  // Active call duration timer
  useEffect(() => {
    if (phase !== "active") return;
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Global signaling subscription on authenticated user's channel
  useEffect(() => {
    if (!userId || backendUserId === null || typeof supabase.channel !== "function") return;
    const channelName = `call:user:${backendUserId}`;
    const channel = supabase.channel(channelName);

    const onSignal = async (env: SignalingEnvelope) => {
      if (!env?.call) return;
      if (env.fromBackendUserId === backendUserId) return;

      if (env.type === "ring") {
        if (activeCallRef.current) return;
        setActiveCall(env.call);
        setRemotePeer(env.call.caller ?? null);
        setPhase("incoming");
      } else if (env.type === "offer") {
        pendingOfferRef.current = env.sdp ?? null;
        if (!activeCallRef.current) {
          setActiveCall(env.call);
          setRemotePeer(env.call.caller ?? null);
          setPhase("incoming");
        }
      } else if (env.type === "accept") {
        const current = activeCallRef.current;
        if (!current || current.id !== env.call.id) return;
        setPhase("connecting");
        const pc = await ensurePeerConnection(env.call, env.fromBackendUserId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await sendSignal(env.fromBackendUserId, {
          type: "offer",
          call: env.call,
          fromBackendUserId: backendUserId,
          sdp: offer,
        });
      } else if (env.type === "answer" && env.sdp && pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(env.sdp));
        for (const cand of pendingIceRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        }
        pendingIceRef.current = [];
        setPhase("active");
      } else if (env.type === "ice-candidate" && env.candidate) {
        if (pcRef.current?.remoteDescription) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(env.candidate)).catch(() => {});
        } else {
          pendingIceRef.current.push(env.candidate);
        }
      } else if (env.type === "decline" || env.type === "hangup") {
        toast.info(env.type === "decline" ? "Call declined." : "Call ended.");
        cleanupMediaAndPeer();
      }
    };

    for (const ev of ["ring", "accept", "decline", "hangup", "offer", "answer", "ice-candidate"] as const) {
      channel.on("broadcast", { event: ev }, ({ payload }) => {
        if (payload && typeof payload === "object") {
          void onSignal({ ...(payload as SignalingEnvelope), type: ev });
        }
      });
    }
    channel.subscribe();

    return () => {
      if (typeof supabase.removeChannel === "function") {
        void supabase.removeChannel(channel);
      }
    };
  }, [userId, backendUserId, ensurePeerConnection, sendSignal, cleanupMediaAndPeer]);

  const startCall = useCallback(
    async (conversationId: string, callType: "audio" | "video", peer?: PublicUserSummary | null) => {
      try {
        const call = await initiateCallSession(conversationId, callType);
        setActiveCall(call);
        setRemotePeer(peer ?? call.callee ?? null);
        setPhase("outgoing");
        if (backendUserId !== null) {
          await sendSignal(call.callee_id, {
            type: "ring",
            call,
            fromBackendUserId: backendUserId,
          });
        }
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Could not start call");
      }
    },
    [backendUserId, sendSignal],
  );

  const acceptCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call || backendUserId === null) return;
    try {
      const updated = await acceptCallSession(call.id);
      setActiveCall(updated);
      setPhase("connecting");
      const pc = await ensurePeerConnection(updated, call.caller_id);
      if (pendingOfferRef.current) {
        await pc.setRemoteDescription(new RTCSessionDescription(pendingOfferRef.current));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sendSignal(call.caller_id, {
          type: "answer",
          call: updated,
          fromBackendUserId: backendUserId,
          sdp: answer,
        });
        setPhase("active");
      } else {
        await sendSignal(call.caller_id, {
          type: "accept",
          call: updated,
          fromBackendUserId: backendUserId,
        });
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to accept call");
      cleanupMediaAndPeer();
    }
  }, [backendUserId, ensurePeerConnection, sendSignal, cleanupMediaAndPeer]);

  const declineCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call) {
      cleanupMediaAndPeer();
      return;
    }
    try {
      await declineCallSession(call.id);
      if (backendUserId !== null) {
        const peerId = call.caller_id === backendUserId ? call.callee_id : call.caller_id;
        await sendSignal(peerId, { type: "decline", call, fromBackendUserId: backendUserId });
      }
    } finally {
      cleanupMediaAndPeer();
    }
  }, [backendUserId, sendSignal, cleanupMediaAndPeer]);

  const hangupCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call) {
      cleanupMediaAndPeer();
      return;
    }
    try {
      await endCallSession(call.id);
      if (backendUserId !== null) {
        const peerId = call.caller_id === backendUserId ? call.callee_id : call.caller_id;
        await sendSignal(peerId, { type: "hangup", call, fromBackendUserId: backendUserId });
      }
    } finally {
      cleanupMediaAndPeer();
    }
  }, [backendUserId, sendSignal, cleanupMediaAndPeer]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMuted(next);
  }, [muted]);

  const toggleCamera = useCallback(() => {
    const next = !cameraOff;
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
    setCameraOff(next);
  }, [cameraOff]);

  const toggleScreenShare = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc || !navigator.mediaDevices?.getDisplayMedia) return;

    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      const sender = pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender && camTrack) await sender.replaceTrack(camTrack);
      setScreenSharing(false);
      return;
    }

    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = display;
      const screenTrack = display.getVideoTracks()[0];
      const sender = pc.getSenders().find((s) => s.track?.kind === "video");
      if (sender && screenTrack) {
        await sender.replaceTrack(screenTrack);
      }
      screenTrack.onended = () => {
        setScreenSharing(false);
      };
      setScreenSharing(true);
    } catch {
      toast.error("Screen share cancelled or unavailable.");
    }
  }, [screenSharing]);

  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  useEffect(() => () => cleanupMediaAndPeer(), [cleanupMediaAndPeer]);

  const flipCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || activeCallRef.current?.call_type !== "video") return;
    const nextMode: "user" | "environment" = facingMode === "user" ? "environment" : "user";
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextMode } },
      });
      const newVideoTrack = nextStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      const pc = pcRef.current;
      const sender = pc?.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(newVideoTrack);
      }
      localStreamRef.current?.getVideoTracks().forEach((oldTrack) => {
        oldTrack.stop();
        localStreamRef.current?.removeTrack(oldTrack);
      });
      if (!localStreamRef.current) {
        localStreamRef.current = new MediaStream();
      }
      localStreamRef.current.addTrack(newVideoTrack);
      setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      setFacingMode(nextMode);
      setCameraOff(false);
    } catch {
      toast.error("Could not switch camera device.");
    }
  }, [facingMode]);

  return {
    backendUserId,
    phase,
    activeCall,
    remotePeer,
    muted,
    cameraOff,
    screenSharing,
    facingMode,
    elapsedSeconds,
    localStream,
    remoteStream,
    startCall,
    acceptCall,
    declineCall,
    hangupCall,
    toggleMute,
    toggleCamera,
    flipCamera,
    toggleScreenShare,
  };
}
