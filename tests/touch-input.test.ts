import { describe, expect, it } from 'vitest'
import { octaveShiftForRange } from '../src/input/keyboardMapping'
import { KEYBOARD_HEIGHT_PX, keyAtPoint, keyboardHeightFor, keyboardScaleFor } from '../src/practice/fallingNotes'
import { viewForRange } from '../src/practice/keyLayout'
import { songLibrary } from '../src/songs'

// C4..G5 (MIDI 60..79) is 12 white-key units wide (35..47); 240px -> 20px per white key.
const W = 240
const H = 600
const TOP = H - KEYBOARD_HEIGHT_PX
const view = viewForRange(60, 79)
const at = (x: number, y: number) => keyAtPoint(x, y, W, H, view.left, view.right)

describe('keyAtPoint', () => {
  it('maps x to the white key column', () => {
    expect(at(5, TOP + 150)).toBe(60) // C
    expect(at(30, TOP + 150)).toBe(62) // D (a white key is 20px wide; C# above overlaps 14..26 only at the top)
    expect(at(235, TOP + 150)).toBe(79) // G, last key
  })

  it('returns null above the keys and below the key area', () => {
    expect(at(5, TOP)).toBe(60) // top edge is inside
    expect(at(5, TOP + 189)).toBe(60) // last pixel row of the white keys
    expect(at(5, TOP - 1)).toBeNull()
    expect(at(5, TOP + 190)).toBeNull() // note-name row / margin
  })

  it('returns null outside the canvas horizontally', () => {
    expect(at(-1, TOP + 10)).toBeNull()
    expect(at(W, TOP + 10)).toBeNull()
  })

  it('hits a black key only in its short upper part, and the white key below it', () => {
    expect(at(20, TOP + 100)).toBe(61) // C#: centered on the C|D boundary (x=20), within 60% of 190px
    expect(at(19, TOP + 150)).toBe(60) // below the black key body: the white key under it (left of the boundary)
    expect(at(21, TOP + 150)).toBe(62) // ...and right of the boundary
  })

  it('does not invent a black key between E and F', () => {
    // E|F boundary is unit 38 -> x = (38 - 35) * 20 = 60
    expect(at(59, TOP + 10)).toBe(64) // E
    expect(at(61, TOP + 10)).toBe(65) // F
  })

  it('handles a view that is mid-transition (fractional white units)', () => {
    expect(keyAtPoint(0, TOP + 150, W, H, 35.5, 47.5)).toBe(60) // C4 (units 35.5 -> inside C, center)
  })
})

describe('adjacent white and black keys held together (multi-touch chord)', () => {
  // Same 12-unit view as above: 20px per white key, C4 starts at x=0, C#4 boundary at x=20,
  // D#4 boundary at x=40, so D4 sits between two black keys (centered at x=30).
  const topZone = TOP + 40 // inside the black keys' short upper part
  it('hits C, C# and D (between two black keys) from their own points at the same time', () => {
    const fingers = [at(8, topZone), at(20, topZone), at(30, topZone)]
    expect(fingers).toEqual([60, 61, 62])
  })

  it('hits D# and the white E beside it', () => {
    expect(at(40, topZone)).toBe(63) // D#
    expect(at(50, topZone)).toBe(64) // E centre, no black key to its right either
  })

  it('white key below a black one is still reachable with the neighbouring black held', () => {
    expect([at(20, topZone), at(15, TOP + 150)]).toEqual([61, 60])
  })
})

describe('octaveShiftForRange', () => {
  it('is 0 for a range inside the default window', () => {
    expect(octaveShiftForRange(60, 72)).toBe(0)
  })

  it('shifts up for a high range', () => {
    expect(octaveShiftForRange(73, 88)).toBe(1)
  })

  it('shifts down for a low range and clamps at the limits', () => {
    expect(octaveShiftForRange(48, 60)).toBe(-1)
    expect(octaveShiftForRange(0, 5)).toBe(-3)
    expect(octaveShiftForRange(120, 127)).toBe(3)
  })

  it('keeps every bundled song inside the narrow display window (shift +/-2 semitones padding)', () => {
    for (const { song } of songLibrary) {
      const midis = song.notes.map((n) => n.midi)
      const shift = octaveShiftForRange(Math.min(...midis), Math.max(...midis))
      const lo = 60 + shift * 12 - 2
      const hi = 77 + shift * 12 + 2
      expect(Math.min(...midis)).toBeGreaterThanOrEqual(lo)
      expect(Math.max(...midis)).toBeLessThanOrEqual(hi)
    }
  })

})

describe('keyboardScaleFor', () => {
  it('is full size on a tall canvas', () => {
    expect(keyboardScaleFor(622)).toBe(1)
    expect(keyboardHeightFor(1)).toBe(KEYBOARD_HEIGHT_PX)
  })

  it('shrinks the keys on a short canvas so the keyboard is at most half its height', () => {
    const scale = keyboardScaleFor(360)
    expect(scale).toBeLessThan(1)
    expect(keyboardHeightFor(scale)).toBeLessThanOrEqual(360 * 0.5 + 0.001)
  })

  it('never goes below the minimum scale', () => {
    expect(keyboardScaleFor(100)).toBe(0.55)
  })

  it('keyAtPoint follows the scaled geometry', () => {
    const scale = 0.55
    const top = H - keyboardHeightFor(scale)
    const k = (x: number, y: number) => keyAtPoint(x, y, W, H, view.left, view.right, scale)
    expect(k(5, top)).toBe(60)
    expect(k(5, top + 190 * scale - 1)).toBe(60)
    expect(k(5, top + 190 * scale)).toBeNull()
    expect(k(20, top + 190 * 0.6 * scale - 1)).toBe(61) // inside the (scaled) black key body
    expect(k(19, top + 190 * 0.6 * scale)).toBe(60) // just below it: the white key
  })
})
