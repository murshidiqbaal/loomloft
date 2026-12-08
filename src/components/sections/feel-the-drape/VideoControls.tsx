"use client";

import React from "react";
import { Play, Pause, Volume2, VolumeX, Loader2 } from "lucide-react";

interface VideoControlsProps {
  hasVideo: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  isBuffering: boolean;
  onTogglePlay: () => void;
  onToggleMute: () => void;
}

export default function VideoControls({
  hasVideo,
  isPlaying,
  isMuted,
  isBuffering,
  onTogglePlay,
  onToggleMute,
}: VideoControlsProps) {
  if (!hasVideo) return null;

  return (
    <>
      {/* Center Play Overlay when paused */}
      {!isPlaying && (
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label="Play LoomLoft Muse Film"
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/35 cursor-pointer"
        >
          <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#102A21]/90 border border-[#C6A15B] text-[#D9BB78] flex items-center justify-center shadow-2xl transition-transform hover:scale-105">
            <Play className="w-6 h-6 sm:w-7 sm:h-7 ml-0.5 fill-current" />
          </span>
        </button>
      )}

      {/* Bottom-Right Accessible Inline Controls (>= 44x44 touch targets) */}
      <div className="absolute bottom-3.5 right-3.5 z-30 flex items-center gap-2">
        {isBuffering && (
          <span
            aria-label="Loading video"
            className="w-11 h-11 rounded-full bg-[#102A21]/85 border border-[#C6A15B]/40 text-[#D9BB78] flex items-center justify-center"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
          </span>
        )}

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause Muse Film" : "Play Muse Film"}
          className="w-11 h-11 rounded-full bg-[#102A21]/85 hover:bg-[#183D32] border border-[#C6A15B]/55 text-[#F8F5EC] flex items-center justify-center transition-colors cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? "Unmute Muse Film" : "Mute Muse Film"}
          className="w-11 h-11 rounded-full bg-[#102A21]/85 hover:bg-[#183D32] border border-[#C6A15B]/55 text-[#F8F5EC] flex items-center justify-center transition-colors cursor-pointer"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#D9BB78]" />
          )}
        </button>
      </div>
    </>
  );
}
