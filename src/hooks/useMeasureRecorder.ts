import { useCallback, useEffect, useRef, useState } from 'react'
import { acquireMicSession, releaseMicSession } from '../audio/audioSession'
import type { DetectedNote } from '../utils/audioAnalysis'
import { afterCountIn, countInNumber, shouldStop } from '../utils/takeControl'
import type { FromDetector, ToDetector } from '../workers/takeMessages'

export type MeasureRecorderState = 'idle' | 'starting' | 'counting' | 'recording' | 'analyzing' | 'done' | 'error'

export interface MeasureRecorderOptions {
  concertPitchHz?: number
  /** Recording runs from the tap; notes that end before this are dropped. */
  countInMs?: number
  /** Stop after a silence, once something was played. */
  autoStop?: boolean
}

export interface MeasureRecorderResult {
  recorderState: MeasureRecorderState
  /** Seconds left before playing starts, while 'counting'. */
  countIn: number
  /** Notes heard so far, while 'recording'. */
  notesHeard: number
  startRecording: () => Promise<void>
  stopRecording: () => void
  detectedNotes: DetectedNote[]
  errorMessage: string | null
  /** Back to idle. During a take this throws it away: no result follows. */
  reset: () => void
}

// Built next to the app by scripts/buildApp.ts.
const DETECTOR_URL = '/workers/noteDetector.worker.js'
const CAPTURE_URL = '/workers/capture.worklet.js'

interface Take {
  worker: Worker
  stream: MediaStream | null
  ctx: AudioContext | null
}

/**
 * Records a take and names its notes. The microphone streams to a worker that
 * detects notes as they are played, so nothing is left to compute at the end
 * and the page never blocks.
 */
export function useMeasureRecorder({
  concertPitchHz = 440, countInMs = 0, autoStop = false,
}: MeasureRecorderOptions = {}): MeasureRecorderResult {
  const [recorderState, setRecorderState] = useState<MeasureRecorderState>('idle')
  const [countIn, setCountIn] = useState(0)
  const [notesHeard, setNotesHeard] = useState(0)
  const [detectedNotes, setDetectedNotes] = useState<DetectedNote[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // The take in progress. Anything that arrives for another one is ignored.
  const takeRef = useRef<Take | null>(null)

  const closeMic = useCallback((take: Take) => {
    if (!take.stream && !take.ctx) return
    take.stream?.getTracks().forEach(t => t.stop())
    take.ctx?.close().catch(() => {})
    take.stream = null
    take.ctx = null
  }, [])

  const endTake = useCallback(() => {
    const take = takeRef.current
    if (!take) return
    takeRef.current = null
    closeMic(take)
    take.worker.terminate()
    releaseMicSession()
  }, [closeMic])

  const stopRecording = useCallback(() => {
    const take = takeRef.current
    if (!take?.ctx) return
    closeMic(take)
    take.worker.postMessage({ type: 'finish' } satisfies ToDetector)
    setRecorderState('analyzing')
  }, [closeMic])

  const startRecording = useCallback(async () => {
    endTake()
    setErrorMessage(null)
    setDetectedNotes([])
    setNotesHeard(0)
    setCountIn(countInNumber(0, countInMs))
    setRecorderState('starting')

    const fail = (message: string) => {
      endTake()
      setErrorMessage(message)
      setRecorderState('error')
    }

    let take: Take
    try {
      take = { worker: new Worker(DETECTOR_URL), stream: null, ctx: null }
    } catch {
      setErrorMessage('This browser cannot analyze a recording.')
      setRecorderState('error')
      return
    }
    takeRef.current = take
    acquireMicSession()
    const current = () => takeRef.current === take

    take.worker.onerror = () => { if (current()) fail('Could not analyze the recording. Reload the page and try again.') }
    take.worker.onmessage = ({ data }: MessageEvent<FromDetector>) => {
      if (!current()) return
      if (data.type === 'notes') {
        endTake()
        setDetectedNotes(afterCountIn(data.notes, countInMs))
        setRecorderState('done')
        return
      }
      // Progress still in flight when the take was stopped.
      if (!take.ctx) return
      const left = countInNumber(data.elapsedMs, countInMs)
      setCountIn(left)
      setNotesHeard(data.noteCount)
      setRecorderState(left > 0 ? 'counting' : 'recording')
      if (autoStop && shouldStop(data, countInMs)) stopRecording()
    }

    try {
      // Created before the first await, while the tap still counts as a gesture.
      const ctx = new AudioContext()
      take.ctx = ctx
      const resumed = ctx.resume()
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      if (!current()) { stream.getTracks().forEach(t => t.stop()); return }
      take.stream = stream
      await Promise.all([resumed, ctx.audioWorklet.addModule(CAPTURE_URL)])
      if (!current()) return

      const capture = new AudioWorkletNode(ctx, 'capture')
      const { port1, port2 } = new MessageChannel()
      take.worker.postMessage(
        { type: 'start', sampleRate: ctx.sampleRate, concertPitchHz, port: port1 } satisfies ToDetector, [port1])
      capture.port.postMessage(port2, [port2])
      ctx.createMediaStreamSource(stream).connect(capture)
      // Safari only runs nodes that lead to the output. This one outputs silence.
      capture.connect(ctx.destination)
      setRecorderState(countInMs > 0 ? 'counting' : 'recording')
    } catch (err) {
      if (!current()) return
      fail(err instanceof DOMException && err.name === 'NotAllowedError'
        ? 'Microphone access denied. Please allow access and try again.'
        : 'Could not access microphone. Check your device settings.')
    }
  }, [autoStop, concertPitchHz, countInMs, endTake, stopRecording])

  const reset = useCallback(() => {
    endTake()
    setRecorderState('idle')
    setDetectedNotes([])
    setErrorMessage(null)
  }, [endTake])

  useEffect(() => endTake, [endTake])

  return { recorderState, countIn, notesHeard, startRecording, stopRecording, detectedNotes, errorMessage, reset }
}
