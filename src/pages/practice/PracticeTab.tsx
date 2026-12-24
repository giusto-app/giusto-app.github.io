import { useEffect, useState } from 'react'
import { useSessionRecorder, type SessionDuration } from '../../hooks/useSessionRecorder'
import { useDrone } from '../../hooks/useDrone'
import TunerMeter from '../../components/TunerMeter'
import NoteDisplay from '../../components/NoteDisplay'
import CentsDisplay from '../../components/CentsDisplay'
import FrequencyDisplay from '../../components/FrequencyDisplay'
import TemperamentSelector from '../../components/TemperamentSelector'
import DroneControl from '../../components/DroneControl'
import ScaleSelector from './ScaleSelector'
import RecordButton from './RecordButton'
import SessionResults from './SessionResults'
import PracticePlayback from './PracticePlayback'
import {
  playAlongExerciseIdFromHash,
  replacePlayAlongUrl,
} from './playAlongLinks'
import {
  readStoredExercise,
  storeExercise,
  type ExerciseCatalogEntry,
} from '../../hooks/useExerciseCatalog'
import { REFERENCE_PITCH_CLASS, temperamentLabel, temperamentOffsets, type TemperamentKey } from '../../utils/temperaments'
import { SCALES, type ScaleKey } from '../../utils/scaleDefinitions'
import { type ConcertPitchHz } from '../../utils/concertPitch'

interface PracticeTabProps {
  temperamentKey: TemperamentKey
  onTemperamentChange: (key: TemperamentKey) => void
  concertPitch: ConcertPitchHz
  onSessionSaved: () => void  // navigate to Progress tab after save
  /** Pitch class of the Drone tab's drone if it is still sounding, or null. */
  otherDroneTonic: number | null
  /** The pitch class this tab's drone is sounding, or null when off. */
  onDroneTonicChange: (tonic: number | null) => void
}

export default function PracticeTab({
  temperamentKey,
  onTemperamentChange,
  concertPitch,
  onSessionSaved,
  otherDroneTonic,
  onDroneTonicChange,
}: PracticeTabProps) {
  const [practiceMode, setPracticeMode] = useState<'pitch' | 'playAlong'>(() =>
    playAlongExerciseIdFromHash(window.location.hash) ? 'playAlong' : 'pitch',
  )
  const [scaleKey, setScaleKey] = useState<ScaleKey>('d-major')
  const [duration, setDuration] = useState<SessionDuration>(30)
  const [temperamentOpen, setTemperamentOpen] = useState(false)
  const [playAlongExercise, setPlayAlongExercise] = useState<ExerciseCatalogEntry>(readStoredExercise)
  const handleSelectExercise = (entry: ExerciseCatalogEntry) => {
    setPlayAlongExercise(entry)
    storeExercise(entry)
    replacePlayAlongUrl(entry.id)
  }
  const { droneState, toggle: droneToggle, setPitchClass: dronePitchClass, toggleInterval: droneToggleInterval, setVolume: droneVolume, shiftOctave: droneShiftOctave, setSoundType: droneSoundType, stop: droneStop } = useDrone()
  const {
    recorderState, preCountdown, countdown, liveNote, session, errorMessage,
    startRecording, stopRecording, reset, cleanup,
  } = useSessionRecorder()

  const ownDroneTonic = droneState.active ? droneState.pitchClass : null
  useEffect(() => { onDroneTonicChange(ownDroneTonic) }, [ownDroneTonic, onDroneTonicChange])

  // The note the temperament's pure intervals are built on: what the player
  // hears (a drone), else the scale's root, else A in free play.
  const scale = SCALES[scaleKey]
  const scaleRoot = scale.midiNotes.length > 0 ? scale.midiNotes[0]! % 12 : null
  const tonic = ownDroneTonic ?? otherDroneTonic ?? scaleRoot ?? REFERENCE_PITCH_CLASS
  const temperamentName = temperamentLabel(
    temperamentKey,
    tonic,
    // Spell it as the scale does: Db major is "on Db", not "on C#".
    tonic === scaleRoot ? scale.label.split(' ')[0] : undefined,
  )

  // Cleanup audio when tab unmounts
  useEffect(() => () => { cleanup(); droneStop() }, [cleanup, droneStop])

  // A shared #practice/<exercise-id> link opens the Play-Along workspace.
  useEffect(() => {
    const syncModeFromHash = () => {
      if (playAlongExerciseIdFromHash(window.location.hash)) setPracticeMode('playAlong')
    }
    window.addEventListener('hashchange', syncModeFromHash)
    return () => window.removeEventListener('hashchange', syncModeFromHash)
  }, [])

  // Auto-set drone tonic to match the selected scale's root
  useEffect(() => {
    const notes = SCALES[scaleKey].midiNotes
    if (notes.length > 0) dronePitchClass(notes[0] % 12, concertPitch)
  }, [scaleKey, concertPitch, dronePitchClass])

  function handleStart() {
    startRecording(scaleKey, temperamentKey, temperamentOffsets(temperamentKey, tonic), duration, concertPitch)
  }

  function handleTemperamentChange(key: TemperamentKey) {
    onTemperamentChange(key)
  }

  function handleSave() {
    reset()
    onSessionSaved()
  }

  function handlePracticeModeChange(mode: 'pitch' | 'playAlong') {
    setPracticeMode(mode)
    if (mode === 'playAlong') {
      replacePlayAlongUrl(playAlongExercise.id)
    } else if (playAlongExerciseIdFromHash(window.location.hash)) {
      const url = new URL(window.location.href)
      url.hash = 'practice'
      window.history.replaceState(null, '', url)
    }
  }

  // ── Results ────────────────────────────────────────────────────────────────
  if (recorderState === 'done' && session) {
    return (
      <div className="min-h-full overflow-y-auto px-4 py-6">
        <div className="max-w-sm md:max-w-none mx-auto">
          <SessionResults
            session={session}
            onSave={handleSave}
            onDiscard={reset}
          />
        </div>
      </div>
    )
  }

  // ── Pre-countdown ──────────────────────────────────────────────────────────
  if (recorderState === 'pre-countdown') {
    return (
      <div className="min-h-full flex flex-col items-center justify-between py-6 px-4 md:px-10">
        <header className="w-full max-w-sm md:max-w-none text-center">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-gray-400">
            {SCALES[scaleKey].label}
          </p>
        </header>

        <main className="w-full max-w-sm md:max-w-none flex flex-col items-center gap-4 flex-1 justify-center">
          <p className="text-sm text-gray-400 tracking-widest uppercase">Get ready…</p>
          <div className="w-28 h-28 flex items-center justify-center rounded-full neu-inset">
            <span className="text-7xl font-bold text-amber-400 tabular-nums">{preCountdown}</span>
          </div>
          <p className="text-xs text-gray-600">Recording starts when the countdown reaches zero</p>
        </main>

        <footer className="pb-2">
          <button
            onClick={reset}
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            Cancel
          </button>
        </footer>
      </div>
    )
  }

  // ── Recording ─────────────────────────────────────────────────────────────
  if (recorderState === 'recording') {
    const note = liveNote
    return (
      <div className="min-h-full flex flex-col items-center justify-between py-6 px-4 md:px-10">
        <header className="w-full max-w-sm md:max-w-none text-center">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-gray-400">
            Recording · {SCALES[scaleKey].label}
          </p>
        </header>

        <main className="w-full max-w-sm md:max-w-none flex flex-col items-center gap-3 flex-1 justify-center">
          <div className="h-28 flex items-center justify-center">
            {note
              ? <NoteDisplay noteName={note.noteName} octave={note.octave} status={note.status} />
              : <span className="text-7xl font-bold text-gray-700">—</span>}
          </div>
          <div className="h-5">
            {note
              ? <FrequencyDisplay frequency={note.frequency} />
              : <span className="text-sm font-mono text-gray-600">— Hz</span>}
          </div>
          <div className="w-full">
            <TunerMeter cents={note?.cents ?? 0} status={note?.status ?? 'out-of-tune'} />
          </div>
          <div className="h-8 flex items-center">
            {note
              ? <CentsDisplay cents={note.cents} status={note.status} />
              : (
                <div className="flex items-center gap-2 text-gray-400 text-sm">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  Listening…
                </div>
              )}
          </div>
        </main>

        <footer className="pb-2 flex flex-col items-center gap-2">
          <RecordButton
            recorderState={recorderState}
            preCountdown={preCountdown}
            countdown={countdown}
            duration={duration}
            onStart={handleStart}
            onReset={reset}
            onStop={stopRecording}
          />
        </footer>
      </div>
    )
  }

  // ── Idle ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-full flex flex-col items-center justify-between py-6 px-4 md:px-10">
      <header className="w-full max-w-sm md:max-w-none text-center">
        <h1 className="text-xs font-semibold tracking-[0.2em] uppercase text-gray-400">
          Practice
        </h1>
      </header>

      <main className={[
        'w-full flex flex-col gap-5 flex-1',
        practiceMode === 'pitch' ? 'max-w-sm md:max-w-none justify-center' : 'max-w-5xl pt-4',
      ].join(' ')}>
        <div className="grid w-full max-w-md self-center grid-cols-2 gap-1 rounded-lg p-1 neu-inset" role="tablist" aria-label="Practice mode">
          {([['pitch', 'Pitch Practice'], ['playAlong', 'Play-Along']] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={practiceMode === mode}
              onClick={() => handlePracticeModeChange(mode)}
              className={[
                'min-h-10 rounded-md px-3 text-sm font-semibold transition-colors',
                practiceMode === mode
                  ? 'bg-gray-700 text-gray-100 shadow-sm'
                  : 'text-[color:var(--neu-fg2)] hover:text-[color:var(--neu-fg)]',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>

        {practiceMode === 'pitch' ? (
          <>
        {/* Scale */}
        <section>
          <p className="text-xs font-semibold tracking-widest uppercase text-gray-500 mb-2">
            Scale
          </p>
          <ScaleSelector value={scaleKey} onChange={setScaleKey} />
        </section>

        {/* Temperament — collapsible */}
        <section>
          <button
            onClick={() => setTemperamentOpen(o => !o)}
            className="w-full flex items-center justify-between text-xs font-semibold tracking-widest uppercase text-gray-500 hover:text-gray-300 transition-colors mb-2"
          >
            <span>Temperament</span>
            <span className="flex items-center gap-1.5 normal-case tracking-normal font-normal text-gray-600">
              {temperamentName}
              <svg width={12} height={12} viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
                className={`transition-transform duration-150 ${temperamentOpen ? 'rotate-180' : ''}`}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </button>
          {temperamentOpen && (
            <TemperamentSelector value={temperamentKey} onChange={handleTemperamentChange} />
          )}
        </section>

        {/* Duration */}
        <section>
          <p className="text-xs font-semibold tracking-widest uppercase text-gray-500 mb-2">
            Duration
          </p>
          <div className="flex gap-2">
            {([10, 30, 60, 0] as SessionDuration[]).map(d => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={[
                  'flex-1 py-2 rounded-xl text-sm font-medium transition-colors',
                  duration === d
                    ? 'neu-pill-active text-[color:var(--neu-fg)]'
                    : 'neu-btn text-[color:var(--neu-fg2)] hover:text-[color:var(--neu-fg)]',
                ].join(' ')}
              >
                {d === 0 ? 'Free' : `${d}s`}
              </button>
            ))}
          </div>
        </section>

        {/* Drone */}
        <section>
          <DroneControl
            droneState={droneState}
            concertPitchHz={concertPitch}
            onToggle={droneToggle}
            onPitchClass={dronePitchClass}
            onToggleInterval={droneToggleInterval}
            onVolume={droneVolume}
            onShiftOctave={droneShiftOctave}
            onSoundType={droneSoundType}
            alwaysExpanded
          />
        </section>

        {/* Error */}
        {errorMessage && (
          <div className="text-center text-red-400 text-sm bg-red-950/40 rounded-xl py-3 px-4">
            {errorMessage}
          </div>
        )}
          </>
        ) : (
          <PracticePlayback
            exercise={playAlongExercise}
            onSelectExercise={handleSelectExercise}
            concertPitch={concertPitch}
          />
        )}
      </main>

      {practiceMode === 'pitch' && <footer className="pb-2">
        <RecordButton
          recorderState={recorderState}
          preCountdown={preCountdown}
          countdown={countdown}
          duration={duration}
          onStart={handleStart}
          onReset={reset}
          onStop={stopRecording}
        />
      </footer>}
    </div>
  )
}
