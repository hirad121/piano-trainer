/**
 * Real-piano key layout, in "white-key units" (one white key = 1 unit wide): white keys sit
 * side by side, a black key is narrower and centered on the boundary between its two
 * neighbouring white keys. Pure math with no canvas/DOM, so it's unit-testable - the
 * renderer converts these units to pixels.
 */

/** Semitone offset (within an octave) of each white key, C D E F G A B. */
const WHITE_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11]
const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

/** Black key width as a share of a white key's width. */
export const BLACK_KEY_WIDTH_RATIO = 0.6
/** Wider black keys on touch screens, where a fingertip is far wider than a mouse pointer. */
export const TOUCH_BLACK_KEY_WIDTH_RATIO = 0.72
/**
 * How far either side of a black key's center a press still counts as that black key (in
 * white-key widths), independent of how wide it is drawn: a bit more than the drawn half-width
 * (0.36 on touch) so a slightly-off fingertip still lands on it, and under 0.5 so the zones of
 * neighbouring black keys (one white key apart) can never overlap.
 */
export const BLACK_KEY_HIT_HALF_WIDTH = 0.38

const pitchClass = (midi: number): number => ((midi % 12) + 12) % 12

export function isBlackKey(midi: number): boolean {
  return BLACK_PITCH_CLASSES.has(pitchClass(midi))
}

/** Index of a white key counted from C-1 (MIDI 0) - 7 white keys per octave. */
function whiteIndex(whiteMidi: number): number {
  return Math.floor(whiteMidi / 12) * 7 + WHITE_PITCH_CLASSES.indexOf(pitchClass(whiteMidi))
}

/** The MIDI note of the white key with this index (inverse of whiteIndex). */
function whiteMidiAt(index: number): number {
  const octave = Math.floor(index / 7)
  return octave * 12 + WHITE_PITCH_CLASSES[((index % 7) + 7) % 7]
}

/** Width of this key, in white-key units. */
export function keyWidthUnits(midi: number, blackRatio = BLACK_KEY_WIDTH_RATIO): number {
  return isBlackKey(midi) ? blackRatio : 1
}

/** Horizontal center of this key, in white-key units from C-1's left edge. */
export function keyCenterUnits(midi: number): number {
  // A black key sits on the boundary just right of the white key a semitone below it.
  return isBlackKey(midi) ? whiteIndex(midi - 1) + 1 : whiteIndex(midi) + 0.5
}

/** The span (white-key units) that exactly contains every key from minMidi to maxMidi. */
export function viewForRange(minMidi: number, maxMidi: number): { left: number; right: number } {
  return { left: keyCenterUnits(minMidi) - 0.5, right: keyCenterUnits(maxMidi) + 0.5 }
}

/**
 * The key under a horizontal position (white-key units) - `inBlackKeyZone` says whether the
 * point is high enough to be on a black key's (shorter) body. Black keys win where they overlap.
 */
export function midiAtUnits(units: number, inBlackKeyZone: boolean): number {
  if (inBlackKeyZone) {
    const boundary = Math.round(units)
    if (Math.abs(units - boundary) < BLACK_KEY_HIT_HALF_WIDTH) {
      const leftWhite = whiteMidiAt(boundary - 1)
      if (isBlackKey(leftWhite + 1)) return leftWhite + 1
    }
  }
  return whiteMidiAt(Math.floor(units))
}
