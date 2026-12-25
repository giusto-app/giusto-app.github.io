# Giusto — TODO

Goal: Help violinists and bowed string players improve their intonation.

---

## ✅ Light mode follows the theme everywhere (done 2026-10-30)

In light mode the score, the Key menu, the Tempo Trainer and Backing panels and the
backing pills keep their dark colours. Plan: `PLAN_LIGHT_MODE.md`.

- [x] **LM1 · Surfaces**: light overrides for the dark gray background / border / hover utilities.
- [x] **LM2 · The score** renders in lilyjs's light theme when the app is light.
- [x] **LM3 · Highlights** (chord symbol, loop range, handles, timeline) checked on light paper.
- [x] **LM4 · Evidence**: Play-Along, Pitch Practice and Tuner in both themes.

---

## 🟡 Drone silent after a break in Safari (fixed 2026-12-24, to confirm by ear)

Safari can stop playing a page for good while it reports that all is well; even a reload stayed
silent. Cause and workaround: `src/audio/outputChannel.ts`.

- [ ] **Test by ear, on the live site**: leave the drone on in the regular Safari window for a
      long break, come back, click once: it should sound. If it is silent, reload and press
      play: that should sound too. Note which of the two failed, and the time.
- [ ] The same test on an iPhone, locking the screen for the break.

---

## 🔴 Next Up — Memorize the Bach Presto by section (started 2026-12-24)

Learn BWV 1001's Presto from memory, one musical section at a time: the title and bars are
shown, a countdown, the player plays, and the app marks which bars did not come back. The
20 sections are from Marc's `bwv1001-presto-practice-sections-v3.ly`.

- [x] **MEM1 · Score**: `public/tunes/Bach-Presto-BWV-1001.ly`, self-contained; all 136 bars
      match the practice edition's notes.
- [x] **MEM2 · Sections and schedule**: `memoryPieces.ts`, `memoryPlan.ts` (+ tests). Three
      new cards a day; two neighbouring sections graded Good open the join between them, then
      each half, then the whole piece.
- [x] **MEM3 · Recall check**: `recall.ts` (+ tests). Aligns the take with the score, so a
      wrong note is wrong and a skipped bar does not spoil the bars after it. Each bar is
      known, shaky or lost.
- [x] **MEM4 · Fast notes** (2026-12-24): `audioAnalysis.ts` splits half steps and uses a 1024-sample
      window. A level gate keeps mains hum from counting as notes or as playing.
- [x] **MEM5 · Render a bar range** (2026-12-24): `LilyScore` passes `[first, last]`; lilyJS 0.87.1
      corrected its published type to match.
- [x] **MEM6 · Recorder** (2026-12-24): 3-second count-in, stops after 2.5 s of silence, uses the
      app's concert pitch; Cancel or leaving the tab gives no result. `useMeasureRecorder.ts`,
      `takeControl.ts` (+ tests).
- [x] **MEM7 · Screens** (2026-12-24): `MemoryPieceView.tsx`, `MemorySession.tsx`, `memorySession.ts`
      (+ tests); deep link `#learn/bach-presto`. A review date moves only when a card is due or
      forgotten. Days now follow the player's own clock (they were UTC).
- [x] **MEM8 · Browser check** (2026-12-24): a four-take session with synthesized sound, light and
      dark, phone and desktop width, in Chrome; one take in Safari's engine.
- [ ] **MEM9 · Real violin**: needs a recording of Marc playing bars 1–11, slowly and near tempo:
      `bun run scripts/checkTake.ts <recording> 1-11` shows what the app heard, note by note. Every accuracy figure so far is from synthesized sound.
- [ ] **MEM10 · Real practice session**: on the live site, open `#learn/bach-presto` and play a
      few sections from memory on the violin. Does it stop when the playing stops, not before?
      Are the bars it marks the ones that went wrong? Is the suggested grade fair?

## 🔴 Next Up — Recording analysis off the main thread (planned 2026-12-24)

Analyzing a take costs about 170 ms per 10 s recorded on an Intel i5 desktop, so about 1.4 s
for a fast run of the whole Presto, and an estimated 6 s on a phone. The page freezes meanwhile.

- [x] **RA1 · Background worker** (2026-12-24), in TypeScript: `src/workers/noteDetector.worker.ts`.
- [x] **RA2 · Analyze while the player is playing** (2026-12-24): the microphone streams to the worker
      (`capture.worklet.ts`), so there is no decoding or analysis left at the end.
- [ ] **RA3 · Rust, only if phones are still too slow** after RA1 and RA2. Measure on a real
      phone first. The hoped-for 2–4x is a guess, not yet tested. See `docs/WASM-FEASIBILITY.md`.

## 🔵 Later — Could Giusto use Nota to read and draw scores? (added 2026-12-24)

Marc doubts the current architecture suits memorizing other tunes, and wants Nota
(`../nota`, his Rust engraver) investigated first. The section cards for catalog tunes
(Phase 3 below) wait for NOTA4.

From a first look at Nota's code (nothing run): its web package takes a font and a
score's text (LilyPond, ABC or MusicXML) and returns one SVG per page. It marks each
bar's `measure-area` and each system, as lilyJS does. Transposing works through a last line
in the text (`% nota-view-transpose <steps> <semitones>`), and it draws in `currentColor`,
so light and dark should mostly be CSS. Missing on the web: a bar range, a width, a time map,
event ids on the notes, and the notes themselves. The engine can already give the notes
(`music_service::model_json`), and Nota's apps turn that into lilyJS's `Score`
(`src/apps/shared-ui/notaModel.ts`); the web package just does not expose it.
The copy in `../nota/pkg` dates from 2026-12-04, so build a fresh one.

- [ ] **NOTA1 · What memorizing any tune needs**: list it before choosing an engine: exact
      bars (pickups, repeats), expected notes for `recall.ts`, drawing a bar range, sections,
      where each tune's `.ly` comes from. Say what in today's design blocks it: catalog
      tunes use notes.json, which has no bar lines, while the Presto reads a `.ly`.
- [ ] **NOTA2 · Gap list**: every lilyJS function Giusto uses (`grep "from 'lilyjs'" src`)
      against Nota: there, missing, or stays in lilyJS. Check whether Nota's `model_json`
      can feed Giusto's lilyJS `Score` code.
- [ ] **NOTA3 · Trial page**, outside the production path: Nota in the browser drawing the
      Presto, bars 1–11 and a few catalog tunes. Compare with lilyJS: correctness, look,
      light and dark, download size, time to draw on this Mac and on a phone, Safari included.
- [ ] **NOTA4 · Decide with Marc**: replace lilyJS, use Nota only for drawing or only for
      Learn, or stay. Then rewrite Phase 3 of `PLAN_PRACTICE_FEATURES.md` to match, and
      write what Nota has to add as a prompt for the Nota project.

## 🔴 Next Up — Loop range on the score (planned 2026-10-30)

Drag a loop range over the score and scrub a timeline, after Sightread's player.
Plan: `PLAN_LOOP_RANGE.md` (decided: remember the range per exercise, handle drags
apply on the next pass, fuchsia).

- [x] **LR1 · Measure map** (2026-10-30): per-bar screen boxes from lilyJS's
      `measure-area` rects, united over staves and grouped by system; range bands per
      system; bar under a point. `src/pages/practice/measureBoxes.ts` (+ tests).
- [x] **LR2 · Range overlay, display only** (2026-10-30): fuchsia wash bands + handles
      over the score, one band per system; the per-measure SVG tint is retired.
      `rangeOverlayGeometry.ts` (+ tests), `RangeOverlay.tsx`.
- [x] **LR3 · Drag handles** (2026-10-30): pointer capture, snap to the nearest bar
      line, write `Section`; one-bar sections; keyboard Left/Right; live while playing,
      applied on the next pass (`TakeTimeline`). `rangeDrag.ts` (+ tests).
- [x] **LR4 · Drag to create** a range in one gesture (2026-10-30; click-click stays;
      mouse and pen, while touch keeps scrolling the score).
- [x] **LR5 · Timeline strip** (2026-10-30) under the score: bar ticks, elapsed fill,
      range box with its own handles, playhead; click/drag to seek.
- [x] **LR6 · Time readout** (2026-10-30): elapsed / total at the transport tempo, plus the bar.
- [x] **LR7 · Remember the range per exercise** (2026-10-30; `localStorage`, keyed by `exercise.id`, in bars).
- [x] **LR12 · Click selects one bar** (2026-10-30): the handles stretch it; a bar next
      to the selection extends it, any other bar starts over there.
- [x] **LR8 · Playback speed** (2026-10-30): 50-120 % over the transport tempo (slider or trainer step).
- [x] **LR9 · Part focus** (2026-10-30): hear the backing, the violin line with it, or the violin line alone.
- [x] **LR10 · Wait mode** (2026-10-30): the cursor holds on each note until the mic hears it in tune.
- [x] **LR11 · Long scores** (2026-10-30, lilyJS 0.62): past 32 bars, one SVG per system with `content-visibility: auto`
      (needs a lilyJS output option first).

## 🔴 Next Up — Intonation practice (planned 2026-10-16)

Tuner: instrument picker + open-strings mode is DONE (see below). The rest of the plan, in
order of value:

- [x] **Tuner: instrument picker + open strings** (2026-10-16). Violin / viola / cello /
      double bass / guitar chips. Open strings are tuned in pure fifths from A (pure fourths
      on bass, equal temperament on guitar or with the "Playing with piano" toggle). The
      next string to tune pulses (A first, then outward), and a string is marked tuned
      after holding ±3 ¢ for 1 s. Then "Strings tuned ✓ — start playing →" switches to
      Play. Choosing an instrument applies its recommended playing temperament
      (Pythagorean for bowed strings, equal for guitar). Code: `src/utils/instruments.ts`
      (+ tests), `src/pages/tuner/OpenStringsPanel.tsx`, `TunerTab.tsx`.
- [ ] **QA by ear** — bow each open string on a real instrument: is the detected string
      right, does the needle settle enough for the ±3 ¢ / 1 s hold, does the guidance read
      well (raise / lower / hold)?
- [x] **Key-relative temperaments** (2026-12-24). `temperamentOffsets(key, tonic)` rotates
      the table so its tonic sits at 0 ¢: the drone's pitch class when a drone plays, else
      the scale's root in Practice, else A. The label names the anchor ("Just on D"). Also
      fixed the Just minor third (6:5), which had its sign flipped (−15.6 for +15.6 ¢).
- [ ] **Grade notes against the scale's expected notes** (Practice → Pitch Practice).
      `NoteEvent` has no scale degree or target. Match each played note to the expected
      scale degree, so a wrong note is reported as wrong rather than graded against the
      nearest chromatic pitch.
- [ ] **Attack vs settled pitch** per note: where the finger landed against where the
      note settled. Separates "finger lands wrong" from "ear is off".
- [ ] **Per-degree summary** in Session Results: average cents per scale degree, split
      ascending / descending ("your 3rd is 12 ¢ flat, your 7th 9 ¢ flat — should be
      high"), plus by string or position.
- [ ] **Scrolling pitch trace over target lanes** while recording, instead of only the
      needle (a glanceable line, like karaoke).
- [ ] **Focus drills** — one tap from a weak degree to a short loop of patterns that
      contain it (3-4-3, 6-7-8) against the drone; slow mode that waits for each note to
      settle.
- [ ] **Per-degree trends** in the Progress tab: average |cents| per degree across
      sessions, as a sparkline.
- [ ] **Fifth-beat check** in Open strings: bow two adjacent strings and show a beat-free
      meter (needs two-pitch detection).

---

## 🔴 Next Up — Play-Along section looping (specced 2026-08-09)

Select bars 5–12 on the score and drill them: takes begin at the section, Loop repeats it,
the Tempo Trainer ramps per section pass. Grew out of "should a clicked bar be sticky?" while
fixing the stale resume point on tune change (`93b53d2`). Decisions made, 18 user stories,
state machine, and test plan: `PLAN_PLAYBACK_START_POINT.md`.

- [x] `src/audio/section.ts` + test — `nextSection` · `resolveStartBeat` · `takeWindow` ·
      `beatInTake`, all pure, 20 tests (2026-08-09)
- [x] Split `resumeBeatRef` into `sectionRef` + `pauseBeatRef`, starts resolved through
      `resolveStartBeat` (2026-08-09 — no behaviour change: nothing sets a section yet)
- [x] Bar-range selection on score click (`nextSection`) + the take window driving the clock
      bounds and all four `% total` sites; marker re-parked when a take ends so a sticky
      section stays visible (2026-08-09 — **the feature is on; needs a human ear**)
- [x] Trainer per-loop stepping counts passes with `passIndex` (floor division). The old
      `beat % total === 0` never fired in compound meters, where a bar is a fractional
      number of quarter notes — a 9/8 per-loop ramp stepped exactly never (2026-08-09)
- [x] Trainer takes always begin at the section so the ramp lines up with the music;
      transpose pauses instead of stopping (it saved nothing, so transposing mid-take
      dropped you at the top while transposing while paused kept your place); parked marker
      re-stamped after a score re-render (2026-08-09 — all three spec bugs closed)
- [ ] **QA by ear** — the only way to confirm any of this: section + Loop wraps cleanly
      (chords and note cursor across the seam, no click), section + Loop off stops after the
      last bar, per-loop trainer steps once per pass including on a 6/8 or 9/8 tune
- [x] Section UI — tint the whole span (2026-08-09). lilyjs already draws a `measure-area`
      rect behind each bar and tints THAT for its own parked marker, so the wash stamps
      `data-giusto-section` on the same rects and CSS does the rest. The selector excludes
      `[data-lily-measure-active]`, so the paused bar keeps lilyjs's blue whatever order the
      two stylesheets load in. Re-applies on the score-render nonce; an armed selection tints
      just its start bar; readout reads `bars 5–12 · ♩ = 120`, or `· at 7` when paused
      somewhere other than the section's own first bar.

---

## ✅ Recently shipped

### Play-Along: score + metronome + chord-change drones (2026-07-15)
LilyPond exercise rendered live with the modern `lilyjs` bundle; woodblock metronome +
gapless chord-following drone on one sample-accurate Web Audio clock. Plan and milestone
log: `../lilyJS/PLAN_GIUSTO_PRACTICE_PLAYBACK.md`. Remaining QA (needs a human ear /
devices):
- [ ] Listen: chord changes land on measures 1/3/5/7 of Practice Arpeggios, no clicks/gaps
- [ ] Drone tab manual regression: 3 sounds (Cello · Synth · Tanpura) × octave shift, and — on
      Synth — the now-INDEPENDENT 5th/8ve toggles (both on, either alone, both off = unison).
      The old "4 sounds × interval × octave" matrix is gone: Synth Wavy is no longer offered,
      the intervals stopped being mutually exclusive, and the default is Synth at octave 2 with
      5th + 8ve both on. Also check the space bar stops/restarts the drone on the Drone tab only.
- [ ] iOS Safari / Android Chrome (gesture-gated audio, wake lock, backgrounding)
- [ ] Follow-up: beat cursor on the score (expose `onSystemBeatX` via the vendored `lilyjs` surface)

---

## 🔴 Next Up

### Tempo Trainer · Exercise Library · Tune Memorization (planned 2026-07-15)
Full decisions + phases: `PLAN_PRACTICE_FEATURES.md`.
- [x] Phase 1: exercises-catalog.json pipeline (violin-music_private → violin-music.github.io) + Play-Along exercise picker (2026-07-15 — public-site push pending Marc's review)
- [x] Phase 1b: curated existing Practice/*.ly + authored 6 new standards — Major/Minor Arpeggios & Major Scales (circle of fifths), Dominant 7ths (circle of fourths), Minuet in G (Petzold), Ode to Joy; catalog now 33 entries (2026-07-15 — public-site push pending Marc's review)
- [x] Phase 2: Tempo Trainer — step-per-loop AND timed ramp, stepped-bars progress viz (2026-07-15)
- [ ] Phase 3 (**on hold until NOTA4**): Anki-style tune memorization in Learn tab — segment cards (4-bar + chained),
      self-graded, publish tune .ly in catalog. **Audited 2026-08-09: genuinely open.** The
      Learn tab's sectioned practice run is a within-session walkthrough, not segment cards —
      `addTune` is called with no label so every queued card is "Full tune", `LearnCard` has
      no measure range, and `PracticeView`'s sections are chunks of 12 NOTES rather than bars.
      Remaining sub-items and their status: `PLAN_PRACTICE_FEATURES.md`.
  - [x] Segment planning: `src/utils/tuneSegments.ts` — `planSegments(measures)` produces the
        confirmed phrases + seams + whole-tune ranges (1–4, 5–8, 9–12, 1–8, 5–12, 1–12),
        13 tests. Pure and unwired (2026-08-09)
  - [x] Measure derivation: `src/utils/tuneMeasures.ts` — bars out of notes.json by
        accumulating each note's `d` against the meter from `time_sig`, 16 tests. Means
        segmentation does NOT need the `.ly` pipeline first. Pure and unwired (2026-08-09)
  - [ ] Pickup bars — **decided 2026-08-09: publish each tune's `.ly`** (Phase 3 item 1, as
        originally planned). The `.ly` states barlines outright, so pickups, repeats and
        irregular bars are exact rather than inferred. Work lands in violin-music_private +
        the catalog pipeline. Until it ships, `tuneMeasures` stays a stopgap with
        `pickupBeats` explicit — and once the `.ly` is available it can be deleted rather
        than kept as a second source of truth for barlines.
  - [ ] Wire it: `LearnCard.segment`, card generation on add-to-queue, bar-based sections in
        `PracticeView` (replacing the 12-note chunks), intra-session re-queue for "Again"
  - [ ] Synergy — now unblocked by Play-Along section looping: a "practice this segment" link
        from the reveal into Play-Along with the bar range preset
- [x] Follow-up: mic-assisted review grading — record the attempt, score vs notes.json with
      pitch detection + DTW, pre-select the suggested grade (DONE — verified 2026-08-09:
      `PracticeView` runs `dtw`, calls `onGrade(suggested, avg)`, and lets the player
      override. The box was never ticked)
- [ ] Follow-up: Tempo Trainer saved sessions (named presets with last-practiced dates, like the reference metronome app)
- [x] Push violin-music.github.io exercise assets (or just push violin-music_private and let CI regenerate) so the catalog goes live (2026-07-15)
- [x] ExercisePicker: search box across titles/keys/categories + subtitle, key, meter, bars and chord-drone badges (verified 2026-08-09)
- [ ] Exercise curation leftovers: Violin-Harmonics.ly (nine 1-bar score blocks — needs per-entry titles), Gypsy-scales.ly (WIP placeholders), Practice_All.ly (include-based aggregator); give Jig-Pulse/Practice_Shifts explicit per-score titles instead of auto "Part N"
- [x] Compound meter: metronome now clicks the meter's felt pulse via `src/audio/meter.ts` — dotted quarters for 6/8–12/8 (2 per jig bar, count-in included), halves for 2/2; also fixed \tempo unit conversion (\tempo 8 = 120 → ♩ = 60) in chordSchedule AND the catalog generator (2026-07-15)
- [x] lilyJS parser: dotted tempo units lose their dot — FIXED upstream and already vendored
      (verified 2026-08-09 against `packages/lilyjs` v0.14.0: `\tempo 4. = 84` parses as
      `{beatUnit: 'quarter', beatUnitDots: 1}`, `\tempo 1. = 84` as `{whole, dots: 1}`).
      `chordSchedule.tempoMarkToQuarterBpm` reads `beatUnitDots` and applies the
      n-dots → ×(2−2⁻ⁿ) factor, so ♩. = 84 converts to ♩ = 126. No workaround notes remain.
- [ ] Leftover from the above: `\tempo 1. = 84` in Jig-Pulse part 4 now converts to 504
      (84 × 4 × 1.5) instead of the old 336 — both are outside the 40–208 tempo slider, so
      the marking in the source .ly is likely wrong rather than the conversion. Content fix
      in violin-music_private, not here.
- [x] ChordDrone.setVolume during an in-progress crossfade appended a ramp that the timeline
      sorted INTO the fade — re-anchors now (2026-08-09). Each branch tracks the linear
      segment it has scheduled (`from`/`to`), so setVolume can cancel from `now`, re-anchor at
      the level actually reached, and rewrite the rest. Two audible failures are gone: called
      before the window opened the next chord bled in early over the one still playing; called
      during it the gain raced to the new level then drifted back to the volume captured when
      the chord was scheduled. `setChord`'s hand-off and `stop()` now fade from the branch's
      real level too, which matters when a change lands inside the previous fade-in.
      5 tests, 3 of which fail against the old implementation.
- [ ] QA (human ear): new circle-of-fifths exercises in flat keys (Gb/Db/Ab), Minuet 3/4 downbeat accent, Ode to Joy mid-bar A→D drone change lands on beat 3

### Practice Programs
Structured scale/exercise routines the user can run with the drone playing underneath.

**MVP: Scale + Drone mode**
- User picks a scale (e.g. C major) and a drone note (e.g. C) — drone starts automatically
- App displays the scale on screen: note names in order, one highlighted at a time
- As the tuner detects each note, it advances the highlight (or user taps manually)
- At the end: intonation score per note, same color-coded display as existing Practice tab
- Preset programs to ship first:
  - One octave ascending + descending (e.g. C major)
  - Two octaves
  - Slow bow (long tones only, no rhythm)
  - Double stop perfect fifths (open strings: G-D, D-A, A-E)

**Other program ideas (later):**
- Drone on 5th (D drone while playing G scale) — trains hearing against the dominant
- Chromatic scale (all 12 notes, one octave)
- Shifting exercise (same note, different positions)
- Scales in thirds

---

## ⚠️ Important Workflow Notes

### lilyJS comes from GitHub Packages — nothing is vendored (2026-08-22)

`packages/` is gone. lilyJS is a normal dependency,
`"lilyjs": "npm:@marcmouries/lilyjs@^0.17.0"`, published to
`npm.pkg.github.com`. There is no rebuild-and-re-vendor step any more: bump the
caret and `bun install`.

Installing needs a `read:packages` PAT — the project `.npmrc` carries the scope
mapping ONLY, deliberately no `_authToken` line (a project `.npmrc` shadows
`~/.npmrc`, so an unset variable would override a real token with an empty
string and fail 401 with no hint). See `.npmrc` for where the token goes per
environment.

Fonts are the one thing still copied: `bun run sync:fonts` (part of `build`)
copies lilyJS's music fonts into `public/lilyjs/fonts/`, and `src/musicFont.ts`
registers Bravura from there.

---

## 🟡 In Progress / Pending

### Music font (Bravura)
- [x] **StaffView's noteheads depended on a side effect and were probably never arriving**
      (fixed 2026-08-09). Nothing in the app loaded Bravura: it appeared only when lilyjs
      rendered a score, and lilyjs doesn't export its loader. The Learn tab's practice view
      uses `StaffView`, not lilyjs, and Practice defaults to pitch mode — so a player going
      straight to Learn never triggered a lilyjs render, never got the glyphs, and sat on
      fallback ellipses while a 100 ms poll ran forever. `src/musicFont.ts` now registers the
      face explicitly from `/lilyjs/fonts/Bravura.woff2`. The stale comment crediting VexFlow
      is gone with it.
      Note for whoever tries the obvious fix: an `@font-face` in `index.css` FAILS THE BUILD —
      Bun's CSS bundler resolves `url()` at build time and the font is a copied public asset,
      not a module. Registering the face from JS is what works.
- [ ] Eye check: Learn → practice a tune. Noteheads should be proper Bravura glyphs, not
      plain ellipses. This is the one place the bug was visible.

### Staff Rendering Comparison (`/?compare`)
- [x] **Verify Option C — moot, the comparison already resolved (audited 2026-08-09).** The
      production app renders through `lilyjs` everywhere (`LilyScore`, `PracticePlayback`).
      Option C's `StaffViewLilyPond` is the last consumer of the PRE-lilyjs `lily-parser` and
      the frozen `lily-viewer`, and it is reachable only from this dev page. There is no live
      decision left for it to inform.
- [x] **What the audit did turn up: the dev page was 56% of the production bundle.**
      `main.tsx` static-imported `StaffComparison`, so VexFlow + lily-viewer + legacy
      lily-parser shipped to every user for a page behind `?compare`. Measured by building
      with and without it: 3,648,667 → 1,590,831 bytes. Fixed 2026-08-09 with a dynamic
      import plus `splitting: true` in `scripts/buildApp.ts` (Bun inlines dynamic imports
      without it — the import alone changed nothing, measured). Initial JS is now
      1,585,108 bytes in two chunks and the 2,054,305-byte compare chunk loads only on
      `?compare`. Verified: the compare code is absent from the entry chunk, the dev build
      splits too, and `sw.js` caches scripts on fetch with no precache manifest to update.
- [x] **lilyJS published declarations — UNBLOCKED and already true (2026-08-22).**
      lilyJS v0.17.0 publishes `dist/index.d.ts` and points `types` /
      `exports["."].types` at it, so the declarations arrive with the package.
      The sub-tasks below are obsolete rather than done: `packages/lilyjs` no
      longer exists, so there is no hand-written 411-line `index.d.ts` to
      delete, and `ScoreLike` / `MeasureLike` / `MusicalEventLike` /
      `TempoMarkLike` appear nowhere in `src/` — the code already uses the real
      names the package exports (`Score`, `Measure`, …).
- [ ] Consider keeping a light drift test anyway. lilyJS's guards catch a renamed or
        removed export but **not a changed shape** — they showed that asserting shapes needs
        the 418-file tree the design avoids, and that it already fails on `Score`, which
        really carries `annotations` / `info` / `directives` / `lyrics` beyond the published
        subset. So the upstream guarantee is real but partial.
- [x] **Vendored `lily-parser` / `lily-viewer` deleted** (2026-08-10). lilyJS retired the
      legacy surface in `a473c5a3`, so neither can be rebuilt or return on a sync. Removed
      here: both packages, their `workspace:*` deps, `StaffViewLilyPond.tsx`, the legacy
      block in `vendoredPackages.test.ts`, and the comparison page's third panel.
      `lily-viewer` turned out to be a pre-rename build of lilyJS itself — the panel was
      comparing the current renderer against its own ancestor.
      Measured, and it is NOT a main-bundle win: initial JS 1,585,108 → 1,592,350 bytes
      (+0.5%, chunking rearranged), while the lazy `?compare` chunk fell 2,054,305 →
      1,134,887 (−919 KB). The saving is in the lazy chunk and the repo.
- [ ] **Needs Marc — what is the comparison page for now?** It currently compares Custom SVG
      vs VexFlow 4. Either repoint the third panel at `LilyScore` so it compares against the
      CURRENT renderer (more useful; `LilyScore` takes no `noteEvents`, so the per-note
      intonation labels would need porting), or delete the page — which is the only way to
      drop VexFlow, the last 1.13 MB in that chunk.

---



### Drone Audio — mynoise Tanpura (local testing)
- [ ] Download mynoise tanpura files for local dev/testing (not for production until permission granted)
      URLs: `https://mynoise.world/Data/TANPURA/{0-9}{a|b}.mp3`
      Note: fixed C# pitch instrument — not chromatic. Use as texture/reference only.

---

## 🟢 Feature Backlog

### Learn Tab — Spaced Repetition Practice Queue
Full research and implementation plan in `LEARN-TAB-RESEARCH.md`.

**Phase 1 — MVP** ✅ shipped (ticked 2026-08-09 — the boxes lagged the code)
- [x] Tune browser: fetch catalog from violin-music.github.io, filter by difficulty/genre
- [x] Tune detail: display SVG score, MIDI reference playback, "add to queue" button
- [x] Practice view: SVG score + live pitch meter + self-grade 1–4
- [x] FSRS-simplified scheduling algorithm (`src/utils/spaceRepetition.ts`)
- [x] localStorage CRUD for learn items (`src/utils/learnStorage.ts`)
- [x] Add Learn tab to TabBar

**Phase 2 — Measure highlighting**
- [ ] Parse MIDI to extract measure timestamps → overlay highlight on SVG

**Phase 3 — Automated grading**
- [ ] Run pitch detection during attempt → suggest grade based on % in tune

---

### Tuner Improvements
- [ ] **Vibrato detection**: detect and display vibrato width in cents and rate in Hz
- [ ] **Interval detection**: when playing double stops, identify the interval (fifth, third, etc.) and show whether it's in tune for the selected temperament
- [ ] **Drone + Tuner together**: show how far the played note is from the drone pitch (not just from equal temperament)

### Drone Improvements
- [ ] **Second tanpura octave**: add pitch-shifted "octave up" version (playbackRate × 2) for female voice / higher register
- [ ] **Ma tuning option for tanpura**: download and add `mc.wav`-style Ma-Sa-Sa-Sa set as alternate tanpura tuning
- [ ] **Indian Drone (mynoise)**: add as 5th sound type once permission granted (spectral bands, not note-specific)

### Practice Tab Improvements
- [ ] **Drone tonic display**: show which note the drone is on alongside the scale name
- [ ] **Long tone exercise**: specialized mode — hold each scale note for N seconds, score only if sustained cleanly

### Progress Tab Improvements
- [ ] **Per-note trend**: track intonation tendency per pitch class over time (e.g. "your F# is consistently 12¢ sharp")
- [x] **Export**: session history as CSV (2026-08-09). `src/utils/sessionsCsv.ts` +
      10 tests; button in the Progress header. One row per session, oldest first so a
      spreadsheet chart reads left to right, RFC 4180 quoting (a comma in a field would
      otherwise shift every column after it, silently), CRLF line endings and a UTF-8 BOM
      for Excel. Per-NOTE export would be a separate, much larger file — not done.

### Guide Tab
- [ ] **Practice program guide**: explain what each practice program trains and why
- [ ] **Drone usage guide**: when to use tanpura vs cello vs synth, what to listen for

---

## ✅ Completed (this session)

- Drone: fixed F note octave drop bug
- Drone: octave shift buttons (▼ oct / ▲ oct)
- Drone: ON/OFF toggle switch
- Drone: note display with octave number (e.g. D#4)
- Drone: meaningful IDs on all elements
- Drone: Sound type selector (Synth Pure · Synth Wavy · Tanpura · Cello)
- Drone: Shruti Box synthesis (reed waveform, chorus, tremolo) — renamed to Synth Wavy
- Drone: Cello sample engine — VSCO2 CE CC0 samples, 13 pitches C2–F5
- Drone: Tanpura sample engine — 12 chromatic WAV files, octave 3
- Drone: auto-set octave 2 when switching to Cello
- Drone: labeled samples with octave notation (01_C3.wav, 01_C2_forte.wav, etc.)
- Drone: permission email drafts for carnaticmusicexams.in and mynoise.net
