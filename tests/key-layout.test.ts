import { describe, expect, it } from 'vitest'
import {
  BLACK_KEY_HIT_HALF_WIDTH,
  BLACK_KEY_WIDTH_RATIO,
  TOUCH_BLACK_KEY_WIDTH_RATIO,
  isBlackKey,
  keyCenterUnits,
  keyWidthUnits,
  midiAtUnits,
  viewForRange,
} from '../src/practice/keyLayout'

describe('keyLayout', () => {
  it('classifies black and white keys', () => {
    const black = [61, 63, 66, 68, 70]
    for (let m = 60; m < 72; m++) expect(isBlackKey(m)).toBe(black.includes(m))
  })

  it('white keys are 1 unit wide, black keys narrower', () => {
    expect(keyWidthUnits(60)).toBe(1)
    expect(keyWidthUnits(61)).toBe(BLACK_KEY_WIDTH_RATIO)
    expect(BLACK_KEY_WIDTH_RATIO).toBeLessThan(1)
  })

  it('keyWidthUnits takes the black-key ratio, and never changes white keys', () => {
    expect(keyWidthUnits(61, TOUCH_BLACK_KEY_WIDTH_RATIO)).toBe(TOUCH_BLACK_KEY_WIDTH_RATIO)
    expect(keyWidthUnits(60, TOUCH_BLACK_KEY_WIDTH_RATIO)).toBe(1)
    expect(TOUCH_BLACK_KEY_WIDTH_RATIO).toBeGreaterThan(BLACK_KEY_WIDTH_RATIO)
  })

  it('hit reach covers a drawn black key but never reaches the next boundary', () => {
    // wider than the widest drawn key (so a slightly-off tap still hits it)...
    expect(BLACK_KEY_HIT_HALF_WIDTH).toBeGreaterThan(TOUCH_BLACK_KEY_WIDTH_RATIO / 2)
    // ...and < 0.5, so zones at boundaries one white key apart can't overlap
    expect(BLACK_KEY_HIT_HALF_WIDTH).toBeLessThan(0.5)
  })

  it('puts white keys side by side and black keys on the boundary', () => {
    expect(keyCenterUnits(60)).toBe(35.5) // C4
    expect(keyCenterUnits(62)).toBe(36.5) // D4 is exactly one unit right of C4
    expect(keyCenterUnits(61)).toBe(36) // C# on the C|D boundary
    expect(keyCenterUnits(63)).toBe(37) // D# on the D|E boundary
    expect(keyCenterUnits(64)).toBe(37.5) // E
    expect(keyCenterUnits(65)).toBe(38.5) // F follows E directly: no black key between
  })

  it('is one octave = 7 units', () => {
    for (let m = 36; m < 96; m++) expect(keyCenterUnits(m + 12) - keyCenterUnits(m)).toBe(7)
  })

  it('viewForRange spans from the first key edge to the last', () => {
    expect(viewForRange(60, 79)).toEqual({ left: 35, right: 47 })
    expect(viewForRange(61, 63)).toEqual({ left: 35.5, right: 37.5 })
  })

  it('midiAtUnits finds every key from its own center', () => {
    for (let m = 21; m <= 108; m++) {
      expect(midiAtUnits(keyCenterUnits(m), isBlackKey(m))).toBe(m)
    }
  })

  it('midiAtUnits returns the white key below a black key body, and none between E and F', () => {
    expect(midiAtUnits(36.1, false)).toBe(62) // D side of the C|D boundary, below the black key
    expect(midiAtUnits(35.9, false)).toBe(60) // C side
    expect(midiAtUnits(37.99, true)).toBe(64) // E|F boundary at 38: no black key to hit
    expect(midiAtUnits(38, true)).toBe(65)
    // black key reaches 0.38 units either side of its boundary, no further
    expect(midiAtUnits(36.37, true)).toBe(61)
    expect(midiAtUnits(35.63, true)).toBe(61)
    expect(midiAtUnits(36.39, true)).toBe(62)
    expect(midiAtUnits(35.61, true)).toBe(60)
  })
})
