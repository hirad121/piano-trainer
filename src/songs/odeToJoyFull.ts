import { melody, type MelodyStep } from './melody'

const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67

// "Ode to Joy" (Beethoven, Symphony No. 9) - the complete 16-bar theme, in C, 4/4, right
// hand only. Public domain. Beats are quarter notes.
// The lowest note of bar 12 is G3 in the usual score; that is below the default C4-F5 key
// window, so it is played an octave up (G4) to keep the whole tune reachable without
// shifting octaves mid-song.
const lowG = G4 // G3 in the usual score

const a1: MelodyStep[] = [
  [E4, 1], [E4, 1], [F4, 1], [G4, 1], [G4, 1], [F4, 1], [E4, 1], [D4, 1],
  [C4, 1], [C4, 1], [D4, 1], [E4, 1],
]
const steps: MelodyStep[] = [
  ...a1, [E4, 1.5], [D4, 0.5], [D4, 2], // bars 1-4
  ...a1, [D4, 1.5], [C4, 0.5], [C4, 2], // bars 5-8
  [D4, 1], [D4, 1], [E4, 1], [C4, 1], // bar 9
  [D4, 1], [E4, 0.5], [F4, 0.5], [E4, 1], [C4, 1], // bar 10
  [D4, 1], [E4, 0.5], [F4, 0.5], [E4, 1], [D4, 1], // bar 11
  [C4, 1], [D4, 1], [lowG, 2], // bar 12
  ...a1, [D4, 1.5], [C4, 0.5], [C4, 2], // bars 13-16
]

export const odeToJoyFull = melody('Ode to Joy - Full Theme (Beethoven)', steps, 0.5)
