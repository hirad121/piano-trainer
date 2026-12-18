import { describe, expect, it } from 'vitest'
import { jingleBells } from '../src/songs/jingleBells'
import { odeToJoyFull } from '../src/songs/odeToJoyFull'
import { rowYourBoat } from '../src/songs/rowYourBoat'
import type { Song } from '../src/midi/types'

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const pitches = (song: Song) => song.notes.map((n) => NAMES[n.midi % 12] + (Math.floor(n.midi / 12) - 1)).join(' ')

// Pins each tune's note sequence to the published melody, so a typo can't slip in unnoticed.
describe('hand-written melodies match the published tunes', () => {
  it('Jingle Bells chorus', () => {
    expect(pitches(jingleBells)).toBe(
      'E4 E4 E4 E4 E4 E4 E4 G4 C4 D4 E4 ' + 'F4 F4 F4 F4 F4 E4 E4 E4 E4 G4 G4 F4 D4 C4',
    )
  })

  it('Ode to Joy full theme (bar 12 low G taken up an octave)', () => {
    const a = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4'
    expect(pitches(odeToJoyFull)).toBe(
      [`${a} E4 D4 D4`, `${a} D4 C4 C4`, 'D4 D4 E4 C4', 'D4 E4 F4 E4 C4', 'D4 E4 F4 E4 D4', 'C4 D4 G4', `${a} D4 C4 C4`].join(' '),
    )
  })

  it('Row, Row, Row Your Boat', () => {
    expect(pitches(rowYourBoat)).toBe(
      'C4 C4 C4 D4 E4 E4 D4 E4 F4 G4 ' + 'C5 C5 C5 G4 G4 G4 E4 E4 E4 C4 C4 C4 ' + 'G4 F4 E4 D4 C4',
    )
  })
})
