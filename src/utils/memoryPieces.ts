// Pieces that can be memorized section by section. A piece needs a .ly score
// (exact bars and notes) and a map of its musical sections, which a bar count
// alone cannot give: planSegments' 4-bar phrases would cut the Presto's
// sequences in half.

export interface PieceSection {
  startMeasure: number
  endMeasure: number
  /** What the section is, musically. */
  name: string
  /** How to practise it. */
  tip: string
}

export interface PiecePart {
  startMeasure: number
  endMeasure: number
  name: string
}

export interface MemoryPiece {
  id: string
  title: string
  composer: string
  /** Self-contained LilyPond source, served by this app. */
  file: string
  sections: readonly PieceSection[]
  /** Large divisions, e.g. the halves of a binary form. Sections are not joined across them. */
  parts: readonly PiecePart[]
}

/** Sections and tips are from Marc's bwv1001-presto-practice-sections-v3.ly
 *  (violin-music_private). The overlaps are deliberate: they keep Bach's slurs
 *  and the bars that belong to two gestures whole. */
const BACH_PRESTO: MemoryPiece = {
  id: 'bach-presto',
  title: 'Presto, Violin Sonata No. 1 (BWV 1001)',
  composer: 'J.S. Bach',
  file: '/tunes/Bach-Presto-BWV-1001.ly',
  parts: [
    { startMeasure: 1, endMeasure: 54, name: 'First half' },
    { startMeasure: 55, endMeasure: 136, name: 'Second half' },
  ],
  sections: [
    { startMeasure: 1, endMeasure: 3, name: 'Opening arpeggio in G minor', tip: 'One continuous gesture: hear the harmony and keep the string crossings connected.' },
    { startMeasure: 4, endMeasure: 9, name: 'Three two-bar units, arpeggio then descent', tip: 'Practice 4–5, 6–7 and 8–9 separately, then connect 4–9.' },
    { startMeasure: 9, endMeasure: 11, name: 'Three-bar sequence', tip: 'Practice 9–11 as a new direction, then connect 8–11 so bar 9 works in both contexts.' },
    { startMeasure: 12, endMeasure: 16, name: 'Circle-of-fifths sequence', tip: 'Practice 12–13 and 14–15 as related cells; isolate the end of 16 into 17.' },
    { startMeasure: 17, endMeasure: 24, name: 'Four two-bar sequential units', tip: 'Practice in pairs, then connect the transitions 18→19, 20→21 and 22→23.' },
    { startMeasure: 25, endMeasure: 28, name: 'One-bar motive, the motion accelerates', tip: 'Learn each bar as a cell, then 25–26 and 27–28, then 25–28 without stopping.' },
    { startMeasure: 29, endMeasure: 31, name: 'Syncopated implied bass', tip: 'Reduce the passage to its bass notes before restoring all the sixteenths.' },
    { startMeasure: 32, endMeasure: 35, name: 'Displaced slurs, descending sequence', tip: 'Overlap 32–33, 33–34 and 34–35 so the pattern is not tied to the barline.' },
    { startMeasure: 35, endMeasure: 42, name: 'Four two-bar descending units', tip: 'Practice 35–36, 37–38, 39–40 and 41–42.' },
    { startMeasure: 43, endMeasure: 45, name: 'Compressed one-bar sequence', tip: 'Each bar separately, then connect and aim for the low point at bar 46.' },
    { startMeasure: 46, endMeasure: 54, name: 'Cadential drive to the end of the first half', tip: 'Practice 46–49, 50–52 and 53–54, then play one directed phrase.' },
    { startMeasure: 55, endMeasure: 64, name: 'Second half opens on the dominant', tip: 'Practice 55–59 and 60–64. Keep 63–64 together: the slur crosses the barline.' },
    { startMeasure: 63, endMeasure: 69, name: 'Into the C minor region', tip: 'Begin at 63 to keep the slur, then practice 64–66 and 67–69.' },
    { startMeasure: 70, endMeasure: 75, name: 'Sequence related to bars 12–16', tip: 'Practice in pairs; compare the fingering and voice-leading with bars 12–16.' },
    { startMeasure: 76, endMeasure: 82, name: 'Cadence in C minor', tip: 'Practice 76–78 and 79–82, then isolate 82→83 so the cadence is not a stop.' },
    { startMeasure: 83, endMeasure: 94, name: 'Developing arpeggios, more chromatic', tip: 'Practice 83–86, 87–90 and 91–94, then reconnect them while hearing the harmonies.' },
    { startMeasure: 95, endMeasure: 107, name: 'Harmonic development intensifies', tip: 'Practice 95–98, 99–102 and 103–107 slowly by harmony, not only finger memory.' },
    { startMeasure: 108, endMeasure: 121, name: 'Large descending sequence', tip: 'Practice 108–110, 111–113, 114–116 and 117–121. Keep the slur chain 118–121 intact.' },
    { startMeasure: 118, endMeasure: 128, name: 'Slurred lead-in, faster harmonic rhythm', tip: 'Start at 118, then practice 121–122, 123–124, 125–126 and 127–128.' },
    { startMeasure: 129, endMeasure: 136, name: 'Final cadence back to G minor', tip: 'Practice 129–133 and 134–136, then play one uninterrupted arrival.' },
  ],
}

export const MEMORY_PIECES: readonly MemoryPiece[] = [BACH_PRESTO]
