import { useEffect, useState } from "react";
import { videoPage } from "../../../../../public/watch.mjs";
/** A church video in a frame. Without the internet it says so, instead of showing a broken box. */
export function ChurchVideo({ title, ...what }: { title: string; video?: string; list?: string; start?: number; end?: number }) {
  const [on, setOn] = useState(() => navigator.onLine !== false), src = videoPage(what);
  useEffect(() => { const up = () => setOn(true); addEventListener("online", up); return () => removeEventListener("online", up); }, []);
  return on ? <iframe key={src} title={title} src={src} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <p className="kv-off" role="status">You need the internet to watch this. Your game carries on without it.</p>;
}
