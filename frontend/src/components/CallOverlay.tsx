// Developer: Nawfal Aadil S (Co-Founder)
import { useEffect, useRef } from "react";
import { Mic, MicOff, MonitorUp, Phone, PhoneOff, SwitchCamera, Video, VideoOff } from "lucide-react";
import { useCall } from "@/context/CallContext";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";

function formatDuration(total: number): string {
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export default function CallOverlay() {
  const {
    phase,
    activeCall,
    remotePeer,
    muted,
    cameraOff,
    screenSharing,
    elapsedSeconds,
    localStream,
    remoteStream,
    acceptCall,
    declineCall,
    hangupCall,
    toggleMute,
    toggleCamera,
    flipCamera,
    toggleScreenShare,
  } = useCall();

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  if (phase === "idle" || !activeCall) return null;

  const peerName = remotePeer?.display_name || remotePeer?.username || "Sanctuary Member";
  const isVideo = activeCall.call_type === "video";

  return (
    <div
      role="dialog"
      aria-label={`${isVideo ? "Video" : "Audio"} call with ${peerName}`}
      className="fixed bottom-20 md:bottom-6 right-3 sm:right-4 z-50 w-[calc(100vw-1.5rem)] max-w-[370px] rounded-2xl border border-cosmic-gold/40 bg-[#180d1b]/95 backdrop-blur-lg shadow-2xl overflow-hidden text-foreground"
    >
      {isVideo && (phase === "active" || phase === "connecting") && (
        <div className="relative aspect-video bg-black">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="absolute bottom-2 right-2 w-24 aspect-video rounded-lg border border-white/30 object-cover bg-black/70"
          />
        </div>
      )}

      <div className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <AnonymousAvatar username={remotePeer?.username} avatarUrl={remotePeer?.avatar_url} size={42} />
          <div className="flex-1 min-w-0">
            <p className="font-orbitron font-bold text-sm truncate">{peerName}</p>
            <p className="text-xs text-cosmic-gold">
              {phase === "incoming" && `Incoming ${activeCall.call_type} call...`}
              {phase === "outgoing" && `Calling (${activeCall.call_type})...`}
              {phase === "connecting" && "Connecting WebRTC..."}
              {phase === "active" && `Live · ${formatDuration(elapsedSeconds)}`}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2.5 pt-1">
          {phase === "incoming" ? (
            <>
              <button
                type="button"
                onClick={() => void acceptCall()}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Phone size={15} /> Accept
              </button>
              <button
                type="button"
                onClick={() => void declineCall()}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <PhoneOff size={15} /> Decline
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                className={`min-h-11 min-w-11 p-2.5 rounded-xl border inline-flex items-center justify-center ${muted ? "bg-rose-500/20 border-rose-500/40 text-rose-300" : "bg-card border-border"}`}
              >
                {muted ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
              {isVideo && (
                <>
                  <button
                    type="button"
                    onClick={toggleCamera}
                    aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
                    className={`min-h-11 min-w-11 p-2.5 rounded-xl border inline-flex items-center justify-center ${cameraOff ? "bg-rose-500/20 border-rose-500/40 text-rose-300" : "bg-card border-border"}`}
                  >
                    {cameraOff ? <VideoOff size={16} /> : <Video size={16} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void flipCamera()}
                    aria-label="Flip camera"
                    className="min-h-11 min-w-11 p-2.5 rounded-xl border bg-card border-border inline-flex items-center justify-center"
                  >
                    <SwitchCamera size={16} />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => void toggleScreenShare()}
                aria-label={screenSharing ? "Stop screen share" : "Share screen"}
                className={`min-h-11 min-w-11 p-2.5 rounded-xl border hidden sm:inline-flex items-center justify-center ${screenSharing ? "bg-cosmic-gold/25 border-cosmic-gold text-cosmic-gold" : "bg-card border-border"}`}
              >
                <MonitorUp size={16} />
              </button>
              <button
                type="button"
                onClick={() => void hangupCall()}
                aria-label="Hang up call"
                className="min-h-11 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <PhoneOff size={15} /> End
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
