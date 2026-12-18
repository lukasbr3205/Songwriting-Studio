import type { TheoryChapter } from "../types.ts";

export const chapter02: TheoryChapter = {
  id: "ch02-inversions",
  number: 2,
  title: "Chord Inversions, Slash Chords & Bass-Line Counterpoint",
  subtitle:
    "How bass-note selection turns static chord blocks into singing linear motion, suspended tension, and cinematic outer-voice counterpoint.",
  levelRange: "Hooktheory II → Advanced",
  estimatedMinutes: 45,
  accentColor: "#ea580c",
  hooktheoryScope: "Hooktheory II · Ch. 1–2",
  overview:
    "Root-position chords are the bricks of harmony, but stacking bricks end to end produces blocky, heavy-footed progressions where every bar feels like a full stop. Putting the 3rd, 5th, 7th, or a non-chord pedal tone in the bass changes the acoustic gravity of a chord without changing its underlying harmonic identity. This chapter takes you from Hooktheory II's core first- and second-inversion triads through seventh-chord voice-leading magnets, chromatic line clichés, hybrid pop-soul slash chords, and full outer-voice counterpoint—so you can make a four-chord loop breathe like a string quartet.",
  keyTakeaways: [
    "Root position puts the acoustic fundamental in the bass, creating weight and finality; first inversion (6) puts the 3rd in the bass, softening arrival and turning the bass into a stepwise melody.",
    "Second inversion (6/4) creates an acoustically unstable perfect 4th above the bass, making it a specialist tool for three exact jobs: cadential 6/4 double suspensions, stepwise passing arches, and stationary pedal embellishments.",
    "Third-inversion dominant sevenths (V4/2) place the chordal 7th directly in the bass, forcing a magnetic half-step or whole-step resolution down to I6 (the classic gospel/Beatles I → V4/2 → I6 → IV lift).",
    "Chromatic line clichés and pedal points generate four bars of emotional evolution while holding a single right-hand chord shape or a single bass anchor.",
    "Hybrid slash chords like F/G (IV over scale degree 5) function as lush V9sus4 pop-soul dominants that deliver dominant expectation without a harsh tritone.",
    "Designing your bass line in contrary motion against the vocal melody widens the sonic frame and creates cinematic chorus lift without changing a single chord root.",
  ],
  sections: [
    {
      id: "ch02-sec01-first-inversion",
      title: "First Inversion (I6, V6, IV6, vi6) & Melodic Bass Lines",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 1 — First Inversion Triads",
      summary:
        "Placing the 3rd of a triad in the bass removes the heavy 'full stop' of root-position changes, bridges wide root leaps with stepwise motion, and turns a tonic chord into a lighter grammatical comma.",
      deepDive: [
        "Acoustically, a root-position triad is the most stable voicing in tonal music because the bass note aligns with the chord's fundamental and its overtone series (especially the strong perfect 5th above it). That stability is a blessing at the end of a chorus, but a liability in the middle of a verse: when every chord lands in root position, the bass leaps by 4ths and 5ths like a tuba marching between punctuation marks, resetting the listener's momentum every bar.",
        "First inversion flips the bass note from the root to the 3rd of the chord—for example, playing C/E (E in the bass under C–G) instead of root-position C. Because the intervals above the bass are now a 3rd (E→G) and a 6th (E→C), Baroque figured bass abbreviated this voicing with a single numeral '6' (I6, V6, IV6, vi6). Stripping the fundamental out of the lowest register immediately lowers the chord's gravitational weight: the harmony is still unmistakably tonic or dominant, but its floor feels buoyant and eager to keep moving.",
        "In Hooktheory II, the signature superpower of first inversion is converting root-position leaps into smooth, singing stepwise bass lines. Compare root-position C → G → Am (bass leaps C ↓ G ↑ A) against C → G/B → Am (bass glides C ↓ B ↓ A). The same logic transforms IV → I → ii into IV → I6 → ii (F → C/E → Dm, bass gliding F ↓ E ↓ D) and turns a static tonic hold into an ascending launchpad: I → I6 → IV (C → C/E → F, bass climbing C ↑ E ↑ F). When the bass moves by step, the listener's ear hears a continuous horizontal line rather than isolated vertical blocks.",
        "First inversion also gives songwriters precise control over arrival strength. Landing on root-position I feels like a period at the end of a sentence; landing on I6 feels like a comma or semicolon that lets a phrase keep rolling into the next bar. That is why great verse writers frequently reserve root-position I for Bar 1 and the final cadence, using I6, V6, and IV6 across Bars 2–7 to keep the harmonic engine hovering just off the ground.",
      ],
      concepts: [
        {
          term: "First Inversion (6)",
          formula: "3rd in bass · intervals above bass: 3rd + 6th",
          explanation:
            "A triad with its 3rd as the lowest sounding pitch. Retains the chord's harmonic function while reducing its structural finality and enabling stepwise bass motion.",
          emotionalColor: "Buoyant, flowing, lyrical, mid-sentence",
          example: "C/E (I6), G/B (V6), F/A (IV6), Am/C (vi6)",
        },
        {
          term: "Stepwise Bass Bridging (I → V6 → vi)",
          formula: "Bass: 1 → 7 → 6",
          explanation:
            "Substituting V6 for root-position V turns a 4th leap into a descending scale step from tonic to submediant—one of the most recognizable bass walks in pop, folk, and classical writing.",
          emotionalColor: "Nostalgic, bittersweet, effortlessly conversational",
          example: "C → G/B → Am (bass: C → B → A)",
        },
        {
          term: "Softened Tonic Arrival (I6)",
          formula: "I6 as a comma, not a period",
          explanation:
            "Returning to the tonic chord with scale degree 3 in the bass satisfies tonic recognition without closing the phrase, allowing a verse or bridge to glide onward into IV or ii.",
          emotionalColor: "Open-ended, tender, forward-leaning",
          example: "F → C/E → Dm7 → G (IV → I6 → ii7 → V)",
        },
        {
          term: "Leading-Tone & 3rd Doubling Hygiene",
          formula: "Avoid doubling the bass note on major I6 or V6",
          explanation:
            "When the major 3rd (and especially scale degree 7 in V6) sits in the bass, doubling it heavily in the upper voices makes the chord sound brittle and creates parallel octaves when it resolves. Double the root or 5th in the upper voices instead.",
          emotionalColor: "Clean, balanced, transparent voicing",
          example: "In G/B, put B in the bass and voice D–G (or G–D) on top—not another B",
        },
      ],
      tables: [
        {
          caption: "High-Leverage First-Inversion Moves in C Major",
          headers: ["Progression", "Symbols (C Major)", "Bass Line", "Harmonic & Songwriting Effect"],
          rows: [
            ["I → V6 → vi", "C → G/B → Am", "C → B → A", "Smooth descending bridge into the relative minor; removes clunky V→vi root bump"],
            ["I → I6 → IV", "C → C/E → F", "C → E → F", "Ascending bass lift that makes the move to IV feel inevitable and climactic"],
            ["IV → I6 → ii7", "F → C/E → Dm7", "F → E → D", "Gentle stepwise walkdown that softens the tonic touchpoint on the way to pre-dominant ii7"],
            ["I → IV6 → V", "C → F/A → G", "C → A → G", "Keeps bass compact in the middle register before stepping down onto the dominant"],
            ["vi → iii6 → IV", "Am → Em/G → F", "A → G → F", "Classic folk/rock descending bass from minor tonic through soft mediant to IV"],
          ],
        },
      ],
      examples: [
        {
          id: "ch02-ex01-stepwise-descent",
          title: "The Stepwise Pop Descent (I → V6 → vi → IV)",
          key: "C",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Root C establishes home base" },
            { roman: "V6", symbol: "G/B", degree: "5", functionTag: "Dominant", beats: 4, note: "Bass steps down half-step C→B" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Bass continues down B→A" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Warm landing on F before looping" },
          ],
          hookTheoryInsight:
            "Compare this to the standard Axis progression (C → G → Am → F). Merely swapping G for G/B transforms a punchy stadium stomp into an intimate, reflective storytelling progression because the ear latches onto the descending C → B → A bass melody.",
          voiceLeading:
            "Bass glides C → B → A → F. Upper voices barely move: G stays as a common tone across C and G/B before stepping up to A on Am; C holds over from C into Am and F while E steps down to D on G/B and returns to E on Am.",
          realSongs: [
            "Fleetwood Mac — Landslide (verse walkdown)",
            "Green Day — Wake Me Up When September Ends",
            "Kansas — Dust in the Wind",
            "Pachelbel — Canon in D (opening bass descent)",
          ],
          guitarTip:
            "Play standard open C (x32010), then lift your ring finger and drop your middle finger onto the 5th string 2nd fret for G/B (x20033 or x20003), then open Am (x02210). The bass walks cleanly down the A string: 3rd fret → 2nd fret → open.",
          pianoTip:
            "Keep your right hand nearly motionless around G4–C5–E5 (C), G4–B4–D5 or G4–D5 (G/B), and A4–C5–E5 (Am), while your left hand plays a single legato line C3 → B2 → A2 → F2.",
        },
        {
          id: "ch02-ex02-softened-tonic-bridge",
          title: "The Softened Tonic Bridge (IV → I6 → ii7 → V7)",
          key: "G",
          mode: "major",
          tempoBpm: 80,
          chords: [
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Starts away from tonic on IV" },
            { roman: "I6", symbol: "G/B", degree: "1", functionTag: "Soft Tonic", beats: 4, note: "Bass steps C→B; tonic feels like a passing sigh" },
            { roman: "ii7", symbol: "Am7", degree: "2", functionTag: "Pre-Dom", beats: 4, note: "Bass steps B→A; deepens momentum toward V" },
            { roman: "V7", symbol: "D7", degree: "5", functionTag: "Dominant", beats: 4, note: "Resolves back up to G or restarts on C" },
          ],
          hookTheoryInsight:
            "When a chorus or bridge starts on IV and needs to travel to ii7, passing through root-position I would stall the phrase. Using I6 (G/B) turns the tonic into a luminous stepping stone between C and Am7.",
          voiceLeading:
            "Bass descends cleanly C → B → A, then leaps a 4th to D. Notice how G remains a common tone across C (5th), G/B (root), and Am7 (7th) before stepping down a half step to F# in D7.",
          realSongs: [
            "Bob Dylan / Adele — Make You Feel My Love (verse bass descent)",
            "The Beatles — Let It Be (stepwise bass turnaround)",
            "Bill Withers — Lean on Me (diatonic chord walk)",
          ],
          guitarTip:
            "Grip C (x32010) → G/B (x20033) → Am7 (x02010) → D7 (xx0212). Keep your pinky anchored on the 2nd string 3rd fret (D) or let the open G string ring as a glue note across the first three chords.",
          pianoTip:
            "Voice the right hand with G4 on top for C (C4–E4–G4), G/B (D4–G4), and Am7 (C4–E4–G4), then drop G4 to F#4 on D7 (C4–D4–F#4) so the top voice creates its own gentle resolution.",
        },
        {
          id: "ch02-ex03-ascending-prechorus",
          title: "The Ascending Pre-Chorus Lift (I → I6 → IV → V6 → vi)",
          key: "F",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "I", symbol: "F", degree: "1", functionTag: "Tonic", beats: 2, note: "Grounded opening on F" },
            { roman: "I6", symbol: "F/A", degree: "1", functionTag: "Soft Tonic", beats: 2, note: "Bass leaps up a 3rd to A, aiming at Bb" },
            { roman: "IV", symbol: "Bb", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Half-step bass arrival A→Bb feels euphoric" },
            { roman: "V6", symbol: "C/E", degree: "5", functionTag: "Dominant", beats: 4, note: "Bass steps up to leading tone E" },
            { roman: "vi", symbol: "Dm", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Deceptive-style bass drop E→D or continues up to F" },
          ],
          hookTheoryInsight:
            "Putting I6 directly before IV is one of songwriting's cleanest tension-builders: the bass climbs from scale degree 1 to 3, which is only a half step below scale degree 4. That tiny semitone pull (A → Bb) makes the IV chord bloom.",
          voiceLeading:
            "Bass climbs F → A → Bb, then steps up to E (C/E) and settles to D (Dm). The common tone F links F, F/A, Bb, and Dm, while C holds across F, F/A, and C/E.",
          realSongs: [
            "Adele — Someone Like You (pre-chorus bass climbs)",
            "The Beatles — Hey Jude (coda & bridge bass lifts)",
            "Billy Joel — Piano Man (stepwise verse architecture)",
          ],
          guitarTip:
            "Capo 5 and play C → C/E → F → G/B → Am for open-string shimmer, or play in F without a capo using F (133211) → F/A (x03211) → Bb (x13331) → C/E (032010) → Dm (xx0231).",
          pianoTip:
            "Hold F4–A4–C5 in the right hand for both F and F/A while the left hand moves F2 → A2 → Bb2; keep the left hand legato so the A2→Bb2 half step lands with clear harmonic lift.",
        },
      ],
      commonTraps: [
        "Over-inverting every chord: if you never use root position at phrase boundaries (like Bar 1 of a chorus), the song loses its gravitational anchor and starts to float aimlessly.",
        "Doubling the bass 3rd loudly in the melody or right hand on V6 (putting B in both the bass and soprano of G/B): this creates harsh intonation and forces awkward parallel octaves when resolving to C.",
        "Writing slash chords without checking the actual bass contour: an inversion only earns its keep when the bass note forms a deliberate melodic line (stepwise or smooth arpeggio), not random zig-zags.",
      ],
      songwritingMoves: [
        "Take any existing verse progression that feels stiff and replace every V chord between I and vi with V6 (e.g., C → G/B → Am) to instantly glue the bass line together.",
        "When repeating a tonic bar twice before moving to IV (I → I → IV), invert the second bar to I6 (I → I6 → IV) so the bass leans up a half step into the subdominant.",
        "Use I6 on the downbeat of a second verse or post-chorus turnaround to keep momentum rolling without letting the listener feel the song has stopped.",
      ],
    },
    {
      id: "ch02-sec02-second-inversion",
      title: "Second Inversion (I6/4, IV6/4, V6/4) & The Cadential 6/4 Power Move",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 1–2 — Second Inversion & Cadential 6/4",
      summary:
        "Putting the 5th in the bass creates a suspended, unstable perfect 4th above the lowest note—turning second-inversion triads into high-drama cadential cliffhangers, smooth passing arches, and hymn-like pedal swells.",
      deepDive: [
        "Why does C/G sound so different from C or C/E, even though all three contain the exact same notes (C, E, G)? The answer lies in the interval between the bass and the root: a perfect 4th (G up to C). In tonal acoustics, a perfect 5th above the bass reinforces the bass note as the fundamental, but a perfect 4th above the bass pulls upward against it, making the upper note fight the bass for acoustic dominance. As a result, a second-inversion triad (figured bass '6/4', denoting a 4th and 6th above the bass) never sounds settled—it feels suspended in mid-air.",
        "Because 6/4 chords are inherently unstable, centuries of classical, gospel, Broadway, and pop craft converged on three exact ways to harness them. The undisputed heavyweight is the **Cadential 6/4** (`I6/4 → V → I`, e.g., `C/G → G → C`). Even though the right hand spells a C-major triad, the bass is already planted firmly on scale degree 5 (G). The ear therefore hears C/G not as a tonic chord, but as a double suspension decorating the dominant: the 6th above the bass (E) resolves down by step to the 5th (D), while the 4th above the bass (C) resolves down by step to the leading tone (B). That is why many theorists label it `V6/4 → 5/3`—it is a dominant chord wearing tonic clothing for maximum dramatic delay.",
        "The second classic deployment is the **Passing 6/4** (`I → V6/4 → I6` or `IV → I6/4 → IV6`). Here, the 6/4 chord sits on a weak beat with its bass note bridging two inversions of the same harmony by step—for instance, C → G/D → C/E (bass walking C → D → E). Because the bass moves steadily through the unstable 5th like a stepping stone across a stream, the instability becomes forward motion rather than tension.",
        "The third deployment is the **Pedal (or Auxiliary) 6/4** (`I → IV6/4 → I`, e.g., `C → F/C → C`). Here the bass refuses to budge from the tonic while the upper voices blossom upward by step (E→F and G→A) and exhale back home (F→E and A→G). This move is the DNA of gospel intros, Elton John ballads, and arena-rock anthems: it gives you the emotional warmth of moving to IV without ever letting go of the tonic floor.",
      ],
      concepts: [
        {
          term: "Second Inversion (6/4)",
          formula: "5th in bass · intervals above bass: 4th + 6th",
          explanation:
            "A triad with its 5th in the bass. The perfect 4th against the bass creates acoustic instability, making 6/4 chords behave like dissonant suspensions or passing connectors rather than stable standalone harmonies.",
          emotionalColor: "Suspended, dramatic, hovering, expectant",
          example: "C/G (I6/4), F/C (IV6/4), G/D (V6/4)",
        },
        {
          term: "Cadential 6/4",
          formula: "I6/4 → V (or V7) → I  [Bass: 5 → 5 → 1]",
          explanation:
            "A tonic triad stacked over the dominant bass note on a strong beat. Functions as a double suspension (6→5, 4→3) that delays the dominant chord and magnifies the emotional payoff of the final cadence.",
          emotionalColor: "Grand, theatrical, soaring, climactic",
          example: "F → C/G → G7 → C",
        },
        {
          term: "Passing 6/4",
          formula: "I → V6/4 → I6  [Bass: 1 → 2 → 3]",
          explanation:
            "Places a 6/4 chord on a weak beat so its bass note connects root position and first inversion of a neighboring chord by smooth stepwise motion.",
          emotionalColor: "Effortless, baroque-pop, gliding, conversational",
          example: "G → D/A → G/B → C",
        },
        {
          term: "Pedal / Auxiliary 6/4",
          formula: "I → IV6/4 → I  [Bass: 1 → 1 → 1]",
          explanation:
            "Keeps the tonic anchored in the bass while the upper triad shifts to IV and returns, producing a warm 'amen' or hymn-like harmonic swell.",
          emotionalColor: "Reverent, nostalgic, cozy, anthemic",
          example: "Eb → Ab/Eb → Eb",
        },
      ],
      tables: [
        {
          caption: "The Three Functional 6/4 Chords in Songwriting",
          headers: ["6/4 Type", "C Major Example", "Bass Motion", "Upper-Voice Behavior", "Best Songwriting Spot"],
          rows: [
            ["Cadential 6/4", "Dm7 → C/G → G7 → C", "Stationary on 5 (G)", "E→D (6→5) and C→B (4→3) resolve down by step", "End of a pre-chorus, ballad climax, or bridge turnaround"],
            ["Passing 6/4", "C → G/D → C/E", "Stepwise (C→D→E)", "Upper voices often move in contrary motion (E→D→C)", "Opening verse walk-up or baroque-pop bridge"],
            ["Pedal 6/4", "C → F/C → C", "Stationary on 1 (C)", "E→F→E and G→A→G bloom and return", "Gospel/piano ballad intro, quiet verse vamp, or coda"],
          ],
        },
      ],
      examples: [
        {
          id: "ch02-ex04-cadential-64",
          title: "The Cadential 6/4 Anthem Cliffhanger (ii7 → I6/4 → V7 → I)",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Pre-Dom", beats: 4, note: "Sets up pre-dominant momentum" },
            { roman: "I6/4", symbol: "C/G", degree: "5", functionTag: "Cadential 6/4", beats: 2, note: "Strong-beat double suspension over G bass" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "E→D and C→B resolve over held G bass" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Full-weight root-position resolution" },
          ],
          hookTheoryInsight:
            "If you jump straight from Dm7 to G7, the dominant arrives immediately. Inserting C/G on the strong beat of Bar 2 plants the dominant bass early while holding back the dominant's resolution notes—creating that unmistakable 'hold your breath before the chorus drops' suspense.",
          voiceLeading:
            "Over a held G bass, C and E in C/G drop cleanly by step to B and D in G7 (while G stays constant and F enters for the 7th). On the final beat, B resolves up a half step to C and F resolves down a half step to E.",
          realSongs: [
            "Queen — Bohemian Rhapsody (ballad cadences)",
            "Simon & Garfunkel — Bridge Over Troubled Water (chorus climax)",
            "Frank Sinatra — My Way (final dramatic cadence)",
            "Eric Carmen / Celine Dion — All by Myself (chorus peak)",
          ],
          guitarTip:
            "Play Dm7 (xx0211), then C/G (332010 — fret the low E string 3rd fret with your ring finger and A string 3rd fret with your pinky), shift smoothly to G7 (320001), and land on C (x32010).",
          pianoTip:
            "Hold an octave G2–G3 in your left hand across both C/G and G7. In your right hand, play C4–E4–G4 for C/G, then slide C4→B3 and E4→D4 (adding F4) for G7 before opening back into C4–E4–G4.",
        },
        {
          id: "ch02-ex05-passing-64",
          title: "The Passing 6/4 Bass Arch (I → V6/4 → I6 → IV)",
          key: "G",
          mode: "major",
          tempoBpm: 94,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 2, note: "Bass starts on G" },
            { roman: "V6/4", symbol: "D/A", degree: "5", functionTag: "Passing 6/4", beats: 2, note: "Weak-beat passing chord over A bass" },
            { roman: "I6", symbol: "G/B", degree: "1", functionTag: "Soft Tonic", beats: 2, note: "Bass completes step-up to B" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Pre-Dom", beats: 2, note: "Half-step arrival B→C into IV" },
          ],
          hookTheoryInsight:
            "Instead of sitting on G for three beats before hitting C, the passing 6/4 lets you climb four consecutive scale degrees in the bass (G → A → B → C). Every beat feels alive and purposeful, like a Beatles string arrangement.",
          voiceLeading:
            "Bass ascends G → A → B → C. If you place B4 → A4 → G4 → G4 in the top voice, you get textbook voice exchange (G/B swapping with B/G) in contrary motion.",
          realSongs: [
            "The Beatles — Blackbird (opening ascending guitar counterpoint)",
            "The Beach Boys — God Only Knows (passing bass motion)",
            "The Beatles — In My Life (baroque-pop chord connectors)",
          ],
          guitarTip:
            "Play G (320003) → D/A (x00232, emphasizing the open A string) → G/B (x20033) → C (x32010). The bass walks cleanly from low E 3rd fret → open A → A 2nd fret → A 3rd fret.",
          pianoTip:
            "Walk the left hand up G2 → A2 → B2 → C3 while the right hand steps downward B4 → A4 → G4 → G4 (filling inner notes D4 and E4). The opposing wedge sounds instantly orchestral.",
        },
        {
          id: "ch02-ex06-pedal-64",
          title: "The Gospel & Ballad Pedal 6/4 (I → IV6/4 → I → V)",
          key: "Eb",
          mode: "major",
          tempoBpm: 72,
          chords: [
            { roman: "I", symbol: "Eb", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm tonic foundation" },
            { roman: "IV6/4", symbol: "Ab/Eb", degree: "4", functionTag: "Pedal 6/4", beats: 4, note: "Upper voices bloom to IV over held Eb bass" },
            { roman: "I", symbol: "Eb", degree: "1", functionTag: "Tonic", beats: 4, note: "Upper voices exhale back home" },
            { roman: "V", symbol: "Bb", degree: "5", functionTag: "Dominant", beats: 4, note: "Finally releases the bass anchor to V" },
          ],
          hookTheoryInsight:
            "Holding the tonic bass under IV6/4 gives your opening verse an intimate, warm glow—like sunlight shifting across a room without the camera moving. When the bass finally leaves Eb for Bb in Bar 4, the harmonic shift feels twice as wide.",
          voiceLeading:
            "Bass stays motionless on Eb for three full bars while upper voices move in parallel 3rds: G→Ab→G and Bb→C→Bb. Then Eb steps down to D (or leaps to Bb) as the full dominant enters.",
          realSongs: [
            "Elton John — Your Song (piano pedal openings)",
            "The Beatles — With a Little Help from My Friends (chorus pedal lifts)",
            "Traditional Gospel — Amazing Grace (I → IV6/4 → I amen intro)",
          ],
          guitarTip:
            "Capo 3 and play C → F/C (x33211) → C → G. Keeping your ring finger planted on the 5th string 3rd fret (C) makes the I ↔ IV6/4 rock effortless.",
          pianoTip:
            "Sustain Eb2–Eb3 in the left hand with the damper pedal lightly refreshed on each bar; in the right hand, toggle smoothly between Eb4–G4–Bb4 and Eb4–Ab4–C5.",
        },
      ],
      commonTraps: [
        "Using a standalone 6/4 chord as a random substitute for root position (e.g., ending a chorus on C/G): the 4th above the bass leaves the ear hanging instead of resolved.",
        "Placing a Cadential 6/4 on a weak beat before a strong-beat V: Cadential 6/4 gets its dramatic power from landing on a metrically stronger beat than the V chord it resolves into.",
        "Forgetting to resolve the 6th and 4th downward on a Cadential 6/4: letting C and E jump randomly instead of stepping to B and D destroys the suspension illusion.",
      ],
      songwritingMoves: [
        "Supercharge a ballad pre-chorus by splitting the final dominant bar in half: play I6/4 on beats 1–2 and V7 on beats 3–4 (e.g., C/G → G7) right before the chorus hits.",
        "Open a quiet piano or acoustic verse with an 8-beat I → IV6/4 → I pedal rock before letting the bass move on Bar 3—this makes the first bass motion feel like the song 'waking up'.",
        "Use a Passing 6/4 (I → V6/4 → I6) whenever you want to stretch a single tonic bar into a three-beat ascending pickup into IV.",
      ],
    },
    {
      id: "ch02-sec03-seventh-inversions",
      title: "Seventh-Chord Inversions (V6/5, V4/3, V4/2 → I6) & Voice-Leading Magnets",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 2 — Seventh-Chord Inversions",
      summary:
        "Four-note chords create four distinct bass positions, and putting the leading tone or chordal 7th in the bass turns dominant chords into irresistible voice-leading magnets.",
      deepDive: [
        "Adding a 7th to a triad creates a fourth possible bass note and a richer set of figured-bass shorthand labels derived from the intervals above the bass: root position is `7` (7/5/3), first inversion is `6/5` (3rd in the bass), second inversion is `4/3` (5th in the bass), and third inversion is `4/2` (7th in the bass). You do not need to memorize Baroque arithmetic to use them—just remember which chord tone is sitting in the bass and where its natural voice-leading gravity wants to pull it.",
        "In **first inversion (`V6/5`, e.g., `G7/B`)**, the leading tone (scale degree 7, B) sits right at the bottom of the texture. Because the bass is the second most audible voice in any mix (right behind the vocal), exposing the leading tone in the bass turns the half-step pull `B → C` into a magnetic lock. `V6/5 → I` feels tighter, sleeker, and more urgent than root-position `V7 → I`—ideal for mid-verse cadences where you want smooth forward drive instead of a heavy brass-section finale.",
        "In **second inversion (`V4/3`, e.g., `G7/D`)**, scale degree 2 (D) sits in the bass. Just like the passing triad `V6/4`, `V4/3` shines as a buttery stepwise bridge between `I` and `I6` (`C → G7/D → C/E` or descending `C/E → G7/D → C`). The added chordal 7th (F) gives it a richer, jazzier bite than a bare triad while keeping the bass gliding effortlessly along the major scale.",
        "The crown jewel of Hooktheory II is **third inversion (`V4/2`, e.g., `G7/F`)**, which places the chordal 7th (scale degree 4, F) directly in the bass. By first principles of voice leading, a chordal 7th is an active dissonance whose gravitational pull is downward by step (`F → E`). Because F is in the bass, the bass *itself* is now obligated to resolve down a half step to E—which forces the tonic chord to arrive in first inversion (`I6`, `C/E`)! That chain reaction (`I → V4/2 → I6 → IV`, e.g., `C → G7/F → C/E → F`) is one of the most ecstatic, instantly recognizable moves in gospel, soul, Broadway, and Beatles songwriting.",
      ],
      concepts: [
        {
          term: "Figured Bass for 7th Chords (7, 6/5, 4/3, 4/2)",
          formula: "Root = 7 · 3rd = 6/5 · 5th = 4/3 · 7th = 4/2",
          explanation:
            "A quick countdown (7 → 6/5 → 4/3 → 4/2) that tells you at a glance which member of a four-note chord is in the bass without spelling out all three upper intervals.",
          emotionalColor: "Analytical compass for bass-line tension",
          example: "G7 (V7), G7/B (V6/5), G7/D (V4/3), G7/F (V4/2)",
        },
        {
          term: "Leading-Tone Magnet (V6/5 → I)",
          formula: "3rd in bass · Bass resolves ↑ half step (7 → 1)",
          explanation:
            "Putting the leading tone in the bass creates a razor-sharp upward semitone pull into root-position I, keeping the bass tight and melodic.",
          emotionalColor: "Urgent, sleek, pulling forward",
          example: "D → G → A7/C# → D",
        },
        {
          term: "Passing Dominant (V4/3)",
          formula: "5th in bass · Bass steps 1 → 2 → 3 (or 3 → 2 → 1)",
          explanation:
            "A dominant 7th chord with scale degree 2 in the bass, acting as a rich, velvety connector between I and I6.",
          emotionalColor: "Warm, classic, jazzy-pop smoothness",
          example: "F → C7/G → F/A",
        },
        {
          term: "The V4/2 → I6 Resolution Engine",
          formula: "7th in bass · Bass MUST resolve ↓ half step (4 → 3)",
          explanation:
            "Putting the chordal 7th in the bass creates intense downward pressure that resolves cleanly onto the 3rd of the tonic chord (I6), setting up an effortless step back to IV.",
          emotionalColor: "Uplifting, gospel-infused, bittersweet surge",
          example: "C → G7/F → C/E → F",
        },
      ],
      tables: [
        {
          caption: "Complete Seventh-Chord Inversion Map (Using G7 in C Major)",
          headers: ["Inversion", "Figured Bass", "Symbol", "Bass Note", "Natural Bass Resolution", "Classic Progression"],
          rows: [
            ["Root Position", "V7", "G7", "G (Root / 5)", "Leaps ↓5th or ↑4th to C (1)", "Dm7 → G7 → C"],
            ["1st Inversion", "V6/5", "G7/B", "B (3rd / 7)", "Steps ↑ half step to C (1)", "F → G7/B → C"],
            ["2nd Inversion", "V4/3", "G7/D", "D (5th / 2)", "Steps ↑ to E (3) or ↓ to C (1)", "C → G7/D → C/E"],
            ["3rd Inversion", "V4/2", "G7/F", "F (7th / 4)", "MUST step ↓ half step to E (3)", "C → G7/F → C/E → F"],
          ],
        },
      ],
      examples: [
        {
          id: "ch02-ex07-gospel-v42",
          title: "The Gospel & Beatles V4/2 → I6 Surge (I → V4/2 → I6 → IV)",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Home base on C" },
            { roman: "V4/2", symbol: "G7/F", degree: "5", functionTag: "Dominant 4/2", beats: 4, note: "7th (F) hits the bass; massive pull down to E" },
            { roman: "I6", symbol: "C/E", degree: "1", functionTag: "Soft Tonic", beats: 4, note: "Mandatory half-step bass resolution F→E" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Bass steps right back up E→F into IV" },
          ],
          hookTheoryInsight:
            "This is one of the most gratifying four-bar sequences in popular music. Dropping the bass to F under a G7 chord creates a poignant, aching tension that practically melts when F slips down a semitone to E on C/E—and because I6 is a soft tonic, the phrase glides right onward into IV.",
          voiceLeading:
            "Bass moves C → F → E → F. In the upper voices, G stays glued as a common tone across C, G7/F, and C/E; B in G7/F resolves up a half step to C on C/E while F in the bass resolves down a half step to E—resolving the tritone (B–F) in textbook contrary motion.",
          realSongs: [
            "Simon & Garfunkel — Bridge Over Troubled Water (verse lift)",
            "Stevie Wonder — Signed, Sealed, Delivered (soul bass motion)",
            "Willie Nelson / Elvis Presley — Always on My Mind (verse progression)",
            "The Beatles — Penny Lane (inverted dominant voice leading)",
          ],
          guitarTip:
            "Play C (x32010), then move to G7/F by fretting the low E string 1st fret with your index or thumb over an open G triad (1x0003 or xx3003 on upper strings), then C/E (032010), then F (133211). On acoustic guitar, xx3003 → xx2010 → xx3211 gives a crystal-clear fingerpicked bass line.",
          pianoTip:
            "Keep your right hand anchored on G4–B4–D5 for G7/F while the left hand drops to F2. Then relax the right hand to G4–C5–E5 (or G4–C5) as the left hand glides down a single half step from F2 to E2.",
        },
        {
          id: "ch02-ex08-leading-tone-drive",
          title: "The Leading-Tone Drive (I → IV → V6/5 → I)",
          key: "D",
          mode: "major",
          tempoBpm: 90,
          chords: [
            { roman: "I", symbol: "D", degree: "1", functionTag: "Tonic", beats: 4, note: "Root position tonic" },
            { roman: "IV", symbol: "G", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Warm lift to subdominant" },
            { roman: "V6/5", symbol: "A7/C#", degree: "5", functionTag: "Dominant 6/5", beats: 4, note: "Leading tone C# in bass locks onto D" },
            { roman: "I", symbol: "D", degree: "1", functionTag: "Tonic", beats: 4, note: "Half-step bass click C#→D" },
          ],
          hookTheoryInsight:
            "Replacing root-position A7 with A7/C# removes the heavy 5→1 bass thud and replaces it with a sleek half-step upward nudge (C# → D). It keeps verses flowing smoothly without telegraphing a full stop.",
          voiceLeading:
            "Bass moves D → G → C# → D. Notice how G (the 7th of A7/C#) is prepared as the root of the G chord in Bar 2 and then resolves down by half step to F# in Bar 4.",
          realSongs: [
            "The Beatles — Something (leading-tone bass resolutions)",
            "Stevie Wonder — Isn't She Lovely (inverted dominant turnarounds)",
            "Roberta Flack — Killing Me Softly (smooth dominant 6/5 connectors)",
          ],
          guitarTip:
            "Play D (xx0232) → G (320033) → A7/C# (x42020 — ring finger on A string 4th fret) → D (xx0232 or x54232). The C#→D bass resolution rings with gorgeous clarity.",
          pianoTip:
            "In A7/C#, put C#3 in the left hand and voice E4–G4–A4 in the right hand—leave C# out of the right hand so you do not double the leading tone.",
        },
        {
          id: "ch02-ex09-passing-dominant",
          title: "The Smooth Passing Dominant (I → V4/3 → I6 → ii6/5 → V7)",
          key: "F",
          mode: "major",
          tempoBpm: 86,
          chords: [
            { roman: "I", symbol: "F", degree: "1", functionTag: "Tonic", beats: 2, note: "Bass on F" },
            { roman: "V4/3", symbol: "C7/G", degree: "5", functionTag: "Passing 4/3", beats: 2, note: "Bass steps F→G with dominant 7th color" },
            { roman: "I6", symbol: "F/A", degree: "1", functionTag: "Soft Tonic", beats: 2, note: "Bass steps G→A" },
            { roman: "ii6/5", symbol: "Gm7/Bb", degree: "2", functionTag: "Pre-Dom 6/5", beats: 2, note: "Bass steps A→Bb; soulful ii6/5 pre-dominant" },
            { roman: "V7", symbol: "C7", degree: "5", functionTag: "Dominant", beats: 4, note: "Bass arrives on C, completing a 5-note climb" },
          ],
          hookTheoryInsight:
            "Notice how combining V4/3 and ii6/5 lets your bass walk straight up the first five notes of the F major scale (F → G → A → Bb → C) while delivering rich, jazzy seventh-chord harmony on every beat. Notice too that Gm7/Bb is literally a Bb6 chord in disguise—a beloved jazz-pop pre-dominant.",
          voiceLeading:
            "Bass climbs F → G → A → Bb → C in unbroken stepwise motion. Meanwhile, F stays as a common tone in F, F/A, and Gm7/Bb, and C holds across F, C7/G, F/A, and C7.",
          realSongs: [
            "Harold Arlen — Over the Rainbow (stepwise jazz-ballad bass)",
            "Billy Joel — Just the Way You Are (ii6/5 pre-dominant warmth)",
            "Norah Jones — Don't Know Why (silky inverted seventh-chord voice leading)",
          ],
          guitarTip:
            "Use compact 4-string jazz-pop voicings on strings 6–4–3–2: F (1x321x) → C7/G (3x231x) → F/A (5x356x or x03211) → Gm7/Bb (x13031) → C7 (x32310).",
          pianoTip:
            "Play the left hand as a legato scale walk F2 → G2 → A2 → Bb2 → C3 while keeping your right hand clustered tightly around C4–E4–F4–G4–A4.",
        },
      ],
      commonTraps: [
        "Resolving V4/2 (G7/F) to root-position I (C) instead of I6 (C/E): jumping the bass from F down to C abandons the chordal 7th mid-air and sounds like an unresolved IV → I plagal drop instead of a dominant resolution.",
        "Leaving out the 3rd (leading tone) when voicing V4/2: G7/F needs B in the upper voices so the tritone (F–B) actually exists and resolves outward/inward to E–C.",
        "Stacking muddy low-register 7ths on piano: putting both the root and 7th below C3 creates acoustic beating; keep the bass single-note or octave and place the 3rd and 7th in the middle register.",
      ],
      songwritingMoves: [
        "Whenever a verse feels stuck on I before moving to IV, insert a 2-beat V4/2 → I6 bridge (e.g., C → G7/F → C/E → F) for instant gospel/soul lift.",
        "Replace a plain IV chord before V with ii6/5 (e.g., Dm7/F instead of F in C major): it keeps the exact same bass note (F) while adding a rich 6th/7th color tone (D) that glides into G7.",
        "Use V6/5 instead of root-position V7 at the end of Line 2 in a 4-line verse so the half-step bass resolution keeps the groove moving into Line 3.",
      ],
    },
    {
      id: "ch02-sec04-line-cliches-pedals",
      title: "Descending & Chromatic Line Clichés, Pedal Points & Hybrid Pop Dominants",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II · Ch. 2 → Advanced Chromatic Bass & Slash Chords",
      summary:
        "Master the songwriter's most cinematic slash-chord architectures: chromatic minor walkdowns, full major-scale descents, stationary pedal points, and the iconic IV/5 pop-soul dominant.",
      deepDive: [
        "A **line cliché** is a deceptively simple alchemy: you hold one harmony static while a single chromatic or diatonic line walks through it by half steps or whole steps. The most famous example in rock, jazz, and film scoring is the **minor descending line cliché**: `Am → Am/G# → Am/G → Am/F# → Fmaj7` (in Roman terms, `i → i(maj7) → i7 → i6 → bVI`). Even though the upper triad never leaves A–C–E, lowering the bass one semitone per bar transforms the emotional weather from brooding (Am) to noir suspense (Am/G#) to aching warmth (Am/G) to bittersweet longing (Am/F#) before landing on the lush release of Fmaj7.",
        "Its major-key sibling is the **full major-scale bass walkdown**: `C → G/B → Am → Am/G → F → C/E → Dm7 → G` (bass descending all the way down the scale: `C → B → A → G → F → E → D → G`). Notice the secret hinge in Bar 4: `Am/G` (`vi4/2`, putting the 7th of Am7 in the bass) smoothly connects A down to F, while Bar 6's `C/E` (`I6`) connects F down to D. Because the bass carries an unmistakable downward staircase, you can repeat this 8-bar architecture across entire verses and choruses (as in 'Piano Man' or 'A Whiter Shade of Pale') without the listener ever getting bored.",
        "**Pedal points** invert that logic: instead of moving the bass under a static chord, you freeze the bass on a single note while the upper chords change above it. A **tonic pedal** (`C → F/C → G/C → C`) creates an anthemic, suspended-in-time euphoria—the upper harmonies build tension and color while the bass refuses to yield home base (the opening of Van Halen's 'Jump' or Journey's 'Don't Stop Believin'' feel). A **dominant pedal** (`Dm7/G → F/G → G7`) does the opposite: it locks the bass onto scale degree 5 like a coiled spring, building unbearable pre-chorus pressure until the chorus finally releases to I.",
        "Finally, slash chords unlock **hybrid pop dominants** that aren't inversions at all—most famously **`IV/5` (`F/G` in C major, `G/A` in D major, `Bb/C` in F major)**. Stack an F major triad (F–A–C) over a G bass and analyze the intervals above G: F is the b7, A is the 9th, and C is the 4th/11th (sus4). That means `F/G` is secretly a **`G9sus4`** chord! By omitting the major 3rd (B), it eliminates the harsh dominant tritone while keeping the bass anchored on V—delivering the glossy, soulful, optimistic dominant lift heard across Stevie Wonder, Carole King, Toto, and modern R&B.",
      ],
      concepts: [
        {
          term: "Minor Chromatic Line Cliché",
          formula: "i → i(maj7) → i7 → i6 → bVI  [Bass: 1 → 7 → b7 → 6 → b6]",
          explanation:
            "Holding a minor triad steady while walking the bass down chromatically by half steps. Generates four bars of cinematic noir tension from a single chord shape.",
          emotionalColor: "Noir, haunted, yearning, cinematic",
          example: "Am → Am/G# → Am/G → Am/F# → Fmaj7",
        },
        {
          term: "Major Scale Bass Walkdown",
          formula: "I → V6 → vi → vi4/2 → IV → I6 → ii7 → V",
          explanation:
            "An 8-chord harmonic staircase whose bass descends stepwise down the entire major scale from scale degree 1 to 2 before turning around on V.",
          emotionalColor: "Storytelling, sweeping, timeless, nostalgic",
          example: "C → G/B → Am → Am/G → F → C/E → Dm7 → G",
        },
        {
          term: "Tonic Pedal Point",
          formula: "I → IV/1 → V/1 → I  [Bass stays on 1]",
          explanation:
            "Freezes the bass on scale degree 1 while upper triads cycle through IV and V. Creates glowing stasis and anthemic anticipation.",
          emotionalColor: "Wide-open, triumphant, dreamlike, arena-sized",
          example: "C → F/C → G/C → C",
        },
        {
          term: "Dominant Pedal Point",
          formula: "ii7/5 → IV/5 → V7  [Bass stays on 5]",
          explanation:
            "Pins the bass on scale degree 5 under shifting pre-dominant and dominant upper structures to build maximum pre-chorus tension.",
          emotionalColor: "Coiled, urgent, driving toward release",
          example: "Dm7/G → F/G → G7 → C",
        },
        {
          term: "Hybrid Pop Dominant (IV/5 = V9sus4)",
          formula: "IV triad over scale degree 5 bass",
          explanation:
            "Stacking the IV triad over the 5 bass creates a root-b7-9-11 (V9sus4) dominant without the tritone—delivering smooth, sunlit pop/soul resolution to I.",
          emotionalColor: "Lush, soulful, glossy, optimistic",
          example: "F/G → C (in C), G/A → D (in D), C/D → G (in G)",
        },
      ],
      tables: [
        {
          caption: "Signature Slash-Chord, Line Cliché & Pedal Formulas",
          headers: ["Pattern", "Concrete Symbols", "Bass Contour", "Harmonic Identity / Effect"],
          rows: [
            ["Minor Line Cliché", "Am → Am/G# → Am/G → Am/F# → Fmaj7", "A → G# → G → F# → F", "Chromatic semitone descent; single minor triad shifts mood every bar"],
            ["Major Scale Walkdown", "C → G/B → Am → Am/G → F → C/E → Dm7 → G", "C → B → A → G → F → E → D → G", "Full diatonic descent; blends first inversions and vi4/2 passing 7th"],
            ["Tonic Pedal", "C → F/C → G/C → C", "C → C → C → C", "Anthemic stasis; upper tension floats over an unshakeable home floor"],
            ["Pop-Soul Hybrid Dominant", "F/G → C (or F/G → G7 → C)", "G → C", "F/G = G9sus4 (tritone-free dominant); smooth, soulful lift into tonic"],
          ],
        },
      ],
      examples: [
        {
          id: "ch02-ex10-minor-line-cliche",
          title: "The Minor Chromatic Line Cliché (i → i(maj7) → i7 → i6 → bVI → V7)",
          key: "A",
          mode: "minor",
          tempoBpm: 74,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Minor Tonic", beats: 4, note: "Root A sets the moody center" },
            { roman: "i(maj7)", symbol: "Am/G#", degree: "chromatic", functionTag: "Line Cliché", beats: 4, note: "Bass drops half step A→G# (major 7th tension)" },
            { roman: "i7", symbol: "Am/G", degree: "7", functionTag: "Line Cliché", beats: 4, note: "Bass drops G#→G (minor 7th warmth)" },
            { roman: "i6", symbol: "Am/F#", degree: "chromatic", functionTag: "Line Cliché", beats: 4, note: "Bass drops G→F# (Dorian 6th / F#m7b5 color)" },
            { roman: "bVImaj7", symbol: "Fmaj7", degree: "6", functionTag: "Pre-Dom", beats: 4, note: "Bass lands F#→F; lush emotional release" },
            { roman: "V7", symbol: "E7", degree: "5", functionTag: "Dominant", beats: 4, note: "Bass steps F→E to cycle back to Am" },
          ],
          hookTheoryInsight:
            "This is the ultimate proof that bass motion *is* harmony. Your upper voices barely move from A–C–E for four straight bars, yet the listener feels a complete dramatic arc—from shadow to suspense to heartbreak to release—driven entirely by a 6-note chromatic descent in the bass.",
          voiceLeading:
            "Bass glides chromatically A → G# → G → F# → F → E. Keep C and E ringing on top throughout the first five chords (they are chord tones of Am and Fmaj7 alike), then let C drop a half step to B on E7 while A drops to G#.",
          realSongs: [
            "Led Zeppelin — Stairway to Heaven (iconic intro fingerpicking)",
            "The Beatles — While My Guitar Gently Weeps (verse bass descent)",
            "Rodgers & Hart — My Funny Valentine (jazz standard line cliché)",
            "The Beatles — Michelle (chromatic minor verse)",
          ],
          guitarTip:
            "Fret an A minor triad on the top three strings (x02210 or xx7555). In open position, walk the bass on the D/low E strings: Am (x02210) → Am/G# (4x2210 or xx6555) → Am/G (3x2210 or xx5555) → Am/F# (2x2210 or xx4555) → Fmaj7 (1x3210) → E7 (020100).",
          pianoTip:
            "Hold A4–C5–E5 gently in the right hand across the first four bars while your left hand plays a slow, singing chromatic descent: A2 → G#2 → G2 → F#2 → F2 → E2.",
        },
        {
          id: "ch02-ex11-major-walkdown",
          title: "The Full Major-Scale Walkdown (C → G/B → Am → Am/G → F → C/E → Dm7 → G)",
          key: "C",
          mode: "major",
          tempoBpm: 88,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 2, note: "Bass: C" },
            { roman: "V6", symbol: "G/B", degree: "5", functionTag: "Dominant", beats: 2, note: "Bass: B" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Tonic Sub", beats: 2, note: "Bass: A" },
            { roman: "vi4/2", symbol: "Am/G", degree: "6", functionTag: "Passing 4/2", beats: 2, note: "Bass: G (7th of Am7 passing down)" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Pre-Dom", beats: 2, note: "Bass: F" },
            { roman: "I6", symbol: "C/E", degree: "1", functionTag: "Soft Tonic", beats: 2, note: "Bass: E" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Pre-Dom", beats: 2, note: "Bass: D" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 2, note: "Bass: G turnaround back to C" },
          ],
          hookTheoryInsight:
            "Every single note of the C major scale gets its moment in the bass. Because the ear can predict the next bass step, the progression feels both inevitable and deeply satisfying—like turning the pages of a favorite story.",
          voiceLeading:
            "Bass walks C → B → A → G → F → E → D → G. Notice how the right hand can play a simple counter-melody hovering around E5–D5–C5, letting the descending bass carry all the harmonic propulsion.",
          realSongs: [
            "Procol Harum — A Whiter Shade of Pale (organ bass descent)",
            "Billy Joel — Piano Man (verse progression)",
            "Percy Sledge — When a Man Loves a Woman (soul walkdown)",
            "Bob Marley — No Woman, No Cry (condensed I–V6–vi–IV variation)",
          ],
          guitarTip:
            "Practice this as a smooth fingerstyle etude in C: C (x32010) → G/B (x20033) → Am (x02210) → Am/G (3x2210) → F (133211) → C/E (032010) → Dm7 (xx0211) → G (320003).",
          pianoTip:
            "Play the left hand as a pure descending C major scale (C3 down to D2, then leap up to G2) while keeping the right hand inside a single octave between C4 and C5.",
        },
        {
          id: "ch02-ex12-pedal-hybrid-dominant",
          title: "Tonic Pedal into the F/G Pop-Soul Dominant (I → IV/1 → V/1 → IV/5 → I)",
          key: "C",
          mode: "major",
          tempoBpm: 104,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic Pedal", beats: 4, note: "C bass established" },
            { roman: "IV/1", symbol: "F/C", degree: "4", functionTag: "Tonic Pedal", beats: 4, note: "IV blooms over held C bass" },
            { roman: "V/1", symbol: "G/C", degree: "5", functionTag: "Tonic Pedal", beats: 4, note: "Bright, edgy V-over-1 friction" },
            { roman: "IV/5", symbol: "F/G", degree: "5", functionTag: "V9sus4 Hybrid", beats: 4, note: "Bass finally shifts to G; glossy pop-soul dominant" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm, effortless resolution home" },
          ],
          hookTheoryInsight:
            "Holding C in the bass under F and G builds shimmering, arena-ready anticipation—G/C in particular creates a thrilling Lydian-like rub (B and D against C). When the bass finally moves to G under an F triad (F/G = G9sus4), the tension turns velvety and soulful instead of harsh, floating straight back into C.",
          voiceLeading:
            "Bass stays on C for three bars, then leaps to G and resolves to C. In the right hand, the triads glide smoothly in root/close position: C–E–G → C–F–A → D–G–B → C–F–A → C–E–G.",
          realSongs: [
            "Van Halen — Jump (iconic C → F/C → G/C synth pedal intro)",
            "Toto — Africa (lush IV/5 pop-soul dominant resolutions)",
            "Carole King — You've Got a Friend (classic F/G → C pop-soul cadence)",
            "Stevie Wonder — Ribbon in the Sky (suspended hybrid dominants)",
          ],
          guitarTip:
            "For F/G on guitar, fret 3x3211 (thumb or middle finger on low E 3rd fret, muting the A string) or xx5565 (D–G–B–E strings, or 3x3210 for a chimey open-E G13sus4 color).",
          pianoTip:
            "Keep your right hand playing simple root-position triads (C, F, G, F, C) while your left hand plays solid octaves: C2–C3 for three bars, then G2–G3 on F/G, returning to C2–C3.",
        },
      ],
      commonTraps: [
        "Over-cluttering the right hand during a chromatic line cliché: if the right hand changes chords every bar while the bass walks chromatically, the magic of the single moving line disappears.",
        "Leaving a tonic pedal on for too many bars without rhythmic motion: a static bass needs syncopated right-hand rhythms or rising vocal energy so it feels expectant rather than stuck.",
        "Confusing F/G (G9sus4) with a regular G7: F/G intentionally avoids the leading tone (B). If you want a sharper, more traditional pull into C, follow F/G with a brief G7 (F/G → G7 → C) to let C resolve to B before landing on C.",
      ],
      songwritingMoves: [
        "Build a dark, magnetic verse by writing a sparse vocal melody over a 4-bar minor line cliché (Am → Am/G# → Am/G → Am/F#), then explode into root-position major chords (F → G → C) for the chorus.",
        "Swap your standard V7 chord at the end of a pop or R&B chorus for IV/5 (e.g., F/G in C, G/A in D) whenever the standard dominant feels too 'nursery rhyme' or country-cadence.",
        "Use a dominant pedal (Dm7/G → F/G → G7) across the last 2–4 bars of a pre-chorus to create a rising wave of tension before the chorus drops on root-position I.",
      ],
    },
    {
      id: "ch02-sec05-contrary-motion",
      title: "Contrary Motion & Outer-Voice Counterpoint for Songwriters",
      level: "Advanced",
      hooktheoryRef: "Advanced Songwriting Craft — Outer-Voice Counterpoint",
      summary:
        "Learn how to sculpt bass lines that move in opposition to your vocal melody, transforming ordinary four-chord loops into wide, cinematic arrangements without changing a single chord root.",
      deepDive: [
        "When someone listens to a song, their ear does not process all four or five notes of every chord equally. Psychoacoustically, human hearing locks onto the **outer-voice frame**—the highest pitch (usually the lead vocal melody) and the lowest pitch (the bass line). Everything in between (piano pads, rhythm guitar, synth comps) is experienced primarily as color and warmth. This means that the contrapuntal relationship between your vocal melody and your bass line is the single highest-leverage compositional dial you have.",
        "Between any two voices, there are four possible types of motion: **parallel** (same direction, same interval), **similar** (same direction, different interval), **oblique** (one voice holds steady while the other moves), and **contrary** (the two voices move in opposite directions). While parallel and similar motion can sound punchy in unison riffs, relying on them across a whole chorus makes the track feel narrow—the melody and bass are dragged up and down like a single glued block.",
        "**Contrary motion**—sending the bass *down* by step while the vocal melody climbs *up* (an expanding wedge), or climbing the bass *up* while the vocal melody settles *down* (a converging wedge)—creates instant three-dimensional width. Think of a chorus hook climbing `E → F → G → A` while the bass descends `C → B → A → F` (`C → G/B → Am → F`): as the distance between outer voices opens from a 10th to two full octaves, the listener physically feels the chorus expanding.",
        "You do not need to study 16th-century species counterpoint to apply this immediately. Keep two practical rules on your desk: first, aim for **imperfect consonances (3rds, 6ths, and 10ths)** between your vocal melody and bass on strong beats—they sound infinitely warmer and more independent than octaves or 5ths; second, whenever your melody leaps upward into a chorus climax, check whether inverting the chord underneath lets the bass step *downward* in response. Often, you can turn a tired `I–V–vi–IV` loop into a goosebump-inducing arrangement without changing a single chord root.",
      ],
      concepts: [
        {
          term: "Outer-Voice Frame",
          formula: "Lead Melody (Soprano) + Bass Line (Bass)",
          explanation:
            "The two most audible lines in any arrangement. If the melody and bass sound compelling played alone as a duet, the full arrangement is almost guaranteed to work.",
          emotionalColor: "Structural clarity, instant musical authority",
          example: "Audition your chorus with just vocal + bass guitar before adding pads",
        },
        {
          term: "Contrary Motion (The Expanding Wedge)",
          formula: "Melody ↑ while Bass ↓ (or Melody ↓ while Bass ↑)",
          explanation:
            "Moving the bass opposite the vocal contour maximizes harmonic width and independence, making emotional peaks feel physically larger.",
          emotionalColor: "Cinematic, expansive, breathtaking lift",
          example: "Melody climbs G→A→B→C while bass descends G→F#→E→D (G → D/F# → Em → G/D)",
        },
        {
          term: "Oblique Motion",
          formula: "One voice holds steady while the other moves",
          explanation:
            "Holding a bass pedal while the melody climbs (or holding a long belted vocal note while the bass walks underneath) spotlights the moving voice.",
          emotionalColor: "Focused, hypnotic, dramatic tension",
          example: "Vocal sustains E5 while bass walks A → G# → G → F# (minor line cliché)",
        },
        {
          term: "Imperfect Consonances (3rds, 6ths & 10ths)",
          formula: "Target intervals of 3rd, 6th, or 10th between bass & vocal",
          explanation:
            "Unlike hollow octaves or rigid 5ths, 3rds, 6ths, and 10ths define the chord's major/minor quality with just two notes and keep the bass sounding like an independent partner.",
          emotionalColor: "Warm, lush, balanced, self-sufficient",
          example: "Vocal sings G4 over B2 in G/B (a lush 6th/13th) or B4 over G2 (a 10th)",
        },
      ],
      tables: [
        {
          caption: "The Four Types of Outer-Voice Motion (Melody vs. Bass)",
          headers: ["Motion Type", "Direction", "Sonic Effect", "Best Songwriting Use"],
          rows: [
            ["Contrary", "Opposite (↑ vs. ↓)", "Maximum width, independence, and emotional lift", "Chorus climaxes, bridge peaks, and expanding hooks"],
            ["Oblique", "One static, one moving", "Spotlights the moving line; builds suspense", "Pedal-point intros, belted sustained vocal notes over walking bass"],
            ["Similar", "Same direction, different interval", "Cohesive forward drive with moderate width", "Everyday verse transitions and melodic pickups"],
            ["Parallel", "Same direction, same interval", "Tight, unified; parallel 3rds/6ths are sweet, parallel 5ths/8ves fuse voices", "Unison rock riffs (8ves/5ths) or lush duet lines (3rds/6ths)"],
          ],
        },
      ],
      examples: [
        {
          id: "ch02-ex13-cinematic-wedge",
          title: "Cinematic Wedge: Rising Hook Over Descending Bass",
          key: "G",
          mode: "major",
          tempoBpm: 78,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 4, note: "Bass: G · Melody starts low on B4" },
            { roman: "V6", symbol: "D/F#", degree: "5", functionTag: "Dominant 6", beats: 4, note: "Bass steps ↓ to F# · Melody climbs to C5/D5" },
            { roman: "vi", symbol: "Em", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Bass steps ↓ to E · Melody climbs to E5" },
            { roman: "I6/4", symbol: "G/D", degree: "1", functionTag: "Passing Bass", beats: 4, note: "Bass steps ↓ to D · Melody crests on G5" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Bass steps ↓ to C · Wide two-octave bloom" },
            { roman: "I6", symbol: "G/B", degree: "1", functionTag: "Soft Tonic", beats: 4, note: "Bass steps ↓ to B · Melody gently descends" },
            { roman: "ii7", symbol: "Am7", degree: "2", functionTag: "Pre-Dom", beats: 4, note: "Bass steps ↓ to A · Converges toward cadence" },
            { roman: "V", symbol: "D", degree: "5", functionTag: "Dominant", beats: 4, note: "Bass lands on D · Sets up next chorus cycle" },
          ],
          hookTheoryInsight:
            "Every chord here is 100% diatonic to G major—not a single borrowed chord or exotic extension—yet it sounds like a movie score. Why? Because as the bass marches steadily down the G major scale (G → F# → E → D → C → B → A), the melody climbs upward against it, prying the outer voices open like a camera zooming out over a landscape.",
          voiceLeading:
            "Outer-voice wedge expands from a 10th (G2–B4) through F#2–D5, E2–E5, and D2–G5 to a vast C2–G5 / E5 bloom, then relaxes back inward through B2–D5 and A2–C5 into D2–A4.",
          realSongs: [
            "Coldplay — Fix You (organ/bass descending under rising vocal)",
            "Leonard Cohen — Hallelujah (stepwise bass counterpoint in verses)",
            "The Beach Boys — God Only Knows (masterclass in outer-voice counterpoint)",
            "Radiohead — No Surprises (melodic bass independence)",
          ],
          guitarTip:
            "Use your thumb or index finger on the low E string to walk the bass down: G (320033) → D/F# (200232) → Em (022000) → G/D (xx0033) → C (x32010) → G/B (x20033) → Am7 (x02010) → D (xx0232).",
          pianoTip:
            "Practice just the two outer lines first—left hand descending G3 → F#3 → E3 → D3 → C3 → B2 → A2 → D2 while right hand climbs B4 → D5 → E5 → G5—before filling in any middle chord tones.",
        },
        {
          id: "ch02-ex14-revoiced-static-loop",
          title: "Re-Voicing a Static Loop with Bass Counterpoint",
          key: "C",
          mode: "major",
          tempoBpm: 90,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Same roots as C–G–Am–F, upgraded bass" },
            { roman: "V6", symbol: "G/B", degree: "5", functionTag: "Dominant 6", beats: 4, note: "Bass glides C→B opposite a rising vocal" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Bass settles B→A" },
            { roman: "V4/2", symbol: "G7/F", degree: "5", functionTag: "Dominant 4/2", beats: 2, note: "Quick 2-beat pickup drops bass to F" },
            { roman: "I6", symbol: "C/E", degree: "1", functionTag: "Soft Tonic", beats: 2, note: "Resolves F→E seamlessly" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Steps E→F for warm pre-dominant arrival" },
            { roman: "I6/4", symbol: "C/G", degree: "5", functionTag: "Cadential 6/4", beats: 2, note: "Holds tension over dominant bass G" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 2, note: "Resolves suspension before looping to C" },
          ],
          hookTheoryInsight:
            "This progression combines every single tool from Chapter 2—first inversion (`G/B`, `C/E`), third-inversion dominant (`G7/F`), and a cadential 6/4 (`C/G → G`)—to turn a plain `I–V–vi–IV` skeleton into an 8-bar narrative that never repeats the same bass gesture twice.",
          voiceLeading:
            "Bass forms a complete melodic composition of its own: C → B → A → F → E → F → G → G. Notice how the final four beats (E → F → G) climb back up toward the loop point, creating natural contrary motion if your vocal melody drops down at the end of the chorus.",
          realSongs: [
            "The Beatles — Let It Be (bass-driven re-voicing of Axis harmony)",
            "Taylor Swift — All Too Well (inverted bridge/chorus bass lifts)",
            "Lewis Capaldi — Someone You Loved (piano bass-line counterpoint)",
          ],
          guitarTip:
            "Keep your strumming gentle and aim your pick at the lowest bass string on beat 1 of each chord so every bass step (C→B→A→F→E→F→G) reads clearly in the mix.",
          pianoTip:
            "Play the entire left-hand bass line in single notes or soft octaves with legato pedaling, refreshing the pedal cleanly on every bass change so adjacent steps (like F→E and E→F) never blur together.",
        },
      ],
      commonTraps: [
        "Mirroring the vocal melody in the bass (parallel octaves): if the singer leaps C → G and the bass also leaps C → G on the exact same beat, the two voices fuse together and the mix suddenly sounds thin.",
        "Writing busy, cluttered bass melodies that compete with a dense verse vocal: use oblique motion (sustained pedal notes) when the vocal is rapid, and save active contrary bass lines for long vocal notes or spaces between lyrics.",
        "Forgetting to check the two-voice reduction: always mute your pads and rhythm guitars for 30 seconds and listen strictly to vocal + bass—any clunky bass leap will jump out immediately.",
      ],
      songwritingMoves: [
        "Run the 'Vocal + Bass Solo Test' on your chorus: mute every chordal instrument and listen only to the lead vocal and bass line. Wherever they move in clunky parallel leaps, invert the chord to create contrary or stepwise bass motion.",
        "When your chorus melody hits its highest belted note, drop the bass *down* a step (e.g., into V6, vi, or IV) instead of climbing up with the singer—the opposing wedge makes the high note feel effortless and huge.",
        "Use a Verse-vs-Chorus bass contrast: keep the verse bass static or oblique (pedal points), then unleash a sweeping descending bass walkdown when the chorus hits.",
      ],
    },
  ],
  drills: [
    {
      title: "Drill 1: Turn a Static 4-Chord Loop into a Full Scale Walkdown",
      prompt:
        "Load the C major walkdown into the Studio arrangement and audition it against root-position C → G → Am → F. Notice how G/B (V6), Am/G (vi4/2), and C/E (I6) turn four separate blocks into one unbroken 8-bar descending bass melody. Then write a 4-bar vocal melody that climbs upward from E4 to C5 against the descending bass.",
      targetProgression: "C G/B Am Am/G F C/E Dm7 G",
      checkYourself:
        "Does your bass line descend cleanly through every scale degree (C→B→A→G→F→E→D→G)? Does your melody move mostly in contrary motion (climbing while the bass descends) and land on 3rds, 6ths, or 10ths on strong beats?",
    },
    {
      title: "Drill 2: Build a Cadential 6/4 Chorus Cliffhanger",
      prompt:
        "Load this 4-bar ballad cadence in C major. Place C/G on the strong downbeat of Bar 2 and G7 on beat 3 (or Bar 3) so the 6th (E) and 4th (C) above the G bass resolve down by step to D and B before landing on root-position C.",
      targetProgression: "F C/G G7 C",
      checkYourself:
        "Can you hear C/G functioning as a suspended dominant rather than a relaxed tonic? Do your upper voices step smoothly E→D and C→B while the G bass stays rock-solid underneath?",
    },
    {
      title: "Drill 3: Trigger the V4/2 → I6 Gospel Lift",
      prompt:
        "Load this C major progression and focus your ear on the transition from G7/F (V4/2) to C/E (I6). Because the chordal 7th (F) is in the bass, feel how magnetically it pulls down a half step to E before stepping right back up into F (IV).",
      targetProgression: "C G7/F C/E F Dm7 G7 C",
      checkYourself:
        "Did G7/F resolve its bass down by half step to C/E rather than jumping to root-position C? Try singing a melody that holds G across the first three chords to hear oblique motion in action.",
    },
    {
      title: "Drill 4: Write a Minor Chromatic Line Cliché Verse",
      prompt:
        "Load this A minor chromatic descent and loop it at a slow ballad tempo (70–78 BPM). Keep your right-hand piano voicing or upper guitar strings anchored on A–C–E for the first four bars while letting the chromatic bass (A → G# → G → F# → F → E) do all the storytelling.",
      targetProgression: "Am Am/G# Am/G Am/F# Fmaj7 E7",
      checkYourself:
        "Can you hear each half-step drop shift the mood from brooding (Am) to noir suspense (Am/G#) to warm reflection (Am/G) to bittersweet Dorian lift (Am/F#) before resolving onto Fmaj7?",
    },
  ],
};
