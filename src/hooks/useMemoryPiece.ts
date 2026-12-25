import { useEffect, useState } from 'react'
import { parseSource, type Score } from 'lilyjs'
import type { MemoryPiece } from '../utils/memoryPieces'
import { recallNotes, type RecallNote } from '../utils/recall'

export interface LoadedPiece {
  /** Without its title block: passages are shown under their own name. */
  source: string
  notes: RecallNote[]
}

const loaded = new Map<string, LoadedPiece>()

/** The piece's score and its notes; null while loading. */
export function useMemoryPiece(piece: MemoryPiece): { data: LoadedPiece | null; failed: boolean; retry: () => void } {
  const [data, setData] = useState<LoadedPiece | null>(() => loaded.get(piece.id) ?? null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (loaded.has(piece.id)) return
    let active = true
    setFailed(false)
    fetch(piece.file)
      .then(r => (r.ok ? r.text() : Promise.reject(new Error(`${r.status}`))))
      .then(source => {
        const block = parseSource(source).document?.blocks.find(b => b.type === 'score') as { score: Score } | undefined
        if (!block) throw new Error('no score in the file')
        const result = { source: source.replace(/\\header\s*\{[^{}]*\}/, ''), notes: recallNotes(block.score) }
        loaded.set(piece.id, result)
        if (active) setData(result)
      })
      .catch(err => {
        console.error('memory piece failed to load', err)
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [piece, attempt])

  return { data, failed, retry: () => setAttempt(n => n + 1) }
}
