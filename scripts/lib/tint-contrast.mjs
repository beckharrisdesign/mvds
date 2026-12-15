// Contrast of text on a TINT surface — a status color at low alpha laid over a
// page surface (Badge `bg-success/10`, Callout `bg-warning/10`). The pair gate
// in check-contrast.mjs only ever compared two opaque tokens, so a status color
// could clear 4.5:1 on `background` and fail on its own tint with nothing red:
// a declared surface nothing measured. This module composites the tint the way
// the browser paints it, then measures. Pure: tokens and a converter in, a
// report out — no file reads, no module state.

/**
 * Lay `top` at `alpha` over opaque `bottom`, per channel in gamma-encoded sRGB
 * (0..1) — how the browser paints a translucent background over a page. Tailwind
 * v4's `bg-x/10` mixes in oklab against `transparent`, which keeps x's color and
 * sets alpha; the paint itself is this source-over.
 */
export function compositeOver(top, bottom, alpha) {
  if (!(alpha >= 0 && alpha <= 1)) throw new Error(`alpha must be 0..1, got ${alpha}`)
  const mix = (t, b) => alpha * t + (1 - alpha) * b
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b) }
}

/**
 * Check every tint pair for one mode.
 *   pairs:  [{ fg, tint, over, alpha: { light, dark } }]  — text `fg` on
 *           `tint` at alpha over the opaque surface `over`.
 *   tokens: resolved { name: "oklch(...)" } for this mode.
 *   toRgb:  oklch string → { r, g, b }; contrast: (rgb, rgb) → ratio.
 * Returns { checked, results: [{ label, ratio }], failures: [string] }.
 * A pair naming a token the mode lacks, or no alpha for the mode, is a failure,
 * never a skip.
 */
export function evaluateTintPairs({ tokens, pairs, mode, label = mode, toRgb, contrast, min = 4.5 }) {
  const failures = []
  const results = []
  for (const p of pairs) {
    const name = `${p.fg} on ${p.tint}/${p.alpha?.[mode]} over ${p.over}`
    const missing = [p.fg, p.tint, p.over].find((t) => !tokens[t])
    if (missing) {
      failures.push(`${label}: tint pair "${name}" names missing token ${missing}`)
      continue
    }
    const alpha = p.alpha?.[mode]
    if (typeof alpha !== "number") {
      failures.push(`${label}: tint pair "${p.fg} on ${p.tint} over ${p.over}" has no alpha for ${mode}`)
      continue
    }
    const surface = compositeOver(toRgb(tokens[p.tint]), toRgb(tokens[p.over]), alpha)
    const ratio = contrast(toRgb(tokens[p.fg]), surface)
    results.push({ label: name, ratio })
    if (ratio < min) failures.push(`${label}: ${name} — ${ratio.toFixed(2)}:1 (needs ${min}:1)`)
  }
  return { checked: results.length, results, failures }
}
