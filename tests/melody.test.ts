import { describe, expect, it } from 'vitest'
import { melody } from '../src/songs/melody'

describe('melody', () => {
  it('lays steps end to end, scaled by seconds per beat', () => {
    const song = melody('t', [[60, 1], [62, 2], [64, 1]], 0.5)
    expect(song.notes.map((n) => [n.midi, n.time, n.duration])).toEqual([
      [60, 0, 0.5],
      [62, 0.5, 1],
      [64, 1.5, 0.5],
    ])
    expect(song.durationSeconds).toBe(2)
  })

  it('treats null as a rest: takes time, produces no note', () => {
    const song = melody('t', [[60, 1], [null, 1], [62, 1]], 1)
    expect(song.notes.map((n) => n.time)).toEqual([0, 2])
    expect(song.durationSeconds).toBe(3)
  })
})
