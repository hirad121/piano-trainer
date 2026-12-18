import { melody, type MelodyStep } from './melody'

const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67

// "Jingle Bells" (J. Pierpont, 1857) - the chorus, in C, 4/4, right hand only. Public domain.
// Beats are quarter notes.
const steps: MelodyStep[] = [
  [E4, 1], [E4, 1], [E4, 2], // Jin-gle bells
  [E4, 1], [E4, 1], [E4, 2], // jin-gle bells
  [E4, 1], [G4, 1], [C4, 1.5], [D4, 0.5], // jin-gle all the
  [E4, 4], // way
  [F4, 1], [F4, 1], [F4, 1], [F4, 1], // Oh what fun it
  [F4, 1], [E4, 1], [E4, 1], [E4, 0.5], [E4, 0.5], // is to ride in a
  [E4, 1], [D4, 1], [D4, 1], [E4, 1], // one-horse o-pen
  [D4, 2], [G4, 2], // sleigh, hey!
]

export const jingleBells = melody('Jingle Bells', steps, 0.5)
