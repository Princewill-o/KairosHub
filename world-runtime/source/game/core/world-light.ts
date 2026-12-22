/**
 * The light in Kairos World, in one table (docs/design/art-bible.md).
 *
 * The idea comes from Polyworld's toon lighting (MIT, © 2026 Softmax,
 * github.com/softmax-universe/polyworld): two hand-picked colours do the shading, a
 * cool one in shade and a warm one in light, the sun rakes in low so faceted shapes
 * read, and a soft rim lifts things off the background. Written fresh here for three.js.
 */
export type Phase = "day" | "dusk" | "night" | "indoors";
export interface Light { sky: string; above: string; below: string; ambient: number; sun: string; strength: number; dull: number; shade: string; lit: string; rim: string; rimPower: number }

export const LIGHT: Record<Phase, Light> = {
  day: { sky: "#a9def2", above: "#e9f3ff", below: "#cbbda4", ambient: 1.6, sun: "#fff0d2", strength: 1.9, dull: 1.25, shade: "#e2e4ff", lit: "#fffaf0", rim: "#fff3d6", rimPower: 0.16 },
  dusk: { sky: "#f3c0a0", above: "#ffeadd", below: "#a898b0", ambient: 1.5, sun: "#ffcb94", strength: 1.5, dull: 1.05, shade: "#e0d6ff", lit: "#fff4e4", rim: "#ffd0a0", rimPower: 0.22 },
  night: { sky: "#2c3f70", above: "#ccd6f7", below: "#7c80a6", ambient: 1.7, sun: "#d3dcff", strength: 0.75, dull: 0.6, shade: "#dcdfff", lit: "#fff8ec", rim: "#b8caff", rimPower: 0.24 },
  indoors: { sky: "#1d1a2b", above: "#fff6e8", below: "#d2bfae", ambient: 1.6, sun: "#ffeccd", strength: 1.2, dull: 1.2, shade: "#ece6ff", lit: "#fffaf0", rim: "#fff0d0", rimPower: 0.12 },
};
/** Where the sun stands from whatever the camera follows: 45° or so, never overhead. */
export const SUN_OFFSET: [number, number, number] = [-15, 19, 13];

/** Added to every world material: split-tone the finished colour and brighten edges turned away from you. */
export function toonFragment(source: string) {
  return source
    .replace("#include <common>", "#include <common>\nuniform vec3 uShade;\nuniform vec3 uLit;\nuniform vec4 uRim;")
    .replace("#include <opaque_fragment>", `#ifdef STANDARD
  float toonLight = smoothstep(0.02, 0.55, dot(outgoingLight, vec3(0.3, 0.59, 0.11)));
  outgoingLight *= mix(uShade, uLit, toonLight);
  float toonRim = 1.0 - abs(dot(normalize(vViewPosition), normal));
  outgoingLight += uRim.rgb * diffuseColor.rgb * uRim.a * toonRim * toonRim * toonRim;
#endif
#include <opaque_fragment>`);
}
