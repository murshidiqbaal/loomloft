"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import VideoControls from "./VideoControls";

interface CinematicVideoProps {
  videoUrl?: string;
  posterUrl?: string;
}

export default function CinematicVideo({
  videoUrl,
  posterUrl = "/images/collections/kanchipuram-classics.jpg",
}: CinematicVideoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);

  const hasVideo = Boolean(videoUrl && videoUrl.trim().length > 0);

  // Pause automatically when scrolled outside the viewport
  useEffect(() => {
    if (!hasVideo) return;
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting && !video.paused) {
          video.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [hasVideo]);

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-6xl mx-auto overflow-hidden bg-[#102A21] border border-[#C6A15B]/35 shadow-[0_24px_60px_rgba(0,0,0,0.65)] aspect-[4/5] sm:aspect-[16/9]"
    >
      {hasVideo ? (
        <>
          <video
            ref={videoRef}
            src={videoUrl}
            poster={posterUrl}
            playsInline
            muted={isMuted}
            loop
            preload="metadata"
            onWaiting={() => setIsBuffering(true)}
            onCanPlay={() => setIsBuffering(false)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            className="w-full h-full object-cover"
          />
          <VideoControls
            hasVideo={hasVideo}
            isPlaying={isPlaying}
            isMuted={isMuted}
            isBuffering={isBuffering}
            onTogglePlay={togglePlay}
            onToggleMute={toggleMute}
          />
        </>
      ) : (
        /* Graceful Image-Led Editorial Fallback when no video file/URL is configured yet */
        <div className="relative w-full h-full">
          <Image
            src={posterUrl}
            alt="LoomLoft handloom saree editorial movement still"
            fill
            sizes="(max-width: 640px) 100vw, 1152px"
            className="object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#102A21]/85 via-black/15 to-[#102A21]/35 pointer-events-none" />

          {/* Subtle Editorial Label */}
          <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-[#102A21]/85 border border-[#C6A15B]/40 text-[9px] font-mono uppercase tracking-[0.22em] text-[#D9BB78]">
            THE MUSE FILM · EDITORIAL STILL
          </div>

          <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between text-[11px] text-[#E8DDC8]">
            <span className="font-serif italic">
              Pure Kanchipuram Silk &amp; Zari Movement Study
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
