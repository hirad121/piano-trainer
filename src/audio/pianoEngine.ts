import * as Tone from 'tone'

// Salamander Grand Piano samples (Alexander Holm, CC BY 3.0), served from this site's own
// `public/audio/salamander/` so playback doesn't depend on a third-party host being reachable.
// Tone.Sampler pitch-shifts nearby semitones from these anchor samples, so a
// modest set here still covers the full keyboard range convincingly.
const SAMPLE_URLS: Record<string, string> = {
  A1: 'A1.mp3', C2: 'C2.mp3', 'D#2': 'Ds2.mp3', 'F#2': 'Fs2.mp3',
  A2: 'A2.mp3', C3: 'C3.mp3', 'D#3': 'Ds3.mp3', 'F#3': 'Fs3.mp3',
  A3: 'A3.mp3', C4: 'C4.mp3', 'D#4': 'Ds4.mp3', 'F#4': 'Fs4.mp3',
  A4: 'A4.mp3', C5: 'C5.mp3', 'D#5': 'Ds5.mp3', 'F#5': 'Fs5.mp3',
  A5: 'A5.mp3', C6: 'C6.mp3', 'D#6': 'Ds6.mp3', 'F#6': 'Fs6.mp3',
  A6: 'A6.mp3', C7: 'C7.mp3',
}
const SAMPLE_BASE_URL = '/audio/salamander/' // the site is served from the domain root (see wrangler.jsonc)

export class PianoEngine {
  private sampler: Tone.Sampler
  private ready = false
  private loadPromise: Promise<void> | null = null

  constructor() {
    this.sampler = new Tone.Sampler({ urls: SAMPLE_URLS, baseUrl: SAMPLE_BASE_URL })
    this.sampler.toDestination()
  }

  /**
   * Resume the AudioContext. Browsers only allow that inside a user-activation event (key press,
   * tap, click), so main.ts calls this on each such event until it's running; repeating it is
   * harmless. The samples themselves start loading when the sampler is constructed.
   */
  unlock(): Promise<void> {
    return Tone.getContext().state === 'running' ? Promise.resolve() : Tone.start()
  }

  /** Resolves once the context is running and every sample is loaded. Retryable after a failure. */
  async init(): Promise<void> {
    if (this.ready) return
    if (!this.loadPromise) {
      this.loadPromise = (async () => {
        await this.unlock()
        await Tone.loaded()
        this.ready = true
      })().catch((err) => {
        this.loadPromise = null // a failed load must not be cached, or Start Audio could never retry
        throw err
      })
    }
    return this.loadPromise
  }

  isReady(): boolean {
    return this.ready
  }

  noteOn(midi: number, velocity = 0.8): void {
    if (!this.ready) return
    this.sampler.triggerAttack(Tone.Frequency(midi, 'midi').toNote(), undefined, velocity)
  }

  noteOff(midi: number): void {
    if (!this.ready) return
    this.sampler.triggerRelease(Tone.Frequency(midi, 'midi').toNote())
  }

  /** Plays a note for a fixed duration - used for auto-playback (listen mode). */
  noteOnFor(midi: number, durationSeconds: number, velocity = 0.8): void {
    if (!this.ready) return
    this.sampler.triggerAttackRelease(
      Tone.Frequency(midi, 'midi').toNote(),
      durationSeconds,
      undefined,
      velocity,
    )
  }

  stopAll(): void {
    this.sampler.releaseAll()
  }
}
