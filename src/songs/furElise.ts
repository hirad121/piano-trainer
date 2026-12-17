import type { NoteEvent, Song } from '../midi/types'

const S = 0.25 // sixteenth note, seconds
const E = 0.5 // eighth note, seconds

// "Fur Elise" (Beethoven) - opening A section, right hand only. Public domain melody.
// Stays inside the default reachable QWERTY window (C4-F5), no octave shift needed.
// Each entry is [midi, duration]; start times are laid out back to back.
const motif: Array<[number, number]> = [
  [76, S], [75, S], [76, S], [75, S], [76, S], [71, S], [74, S], [72, S], // E D# E D# E B D C
]
const lines: Array<[number, number]> = [
  [76, S], [75, S], // pickup: E D#
  ...motif.slice(2), // E D# E B D C
  [69, E], [60, S], [64, S], [69, S], // A | C E A
  [71, E], [64, S], [68, S], [71, S], // B | E G# B
  [72, E], [64, S], [76, S], [75, S], // C | E E' D#
  ...motif, // E D# E D# E B D C
  [69, E], [60, S], [64, S], [69, S], // A | C E A
  [71, E], [64, S], [72, S], [71, S], // B | E C B
  [69, 1.0], // A, held
]

const notes: NoteEvent[] = []
let t = 0
for (const [midi, duration] of lines) {
  notes.push({ midi, time: t, duration, velocity: 0.8, hand: 'right' })
  t += duration
}

export const furElise: Song = {
  name: 'Fur Elise (Beethoven)',
  notes,
  durationSeconds: t,
}
