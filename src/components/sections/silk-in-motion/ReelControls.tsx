"use client";

import { Pause, Play, Volume2, VolumeX } from "lucide-react";

interface ReelControlsProps {
  hasVideo: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  title: string;
  onTogglePlay: () => void;
  onToggleMute: () => void;
}

export default function ReelControls({
  hasVideo,
  isPlaying,
  isMuted,
  title,
  onTogglePlay,
  onToggleMute,
}: ReelControlsProps) {
  if (!hasVideo) return null;

  return (
    <div
      className="absolute top-3 right-3 z-20 flex items-center gap-2 sm:top-4 sm:right-4"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C6A15B]/55 bg-[#102A21]/75 text-[#F8F5EC] backdrop-blur-md transition-colors hover:border-[#D9BB78] hover:bg-[#183D32]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB78]"
      >
        {isPlaying ? (
          <Pause className="h-4 w-4 text-[#D9BB78]" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4 translate-x-0.5 text-[#D9BB78]" aria-hidden="true" />
        )}
      </button>

      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? `Unmute ${title}` : `Mute ${title}`}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C6A15B]/55 bg-[#102A21]/75 text-[#F8F5EC] backdrop-blur-md transition-colors hover:border-[#D9BB78] hover:bg-[#183D32]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB78]"
      >
        {isMuted ? (
          <VolumeX className="h-4 w-4 text-[#E8DDC8]" aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4 text-[#D9BB78]" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
