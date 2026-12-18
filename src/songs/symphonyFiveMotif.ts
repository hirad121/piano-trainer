import type { NoteEvent, Song } from '../midi/types'

// Symphony No. 5, 1st movement (Beethoven) - the opening motif and its sequences, first
// violin line, right hand only. Public domain. Transcribed note-for-note from a MIDI
// source (midi/5th-Symphony-Part-1.mid, violin I, highest note at each onset), so pitches
// and rhythm match that source. The excerpt stops where the line first rises to G5, to
// stay inside the default C4-F5 key window (no octave shift needed).
//
// Each row is [startTicks, midi, durationTicks] at 384 ticks per quarter note, kept in the
// source's own units and converted to seconds below at a steady, learnable tempo.
const TICKS_PER_QUARTER = 384
const QUARTERS_PER_MINUTE = 140 // the source plays ~208 with fermata slowdowns; this is easier to learn
const SECONDS_PER_TICK = 60 / (QUARTERS_PER_MINUTE * TICKS_PER_QUARTER)

const rows: Array<[number, number, number]> = [
  [192, 67, 192], [384, 67, 192], [576, 67, 192], [768, 63, 768], // G G G Eb (held)
  [1728, 65, 192], [1920, 65, 192], [2112, 65, 192], [2304, 62, 1536], // F F F D (held)
  [4032, 67, 192], [4224, 67, 192], [4416, 67, 192], [4608, 63, 2496], // G G G Eb (held)
  [5568, 75, 192], [5760, 75, 192], [5952, 75, 192], [6144, 72, 1152], // Eb' Eb' Eb' C' (held)
  [7104, 67, 192], [7296, 67, 192], [7488, 67, 192], [7680, 62, 1536], // G G G D (held)
  [8640, 77, 192], [8832, 77, 192], [9024, 77, 192], [9216, 74, 960], // F' F' F' D' (held)
]

const notes: NoteEvent[] = rows.map(([start, midi, duration]) => ({
  midi,
  time: start * SECONDS_PER_TICK,
  duration: duration * SECONDS_PER_TICK,
  velocity: 0.9,
  hand: 'right',
}))

const lastEnd = Math.max(...notes.map((n) => n.time + n.duration))

export const symphonyFiveMotif: Song = {
  name: 'Symphony No. 5 - Opening (Beethoven)',
  notes,
  durationSeconds: lastEnd + 0.5,
}
