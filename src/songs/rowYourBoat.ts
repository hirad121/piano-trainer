import { melody, type MelodyStep } from './melody'

const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, C5 = 72

// "Row, Row, Row Your Boat" - in C, 6/8, right hand only. Traditional, public domain.
// Beats are eighth notes (six to a bar).
const steps: MelodyStep[] = [
  [C4, 3], [C4, 3], // Row, row,
  [C4, 2], [D4, 1], [E4, 3], // row your boat
  [E4, 2], [D4, 1], [E4, 2], [F4, 1], // gent-ly down the
  [G4, 6], // stream
  [C5, 1], [C5, 1], [C5, 1], [G4, 1], [G4, 1], [G4, 1], // mer-ri-ly mer-ri-ly
  [E4, 1], [E4, 1], [E4, 1], [C4, 1], [C4, 1], [C4, 1], // mer-ri-ly mer-ri-ly
  [G4, 2], [F4, 1], [E4, 2], [D4, 1], // life is but a
  [C4, 6], // dream
]

export const rowYourBoat = melody('Row, Row, Row Your Boat', steps, 0.25)
