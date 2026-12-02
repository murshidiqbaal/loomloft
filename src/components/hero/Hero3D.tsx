"use client";

import LoomLoftStoryHero from "./LoomLoftStoryHero";
import MobilePendulumWipeHero from "./MobilePendulumWipeHero";

interface Hero3DProps {
  onAnimationComplete?: (completed: boolean) => void;
}

export default function Hero3D({ onAnimationComplete }: Hero3DProps = {}) {
  return (
    <>
      <MobilePendulumWipeHero onAnimationComplete={onAnimationComplete} />
      <div className="hidden md:block">
        <LoomLoftStoryHero onAnimationComplete={onAnimationComplete} />
      </div>
    </>
  );
}
