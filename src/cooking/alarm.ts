/**
 * Timer alarm with the Web Audio API (no audio files needed).
 * iOS only plays sound after the AudioContext was resumed inside a user gesture,
 * so `unlockAudio` is called when a timer is started or adjusted.
 * Note: on iPhone the ring/silent switch mutes Web Audio.
 */

type AudioContextConstructor = typeof AudioContext

let context: AudioContext | null = null
let loop: number | null = null

function getContext(): AudioContext | null {
  if (context) return context
  const Ctor: AudioContextConstructor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext
  if (!Ctor) return null
  try {
    context = new Ctor()
  } catch {
    return null
  }
  return context
}

/** Call inside a user gesture so the alarm can play later. */
export function unlockAudio(): void {
  const ctx = getContext()
  if (ctx?.state === 'suspended') void ctx.resume().catch(() => undefined)
}

function beep(ctx: AudioContext, start: number, frequency: number): void {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.5, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + 0.3)
}

function playPattern(): void {
  const ctx = getContext()
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    const t = ctx.currentTime + 0.01
    beep(ctx, t, 880)
    beep(ctx, t + 0.35, 880)
    beep(ctx, t + 0.7, 1175)
  }
  // Not available on iPhone, works on Android.
  if (typeof navigator.vibrate === 'function') navigator.vibrate([200, 100, 200])
}

/** Starts a repeating alarm until stopAlarm is called. */
export function startAlarm(): void {
  if (loop !== null) return
  playPattern()
  loop = window.setInterval(playPattern, 2000)
}

export function stopAlarm(): void {
  if (loop === null) return
  window.clearInterval(loop)
  loop = null
}
