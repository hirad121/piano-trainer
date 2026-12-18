import { describe, expect, it } from 'vitest'
import type { NoteEvent } from '../src/midi/types'
import { MIN_BAR_PX, barGeometry, gapsToNextSameKey, separationGapPx } from '../src/practice/noteBars'

const note = (midi: number, time: number, duration: number, hand: 'left' | 'right' = 'right'): NoteEvent => ({
  midi,
  time,
  duration,
  velocity: 0.8,
  hand,
})

// 100 px per second, hit line at y=500, "now" = 0, keys reach down to y=700.
const base = { currentTime: 0, hitLineY: 500, pxPerSecond: 100, maxYBottom: 700 }
const bar = (time: number, duration: number, gapToNextSameKey = Infinity) =>
  barGeometry({ ...base, time, duration, gapToNextSameKey })

describe('gapsToNextSameKey', () => {
  it('is 0 for touching same-key notes, Infinity when no later note shares the key', () => {
    const gaps = gapsToNextSameKey([note(60, 0, 0.5), note(60, 0.5, 0.5), note(64, 0.5, 0.5), note(62, 3, 1)])
    expect(Array.from(gaps)).toEqual([0, Infinity, Infinity, Infinity])
  })

  it('keeps a natural gap and reports an overlap as negative', () => {
    expect(gapsToNextSameKey([note(60, 0, 1), note(60, 1.5, 1)])[0]).toBeCloseTo(0.5)
    expect(gapsToNextSameKey([note(60, 0, 1), note(60, 0.8, 1)])[0]).toBeCloseTo(-0.2)
  })

  it('pairs each note with the NEXT one on its key only, and ignores hands', () => {
    const gaps = gapsToNextSameKey([note(60, 0, 1, 'left'), note(60, 2, 1, 'right'), note(60, 5, 1, 'left')])
    expect(gaps[0]).toBeCloseTo(1) // to the right-hand note, not the third
    expect(gaps[1]).toBeCloseTo(2)
    expect(gaps[2]).toBe(Infinity)
  })
})

describe('separationGapPx', () => {
  it('is the time-based gap, clamped to 2..5 whole px', () => {
    expect(separationGapPx(10)).toBe(2) // 0.3 -> floor of 2
    expect(separationGapPx(100)).toBe(3)
    expect(separationGapPx(131)).toBe(4) // 3.93 rounds to a whole pixel
    expect(separationGapPx(1000)).toBe(5) // 30 -> ceiling of 5
  })
})

describe('barGeometry', () => {
  it('draws a bar exactly as long as the note when nothing follows on the same key', () => {
    const b = bar(1, 0.5)
    expect(b.height).toBeCloseTo(50) // 0.5s * 100px/s, no trimming at all
    expect(b.yTop + b.height).toBeCloseTo(400) // starts exactly 1s (100px) above the hit line
  })

  it('leaves NO gap between touching notes on different keys', () => {
    const first = bar(1, 1) // ends at t=2
    const second = bar(2, 1) // a different key starts at t=2
    expect(first.yTop).toBeCloseTo(second.yTop + second.height) // trailing edge meets leading edge
  })

  it('leaves exactly the wanted gap between touching same-key notes', () => {
    const first = bar(1, 1, 0)
    const second = bar(2, 1)
    expect(first.yTop - (second.yTop + second.height)).toBeCloseTo(separationGapPx(100))
  })

  it('adds nothing when the natural gap is already wide enough', () => {
    const first = bar(1, 1, 0.5) // 50px natural gap
    expect(first.yTop).toBeCloseTo(300) // exact end
  })

  it('tops up only the shortfall when the natural gap is smaller than wanted', () => {
    const first = bar(1, 1, 0.01) // 1px natural gap, 3px wanted
    const second = bar(2.01, 1)
    expect(first.yTop - (second.yTop + second.height)).toBeCloseTo(3)
  })

  it('ends an overlapping same-key bar one gap before the next one starts', () => {
    const first = bar(1, 1, -0.2) // next starts 0.2s before this one ends
    const second = bar(1.8, 1)
    expect(first.yTop - (second.yTop + second.height)).toBeCloseTo(3)
  })

  it('never moves the leading edge, whatever the trim', () => {
    for (const gap of [Infinity, 1, 0.01, 0, -0.5]) {
      const b = bar(1, 1, gap)
      expect(b.yTop + b.height).toBeCloseTo(400)
    }
  })

  it('floors a very short note by extending its trailing edge, keeping the start edge exact', () => {
    const b = bar(1, 0.01) // 1px long
    expect(b.height).toBe(MIN_BAR_PX)
    expect(b.yTop + b.height).toBeCloseTo(400)
  })

  it('clamps the leading edge at the bottom of the key it slides into', () => {
    const b = bar(-10, 12) // began 10s ago: bottom would be y=1500, keys end at 700
    expect(b.yTop + b.height).toBe(700)
  })
})
