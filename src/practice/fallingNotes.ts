import { midiToKeyLabel, reachableMidiRange } from '../input/keyboardMapping'
import type { Song } from '../midi/types'
import {
  BLACK_KEY_WIDTH_RATIO,
  TOUCH_BLACK_KEY_WIDTH_RATIO,
  isBlackKey,
  keyCenterUnits,
  keyWidthUnits,
  midiAtUnits,
  viewForRange,
} from './keyLayout'
import { barGeometry, gapsToNextSameKey } from './noteBars'
import type { NoteJudgement, ReleaseFeedback } from './practiceEngine'

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** Height of the piano keys themselves (unchanged from before the note-name row was added). */
const KEY_AREA_HEIGHT_PX = 190
/** Black keys are drawn shorter than white keys, same ratio drawKeyboard() uses to paint them. */
const BLACK_KEY_HEIGHT_PX = KEY_AREA_HEIGHT_PX * 0.6
/** Blank breathing room between the bottom of the keys and the note-name row below them. */
const KEY_LABEL_GAP_PX = 10
/** Height of one "C4"-style note-name row; naturals and sharps get a row each so they never crowd each other. */
const NOTE_NAME_ROW_HEIGHT_PX = 20
const NOTE_NAME_ROWS = 2
/** Blank margin below the note-name row, so the whole block doesn't sit flush against the bottom edge. */
const BOTTOM_MARGIN_PX = 10

/**
 * Total height of the keyboard block (keys + gap + note-name row + bottom
 * margin) - exported so index.html/style.css can size the on-screen
 * octave-shift buttons to span the same area.
 */
export const KEYBOARD_HEIGHT_PX = KEY_AREA_HEIGHT_PX + KEY_LABEL_GAP_PX + NOTE_NAME_ROW_HEIGHT_PX * NOTE_NAME_ROWS + BOTTOM_MARGIN_PX
/** The part of that block that never scales (label gap, note-name row, bottom margin) - text needs its real size. */
const KEYBOARD_FIXED_HEIGHT_PX = KEYBOARD_HEIGHT_PX - KEY_AREA_HEIGHT_PX

/** Height of the whole keyboard block when only the keys themselves are scaled by `scale`. */
export function keyboardHeightFor(scale: number): number {
  return KEY_AREA_HEIGHT_PX * scale + KEYBOARD_FIXED_HEIGHT_PX
}

/** "C4", "C#4", etc. - MIDI 60 is C4 by the standard scientific-pitch convention. */
function midiToNoteName(midi: number): string {
  const name = NOTE_NAMES[((midi % 12) + 12) % 12]
  const octave = Math.floor(midi / 12) - 1
  return `${name}${octave}`
}

/** Extra unlabeled keys shown on each side of the currently-reachable window, so the keyboard reads as a real piano rather than a tightly cropped strip. */
const DISPLAY_PADDING_SEMITONES = 12
/** Narrow screens (phones in portrait) show far less padding so keys are big enough to tap. Keep in sync with the `@media (max-width: 599px)` block in style.css. */
export const NARROW_WIDTH_PX = 600
const NARROW_DISPLAY_PADDING_SEMITONES = 2

/**
 * On short screens (phones in landscape) the full-size keyboard block would leave almost no
 * room for the falling notes above it, so the keys (not the text rows under them) shrink,
 * targeting a keyboard block of at most this share of the canvas height.
 */
const MAX_KEYBOARD_SHARE = 0.5
const MIN_KEYBOARD_SCALE = 0.55

/** Scale (MIN_KEYBOARD_SCALE..1) for the key height on a canvas of this height. */
export function keyboardScaleFor(canvasHeight: number): number {
  return Math.max(MIN_KEYBOARD_SCALE, Math.min(1, (canvasHeight * MAX_KEYBOARD_SHARE - KEYBOARD_FIXED_HEIGHT_PX) / KEY_AREA_HEIGHT_PX))
}

/**
 * Which MIDI note is under a point on the canvas, or null if it's not on a key. Pure
 * (takes the displayed view in white-key units - see keyLayout.ts - instead of reading
 * renderer state) so it's unit-testable without a canvas. Black keys are shorter than white
 * ones and win where they overlap; below a black key's body the white key under it is hit.
 */
export function keyAtPoint(
  x: number,
  y: number,
  width: number,
  height: number,
  viewLeft: number,
  viewRight: number,
  scale = 1,
): number | null {
  const keyTop = height - keyboardHeightFor(scale)
  if (y < keyTop || y >= keyTop + KEY_AREA_HEIGHT_PX * scale) return null
  if (x < 0 || x >= width) return null
  const units = viewLeft + (x / width) * (viewRight - viewLeft)
  return midiAtUnits(units, y < keyTop + BLACK_KEY_HEIGHT_PX * scale)
}

/** How long the keyboard/labels take to slide + crossfade to a new octave. */
const OCTAVE_TRANSITION_MS = 250

/** How long a hold-accuracy cue (see ReleaseFeedback) stays visible on a key before fully fading out. */
const RELEASE_FEEDBACK_FADE_MS = 750
/** Initial slice of RELEASE_FEEDBACK_FADE_MS held at full strength before the fade-out begins - makes the flash register as a clear "hit" rather than a corner-of-the-eye smudge. */
const RELEASE_FEEDBACK_HOLD_MS = 150
const RELEASE_FEEDBACK_PEAK_ALPHA = 0.9

/**
 * Fill for a currently-pressed key, white or black. Deliberately NOT the same hex as
 * either hand color (#5b9dff left / #ff8a5b right, see style.css) despite reusing the
 * left-hand blue - every bundled song's black-key notes happen to be right-hand-only,
 * so a black key's own active fill previously matched the right-hand note-bar color
 * exactly, making a pressed black key look like the orange bar was still stuck on top
 * of it instead of properly covered. One shared "pressed" color for every key sidesteps
 * that collision regardless of a song's hand assignment.
 */
const ACTIVE_KEY_COLOR = '#5b9dff'

const HOLD_FEEDBACK_COLORS: Record<NoteJudgement, string> = {
  good: '#3ddc84',
  short: '#f5c542',
  long: '#ff5c5c',
  miss: '#ff5c5c',
  wrong: '#ff5c5c',
}

/** The displayed MIDI range for an octave shift, and the same range as a span in white-key units. */
function displayView(octaveShift: number, padding: number) {
  const { minMidi, maxMidi } = reachableMidiRange(octaveShift)
  const lo = minMidi - padding
  const hi = maxMidi + padding
  return { minMidi: lo, maxMidi: hi, ...viewForRange(lo, hi) }
}

export class FallingNotesRenderer {
  private ctx: CanvasRenderingContext2D
  // The visible span in white-key units (see keyLayout.ts). Interpolated during an
  // octave-shift transition, so keys slide smoothly instead of snapping - see render().
  private viewLeft: number
  private viewRight: number
  // MIDI bounds to draw while a transition may be showing both the old and new window.
  private drawMinMidi: number
  private drawMaxMidi: number
  private scale = 1
  private padding = DISPLAY_PADDING_SEMITONES
  // Per-song gaps between same-key notes (see noteBars.ts), computed once per loaded song.
  private sameKeyGaps = new WeakMap<Song, Float64Array>()
  // Narrow screens and touch-first devices drop the QWERTY letters (no physical keyboard) and
  // the black keys' note names, which collide with their white neighbours on small screens.
  private roomy = true
  // Black keys are drawn wider on touch screens so they're easier to hit - see keyLayout.ts.
  private blackRatio = BLACK_KEY_WIDTH_RATIO

  private currentOctaveShift = 0
  private previousOctaveShift = 0
  // Far enough in the past that the first render() is never "mid-transition".
  private transitionStart = -OCTAVE_TRANSITION_MS

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    const initial = displayView(0, this.padding)
    this.viewLeft = initial.left
    this.viewRight = initial.right
    this.drawMinMidi = initial.minMidi
    this.drawMaxMidi = initial.maxMidi
  }

  /** Current height of the whole keyboard block in CSS px (scaled on short screens) - main.ts sizes the octave buttons to it. */
  keyboardHeight(): number {
    return keyboardHeightFor(this.scale)
  }

  /** The MIDI note under a point in canvas CSS pixels (e.g. a pointer event), or null - see keyAtPoint. */
  midiAtPoint(x: number, y: number): number | null {
    return keyAtPoint(x, y, this.canvas.clientWidth, this.canvas.clientHeight, this.viewLeft, this.viewRight, this.scale)
  }

  resize(width: number, height: number): void {
    const narrow = width < NARROW_WIDTH_PX
    this.padding = narrow ? NARROW_DISPLAY_PADDING_SEMITONES : DISPLAY_PADDING_SEMITONES
    // Touch-first devices (phones, tablets) get no QWERTY letters even when wide, e.g. a phone in landscape.
    const touch = window.matchMedia('(pointer: coarse)').matches
    this.roomy = !narrow && !touch
    this.blackRatio = touch ? TOUCH_BLACK_KEY_WIDTH_RATIO : BLACK_KEY_WIDTH_RATIO
    this.scale = keyboardScaleFor(height)
    const dpr = window.devicePixelRatio || 1
    this.canvas.width = width * dpr
    this.canvas.height = height * dpr
    // No inline CSS size: pinning one made the canvas unable to shrink on resize/rotation.
    // style.css sizes it (absolute, inset 0); this only sets the backing-store resolution.
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  render(
    song: Song | null,
    currentTime: number,
    lookAheadSeconds: number,
    activeMidi: ReadonlySet<number>,
    octaveShift = 0,
    releaseFeedback: ReadonlyMap<number, ReleaseFeedback> = new Map(),
  ): void {
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    const ctx = this.ctx

    if (octaveShift !== this.currentOctaveShift) {
      this.previousOctaveShift = this.currentOctaveShift
      this.currentOctaveShift = octaveShift
      this.transitionStart = performance.now()
    }
    const transitionProgress = Math.min(1, (performance.now() - this.transitionStart) / OCTAVE_TRANSITION_MS)

    const from = displayView(this.previousOctaveShift, this.padding)
    const to = displayView(this.currentOctaveShift, this.padding)
    this.viewLeft = from.left + (to.left - from.left) * transitionProgress
    this.viewRight = from.right + (to.right - from.right) * transitionProgress
    this.drawMinMidi = Math.min(from.minMidi, to.minMidi) - 2
    this.drawMaxMidi = Math.max(from.maxMidi, to.maxMidi) + 2

    ctx.clearRect(0, 0, width, height)

    const hitLineY = height - this.keyboardHeight()
    const pxPerSecond = hitLineY / lookAheadSeconds

    if (song) {
      // A currently-sounding (or just-finished) note's bar legitimately
      // overhangs past the hit line - that's what makes it look like it
      // slides "into" the keys. It must never overhang further than the
      // opaque key rectangle it's sliding into reaches, though: black keys
      // are drawn at BLACK_KEY_HEIGHT_PX, not the full KEY_AREA_HEIGHT_PX
      // white keys get - clamping every note to the white-key height let
      // a black key's bar bleed through the uncovered strip below it.
      let gaps = this.sameKeyGaps.get(song)
      if (!gaps) {
        gaps = gapsToNextSameKey(song.notes)
        this.sameKeyGaps.set(song, gaps)
      }
      for (let i = 0; i < song.notes.length; i++) {
        const note = song.notes[i]
        const noteEnd = note.time + note.duration
        if (noteEnd < currentTime - 0.3) continue
        if (note.time > currentTime + lookAheadSeconds) break // notes are time-sorted

        const rect = this.keyRect(note.midi, width, true)
        const { yTop, height: barHeight } = barGeometry({
          time: note.time,
          duration: note.duration,
          currentTime,
          hitLineY,
          pxPerSecond,
          maxYBottom: hitLineY + (isBlackKey(note.midi) ? BLACK_KEY_HEIGHT_PX : KEY_AREA_HEIGHT_PX) * this.scale,
          gapToNextSameKey: gaps[i],
        })

        ctx.fillStyle = note.hand === 'left' ? '#5b9dff' : '#ff8a5b'
        ctx.globalAlpha = activeMidi.has(note.midi) ? 1 : 0.85
        ctx.fillRect(rect.x + 1, yTop, rect.w - 2, barHeight)
      }
      ctx.globalAlpha = 1
    }

    // hit line
    ctx.strokeStyle = '#e8e8ec'
    ctx.globalAlpha = 0.4
    ctx.beginPath()
    ctx.moveTo(0, hitLineY)
    ctx.lineTo(width, hitLineY)
    ctx.stroke()
    ctx.globalAlpha = 1

    this.drawKeyboard(width, hitLineY, activeMidi, transitionProgress, releaseFeedback)
  }

  private drawKeyboard(
    width: number,
    top: number,
    activeMidi: ReadonlySet<number>,
    transitionProgress: number,
    releaseFeedback: ReadonlyMap<number, ReleaseFeedback>,
  ): void {
    const ctx = this.ctx
    const keyAreaHeight = KEY_AREA_HEIGHT_PX * this.scale
    const blackKeyHeight = BLACK_KEY_HEIGHT_PX * this.scale
    const noteNameBaselineY = top + keyAreaHeight + KEY_LABEL_GAP_PX + NOTE_NAME_ROW_HEIGHT_PX
    const sharpNameBaselineY = noteNameBaselineY + NOTE_NAME_ROW_HEIGHT_PX

    // white keys first (full height), then black keys on top (partial height)
    for (let midi = this.drawMinMidi; midi <= this.drawMaxMidi; midi++) {
      if (isBlackKey(midi)) continue
      const rect = this.keyRect(midi, width)
      if (rect.x + rect.w < 0 || rect.x > width) continue
      const x = rect.x
      const w = rect.w - 1
      const active = activeMidi.has(midi)
      ctx.fillStyle = active ? ACTIVE_KEY_COLOR : '#e8e8ec'
      ctx.fillRect(x, top, w, keyAreaHeight)
      ctx.strokeStyle = '#0d0f13'
      ctx.strokeRect(x, top, w, keyAreaHeight)

      this.drawReleaseFeedback(midi, x, w, top, keyAreaHeight, releaseFeedback)
      if (this.roomy) {
        this.drawKeyLabel(midi, x, w, top + keyAreaHeight - 14, active ? '#e8e8ec' : '#5a5f6b', 25, transitionProgress)
      }
      this.drawNoteNameLabel(midi, x, w, noteNameBaselineY)
    }
    for (let midi = this.drawMinMidi; midi <= this.drawMaxMidi; midi++) {
      if (!isBlackKey(midi)) continue
      const rect = this.keyRect(midi, width)
      if (rect.x + rect.w < 0 || rect.x > width) continue
      const x = rect.x
      const w = rect.w
      const active = activeMidi.has(midi)
      ctx.fillStyle = active ? ACTIVE_KEY_COLOR : '#2a2e36'
      ctx.fillRect(x, top, w, blackKeyHeight)

      this.drawReleaseFeedback(midi, x, w, top, blackKeyHeight, releaseFeedback)
      if (this.roomy) {
        this.drawKeyLabel(midi, x, w, top + blackKeyHeight - 10, '#e8e8ec', 20, transitionProgress)
        this.drawNoteNameLabel(midi, x, w, sharpNameBaselineY)
      }
    }
  }

  /**
   * The actual note name ("C4", "F#3", ...) in the blank strip below each
   * key - unlike the QWERTY letter label, this applies to every key in the
   * displayed range (not just the currently-reachable ones) and needs no
   * octave-shift crossfade: it's keyed to the MIDI number itself, which
   * already slides continuously as the view animates, so the label just
   * moves with its key.
   */
  private drawNoteNameLabel(midi: number, x: number, w: number, baselineY: number): void {
    const ctx = this.ctx
    ctx.fillStyle = '#7a8090'
    ctx.font = `500 ${Math.min(15, w * 0.4)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(midiToNoteName(midi), x + w / 2, baselineY)
  }


  /**
   * Briefly washes a key green/amber/red for whatever PracticeEngine most recently judged
   * it: held close to the note's own length (good), cut short or held too long (short/
   * long), a due note that timed out unplayed (miss, Play mode), or a press that didn't
   * correspond to anything currently due (wrong) - fades out on its own over
   * RELEASE_FEEDBACK_FADE_MS, purely as a function of elapsed time, so no per-frame state
   * is needed here beyond the timestamp PracticeEngine already recorded. Works the same
   * regardless of whether the entry was set at release, at press, or from a tick-driven
   * timeout - this function doesn't need to know which.
   */
  private drawReleaseFeedback(
    midi: number,
    x: number,
    w: number,
    top: number,
    keyHeight: number,
    releaseFeedback: ReadonlyMap<number, ReleaseFeedback>,
  ): void {
    const feedback = releaseFeedback.get(midi)
    if (!feedback) return

    const age = performance.now() - feedback.timestamp
    if (age >= RELEASE_FEEDBACK_FADE_MS) return

    const alpha =
      age < RELEASE_FEEDBACK_HOLD_MS
        ? RELEASE_FEEDBACK_PEAK_ALPHA
        : RELEASE_FEEDBACK_PEAK_ALPHA *
          (1 - (age - RELEASE_FEEDBACK_HOLD_MS) / (RELEASE_FEEDBACK_FADE_MS - RELEASE_FEEDBACK_HOLD_MS))

    const ctx = this.ctx
    ctx.fillStyle = HOLD_FEEDBACK_COLORS[feedback.classification]
    ctx.globalAlpha = alpha
    ctx.fillRect(x, top, w, keyHeight)
    ctx.globalAlpha = 1
  }

  /** Crossfades between the previous and current octave's label for this key, if either has one. */
  private drawKeyLabel(
    midi: number,
    x: number,
    w: number,
    baselineY: number,
    color: string,
    maxFontPx: number,
    transitionProgress: number,
  ): void {
    const ctx = this.ctx
    const oldLabel = transitionProgress < 1 ? midiToKeyLabel(midi, this.previousOctaveShift) : null
    const newLabel = midiToKeyLabel(midi, this.currentOctaveShift)
    if (!oldLabel && !newLabel) return

    ctx.fillStyle = color
    ctx.font = `600 ${Math.min(maxFontPx, w * 0.4)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'

    if (oldLabel) {
      ctx.globalAlpha = 1 - transitionProgress
      ctx.fillText(oldLabel, x + w / 2, baselineY)
    }
    if (newLabel) {
      ctx.globalAlpha = oldLabel ? transitionProgress : 1
      ctx.fillText(newLabel, x + w / 2, baselineY)
    }
    ctx.globalAlpha = 1
  }

  /**
   * Horizontal extent of a key in canvas px. `clampToView` pins a key that's outside the
   * current window to the nearest edge, so a note beyond it still shows up at the side
   * (telling the player which way to shift) instead of vanishing.
   */
  private keyRect(midi: number, width: number, clampToView = false): { x: number; w: number } {
    const pxPerUnit = width / (this.viewRight - this.viewLeft)
    let center = keyCenterUnits(midi)
    if (clampToView) center = Math.min(this.viewRight - 0.5, Math.max(this.viewLeft + 0.5, center))
    const w = keyWidthUnits(midi, this.blackRatio) * pxPerUnit
    return { x: (center - this.viewLeft) * pxPerUnit - w / 2, w }
  }
}
