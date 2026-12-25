import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { getAudioContext, getOutputNode, peekAudioContext, resumeAudioContext } from '../audio/audioContext'
import { claimPlayback, releasePlayback, renewOutput } from '../audio/audibility'
import {
  pitchClassOctaveToFreq,
  startCelloVoice,
  startSawtoothVoices,
  startShrutiVoice,
  startTanpuraVoice,
  stopDroneSources,
  type DroneSource,
  type SawtoothPitch,
} from '../audio/droneVoices'

// Drone note: a pitch class (0=C … 11=B) plus an octave.
// Frequency math lives in audio/droneVoices.ts (pitchClassOctaveToFreq).
//
// Synthesis recipes (sawtooth / shruti / cello / tanpura) are shared with the
// chord-following drone — see src/audio/droneVoices.ts and
// DRONE-AUDIO-RESEARCH.md for the research notes behind each voice.

export type DroneIntervalName = 'fifth' | 'octave'
/** Independent add-on toggles above the root — both can be on at once. */
export interface DroneIntervals { fifth: boolean; octave: boolean }
export type DroneSoundType = 'sawtooth' | 'shruti' | 'cello' | 'tanpura'

export interface DroneState {
  active: boolean
  pitchClass: number      // 0–11, 0=C
  intervals: DroneIntervals // sounded by the synth voice only
  volume: number          // 0–1
  octaveOffset: number    // -2..+2, applied on top of base octave 4
  soundType: DroneSoundType
}

type StartArgs = [
  pitchClass: number,
  intervals: DroneIntervals,
  volume: number,
  concertPitchHz: number,
  octaveOffset: number,
  soundType: DroneSoundType,
]

export { pitchClassOctaveToFreq }

export function useDrone() {
  const [state, setState] = useState<DroneState>({
    active: false,
    pitchClass: 9,         // A (matches default concert pitch reference)
    intervals: { fifth: true, octave: true },
    volume: 0.35,
    octaveOffset: -2,      // octave 2
    soundType: 'sawtooth',
  })

  const activeRef = useRef(false)
  activeRef.current = state.active

  const sourcesRef = useRef<DroneSource[]>([])
  const gainRef    = useRef<GainNode | null>(null)
  // One claim per drone: the Drone and Practice tabs can both sound.
  const claimId = `drone:${useId()}`
  const lastStartRef = useRef<StartArgs | null>(null)
  const fadeOutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // -------------------------------------------------------------------------
  // Stop
  // -------------------------------------------------------------------------
  const stopOscillators = useCallback(() => {
    // A fade-out still pending would otherwise fire later and silence a drone
    // restarted in the meantime.
    clearTimeout(fadeOutRef.current)
    releasePlayback(claimId)
    stopDroneSources(sourcesRef.current)
    sourcesRef.current = []
    gainRef.current?.disconnect()
    gainRef.current = null
    lastStartRef.current = null
  }, [claimId])

  // -------------------------------------------------------------------------
  // Unified start dispatcher
  // -------------------------------------------------------------------------
  const startOscillators = useCallback((...args: StartArgs) => {
    const [pitchClass, intervals, volume, concertPitchHz, octaveOffset, soundType] = args
    lastStartRef.current = args
    renewOutput()
    // Shared app-wide context (drone + metronome + chord drone use one clock).
    const ctx = getAudioContext()
    // Started from a tap, so this lands inside the gesture: a context left
    // suspended by the autoplay policy would otherwise play nothing at all.
    void resumeAudioContext()
    // From here until stopOscillators, silence on the master bus is a fault
    // worth telling the user about (see audio/audibility.ts).
    claimPlayback(claimId)

    const masterGain = ctx.createGain()
    if (soundType === 'shruti') {
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime)
      masterGain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.15)
    } else {
      masterGain.gain.setValueAtTime(0, ctx.currentTime)
      masterGain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.05)
    }
    masterGain.connect(getOutputNode())
    gainRef.current = masterGain

    // Async sample voices may resolve after the user hit stop; only attach
    // when this masterGain is still the live one.
    const isCancelled = () => gainRef.current !== masterGain

    if (soundType === 'cello') {
      void startCelloVoice(ctx, masterGain, pitchClass, octaveOffset, concertPitchHz, isCancelled)
        .then(sources => { sourcesRef.current.push(...sources) })
    } else if (soundType === 'tanpura') {
      void startTanpuraVoice(ctx, masterGain, pitchClass, isCancelled)
        .then(sources => { sourcesRef.current.push(...sources) })
    } else if (soundType === 'shruti') {
      sourcesRef.current.push(...startShrutiVoice(ctx, masterGain, pitchClass, octaveOffset, concertPitchHz))
    } else {
      const rootOctave = 4 + octaveOffset
      const pitches: SawtoothPitch[] = [{ pitchClass, octave: rootOctave, relVol: 1.0 }]
      if (intervals.fifth) {
        const fifthPitchClass = (pitchClass + 7) % 12
        const fifthOctave = pitchClass + 7 >= 12 ? rootOctave + 1 : rootOctave
        pitches.push({ pitchClass: fifthPitchClass, octave: fifthOctave, relVol: 0.7 })
      }
      if (intervals.octave) {
        pitches.push({ pitchClass, octave: rootOctave + 1, relVol: 0.6 })
      }
      sourcesRef.current.push(...startSawtoothVoices(ctx, masterGain, pitches, concertPitchHz))
    }
  }, [claimId])

  // Back from a break with the drone on, Safari may be playing it to nobody.
  // The first tap or key press moves it to a new output; it cannot be done
  // sooner, because a new context only starts inside a gesture.
  useEffect(() => {
    function revive() {
      const args = lastStartRef.current
      const gain = gainRef.current
      // Fading out already: let it stop.
      if (!args || !gain || !activeRef.current) return
      if (!renewOutput() && gain.context === peekAudioContext()) return
      stopOscillators()
      startOscillators(...args)
    }
    // Not touchend: ending a scroll is not a gesture.
    const gestures = ['click', 'keydown'] as const
    for (const g of gestures) window.addEventListener(g, revive, true)
    return () => { for (const g of gestures) window.removeEventListener(g, revive, true) }
  }, [stopOscillators, startOscillators])

  // -------------------------------------------------------------------------
  // Public callbacks
  // -------------------------------------------------------------------------
  const toggle = useCallback((concertPitchHz = 440) => {
    setState(prev => {
      if (prev.active) {
        if (gainRef.current) {
          gainRef.current.gain.linearRampToValueAtTime(0, gainRef.current.context.currentTime + 0.08)
          clearTimeout(fadeOutRef.current)
          fadeOutRef.current = setTimeout(stopOscillators, 100)
        } else {
          stopOscillators()
        }
        return { ...prev, active: false }
      } else {
        stopOscillators()
        startOscillators(prev.pitchClass, prev.intervals, prev.volume, concertPitchHz, prev.octaveOffset, prev.soundType)
        return { ...prev, active: true }
      }
    })
  }, [stopOscillators, startOscillators])

  const setPitchClass = useCallback((pitchClass: number, concertPitchHz = 440) => {
    setState(prev => {
      const next = { ...prev, pitchClass }
      if (prev.active) {
        stopOscillators()
        startOscillators(pitchClass, prev.intervals, prev.volume, concertPitchHz, prev.octaveOffset, prev.soundType)
      }
      return next
    })
  }, [stopOscillators, startOscillators])

  const toggleInterval = useCallback((name: DroneIntervalName, concertPitchHz = 440) => {
    setState(prev => {
      const intervals = { ...prev.intervals, [name]: !prev.intervals[name] }
      if (prev.active) {
        stopOscillators()
        startOscillators(prev.pitchClass, intervals, prev.volume, concertPitchHz, prev.octaveOffset, prev.soundType)
      }
      return { ...prev, intervals }
    })
  }, [stopOscillators, startOscillators])

  const setVolume = useCallback((volume: number) => {
    setState(prev => {
      if (gainRef.current) {
        gainRef.current.gain.linearRampToValueAtTime(volume, gainRef.current.context.currentTime + 0.05)
      }
      if (lastStartRef.current) lastStartRef.current[2] = volume
      return { ...prev, volume }
    })
  }, [])

  const shiftOctave = useCallback((delta: number, concertPitchHz = 440) => {
    setState(prev => {
      const next = { ...prev, octaveOffset: Math.max(-2, Math.min(2, prev.octaveOffset + delta)) }
      if (prev.active) {
        stopOscillators()
        startOscillators(next.pitchClass, next.intervals, next.volume, concertPitchHz, next.octaveOffset, next.soundType)
      }
      return next
    })
  }, [stopOscillators, startOscillators])

  const setSoundType = useCallback((soundType: DroneSoundType, concertPitchHz = 440) => {
    setState(prev => {
      // The chosen octave carries across sound switches — synth and cello both
      // sound at octave 4 + offset, so the pitch stays put. Tanpura is a fixed
      // octave-3 recording and ignores the offset (its octave buttons are
      // disabled in the UI).
      const next = { ...prev, soundType }
      if (prev.active) {
        stopOscillators()
        startOscillators(next.pitchClass, next.intervals, next.volume, concertPitchHz, next.octaveOffset, soundType)
      }
      return next
    })
  }, [stopOscillators, startOscillators])

  const stop = useCallback(() => {
    stopOscillators()
    setState(prev => ({ ...prev, active: false }))
  }, [stopOscillators])

  return { droneState: state, toggle, setPitchClass, toggleInterval, setVolume, shiftOctave, setSoundType, stop }
}
