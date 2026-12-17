import type { NoteEvent, Song } from '../midi/types'

const E = 0.25 // eighth note, seconds
const L = 1.5 // the long held note (fermata), seconds

function n(midi: number, time: number, duration: number): NoteEvent {
  return { midi, time, duration, velocity: 0.9, hand: 'right' }
}

// Symphony No. 5 (Beethoven) - the famous opening motif and its answer a step lower,
// right hand only. Public domain melody. Short-short-short-LONG, so it drills rhythm.
const notes: NoteEvent[] = [
  n(67, 0.25, E), n(67, 0.5, E), n(67, 0.75, E), n(63, 1.0, L), // G G G Eb(held)
  n(65, 3.0, E), n(65, 3.25, E), n(65, 3.5, E), n(62, 3.75, L), // F F F D(held)
]

export const symphonyFiveMotif: Song = {
  name: 'Symphony No. 5 Motif (Beethoven)',
  notes,
  durationSeconds: 5.25,
}
