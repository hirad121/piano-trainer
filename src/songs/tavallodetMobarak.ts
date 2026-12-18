import type { NoteEvent, Song } from '../midi/types'

const EIGHTH = 0.3 // seconds: the sheet's quarter = 100 bpm (0.6s), 6/8 time

type Step = readonly [midis: readonly number[], eighths: number]

/** Builds consecutive right-hand notes from [midis, eighths] steps (several midis = a chord). */
function sequence(steps: readonly Step[]): { notes: NoteEvent[]; end: number } {
  const notes: NoteEvent[] = []
  let time = 0
  for (const [midis, eighths] of steps) {
    const duration = eighths * EIGHTH
    for (const midi of midis) notes.push({ midi, time, duration, velocity: 0.8, hand: 'right' })
    time += duration
  }
  return { notes, end: time }
}

const E4 = 64, F4 = 65, G4 = 67, A4 = 69, B4 = 71, C5 = 72

// "Tavallodet Mobarak" (Persian "Happy Birthday") by Anoushiravan Rohani - right hand only,
// as written on the sheet. Only the low, singable segno section (bars 10-17, E4..C5) is
// included (opened by its G G pickup), played once; the sheet's higher opening section is left out on purpose.
const lowTune = (chord: readonly number[]): Step[] => [[chord, 3], [[G4], 1], [[G4], 2]]
const segno: Step[] = [
  [[G4], 1], [[G4], 2], // pickup: the G G that leads into bar 10
  ...lowTune([E4, C5]), // 10
  ...lowTune([E4, C5]), // 11
  [[E4, C5], 1], [[E4, C5], 2], [[B4], 1], [[A4], 2], // 12
  ...lowTune([F4, B4]), // 13
  ...lowTune([F4, B4]), // 14
  ...lowTune([F4, B4]), // 15
  [[F4, A4], 1], [[F4, G4], 2], [[F4, A4], 1], [[F4, B4], 2], // 16
  [[E4, C5], 3], // 17: ends on the chord, no closing G G
]

const { notes, end } = sequence(segno)

export const tavallodetMobarak: Song = {
  name: 'Tavallodet Mobarak (Anoushiravan Rohani)',
  notes,
  durationSeconds: end,
}
