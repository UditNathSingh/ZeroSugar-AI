"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Inspired by React Bits "TiltedCard" + "SpotlightCard".
 * Smooth 3D perspective hover tilt with a warm radial cursor sheen.
 */
export function TiltCard({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 10;
    const ry = (px - 0.5) * 10;
    el.style.transform = `perspective(700px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) translateY(-3px)`;
    el.style.setProperty("--tilt-x", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--tilt-y", `${(py * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    if (ref.current) {
      ref.current.style.transform =
        "perspective(700px) rotateX(0deg) rotateY(0deg) translateY(0)";
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={style}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border bg-card/85 p-5 backdrop-blur-sm transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform hover:shadow-xl",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(240px circle at var(--tilt-x, 50%) var(--tilt-y, 50%), rgba(217, 119, 87, 0.14), transparent 70%)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
