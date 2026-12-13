"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Feste 1920×1080-Bühne für die Tafel, skaliert auf das Fenster. */
export function Stage({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const fit = () => setScale(Math.min(innerWidth / 1920, innerHeight / 1080));
    fit();
    addEventListener("resize", fit);
    const html = document.documentElement,
      overflow = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      removeEventListener("resize", fit);
      html.style.overflow = overflow;
    };
  }, []);
  return (
    <div className={`stage-shell ${className}`}>
      <div
        className="stage"
        style={{ transform: `translate(-50%,-50%) scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
