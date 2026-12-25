// Finds the notes while the player is still playing, off the main thread. One
// worker per take; the samples come straight from the audio thread.
import { NoteDetector } from '../utils/audioAnalysis'
import type { FromDetector, ToDetector } from './takeMessages'

const PROGRESS_MS = 100

let detector: NoteDetector | null = null
let port: MessagePort | null = null
let reportedMs = 0

const post = (message: FromDetector) => self.postMessage(message)

self.onmessage = ({ data }: MessageEvent<ToDetector>) => {
  if (data.type === 'start') {
    const d = new NoteDetector(data.sampleRate, { concertPitchHz: data.concertPitchHz })
    detector = d
    port = data.port
    port.onmessage = ({ data: samples }: MessageEvent<Float32Array>) => {
      d.push(samples)
      if (d.elapsedMs - reportedMs < PROGRESS_MS) return
      reportedMs = d.elapsedMs
      post({ type: 'progress', elapsedMs: d.elapsedMs, noteCount: d.notes.length, lastPlayedMs: d.lastPlayedMs })
    }
    return
  }
  port?.close()
  post({ type: 'notes', notes: detector?.finish() ?? [] })
}
