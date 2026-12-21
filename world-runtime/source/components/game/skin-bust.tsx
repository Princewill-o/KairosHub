"use client";
import { useEffect, useRef } from "react";
import type { Avatar } from "@/game/core/cosmetics";

/** A portrait of the very person walking around the world: same face, hair and clothes. */
export function SkinBust({ avatar, size = 48, className }: { avatar: Avatar; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(avatar ?? {});
  useEffect(() => {
    let live = true;
    void import("./portrait3d").then((m) => m.portrait(avatar)).then((picture) => {
      const c = ref.current;
      if (!live || !c) return;
      const ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(picture, 0, 0, c.width, c.height);
    }).catch(() => { /* No WebGL: the frame stays empty, names still show. */ });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <canvas ref={ref} width={size * 2} height={size * 2} style={{ width: size, height: size }} className={className} aria-hidden data-portrait="skin-bust" />;
}
