import type { Song } from '../midi/types'
import { demoSong } from './demoSong'
import { fastEtude } from './fastEtude'
import { furElise } from './furElise'
import { happyBirthday } from './happyBirthday'
import { jingleBells } from './jingleBells'
import { maryHadALittleLamb } from './maryHadALittleLamb'
import { odeToJoy } from './odeToJoy'
import { odeToJoyFull } from './odeToJoyFull'
import { rowYourBoat } from './rowYourBoat'
import { runawayIntro } from './runawayIntro'
import { symphonyFiveMotif } from './symphonyFiveMotif'
import { tavallodetMobarak } from './tavallodetMobarak'
import { twoHandWaltz } from './twoHandWaltz'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export interface SongEntry {
  /** Stable key for progress/unlock tracking - never reuse or reorder-invalidate this. */
  id: string
  title: string
  difficulty: Difficulty
  song: Song
  /** Open from the start: never locked, and skipped when working out what the next song needs. */
  alwaysUnlocked?: boolean
}

/**
 * Unlock order: index 0 is always unlocked; index N>0 unlocks once index N-1 has been
 * cleared at >=80% good and >=1x speed (see `progress.ts`'s `isSongUnlocked`). Entries with
 * `alwaysUnlocked` sit outside that chain.
 */
export const songLibrary: SongEntry[] = [
  { id: 'runaway-intro', title: 'Runaway', difficulty: 'beginner', song: runawayIntro },
  { id: 'twinkle-twinkle', title: 'Twinkle Twinkle Little Star', difficulty: 'beginner', song: demoSong },
  { id: 'mary-had-a-little-lamb', title: 'Mary Had a Little Lamb', difficulty: 'beginner', song: maryHadALittleLamb },
  { id: 'ode-to-joy', title: 'Ode to Joy', difficulty: 'beginner', song: odeToJoy },
  { id: 'beethoven-symphony-5', title: 'Symphony No. 5 - Opening', difficulty: 'beginner', song: symphonyFiveMotif, alwaysUnlocked: true },
  { id: 'two-hand-waltz', title: 'Two-Hand Waltz', difficulty: 'intermediate', song: twoHandWaltz },
  { id: 'fur-elise', title: 'Fur Elise', difficulty: 'intermediate', song: furElise, alwaysUnlocked: true },
  { id: 'fast-etude', title: 'Fast Etude', difficulty: 'advanced', song: fastEtude },
  { id: 'happy-birthday', title: 'Happy Birthday', difficulty: 'beginner', song: happyBirthday, alwaysUnlocked: true },
  { id: 'jingle-bells', title: 'Jingle Bells', difficulty: 'beginner', song: jingleBells, alwaysUnlocked: true },
  { id: 'ode-to-joy-full', title: 'Ode to Joy - Full Theme', difficulty: 'beginner', song: odeToJoyFull, alwaysUnlocked: true },
  { id: 'row-your-boat', title: 'Row, Row, Row Your Boat', difficulty: 'beginner', song: rowYourBoat, alwaysUnlocked: true },
  { id: 'tavallodet-mobarak', title: 'Tavallodet Mobarak', difficulty: 'intermediate', song: tavallodetMobarak, alwaysUnlocked: true },
]
