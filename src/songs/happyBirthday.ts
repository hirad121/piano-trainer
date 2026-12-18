import type { NoteEvent, Song } from '../midi/types'

const BEAT = 0.5 // quarter note, seconds (3/4 time, 120 bpm)

/** Builds consecutive right-hand notes from [midi, beats] pairs, in order, starting at t=0. */
function sequence(steps: ReadonlyArray<readonly [number, number]>): { notes: NoteEvent[]; end: number } {
  let time = 0
  const notes = steps.map(([midi, beats]): NoteEvent => {
    const note: NoteEvent = { midi, time, duration: beats * BEAT, velocity: 0.8, hand: 'right' }
    time += beats * BEAT
    return note
  })
  return { notes, end: time }
}

const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69, Bb4 = 70, C5 = 72

// "Happy Birthday" - right hand only, as written on the source sheet (F major, 3/4, one-beat
// pickup). Bars 7-8 and 9 differ from the usual tune; they are transcribed as drawn.
const { notes, end } = sequence([
  [C4, 0.5], [C4, 0.5], // pickup
  [D4, 1], [C4, 1], [F4, 1], // 2
  [E4, 2], [C4, 0.5], [C4, 0.5], // 3
  [D4, 1], [C4, 1], [G4, 1], // 4
  [F4, 2], [C4, 0.5], [C4, 0.5], // 5
  [C5, 1], [A4, 1], [F4, 1], // 6
  [E4, 1], [D4, 1], [D4, 0.5], [E4, 0.5], // 7
  [F4, 1], [F4, 1], [D4, 1], // 8
  [G4, 2], [C4, 0.5], [C4, 0.5], // 9
  [D4, 1], [C4, 1], [F4, 1], // 10
  [E4, 2], [C4, 0.5], [C4, 0.5], // 11
  [D4, 1], [C4, 1], [G4, 1], // 12
  [F4, 2], [C4, 0.5], [C4, 0.5], // 13
  [C5, 1], [A4, 1], [F4, 1], // 14
  [E4, 1], [D4, 1], [Bb4, 0.5], [Bb4, 0.5], // 15
  [A4, 1], [F4, 1], [G4, 1], // 16
  [F4, 3], // 17
])

export const happyBirthday: Song = {
  name: 'Happy Birthday',
  notes,
  durationSeconds: end,
}
