"use client";
// A fixed 1600 x 900 stage for the full-frame scenes, scaled to fit any window.
// The recorder's viewport is 1600 x 900, so it films the stage at scale 1.
import { useLayoutEffect, useState } from "react";

export function Stage({ children }: { children: React.ReactNode }) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1600, window.innerHeight / 900));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div className="flex h-screen w-screen items-center justify-center overflow-hidden bg-paper">
      <div className="relative shrink-0" style={{ width: 1600, height: 900, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
