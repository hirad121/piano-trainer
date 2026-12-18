import type { NoteEvent } from '../midi/types'

/**
 * Geometry of the falling note bars, kept pure (no canvas) so it can be unit-tested.
 *
 * A bar's leading (bottom) edge is exactly where the note starts; its trailing (top) edge is
 * exactly where it ends - the bar's height IS the note's duration at the current scroll
 * speed. The one deliberate exception: two notes on the same key that touch (or overlap) would
 * merge into a single unbroken bar, so the earlier bar is shortened just enough to leave a
 * small visible gap. Notes on different keys never need that (they sit in different columns).
 */

/** Smallest bar height drawn, so a very short note stays visible. */
export const MIN_BAR_PX = 4

/** The visible gap kept between same-key bars, as time at the current speed, clamped in px. */
const SEPARATION_SECONDS = 0.03
const MIN_SEPARATION_PX = 2
const MAX_SEPARATION_PX = 5

/** Visible gap (whole px) wanted between two same-key bars at this scroll speed. */
export function separationGapPx(pxPerSecond: number): number {
  return Math.round(Math.min(MAX_SEPARATION_PX, Math.max(MIN_SEPARATION_PX, SEPARATION_SECONDS * pxPerSecond)))
}

/**
 * For each note: seconds from its end to the start of the next note on the same key (any
 * hand) - 0 if they touch, negative if they overlap, Infinity if there's no later note on that
 * key. One pass; assumes `notes` is sorted by time (the Song contract).
 */
export function gapsToNextSameKey(notes: readonly NoteEvent[]): Float64Array {
  const gaps = new Float64Array(notes.length).fill(Infinity)
  const lastIndexByMidi = new Map<number, number>()
  notes.forEach((note, j) => {
    const i = lastIndexByMidi.get(note.midi)
    if (i !== undefined) gaps[i] = note.time - (notes[i].time + notes[i].duration)
    lastIndexByMidi.set(note.midi, j)
  })
  return gaps
}

export interface BarInput {
  time: number
  duration: number
  currentTime: number
  hitLineY: number
  pxPerSecond: number
  /** The lowest the bar's bottom may go (the bottom of the key it slides into). */
  maxYBottom: number
  /** From `gapsToNextSameKey`. */
  gapToNextSameKey: number
}

export function barGeometry(input: BarInput): { yTop: number; height: number } {
  const { time, duration, currentTime, hitLineY, pxPerSecond, maxYBottom, gapToNextSameKey } = input
  const yBottom = Math.min(maxYBottom, hitLineY - (time - currentTime) * pxPerSecond)
  const yTopExact = hitLineY - (time + duration - currentTime) * pxPerSecond

  // Only the shortfall: a natural gap already wide enough (or no later same-key note) adds nothing.
  const naturalGapPx = gapToNextSameKey * pxPerSecond
  const trim = Number.isFinite(naturalGapPx) ? Math.max(0, separationGapPx(pxPerSecond) - naturalGapPx) : 0

  // The floor extends the trailing edge, never the leading one, so a short note still starts on time.
  const yTop = Math.min(yTopExact + trim, yBottom - MIN_BAR_PX)
  return { yTop, height: yBottom - yTop }
}
