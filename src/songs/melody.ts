import type { Hand, NoteEvent, Song } from '../midi/types'

/** One step of a single-line melody: a MIDI note (or `null` for a rest) and its length in beats. */
export type MelodyStep = readonly [midi: number | null, beats: number]

/**
 * Lays a list of [note, beats] steps end to end and returns a Song. Keeps hand-authored
 * melodies readable (write the tune, not start times) and removes per-song timing arithmetic.
 */
export function melody(name: string, steps: readonly MelodyStep[], secondsPerBeat: number, hand: Hand = 'right'): Song {
  const notes: NoteEvent[] = []
  let beat = 0
  for (const [midi, beats] of steps) {
    if (midi !== null) {
      notes.push({ midi, time: beat * secondsPerBeat, duration: beats * secondsPerBeat, velocity: 0.8, hand })
    }
    beat += beats
  }
  return { name, notes, durationSeconds: beat * secondsPerBeat }
}
