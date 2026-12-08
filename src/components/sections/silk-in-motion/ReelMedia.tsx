"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ReelControls from "./ReelControls";

interface ReelMediaProps {
  title: string;
  posterUrl: string;
  posterAlt: string;
  videoUrl?: string;
  isActive: boolean;
  isInView: boolean;
  prefersReducedMotion: boolean;
  isPriority?: boolean;
}

export default function ReelMedia({
  title,
  posterUrl,
  posterAlt,
  videoUrl,
  isActive,
  isInView,
  prefersReducedMotion,
  isPriority = false,
}: ReelMediaProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const [prevIsActive, setPrevIsActive] = useState(isActive);
  const [isVideoReady, setIsVideoReady] = useState(false);

  const hasVideo = Boolean(videoUrl);

  // Reset manual pause when leaving active state
  if (isActive !== prevIsActive) {
    setPrevIsActive(isActive);
    if (!isActive) {
      setUserPaused(false);
    }
  }

  // Synchronize video playback with active card, viewport visibility, and reduced motion
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hasVideo) return;

    const shouldPlay = isActive && isInView && !userPaused && !prefersReducedMotion;

    if (shouldPlay) {
      video.muted = isMuted;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    } else {
      video.pause();
    }
  }, [hasVideo, isActive, isInView, userPaused, isMuted, prefersReducedMotion]);

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      setUserPaused(false);
      video.play().catch(() => {});
    } else {
      setUserPaused(true);
      video.pause();
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#102A21]">
      <Image
        src={posterUrl}
        alt={posterAlt}
        fill
        priority={isPriority}
        sizes="(max-width: 640px) 78vw, 340px"
        className={`object-cover object-top transition-transform duration-700 ease-out ${
          isActive && !prefersReducedMotion ? "scale-[1.03]" : "scale-100"
        }`}
      />

      {hasVideo && videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={posterUrl}
          playsInline
          muted={isMuted}
          loop
          preload="metadata"
          onCanPlay={() => setIsVideoReady(true)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          aria-label={title}
          className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
            isVideoReady && isActive ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Subtle editorial vignette & bottom readability gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#102A21]/25 via-transparent to-[#102A21]/95"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0A1C16]/95 via-[#102A21]/60 to-transparent"
      />

      {isActive && hasVideo && (
        <ReelControls
          hasVideo={hasVideo}
          isPlaying={isPlaying}
          isMuted={isMuted}
          title={title}
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
        />
      )}
    </div>
  );
}
