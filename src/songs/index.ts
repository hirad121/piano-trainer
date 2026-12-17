import type { Song } from '../midi/types'
import { demoSong } from './demoSong'
import { fastEtude } from './fastEtude'
import { furElise } from './furElise'
import { maryHadALittleLamb } from './maryHadALittleLamb'
import { odeToJoy } from './odeToJoy'
import { runawayIntro } from './runawayIntro'
import { symphonyFiveMotif } from './symphonyFiveMotif'
import { twoHandWaltz } from './twoHandWaltz'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export interface SongEntry {
  /** Stable key for progress/unlock tracking - never reuse or reorder-invalidate this. */
  id: string
  title: string
  difficulty: Difficulty
  song: Song
}

/**
 * Unlock order: index 0 is always unlocked; index N>0 unlocks once index N-1 has been
 * cleared at >=90% good and >=1x speed (see `progress.ts`'s `isSongUnlocked`).
 */
export const songLibrary: SongEntry[] = [
  { id: 'runaway-intro', title: 'Runaway', difficulty: 'beginner', song: runawayIntro },
  { id: 'twinkle-twinkle', title: 'Twinkle Twinkle Little Star', difficulty: 'beginner', song: demoSong },
  { id: 'mary-had-a-little-lamb', title: 'Mary Had a Little Lamb', difficulty: 'beginner', song: maryHadALittleLamb },
  { id: 'ode-to-joy', title: 'Ode to Joy', difficulty: 'beginner', song: odeToJoy },
  { id: 'beethoven-symphony-5', title: 'Symphony No. 5 Motif', difficulty: 'beginner', song: symphonyFiveMotif },
  { id: 'two-hand-waltz', title: 'Two-Hand Waltz', difficulty: 'intermediate', song: twoHandWaltz },
  { id: 'fur-elise', title: 'Fur Elise', difficulty: 'intermediate', song: furElise },
  { id: 'fast-etude', title: 'Fast Etude', difficulty: 'advanced', song: fastEtude },
]
