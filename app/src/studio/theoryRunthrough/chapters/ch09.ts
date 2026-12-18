import type { TheoryChapter } from "../types.ts";

export const chapter09: TheoryChapter = {
  id: "ch09-jazz-chromatic",
  number: 9,
  title: "Jazz Reharmonization, Substitutions & Chromatic Systems",
  subtitle: "Tritone gravity, altered upper structures, augmented sixth wedges, Barry Harris 6th-diminished motion, negative harmony, and Neo-Riemannian film scoring",
  levelRange: "Advanced → Masterclass",
  estimatedMinutes: 45,
  accentColor: "#c026d3",
  hooktheoryScope: "Beyond Hooktheory II · Jazz & Post-Tonal Harmony",
  overview:
    "Once you master diatonic harmony, secondary dominants, and modal mixture, the remaining frontier of Western harmony is chromaticism—and it is far less mysterious than textbooks make it look. Every system in this chapter—jazz tritone substitutions, altered dominants, classical augmented sixth chords, Barry Harris's 6th-diminished gospel movement, negative harmony, and Neo-Riemannian film-score transformations—runs on the same two physical engines: half-step voice-leading gravity and symmetrical pitch-space reflections. Learn those engines from first principles and you can reharmonize any melody on demand, seamlessly bridging jazz, classical, neo-soul, and cinematic scoring.",
  keyTakeaways: [
    "Tritone substitution (bII7 for V7) works because two dominant 7th chords a tritone apart share the exact same 3rd and b7th guide tones in swapped roles, turning a fifths bass leap into a smooth chromatic slide.",
    "Altered dominants (V7alt) and tritone substitutions (bII7) are two sides of the same pitch collection: G7alt contains the full upper structure of Db7, doubling half-step gravity into every note of the tonic triad.",
    "Classical augmented sixth chords (It+6, Fr+6, Ger+6) pinch the dominant from both sides via outward semitone expansion (b6 → 5 and #4 → 5)—and Ger+6 is enharmonically identical to jazz's bVI7 (the tritone sub of V/V).",
    "Barry Harris's 8-note 6th-diminished scale (major + b6) partitions every scale tone into alternating C6 and Bdim7 block chords, unlocking fluid gospel, jazz, and neo-soul passing motion.",
    "Negative harmony reflects the Circle of Fifths across the tonic-dominant axis, transforming authentic V7 → I tension into warm, bittersweet plagal iv6 → I gravity.",
    "Neo-Riemannian P, L, and R transformations move between triads by shifting a single voice by 1 or 2 semitones, letting you traverse distant keys with zero dominant chords."
  ],
  sections: [
    // =========================================================================
    // SECTION 1: TRITONE SUBSTITUTION & CHROMATIC ii-V CHAINS
    // =========================================================================
    {
      id: "ch09-s1-tritone-sub",
      title: "Tritone Substitution (bII7) & Chromatic ii–V Chains",
      level: "Advanced",
      hooktheoryRef: "Beyond Hooktheory II · Chromatic Dominant Substitution",
      summary:
        "Replace any dominant 7th chord with the dominant 7th a tritone away (bII7 for V7). The tritone guide tones stay locked in place while the bass glides down by a single semitone.",
      deepDive: [
        "Why does a dominant 7th chord pull so violently toward its tonic? Not because of its root, and not because of its 5th—those are stable pillars. The entire magnetic charge of G7 (G–B–D–F) lives inside the tritone formed between its 3rd (B, scale degree 7) and its minor 7th (F, scale degree 4). B wants to climb a half-step to C; F wants to fall a half-step to E. Because the tritone divides the 12-tone octave cleanly in half (6 semitones up, 6 semitones down), inverting it produces the exact same interval.",
        "That mathematical symmetry creates the most famous substitution in jazz: Db7 (Db–F–Ab–Cb). Respelling Cb as B reveals the secret—Db7 contains the exact same F and B tritone as G7, just with their jobs swapped. What was the 3rd of G7 (B) becomes the b7th of Db7 (Cb); what was the b7th of G7 (F) becomes the 3rd of Db7 (F). Your ear still gets the identical inward half-step resolution (B → C and F → E), so the functional gravity toward Cmaj7 never weakens for a millisecond.",
        "What changes is the bass line and upper color. In a standard ii–V–I (Dm7 → G7 → Cmaj7), the bass leaps by fourths and fifths (D → G → C). Swap G7 for Db7 and the bass becomes a velvet chromatic descent: D → Db → C. Meanwhile, Db and Ab—which are the root and 5th of Db7—act like exotic b5 and b9 colors against the implied G7 harmony, injecting instant late-night sophistication without breaking functional clarity.",
        "Once you internalize bII7, two massive songwriting doors swing open. First, you can pair Db7 with its own related ii chord (Abm7 → Db7 → Cmaj7), creating a lush chromatic ii–V that sidesteps into the tonic from a half-step above. Second, you can apply tritone substitution to any secondary dominant in a progression—turning a standard diatonic turnaround like Em7 → A7 → Dm7 → G7 → Cmaj7 into a sleek chromatic cascade (Em7 → Eb7 → Dm7 → Db7 → Cmaj7) where every single chord slides down by half-step."
      ],
      concepts: [
        {
          term: "Tritone Guide-Tone Axis",
          formula: "G7 (3rd=B, b7=F) ↔ Db7 (3rd=F, b7=Cb/B)",
          explanation:
            "Two dominant 7th chords whose roots lie 6 semitones (a tritone) apart share the exact same 3rd and 7th in reversed roles, making them functionally interchangeable.",
          emotionalColor: "Sleek, smoky, urban, effortlessly resolved",
          example: "Dm7 → Db7 → Cmaj7 in C major"
        },
        {
          term: "Chromatic Bass Slide (bII7 → I)",
          formula: "Scale degrees 2 → b2 → 1 in the bass",
          explanation:
            "Replacing V7 with bII7 converts a 5–1 bass drop into a b2–1 semitone descent, giving cadences a gliding, gravity-fed inevitability.",
          emotionalColor: "Buttery, intimate, noir-lounge smoothness",
          example: "Dm9 → Db9 → Cmaj9"
        },
        {
          term: "Related ii Pairing (bvi7 → bII7 → I)",
          formula: "Abm7 → Db7 → Cmaj7",
          explanation:
            "Preceding a tritone sub with a minor 7th chord a fifth above it (its own ii) turns a single chromatic chord into a full-bar harmonic sidestep.",
          emotionalColor: "Dreamy, floating, cinematic jazz lift",
          example: "Cmaj7 → Abm7 → Db7 → Cmaj7"
        },
        {
          term: "Chromatic ii–V Chains (Backcycling)",
          formula: "iii7 → bIII7 → ii7 → bII7 → I",
          explanation:
            "Applying tritone subs to secondary dominants in a Circle-of-Fifths turnaround produces a continuous descending chromatic bass line.",
          emotionalColor: "Sophisticated, forward-driving, classic Broadway/jazz",
          example: "Em7 → Eb7 → Dm7 → Db7 → Cmaj7"
        }
      ],
      tables: [
        {
          caption: "Tritone Substitution Guide-Tone Swap: G7 vs. Db7 Resolving to Cmaj7",
          headers: ["Voice Role", "Original V7 (G7)", "Tritone Sub bII7 (Db7)", "Resolution in Cmaj7", "Half-Step Motion"],
          rows: [
            ["Root / Bass", "G (5)", "Db (b2)", "C (1)", "Db → C (down 1 semitone)"],
            ["Guide Tone A", "B (3rd of G7)", "Cb / B (b7 of Db7)", "C (1) or B (maj7)", "B → C (up 1) or hold B"],
            ["Guide Tone B", "F (b7 of G7)", "F (3rd of Db7)", "E (3rd of Cmaj7)", "F → E (down 1 semitone)"],
            ["Fifth / Color", "D (5th of G7)", "Ab (5th of Db7 = b9 of G7)", "G (5th of Cmaj7)", "Ab → G (down 1 semitone)"]
          ]
        }
      ],
      examples: [
        {
          id: "ch09-ex1-classic-tritone-iivi",
          title: "The Velvet Chromatic ii–bII7–I",
          key: "C",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "ii9", symbol: "Dm9", degree: "2", functionTag: "Predominant", beats: 4, note: "F and C set up smooth inner voices" },
            { roman: "bII9", symbol: "Db9", degree: "chromatic", functionTag: "Tritone Sub", beats: 4, note: "Shares F & B(Cb) with G7; Eb adds 9th sheen" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic", beats: 4, note: "Db→C, F→E, Ab→G all resolve by semitone" },
            { roman: "I6", symbol: "C6", degree: "1", functionTag: "Tonic Rest", beats: 4, note: "Warm vintage jazz settling point" }
          ],
          hookTheoryInsight:
            "Your ear expects G7 after Dm9, so Db9 triggers a split-second flash of surprise—then immediately melts into Cmaj9 with even tighter voice leading than V7.",
          voiceLeading:
            "Every single voice drops by a half-step from Db9 to Cmaj9: bass Db → C, 3rd F → E, 5th Ab → G, 9th Eb → D, while the 7th Cb (B) holds as a common tone into Cmaj9's major 7th.",
          realSongs: [
            "Antônio Carlos Jobim – The Girl from Ipanema (bII7 into the tonic turnaround)",
            "Duke Ellington – Satin Doll (chromatic bII7 substitutions on the bridge)",
            "Radiohead – Subterranean Homesick Alien (chromatic dominant slide feel)",
            "Frank Sinatra – Fly Me to the Moon (standard jazz reharmonization ending)"
          ],
          guitarTip:
            "Use shell voicings on strings 6–4–3: Dm7 (x-5-x-5-6-x) → Db7 (x-4-x-4-6-x) → Cmaj7 (x-3-x-4-5-x). Notice your ring/pinky finger barely moves while the index walks straight down frets 5–4–3.",
          pianoTip:
            "Keep the right hand on rootless guide tones: F–A–C–E (Dm9) → F–Ab–B–Eb (Db9) → E–G–B–D (Cmaj9). Almost every finger shifts down a single half-step."
        },
        {
          id: "ch09-ex2-chromatic-turnaround",
          title: "All-Chromatic Turnaround (iii7 → bIII7 → ii7 → bII7 → I)",
          key: "C",
          mode: "major",
          tempoBpm: 112,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 2 },
            { roman: "iii7", symbol: "Em7", degree: "3", functionTag: "Tonic Prolong.", beats: 2, note: "Starts the chromatic cascade on E" },
            { roman: "bIII7", symbol: "Eb7", degree: "chromatic", functionTag: "Tritone Sub / ii", beats: 2, note: "Substitutes for A7 (V7/ii)" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 2, note: "Bass slides Eb → D" },
            { roman: "bII7", symbol: "Db7", degree: "chromatic", functionTag: "Tritone Sub", beats: 2, note: "Substitutes for G7 (V7)" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 6, note: "Clean landing on C after 4 half-steps down" }
          ],
          hookTheoryInsight:
            "A plain I–vi–ii–V turnaround can sound predictable after two choruses. Replacing both A7 and G7 with their tritone twins turns the turnaround into an irresistible downward staircase.",
          voiceLeading:
            "The bass walks straight down E → Eb → D → Db → C. Meanwhile, the 3rd-and-7th guide-tone pair inside each chord slides down in parallel chromatic half-steps: (G–D) → (G–Db) → (F–C) → (F–B) → (E–B).",
          realSongs: [
            "Tadd Dameron – Lady Bird (classic turnaround blueprint)",
            "Stevie Wonder – Overjoyed (chromatic descending chord planing into cadence)",
            "Bill Evans – Waltz for Debby (cascading chromatic dominant turnarounds)"
          ],
          guitarTip:
            "Play root-7-3 voicings on the A, D, and G strings: Em7 (x-7-5-7-x-x), Eb7 (x-6-5-6-x-x), Dm7 (x-5-3-5-x-x), Db7 (x-4-3-4-x-x), Cmaj7 (x-3-2-4-x-x).",
          pianoTip:
            "Play the root in the left hand and just the 3rd + 7th in the right hand—watch how only one note moves on every chord change, creating silk-smooth jazz comping."
        },
        {
          id: "ch09-ex3-related-ii-tritone",
          title: "The Related-ii Sidestep (Abm7 → Db7 → Cmaj7)",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic", beats: 4 },
            { roman: "bvi7", symbol: "Abm7", degree: "chromatic", functionTag: "Related ii", beats: 2, note: "Borrows the ii of Db major" },
            { roman: "bII9", symbol: "Db9", degree: "chromatic", functionTag: "Tritone Sub", beats: 2, note: "Resolves down by half-step to C" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic", beats: 4, note: "Tonic feels newly luminous after the flat-side detour" }
          ],
          hookTheoryInsight:
            "Dropping into Abm7 feels like teleporting to a distant flat key, yet two beats later Db9 snaps you home to Cmaj9 so naturally that listeners swear it was always in C.",
          voiceLeading:
            "From Cmaj9 to Abm7, the top note B becomes Cb (common tone!) and E drops to Eb. Then Abm7 → Db9 moves Gb → F (7th to 3rd), and Db9 → Cmaj9 resolves every voice down by semitone.",
          realSongs: [
            "Jerome Kern – All the Things You Are (chromatic ii–V reharmonization)",
            "Billy Strayhorn – Lush Life (side-slipping chromatic ii–V pairs)",
            "Laufey – From the Start (bossa-jazz chromatic ii–V color)"
          ],
          guitarTip:
            "Slide a single minor-7th barre shape (Abm7 at fret 4) into Db9 (x-4-3-4-4-x), then shift the whole hand one fret down to Cmaj9 (x-3-2-4-3-x).",
          pianoTip:
            "Voice Abm7 as Ab | Gb–B–Eb, move only Gb → F for Db9 (Db | F–B–Eb), then drop everything one half-step to C | E–B–D (holding B on top the entire time!)."
        }
      ],
      commonTraps: [
        "Forgetting melody clashes: if your vocal melody holds a natural 5th (G) or natural 2nd (D) over V7, swapping in Db7 creates a harsh b5 (G vs Db) or b9 (D vs Db) rub—use bII7 when the melody sits on 1, 3, 7, b9, or #9, or voice the clash intentionally as an altered tension.",
        "Over-substituting every V7 in a song: if every cadence slides down chromatically, you lose the heroic lift of a true fifths-based V → I. Save bII7 for final choruses, bridges, or turnarounds.",
        "Playing a standard natural-5th Db major triad without the b7 (B/Cb): without the tritone guide tones (F and B), Db → C sounds like a Phrygian bII → I modal cadence rather than a dominant tritone substitution."
      ],
      songwritingMoves: [
        "Chorus-2 Upgrade: Keep Dm7 → G7 → Cmaj7 in Verse 1, then swap G7 for Db9 in Verse 2 or the bridge return so the song feels like it just stepped into a dimly lit jazz club.",
        "Melody-Led Reharm: Whenever your melody holds the 7th or 3rd of the key (B or E in C) over a turnaround bar, test Abm7 → Db7 underneath—both notes sit inside Db9/#11 like velvet.",
        "Fake-Out Ending: At the final chorus, delay the tonic by looping Dm7 → Db7 → Cmaj7 → Abm7 → Db7 → Cmaj9 for a cinematic tag."
      ]
    },

    // =========================================================================
    // SECTION 2: ALTERED DOMINANTS & CHROMATIC TENSION RESOLUTION
    // =========================================================================
    {
      id: "ch09-s2-altered-dominants",
      title: "Altered Dominants & Chromatic Tension Resolution",
      level: "Advanced",
      hooktheoryRef: "Beyond Hooktheory II · Upper-Structure Tension",
      summary:
        "Alter the 5th and 9th of V7 (b9, #9, b5/#11, #5/b13) to surround every note of the tonic chord with half-step gravity—and discover why V7alt is literally the dark mirror of bII7.",
      deepDive: [
        "A plain G7 chord has two half-step pulls into C: B → C and F → E. Its other two notes—G (the root) and D (the 5th)—are comparatively polite. An altered dominant (V7alt) asks a ruthless question: what if EVERY non-guide tone in the chord were nudged a half-step off-center so that virtually every voice in the chord pulls by semitone into the tonic triad?",
        "There are exactly four altered tensions on a dominant 7th chord: b9 (Ab), #9 (A#/Bb), b5/#11 (Db), and #5/b13 (D#/Eb). Watch what happens when you stack them above G's tritone (B and F) and resolve to Cmaj7 or Cm9: Ab (b9) falls a semitone to G; Bb (#9) falls to A or slides up to B/resolves to the minor 3rd of Cm; Db (b5) falls to C; and Eb (b13) falls to D (the 9th of C) or resolves upward as D# (#5) into E (the 3rd of C). Instead of two magnetic voices pulling home, you now have four or five simultaneous half-step resolutions.",
        "Here is the masterclass revelation that unifies Section 1 and Section 2: collect all seven notes of G7alt—G, Ab (b9), Bb (#9), B (3), Db (b5), Eb (b13), F (b7). That 7-note scale is the 7th mode of Ab Melodic Minor (the Altered or Super-Locrian scale). Now reorder those exact same seven notes starting on Db: Db, Eb, F, G, Ab, Bb, Cb(B). That is Db Lydian Dominant—the exact scale of the tritone substitution Db7! In other words, G7alt is simply Db7's upper structure played over a G bass.",
        "This gives songwriters and arrangers a cheat code for instant lush voicings without memorizing scary chord charts: to play an authentic, pro-grade G7alt on piano or guitar, just put G in the bass (with B and F in the middle) and play a Db major triad (Db–F–Ab = b5, b7, b9) or an Eb major triad (Eb–G–Bb = b13, 1, #9) on top. Those polychordal upper structures sound rich, clear, and singable even when the underlying harmony is maximally tense."
      ],
      concepts: [
        {
          term: "The Four Altered Tensions",
          formula: "b9, #9, b5 (#11), #5 (b13)",
          explanation:
            "Every 5th and 9th is displaced by one semitone up or down, surrounding the tonic triad's 1st, 3rd, and 5th with chromatic gravity from both sides.",
          emotionalColor: "Dark, bittersweet, aching, noir tension",
          example: "G7alt (G–B–F + Ab, Bb, Db, Eb) → Cm9 or Cmaj9"
        },
        {
          term: "Altered Scale (Super-Locrian)",
          formula: "7th mode of Melodic Minor: 1 – b2 – #2 – 3 – b5 – b6 – b7",
          explanation:
            "For G7alt, play Ab Melodic Minor starting on G (G–Ab–Bb–B–Db–Eb–F). Every single scale tone is either a guide tone or an altered tension.",
          emotionalColor: "Sinister, sinuous, jazz-ballad depth",
          example: "Ab melodic minor over G7alt"
        },
        {
          term: "Tritone-Sub Upper-Structure Mirror",
          formula: "Db triad / G bass = G7(b5, b9) · Eb triad / G bass = G7(#9, b13)",
          explanation:
            "Because G7alt and Db7 share the exact same 7-note pitch collection, stacking Db or Eb triads over a G bass builds effortless altered voicings.",
          emotionalColor: "Cinematic, modern-jazz, Steely Dan / Glasper clarity",
          example: "Dm9 → Db/G → Cmaj9"
        },
        {
          term: "Minor ii–V7alt–i Resolution",
          formula: "ii°7 (m7b5) → V7alt → i(m9)",
          explanation:
            "Altered dominants feel especially native in minor keys because b9 (Ab) and b13 (Eb) are already diatonic to C minor—turning chromatic tension into dark home-key storytelling.",
          emotionalColor: "Melancholic, dramatic, classic jazz-minor resolution",
          example: "Dm7b5 → Gaug (V7alt) → Cm9"
        }
      ],
      tables: [
        {
          caption: "Altered Dominant Tensions on G7alt: Tritone Mirror & Half-Step Targets",
          headers: ["Altered Tension", "Note in G7alt", "Role inside Db7", "Target in Cmaj9", "Target in Cm9"],
          rows: [
            ["b9", "Ab", "5th of Db7", "G (5th) — down 1 semitone", "G (5th) — down 1 semitone"],
            ["#9", "A# / Bb", "6th / 13th of Db7", "B (maj7) or A (6th)", "Bb (b7) — common tone"],
            ["b5 / #11", "Db", "Root of Db7", "C (root) — down 1 semitone", "C (root) — down 1 semitone"],
            ["#5 / b13", "D# / Eb", "9th of Db7", "E (3rd) up 1, or D (9th) down 1", "Eb (b3) — common tone"]
          ]
        }
      ],
      examples: [
        {
          id: "ch09-ex4-minor-ii-valt-i",
          title: "Noir Minor ii–V7alt–i (With b13/#5 Tension)",
          key: "C",
          mode: "minor",
          tempoBpm: 78,
          chords: [
            { roman: "ii°7", symbol: "Dm7b5", degree: "2", functionTag: "Minor Predom", beats: 4, note: "Ab (b5) introduces minor-key darkness" },
            { roman: "V7alt", symbol: "Gaug", degree: "5", functionTag: "Altered Dom", beats: 4, note: "D#/Eb (#5/b13) pulls straight into Eb of Cm9" },
            { roman: "i9", symbol: "Cm9", degree: "1", functionTag: "Minor Tonic", beats: 4, note: "Rich, brooding resolution with D on top" },
            { roman: "i6", symbol: "Cm6", degree: "1", functionTag: "Tonic Color", beats: 4, note: "Dorian A natural brightens the tail" }
          ],
          hookTheoryInsight:
            "A clean G7 into Cm can sound stiffly classical; altering the 5th to Eb (b13) previews the minor 3rd of Cm early, making the dominant ache with minor-key longing before it even resolves.",
          voiceLeading:
            "From Dm7b5 (D–F–Ab–C) to G7alt (G–B–F–Eb), C drops to B while Ab holds (as b9) or moves to G, and Eb enters to stay locked as the minor 3rd of Cm9.",
          realSongs: [
            "Joseph Kosma – Autumn Leaves (textbook minor ii–V7alt–i)",
            "Thelonious Monk – 'Round Midnight (drenched in b9 and b13 dominants)",
            "Kenny Dorham – Blue Bossa (classic minor turnaround)",
            "Amy Winehouse – Back to Black (dark minor dominant tension)"
          ],
          guitarTip:
            "Play Dm7b5 (x-5-6-5-6-x) → G7#5/Gaug shape (3-x-3-4-4-x, keeping F on the D string and Eb on the B string) → Cm9 (x-3-1-3-3-x).",
          pianoTip:
            "Left hand plays roots (D → G → C); right hand plays F–Ab–C (Dm7b5) → F–Ab–B–Eb (G7alt) → Eb–G–Bb–D (Cm9). Notice Ab and Eb glide straight down into G and D."
        },
        {
          id: "ch09-ex5-polychord-tritone-alt",
          title: "The Polychordal Upper-Structure Cheat (Db/G = G7alt)",
          key: "C",
          mode: "major",
          tempoBpm: 86,
          chords: [
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic", beats: 4 },
            { roman: "ii9", symbol: "Dm9", degree: "2", functionTag: "Predominant", beats: 4 },
            { roman: "V7alt", symbol: "Db/G", degree: "5", functionTag: "Upper-Struct Alt", beats: 4, note: "Db triad over G bass = G7(b5, b9)" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic", beats: 4, note: "Every note of Db triad drops 1 semitone into C!" }
          ],
          hookTheoryInsight:
            "Stacking a clean major triad (Db) over a bass note a tritone away (G) gives you the razor-sharp clarity of a pop triad with the exotic gravity of a master-level jazz altered chord.",
          voiceLeading:
            "The entire right-hand Db major triad (Db–F–Ab) moves down by a single parallel half-step to C major (C–E–G) while the bass resolves G → C.",
          realSongs: [
            "Herbie Hancock – Dolphin Dance (signature upper-structure dominants)",
            "Steely Dan – Aja (polychordal slash-dominant voicings)",
            "Robert Glasper – Afro Blue (neo-soul upper-structure reharms)"
          ],
          guitarTip:
            "Fret a G on the low E string (3rd fret) with your thumb or middle finger, and play a mini Db triad on strings 4–3–2 (x-x-3-1-2-x) — then drop that top triad straight into Cmaj7 (x-3-2-0-0-x).",
          pianoTip:
            "Left hand plays G (or G + F for the full tritone); right hand plays a bright root-position Db–F–Ab triad, then glides down one half-step to C–E–G (or B–D–E–G for Cmaj9)."
        },
        {
          id: "ch09-ex6-major-alt-turnaround",
          title: "Bittersweet Major Ballad Turnaround (V7alt/ii → V7alt)",
          key: "C",
          mode: "major",
          tempoBpm: 72,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4 },
            { roman: "V7alt/ii", symbol: "Aaug", degree: "chromatic", functionTag: "Altered Sec. Dom", beats: 4, note: "F (#5/b13 of A) previews the 3rd of Dm9" },
            { roman: "ii9", symbol: "Dm9", degree: "2", functionTag: "Predominant", beats: 4 },
            { roman: "V7alt", symbol: "G7", degree: "5", functionTag: "Altered Dom", beats: 4, note: "Voice with b9 (Ab) and b13 (Eb) into Cmaj7" }
          ],
          hookTheoryInsight:
            "When a secondary dominant aims at a minor chord (like A7 → Dm9), altering its 5th to F (b13) and 9th to Bb (b9) makes it dramatically smoother because both altered notes belong to D minor.",
          voiceLeading:
            "From Cmaj7 (E–G–B) to A7alt (C#–G–Bb–F), G holds as a common tone, E drops to C#/F enters, and both Bb → A and C# → D lock tightly into Dm9.",
          realSongs: [
            "Victor Young – Stella by Starlight (altered secondary dominants into minor targets)",
            "Stevie Wonder – Golden Lady (rich altered-dominant ballad phrasing)",
            "Bill Evans – Blue in Green (contemplative altered upper structures)"
          ],
          guitarTip:
            "On A7alt, play x-0-5-6-6-x (G, C#, F) — it looks tiny on the fretboard, sounds enormous, and resolves effortlessly to Dm9 (x-5-3-5-5-x).",
          pianoTip:
            "Always remember the minor-target rule: whenever V7 resolves to a minor chord (like A7 → Dm or E7 → Am), reach for b9 and b13 automatically—they are already in the target chord's scale."
        }
      ],
      commonTraps: [
        "Mixing natural 5th or natural 9th with altered tensions in the same register: playing D natural right next to Db (b5) or Eb (#5) creates muddy clutter instead of clear chromatic pull.",
        "Using altered dominants over a bright, cheerful pop melody sitting on scale degree 2 or 6: altered chords pull the emotional temperature sharply darker—match them to yearning, nostalgic, or dramatic lyrics.",
        "Leaving out the 3rd and b7th guide tones: if you play only the altered upper extensions without B and F on G7alt, the chord loses its dominant backbone and sounds like an unrelated chord."
      ],
      songwritingMoves: [
        "The Minor-Target Rule: Any time your progression has V7/ii (A7 → Dm), V7/vi (E7 → Am), or V7/iii (B7 → Em), swap the plain dominant for an augmented/altered voicing (b13 and b9) for instant warmth.",
        "Pre-Chorus Pressure Cooker: Hold a G bass pedal for two full bars before a chorus and move a triad above it from F/G (G9sus4) → Db/G (G7alt) → Cmaj7 for a breathtaking tension-and-release bloom.",
        "Vocal Chromaticism: Write a pre-chorus melody that lands on b6 (Ab in C) over V7alt, then resolves down by half-step to 5 (G) on beat 1 of the chorus—one of the most tear-jerking melodic sighs in pop and R&B."
      ]
    },

    // =========================================================================
    // SECTION 3: AUGMENTED SIXTH CHORDS (It+6, Fr+6, Ger+6)
    // =========================================================================
    {
      id: "ch09-s3-augmented-sixth",
      title: "Augmented Sixth Chords (It+6, Fr+6, Ger+6) — Classical's Chromatic Predominant",
      level: "Advanced",
      hooktheoryRef: "Beyond Hooktheory II · Classical Chromaticism & Enharmonic Bridge",
      summary:
        "Pinch the dominant from both sides with the outward semitone wedge (b6 → 5 and #4 → 5)—and discover how Beethoven's German Augmented Sixth is secretly the exact same chord as jazz's bVI7.",
      deepDive: [
        "Long before jazz musicians invented tritone substitution, 18th- and 19th-century classical composers discovered a spine-tingling way to supercharge the arrival of the dominant (V). Instead of approaching G (scale degree 5 in C) from just one side, they surrounded G simultaneously from a half-step above (Ab, scale degree b6) in the bass and a half-step below (F#, scale degree #4) in an upper voice.",
        "Measure the interval between Ab on the bottom and F# on top: it is 10 semitones wide, spelled as an augmented sixth (A-to-F is a sixth, stretched by a flat on the bottom and a sharp on top). Because of its spelling and harmonic gravity, the outer voices refuse to move inward like a normal dominant 7th—instead, they expand outward like a pair of musical pincers, snapping onto the octave G–G on the dominant chord.",
        "Classical theory names three nationalities for this chord based solely on which extra notes fill the middle between Ab, C, and F#. The Italian Augmented Sixth (It+6: Ab–C–F#) is lean and transparent with just three pitch classes. The French Augmented Sixth (Fr+6: Ab–C–D–F#) adds scale degree 2 (D), creating a pungent, whole-tone crunch (two interlocking tritones a major second apart). The German Augmented Sixth (Ger+6: Ab–C–Eb–F#) adds b3 (Eb), creating the most lush, thunderous, and romantic version of the three.",
        "Now look closely at the notes of Ger+6 in C: Ab, C, Eb, F#. Respell F# as Gb and what do you have? Ab–C–Eb–Gb—an Ab7 chord (bVI7)! And what is Ab7 in jazz harmony? It is the exact tritone substitution of D7 (V7/V), both pulling straight into G! Classical Ger+6 and jazz's bII7/V are literally the exact same physical sound—proving that Mozart, Chopin, Queen, and Duke Ellington were all tapping the same universal acoustic law. One classical quirk to know: moving directly from Ger+6 (Ab–Eb) to G major (G–D) creates parallel fifths, which is why composers almost always slip a cadential I6/4 (C/G or Cm/G) between Ger+6 and G7—a luscious delay that sounds dramatic in pop and rock too."
      ],
      concepts: [
        {
          term: "The Outward Semitone Wedge",
          formula: "Bass: b6 → 5 (Ab → G) · Upper voice: #4 → 5 (F# → G)",
          explanation:
            "Every augmented sixth chord derives its explosive momentum from two outer voices pushing outward by half-step onto the dominant root.",
          emotionalColor: "Operatic, urgent, dramatic, theatrical climax",
          example: "Ab7 (Ger+6) → C/G → G7 → C"
        },
        {
          term: "Italian / French / German +6",
          formula: "It+6: b6–1–#4 · Fr+6: b6–1–2–#4 · Ger+6: b6–1–b3–#4",
          explanation:
            "Three variations on the same chromatic predominant frame: It+6 is sleek, Fr+6 has a shimmering whole-tone bite, and Ger+6 has full dominant-7th warmth.",
          emotionalColor: "It+6: sharp; Fr+6: mysterious/Impressionist; Ger+6: grand/romantic",
          example: "In C: Ab–C–F# (It), Ab–C–D–F# (Fr), Ab–C–Eb–F# (Ger)"
        },
        {
          term: "Enharmonic Bridge: Ger+6 = bVI7",
          formula: "Ger+6 (Ab–C–Eb–F#) ≡ Ab7 (Ab–C–Eb–Gb) = Tritone Sub of V7/V",
          explanation:
            "Classical Ger+6 and jazz bII7/V are acoustically identical. Resolving F# → G treats it as Ger+6 into V; resolving Gb → F treats it as a dominant 7th modulating to Db major!",
          emotionalColor: "Chameleon-like pivot between worlds and keys",
          example: "Cmaj7 → Ab7 (Ger+6) → G7 → Cmaj7"
        },
        {
          term: "Cadential I6/4 Buffer (Ger+6 → I6/4 → V)",
          formula: "Ab7 → C/G (or Cm/G) → G7 → C",
          explanation:
            "Resolving Ger+6 to a tonic chord with the 5th in the bass (I6/4) prevents parallel fifths and stretches the dramatic arrival of V across two glorious chords.",
          emotionalColor: "Sweeping, symphonic, Queen / Broadway gravitas",
          example: "Fm → Ab7 → C/G → G7 → C"
        }
      ],
      tables: [
        {
          caption: "The Three Augmented Sixth Chords in Key of C (Major or Minor)",
          headers: ["Chord", "Scale Degrees", "Exact Notes in C", "Enharmonic Jazz Match", "Resolves To", "Sonic Character"],
          rows: [
            ["It+6 (Italian)", "b6 – 1 – #4", "Ab – C – F#", "Ab7 (no 5th)", "V (G) or I6/4 (C/G)", "Lean, biting, focused classical wedge"],
            ["Fr+6 (French)", "b6 – 1 – 2 – #4", "Ab – C – D – F#", "Ab7b5 / D7b5/Ab", "V (G) or I6/4 (C/G)", "Whole-tone shimmer, mysterious, Debussy-like"],
            ["Ger+6 (German)", "b6 – 1 – b3 – #4", "Ab – C – Eb – F#", "Ab7 (bVI7 = bII7/V)", "I6/4 (C/G) → V (G7)", "Lush, monumental, romantic & jazz-blues ready"]
          ]
        }
      ],
      examples: [
        {
          id: "ch09-ex7-classical-pop-ger6",
          title: "The Symphonic Pop Climax (iv → Ger+6 → I6/4 → V7 → I)",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4 },
            { roman: "iv", symbol: "Fm", degree: "4", functionTag: "Borrowed Minor", beats: 4, note: "Introduces Ab and smooths entry to Ger+6" },
            { roman: "Ger+6", symbol: "Ab7", degree: "chromatic", functionTag: "Aug Sixth", beats: 4, note: "Ab→G and F#(Gb)→G pinch the dominant" },
            { roman: "I6/4", symbol: "C/G", degree: "1", functionTag: "Cadential 6/4", beats: 2, note: "Prevents parallel 5ths and prolongs V" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2 },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4 }
          ],
          hookTheoryInsight:
            "After the wistful drop from C to Fm, adding F# (Gb) under Fm turns it into Ab7 (Ger+6), generating immense theatrical lift that makes the C/G → G7 → C arrival feel huge.",
          voiceLeading:
            "Bass moves C → F → Ab → G → G → C. On Ab7 → C/G, Ab drops a semitone to G, F# rises a semitone to G, Eb rises a semitone to E (major-key lift!), and C stays locked in place.",
          realSongs: [
            "Queen – Bohemian Rhapsody (theatrical augmented-sixth-style cadential build)",
            "The Beatles – Because (chromatic bVI7/Ger+6 classical voice leading)",
            "Ludwig van Beethoven – Piano Sonata No. 8 'Pathétique' (signature Ger+6 → I6/4 → V)"
          ],
          guitarTip:
            "Play C (x-3-2-0-1-0) → Fm (1-3-3-1-1-1) → Ab7 (4-6-4-5-4-4) → C/G (3-3-2-0-1-0) → G7 (3-2-0-0-0-1) → C. Hear that soaring inner line F → F# → G!",
          pianoTip:
            "Put Ab in the left hand and C–Eb–F# in the right for Ger+6; watch how your outer fingers snap straight onto G octaves while the middle voices blossom into C–E–G."
        },
        {
          id: "ch09-ex8-minor-wedge",
          title: "Tragic Minor-Key Wedge (i → iv7 → Ger+6 → i6/4 → V7 → i)",
          key: "C",
          mode: "minor",
          tempoBpm: 72,
          chords: [
            { roman: "i", symbol: "Cm", degree: "1", functionTag: "Minor Tonic", beats: 4 },
            { roman: "iv7", symbol: "Fm7", degree: "4", functionTag: "Predominant", beats: 4 },
            { roman: "Ger+6", symbol: "Ab7", degree: "chromatic", functionTag: "Aug Sixth", beats: 4, note: "Ab–C–Eb–F# intensifies into the dominant" },
            { roman: "i6/4", symbol: "Cm/G", degree: "1", functionTag: "Cadential 6/4", beats: 2, note: "Holds Eb and C suspended over G" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2 },
            { roman: "i", symbol: "Cm", degree: "1", functionTag: "Minor Tonic", beats: 4 }
          ],
          hookTheoryInsight:
            "In a minor key, Ger+6 is even more natural because b6 (Ab) and b3 (Eb) are already in the key—only #4 (F#) is chromatic, acting like a razor-sharp leading tone straight to G.",
          voiceLeading:
            "In Ab7 → Cm/G, C and Eb hold completely still as common tones while the outer voices pinch Ab → G and F# → G. Then Cm/G → G7 drops C → B and Eb → D.",
          realSongs: [
            "Frédéric Chopin – Prelude in E minor, Op. 28 No. 4 (chromatic sliding into Ger+6)",
            "Radiohead – Exit Music (For a Film) (classical minor chromatic cadential weight)",
            "Muse – Butterflies and Hurricanes (romantic-era Ger+6 drama)"
          ],
          guitarTip:
            "Try this arpeggiated on acoustic or clean electric: Cm (x-3-5-5-4-3) → Fm7 (1-3-1-1-1-1) → Ab7 (4-x-4-5-4-x) → Cm/G (3-3-5-5-4-3) → G7 (3-2-0-0-0-1).",
          pianoTip:
            "Hold C and Eb down with your right hand across Ab7 and Cm/G—only the thumb/pinky wedge (Ab → G and F# → G) needs to move, creating spine-chilling stillness under dramatic tension."
        },
        {
          id: "ch09-ex9-jazz-classical-bridge",
          title: "The Jazz–Classical Bridge: bVI7 (Ger+6) Directly to V7",
          key: "C",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4 },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub", beats: 4 },
            { roman: "Ger+6", symbol: "Ab7", degree: "chromatic", functionTag: "bVI7 / Tritone Sub of V/V", beats: 4, note: "Slides chromatically into G7" },
            { roman: "V9", symbol: "G9", degree: "5", functionTag: "Dominant", beats: 4, note: "Direct chromatic slide without I6/4" }
          ],
          hookTheoryInsight:
            "Drop the classical rule against parallel fifths and move Ab7 straight into G9: suddenly Beethoven's German Sixth transforms into a sultry jazz/soul turnaround!",
          voiceLeading:
            "The bass descends smoothly A → Ab → G, while every voice of Ab7 (Ab–C–Eb–Gb) glides down a parallel semitone into G7 (G–B–D–F).",
          realSongs: [
            "Ray Charles – Georgia on My Mind (bVI7 → V7 chromatic turnaround)",
            "Billy Strayhorn – Lush Life (seamless jazz-classical augmented sixths)",
            "The Beatles – You Never Give Me Your Money (bVI7 into V7)"
          ],
          guitarTip:
            "Use 6th-string shell voicings: Am7 (5-x-5-5-5-x) → Ab7 (4-x-4-5-4-x) → G7 (3-x-3-4-3-x). One clean fret-by-fret slide down the neck.",
          pianoTip:
            "Play Am7 (A | G–C–E), slide down to Ab7 (Ab | Gb–C–Eb), then slide one more semitone to G9 (G | F–A–B–D)—notice how C holds from Am7 into Ab7 before falling to B."
        }
      ],
      commonTraps: [
        "Resolving Ger+6 straight to I instead of V or I6/4: Ab7 → C sounds like a bluesy/modal bVI7 → I cadence (cool in rock, like 'Lady Madonna'), whereas true augmented-sixth tension demands resolving to G (V or C/G).",
        "Doubling the F# (#4) or Ab (b6) in an arrangement: because both outer voices have strict half-step targets into G, doubling either one creates harsh parallel octaves when they resolve.",
        "Forgetting that Ger+6 can also modulate! Because Ab7 = V7 of Db major, you can shock listeners by setting up a Ger+6 in C and then resolving it sideways into Db major (a classic Schubert/film-score enharmonic modulation)."
      ],
      songwritingMoves: [
        "Bridge-to-Final-Chorus Launchpad: End your bridge on bVI7 (Ab7 in C) held for a full bar with a drum crescendo, then crash onto C/G → G7 → C for maximum stadium-rock or theatrical payoff.",
        "Enharmonic Key-Change Trick: Play C → Fm → Ab7 so listeners expect G7 and C—then resolve Ab7 to Dbmaj7 instead for a jaw-dropping half-step-up key change into the last chorus!",
        "Whole-Tone Mystery (Fr+6): When writing a moody indie or art-pop pre-chorus, add D natural to Ab7 (or voice D–F#–Ab–C) for a ghostly French Augmented Sixth shimmer before hitting G."
      ]
    },

    // =========================================================================
    // SECTION 4: BARRY HARRIS 6TH-DIMINISHED SCALE & GOSPEL/NEO-SOUL MOVEMENT
    // =========================================================================
    {
      id: "ch09-s4-barry-harris",
      title: "Barry Harris 6th-Diminished Scale & Gospel/Neo-Soul Passing Movement",
      level: "Masterclass",
      hooktheoryRef: "Beyond Hooktheory II · Block-Chord & Gospel Voice Leading",
      summary:
        "Add a single passing note (b6) to the major scale to build an 8-note harmonic engine: alternating C6 and Bdim7 block chords that harmonize every melody note with liquid gospel and neo-soul richness.",
      deepDive: [
        "Standard music theory teaches that a major scale has 7 notes—which creates an annoying mechanical problem when you try to harmonize a moving melody with 4-note chords. Four-note tonic chords (C–E–G–A) cover 4 notes, leaving only 3 passing notes (D, F, B)—an uneven, lopsided triad that forces awkward jumps.",
        "Legendary jazz pianist and educator Barry Harris solved this with a stroke of pure genius: add one chromatic passing note—the minor 6th (Ab in C major)—to create the 8-note C Major 6th-Diminished Scale: C, D, E, F, G, Ab, A, B. Suddenly, all 8 notes split into two perfectly symmetrical 4-note families: the Tonic family C6 (C, E, G, A on degrees 1, 3, 5, 6) and the Diminished Dominant family Bdim7 (B, D, F, Ab on degrees 7, 2, 4, b6).",
        "Watch what happens when you harmonize an ascending C major melody note-by-note using inversions of just those two chords: C gets C6, D gets Bdim7, E gets C6/E, F gets Bdim7/F, G gets C6/G, Ab gets Bdim7/Ab, A gets C6/A, B gets Bdim7/B. Because Bdim7 is completely symmetrical (every inversion is the exact same shape stacked in minor thirds), every single voice glides smoothly in lockstep—creating the iconic satin motion of swing sax sections, gospel organ swells, and neo-soul Rhodes chords.",
        "Barry Harris's second masterstroke is 'borrowing' one note at a time between the two families. Keep three notes of C6 and borrow one note from Bdim7—you immediately generate Cmaj7 (swap A→B), Dm7 (swap E→D, G→F), or Fmaj7. Conversely, take Bdim7 (B–D–F–Ab) and lower any single note by a half-step—you spawn four dominant 7th chords (Bb7, Db7, E7, G7), all wired directly back to C6! Swap C6 for Cm6 (C, D, Eb, F, G, Ab, A, B) and you get the Minor 6th-Diminished Scale—the secret engine behind lush iv6 → I gospel plagal cadences and moody neo-soul vamps."
      ],
      concepts: [
        {
          term: "Major 6th-Diminished Scale",
          formula: "1 – 2 – 3 – 4 – 5 – b6 – 6 – 7  (C6 + Bdim7)",
          explanation:
            "Adding b6 to the major scale creates an 8-note scale that alternates cleanly between tonic 6th chord tones (1, 3, 5, 6) and passing diminished 7th tones (7, 2, 4, b6).",
          emotionalColor: "Warm, radiant, church-organ lushness, classic swing",
          example: "C–D–E–F–G–Ab–A–B in C major"
        },
        {
          term: "Tonic–Diminished Block Alternation",
          formula: "C6 → Bdim7/D → C6/E → Bdim7/F → C6/G",
          explanation:
            "Every chord tone in the melody gets an inversion of C6; every passing tone gets an inversion of Bdim7. Static tonic bars come alive with internal harmonic motion.",
          emotionalColor: "Flowing, soulful, alive, gospel 'talk music'",
          example: "Harmonizing a 2-bar C chord with ascending C6 / Bdim7 inversions"
        },
        {
          term: "Borrowing One Note (Family Cross-Pollination)",
          formula: "Lower 1 note of Bdim7 → G7, Bb7, Db7, or E7",
          explanation:
            "Moving a single voice from the diminished chord into the 6th chord (or vice versa) creates every major 7th, minor 7th, and dominant 7th chord organically through voice leading.",
          emotionalColor: "Liquid, conversational, modern neo-soul subtlety",
          example: "Bdim7 (B–D–F–Ab) lowering Ab → G yields G7!"
        },
        {
          term: "Minor 6th-Diminished Scale (iv6 Engine)",
          formula: "1 – 2 – b3 – 4 – 5 – b6 – 6 – 7  (Cm6 + Bdim7)",
          explanation:
            "Built on Cm6 + Bdim7 (or Fm6 + Edim7 in C major), this dark twin drives bittersweet minor-4th gospel cadences and cinematic jazz-minor movement.",
          emotionalColor: "Velvety, tearful, deeply nostalgic neo-soul",
          example: "Fmaj7 → Fm6 → C6/E → Dm7 → G7 → C6"
        }
      ],
      tables: [
        {
          caption: "C Major 6th-Diminished Scale: Complete 8-Chord Block Harmonization",
          headers: ["Melody Note", "Scale Degree", "Chord Family", "Closed 4-Note Voicing (Low → High)", "Slash / Inversion Symbol"],
          rows: [
            ["C", "1", "Tonic (C6)", "E – G – A – C", "C6/E"],
            ["D", "2", "Diminished (Bdim7)", "F – Ab – B – D", "Bdim7/F"],
            ["E", "3", "Tonic (C6)", "G – A – C – E", "C6/G"],
            ["F", "4", "Diminished (Bdim7)", "Ab – B – D – F", "Bdim7/Ab"],
            ["G", "5", "Tonic (C6)", "A – C – E – G", "C6/A"],
            ["Ab", "b6", "Diminished (Bdim7)", "B – D – F – Ab", "Bdim7"],
            ["A", "6", "Tonic (C6)", "C – E – G – A", "C6"],
            ["B", "7", "Diminished (Bdim7)", "D – F – Ab – B", "Bdim7/D"]
          ]
        }
      ],
      examples: [
        {
          id: "ch09-ex10-gospel-walkup",
          title: "Gospel 6th-Diminished Tonic Walk-Up",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "I6", symbol: "C6", degree: "1", functionTag: "Tonic 6th", beats: 2 },
            { roman: "vii°7/2", symbol: "Bdim7/D", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "Smooth chromatic inner voice G→Ab" },
            { roman: "I6/3", symbol: "C6/E", degree: "1", functionTag: "Tonic 6th", beats: 2 },
            { roman: "vii°7/4", symbol: "Bdim7/F", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "Builds soulful tension toward I6/5" },
            { roman: "I6/5", symbol: "C6/G", degree: "1", functionTag: "Tonic 6th", beats: 4 },
            { roman: "iv6", symbol: "Fm6", degree: "4", functionTag: "Minor 6th", beats: 2, note: "Borrows minor 6th-diminished warmth" },
            { roman: "I6", symbol: "C6", degree: "1", functionTag: "Tonic 6th", beats: 2 }
          ],
          hookTheoryInsight:
            "Instead of sitting motionless on a C chord for two whole bars, alternating C6 and Bdim7 inversions turns a static tonic into a breathing, singing choir.",
          voiceLeading:
            "The bass climbs stepwise C → D → E → F → G while an inner voice weaves G → Ab → A → Ab → G—that single half-step ripple (Ab) is the signature soul of gospel harmony.",
          realSongs: [
            "Stevie Wonder – Ribbon in the Sky (lush passing diminished chord motion)",
            "Ray Charles – Georgia on My Mind (6th-to-diminished tonic walk-ups)",
            "Cory Henry & Snarky Puppy – Lingus / gospel organ talk-music traditions"
          ],
          guitarTip:
            "Use drop-2 voicings on strings 4–3–2–1: C6 (x-x-2-2-1-3), Bdim7 (x-x-3-4-3-4), C6/E (x-x-5-5-5-5), Bdim7/F (x-x-6-7-6-7), C6/G (x-x-7-9-8-8). Every shape glides up the neck effortlessly.",
          pianoTip:
            "Hold a C pedal in the left hand (or walk C–D–E–F–G) while the right hand alternates closed inversions of C6 and Bdim7—you will instantly recognize the classic gospel organ swell."
        },
        {
          id: "ch09-ex11-neosoul-borrowed-cadence",
          title: "Neo-Soul Borrowed-Note Cadence (IVmaj7 → iv6 → I6/3 → bIII°7 → ii7)",
          key: "C",
          mode: "major",
          tempoBpm: 80,
          chords: [
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Subdominant", beats: 4 },
            { roman: "iv6", symbol: "Fm6", degree: "4", functionTag: "Minor 6th-Dim", beats: 4, note: "Ab pulls down toward G" },
            { roman: "I6/3", symbol: "C6/E", degree: "1", functionTag: "Tonic 6th", beats: 2 },
            { roman: "biii°7", symbol: "Ebdim7", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "Same notes as Bdim7, bass walks E→Eb→D" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 2 },
            { roman: "V9", symbol: "G9", degree: "5", functionTag: "Dominant", beats: 2 },
            { roman: "I6", symbol: "C6", degree: "1", functionTag: "Tonic 6th", beats: 4 }
          ],
          hookTheoryInsight:
            "Ebdim7 (Eb–Gb–A–C) acts as a chromatic passing diminished chord bridging C6/E straight down to Dm7—every voice glides by a single half-step or holds as a common tone.",
          voiceLeading:
            "The bass line tells the whole story: F → F → E → Eb → D → G → C. Meanwhile, A → Ab → G → Gb → F descends in a liquid chromatic inner line.",
          realSongs: [
            "D'Angelo – Untitled (How Does It Feel) (lush gospel/neo-soul passing motion)",
            "Daniel Caesar – Best Part / Get You (warm 6th & minor-4th resolutions)",
            "Frank Ocean – Pink + White (soulful gospel-inflected chord movement)"
          ],
          guitarTip:
            "Fingerpick on the inner strings: Fmaj7 (x-8-10-9-10-x) → Fm6 (x-8-9-7-9-x) → C6/E (x-7-7-5-8-x) → Ebdim7 (x-6-7-5-7-x) → Dm7 (x-5-7-5-6-x).",
          pianoTip:
            "Keep the top melody note gently sighing down A → Ab → G → Gb → F → F → E on a warm Rhodes electric piano patch with light tremolo."
        },
        {
          id: "ch09-ex12-minor-6th-dim-vamp",
          title: "Minor 6th-Diminished Noir Vamp (Cm6 ↔ Bdim7)",
          key: "C",
          mode: "minor",
          tempoBpm: 88,
          chords: [
            { roman: "i6", symbol: "Cm6", degree: "1", functionTag: "Minor Tonic 6th", beats: 2, note: "C–Eb–G–A dark velvet core" },
            { roman: "vii°7/2", symbol: "Bdim7/D", degree: "chromatic", functionTag: "Passing Dim", beats: 2 },
            { roman: "i6/b3", symbol: "Cm6/Eb", degree: "1", functionTag: "Minor Tonic 6th", beats: 2 },
            { roman: "vii°7/4", symbol: "Bdim7/F", degree: "chromatic", functionTag: "Passing Dim", beats: 2 },
            { roman: "i6/5", symbol: "Cm6/G", degree: "1", functionTag: "Minor Tonic 6th", beats: 4 },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2 },
            { roman: "i6", symbol: "Cm6", degree: "1", functionTag: "Minor Tonic 6th", beats: 2 }
          ],
          hookTheoryInsight:
            "Substituting Cm6 for C6 keeps the exact same Bdim7 passing chord—producing a sultry, Bond-theme minor vamp that feels effortlessly cinematic.",
          voiceLeading:
            "The bass rises C → D → Eb → F → G while the upper voices alternate between Cm6 and Bdim7 with minimal half-step shifts.",
          realSongs: [
            "Adele – Skyfall (minor-6th cinematic noir color)",
            "Bill Evans – Nardis / Autumn Leaves (minor 6th-diminished comping)",
            "Sting – Shape of My Heart (ascending minor bass counterpoint)"
          ],
          guitarTip:
            "Voice Cm6 as x-3-1-2-1-x, walk to Bdim7/D (x-5-3-4-3-x), Cm6/Eb (x-6-5-5-4-x), and Bdim7/F (x-8-6-7-6-x) for a tight, smoky comping pattern.",
          pianoTip:
            "Notice that Cm6 and Am7b5 share the exact same notes (C–Eb–G–A)! Playing Cm6/G before G7 creates a classic jazz-noir cadential setup."
        }
      ],
      commonTraps: [
        "Using Cmaj7 instead of C6 as your tonic block chord: Cmaj7 contains B (which belongs to the diminished passing family!), so alternating Cmaj7 with Bdim7 blurs the crisp tonic-vs-passing contrast.",
        "Forcing the full 8-chord scale into every bar: real gospel and jazz players use 2 or 3 passing steps to connect phrase landings—space and rhythm make the movement breathe.",
        "Ignoring drop-2 voicings on guitar and piano: stacking all four notes in tight closed position below middle C sounds muddy; drop the second-highest note down an octave (drop-2) for wide, studio-ready clarity."
      ],
      songwritingMoves: [
        "Bring Static Bars to Life: Whenever your verse sits on a tonic chord for 2 full bars, slip in a gentle I6 → vii°7/2 → I6/3 walk-up on beats 3 and 4 to carry the vocal phrase forward.",
        "The Gospel Tag: End a ballad by alternating I6/5 → iv6/5 → I6 over a pedal 5 or 1 in the bass—pure Barry Harris minor 6th-diminished magic.",
        "Harmonize a Hook Line: Take a simple 4-note vocal or horn riff in C major and harmonize every note using the C6/Bdim7 table above for instant big-band or choir arrangement polish."
      ]
    },

    // =========================================================================
    // SECTION 5: NEGATIVE HARMONY & NEO-RIEMANNIAN TRANSFORMATIONS (P, L, R)
    // =========================================================================
    {
      id: "ch09-s5-negative-neoriemannian",
      title: "Negative Harmony & Neo-Riemannian Transformations (P, L, R)",
      level: "Masterclass",
      hooktheoryRef: "Beyond Hooktheory II · Symmetrical & Post-Tonal Harmony",
      summary:
        "Reflect the Circle of Fifths across the tonic-dominant axis to turn authentic V7 → I tension into warm plagal iv6 → I gravity—then unlock modern film scoring with single-semitone Neo-Riemannian P, L, and R triad transforms.",
      deepDive: [
        "Traditional tonal harmony is asymmetrical: it treats the overtone series (climbing upward from C to G to E) as the sole source of gravity, making the dominant V7 → I cadence king. In his 1985 treatise A Theory of Harmony—later catapulted into modern songwriting by Jacob Collier—Swiss theorist Ernst Levy asked what happens if you reflect all twelve notes symmetrically across the axis halfway between the tonic (1) and the dominant (5). In C major, that mirror line cuts straight between E and Eb on one side and Bb and A on the other.",
        "Every note swaps with its mirror twin: C ↔ G, D ↔ F, E ↔ Eb, B ↔ Ab, A ↔ Bb, and F# ↔ Db. Notice the miracle: C major (C–E–G) reflects onto G–Eb–C, which is C minor (Cm)—sharing the exact same tonic-dominant fifth frame (C and G) while flipping the interior 3rd from major to minor! And what does G7 (G–B–D–F) reflect onto? C–Ab–F–D, which is Dm7b5—or, voiced with F in the bass, Fm6 (iv6)! In positive harmony, the leading tone B pulls upward by semitone into C (authentic gravity). In negative harmony, its mirror twin Ab (b6) pulls downward by semitone into G (plagal gravity). You can take any functional progression in history, flip every chord across the C/G mirror, and instantly generate a dark, velvety, nostalgic shadow-version that resolves just as convincingly.",
        "Where negative harmony flips functional progressions upside down, Neo-Riemannian theory—developed by 19th-century theorist Hugo Riemann and revived by modern film-music theorists—throws out key centers altogether. Instead of asking 'what Roman numeral is this chord?', Neo-Riemannian harmony asks: 'how can I morph this triad into another triad while holding two notes completely still and moving only ONE voice by 1 or 2 semitones?'",
        "There are exactly three primitive moves (called P, L, and R), and every one of them flips a major triad to a minor triad or vice versa. P (Parallel) shifts the 3rd by 1 semitone (C ↔ Cm, moving E ↔ Eb). L (Leading-Tone Exchange) shifts the root of a major triad down 1 semitone—or the 5th of a minor triad up 1 semitone (C ↔ Em, moving C ↔ B). R (Relative) shifts the 5th of a major triad up 2 semitones (C ↔ Am, moving G ↔ A). Chain just two moves together and you unlock the entire vocabulary of modern cinema: PL takes C → Cm → Ab (epic chromatic mediant), LP takes C → Em → E (heroic lift), and PLP takes C → Cm → Ab → Abm (the uncanny 'Hexatonic Pole' with zero common tones—instant sci-fi wonder)."
      ],
      concepts: [
        {
          term: "Tonic–Dominant Mirror Axis (Negative Harmony)",
          formula: "In C: C↔G, D↔F, E↔Eb, B↔Ab, A↔Bb, F#↔Db",
          explanation:
            "Reflecting every pitch across the midpoint between 1 and 5 preserves the tonic-dominant frame while inverting every upward pull into an equal-and-opposite downward pull.",
          emotionalColor: "Bittersweet, nostalgic, warm, shadow-world intimacy",
          example: "G7 → C (positive) mirrors to Fm6 → C (negative)"
        },
        {
          term: "Plagal Gravity (iv6 → I)",
          formula: "b6 → 5 (Ab → G) & 2 → 1 (D → C) or 4 → 3 (F → E)",
          explanation:
            "The negative mirror of V7 → I is iv6 → I (Fm6 → C). Instead of bright, heroic tension, it delivers a sighing, heartfelt emotional exhale.",
          emotionalColor: "Heartfelt, cinematic, wistful resolution",
          example: "Bbmaj7 → Fm6 → Cmaj7 (negative ii–V–I)"
        },
        {
          term: "Neo-Riemannian Primitives (P, L, R)",
          formula: "P: C↔Cm (1 st) · L: C↔Em (1 st) · R: C↔Am (2 st)",
          explanation:
            "Parsimonious triad transformations that hold two common tones and nudge a single voice by 1 or 2 semitones—enabling seamless modulation without ever touching V7.",
          emotionalColor: "Fluid, weightless, ambient, dreamlike",
          example: "C →(L) Em →(P) E →(R) C#m"
        },
        {
          term: "Compound Chromatic Mediants (PL, LP, PLP)",
          formula: "PL: C→Ab · LP: C→E · PR: C→Eb · PLP: C→Abm (Hexatonic Pole)",
          explanation:
            "Combining two or three P/L/R moves bridges distant keys in a heartbeat—the foundational grammar of Hans Zimmer, John Williams, and Radiohead.",
          emotionalColor: "Awe-inspiring, heroic, uncanny, cosmic",
          example: "C → Ab → E → C (symmetrical PL cycle)"
        }
      ],
      tables: [
        {
          caption: "Negative Harmony Mirror Map in Key of C (Axis between E/Eb and Bb/A)",
          headers: ["Positive Pitch / Chord", "Notes (Positive)", "Negative Mirror", "Notes (Negative)", "Functional Role Shift"],
          rows: [
            ["C (I)", "C – E – G", "Cm (i)", "G – Eb – C", "Bright tonic ↔ dark shadow tonic"],
            ["G7 (V7)", "G – B – D – F", "Fm6 / Dm7b5 (iv6)", "C – Ab – F – D", "Authentic pull ↔ plagal gravity"],
            ["Dm / Dm7 (ii)", "D – F – A (– C)", "Bb / Bb6 (bVII)", "F – D – Bb (– G)", "Supertonic ↔ warm flat-seven pre-plagal"],
            ["F / Fmaj7 (IV)", "F – A – C (– E)", "Gm / Ebmaj7", "D – Bb – G (– Eb)", "Subdominant ↔ minor dominant / bIIImaj7"],
            ["Am / Am7 (vi)", "A – C – E (– G)", "Eb / Eb6 (bIII)", "Bb – G – Eb (– C)", "Relative minor ↔ epic chromatic mediant"],
            ["Em / Em7 (iii)", "E – G – B (– D)", "Ab / Ab6 (bVI)", "Eb – C – Ab (– F)", "Mediant ↔ lush flat-six lift"]
          ]
        },
        {
          caption: "Neo-Riemannian Transformations Starting from C Major (C – E – G)",
          headers: ["Operation", "Result from C", "Common Tones Held", "Moving Voice(s)", "Emotional / Film-Score Color"],
          rows: [
            ["P (Parallel)", "Cm (C–Eb–G)", "C, G", "E → Eb (1 semitone)", "Sudden cloud passing over the sun"],
            ["L (Leading-Tone)", "Em (E–G–B)", "E, G", "C → B (1 semitone)", "Bittersweet, floating, nostalgic"],
            ["R (Relative)", "Am (A–C–E)", "C, E", "G → A (2 semitones)", "Warm, organic, folk/pop pivot"],
            ["PL (bVI Mediant)", "Ab (Ab–C–Eb)", "C", "E→Eb, G→Ab (2 voices)", "Grand, mythic, heroic awe"],
            ["LP (III Mediant)", "E (E–G#–B)", "E", "C→B, G→G# (2 voices)", "Radiant, sudden breakthrough lift"],
            ["PR (bIII Mediant)", "Eb (Eb–G–Bb)", "G", "C→Bb, E→Eb (2 voices)", "Dark fantasy, mystery, adventure"],
            ["PLP (Hexatonic Pole)", "Abm (Ab–Cb–Eb)", "None (0)", "C→Cb, E→Eb, G→Ab", "Uncanny, supernatural, sci-fi chill"]
          ]
        }
      ],
      examples: [
        {
          id: "ch09-ex13-negative-harmony-cadence",
          title: "Negative Harmony Shadow Cadence (Mirroring I–vi–ii–V–I)",
          key: "C",
          mode: "major",
          tempoBpm: 74,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Positive Tonic", beats: 4 },
            { roman: "bIIImaj7", symbol: "Ebmaj7", degree: "chromatic", functionTag: "Neg. vi7", beats: 4, note: "Mirror of Am (vi) with maj7 sheen" },
            { roman: "bVIImaj7", symbol: "Bbmaj7", degree: "chromatic", functionTag: "Neg. ii7", beats: 4, note: "Mirror of Dm (ii) with maj7 sheen" },
            { roman: "iv6", symbol: "Fm6", degree: "4", functionTag: "Neg. V7 (Plagal)", beats: 4, note: "Ab→G plagal gravity replaces B→C" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic Bloom", beats: 4, note: "Resolves back into radiant positive C!" }
          ],
          hookTheoryInsight:
            "Every chord in the middle of this loop is the exact negative-harmony reflection of a plain vi–ii–V turnaround—yet landing back on positive Cmaj9 makes the ending feel like waking from a warm dream.",
          voiceLeading:
            "Notice the swooping flat-side fifths cycle in reverse: Eb → Bb → F → C (moving upward by fifths instead of downward!). On Fm6 → Cmaj9, Ab falls to G, F falls to E, and D holds as the 9th.",
          realSongs: [
            "Jacob Collier – In the Bleak Midwinter / Hide and Seek (negative harmony reharms)",
            "Radiohead – No Surprises / Creep (plagal iv → I core gravity)",
            "Oasis – Don't Look Back in Anger (iv → I bittersweet turnaround)",
            "The Beatles – In My Life (plagal iv6 warmth into tonic)"
          ],
          guitarTip:
            "Let open strings ring for dreamy shimmer: Cmaj7 (x-3-2-0-0-0) → Ebmaj7 (x-6-5-3-3-3) → Bbmaj7 (x-1-3-2-3-1) → Fm6 (1-x-0-1-1-1) → Cmaj9 (x-3-2-0-3-0).",
          pianoTip:
            "Play warm root-and-5th shells in the left hand and keep the right hand tight around middle C so you clearly hear the sighing Ab → G resolution from Fm6 into Cmaj9."
        },
        {
          id: "ch09-ex14-cinematic-pl-cycle",
          title: "The Hexatonic Film-Score Cycle (C → Ab → E → C via PL)",
          key: "C",
          mode: "modal",
          tempoBpm: 68,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Origin", beats: 4 },
            { roman: "bVI", symbol: "Ab", degree: "chromatic", functionTag: "PL Transform", beats: 4, note: "C held; E→Eb, G→Ab" },
            { roman: "III", symbol: "E", degree: "chromatic", functionTag: "PL Transform", beats: 4, note: "Ab(G#) held; C→B, Eb→E" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "PL Return", beats: 4, note: "E held; G#→G, B→C — completes the octave!" }
          ],
          hookTheoryInsight:
            "Dividing the 12-tone octave into three equal major thirds (C → Ab → E → C) creates a loop with zero dominant gravity—it feels boundless, mythic, and suspended in outer space.",
          voiceLeading:
            "Every chord change holds one note completely still while the other two voices move in opposite directions by a single semitone (contrary half-step motion). That symmetry is why it sounds both alien and effortlessly smooth.",
          realSongs: [
            "John Coltrane – Giant Steps (the exact same major-third Coltrane tonal axis!)",
            "John Williams – Star Wars: The Imperial March (LP/PL chromatic mediant power)",
            "Howard Shore – The Lord of the Rings (chromatic mediant mythic awe)",
            "Hans Zimmer – Interstellar / Inception (weightless third-related progressions)"
          ],
          guitarTip:
            "Play triads on the top three strings to hear the common-tone magic: C (x-x-x-5-5-3) → Ab (x-x-x-5-4-4) → E (x-x-x-4-5-4) → C (x-x-x-5-5-3).",
          pianoTip:
            "Keep the right hand anchored in a single octave: C–E–G → C–Eb–Ab → B–E–G# → C–E–G. Your hand barely shifts half an inch while traversing three distant keys."
        },
        {
          id: "ch09-ex15-parsimonious-ambient",
          title: "Parsimonious Ambient Drift (P / L / R Single-Voice Chain)",
          key: "C",
          mode: "modal",
          tempoBpm: 64,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Start", beats: 4 },
            { roman: "iii", symbol: "Em", degree: "3", functionTag: "L (C→B)", beats: 4, note: "Only 1 voice moves down 1 semitone" },
            { roman: "III", symbol: "E", degree: "chromatic", functionTag: "P (G→G#)", beats: 4, note: "Sudden warm sunlit shift" },
            { roman: "#i", symbol: "C#m", degree: "chromatic", functionTag: "R (B→C#)", beats: 4, note: "Deep introspective turn" },
            { roman: "VI", symbol: "A", degree: "chromatic", functionTag: "L (G#→A)", beats: 4, note: "Opens into wide horizon" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "P (C#→C)", beats: 4, note: "Shadow falls across the cadence" },
            { roman: "iv6", symbol: "Fm6", degree: "4", functionTag: "Plagal Pull", beats: 4, note: "Negative-harmony bridge back to C" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Home", beats: 4 }
          ],
          hookTheoryInsight:
            "You just traveled from C major all the way to C# minor (four sharps away!) and back home without a single dominant 7th chord—and because only one note moved on each step, the listener never feels a jolt.",
          voiceLeading:
            "Trace the single moving voice at each step: C →(C→B) Em →(G→G#) E →(B→C#) C#m →(G#→A) A →(C#→C) Am. Every transition shares two exact common tones.",
          realSongs: [
            "Radiohead – How to Disappear Completely / Pyramid Song (weightless non-dominant drift)",
            "Joe Hisaishi – Spirited Away: One Summer's Day (impressionist parsimonious harmony)",
            "Sufjan Stevens – Carrie & Lowell (quiet single-voice harmonic pivots)"
          ],
          guitarTip:
            "Use capo or open-voicing arpeggios so the two common tones ring across bar lines—on E → C#m → A → Am, let the high E string drone through the entire second half.",
          pianoTip:
            "Use a felt piano or warm synth pad with a touch of sustain pedal; play strictly in close inversions so the listener's ear tracks the single creeping inner melody line."
        }
      ],
      commonTraps: [
        "Flipping an entire pop song into negative harmony blindly: negative harmony shines brightest as a contrast (a bridge, a dark reharmonized final chorus, or swapping V7 for iv6) rather than replacing every bright chord in a track.",
        "Jumping randomly in root position during Neo-Riemannian progressions: if you play C → Ab → E in blocky root-position leaps, you destroy the magic—the whole point of P/L/R is holding the common tones still in the same octave!",
        "Over-complicating melodies over P/L/R chains: when the chords are shifting through distant keys like C → E → C#m, write a simple, stepwise or common-tone vocal melody so the ear has a clear anchor."
      ],
      songwritingMoves: [
        "The Negative-Harmony Bridge: Take your chorus progression (say, C → Am → Dm7 → G7), mirror it across the C/G axis (Cm → Eb → Bb → Fm6), and use it as a breathtaking, emotionally related bridge.",
        "One-Finger Ambient Writing: Sit at a keyboard or guitar, hold a C triad, and force yourself to write an 8-bar verse where you are ONLY allowed to move one note by 1 or 2 semitones per bar (P, L, or R).",
        "Film-Score Climax via PL: On the biggest lyric of your bridge, jump from I to bVI (C → Ab) or I to III (C → E) while keeping the vocal note locked on the shared common tone (C or E)—instant goosebumps."
      ]
    }
  ],
  drills: [
    {
      title: "Drill 1 · Tritone Sub & Chromatic ii–V Turnaround",
      prompt:
        "Load this 7-chord progression in C major, then compare bar 1–3 (Dm7 → Db7 → Cmaj7) against a standard Dm7 → G7 → Cmaj7. Isolate the 3rd and 7th (F and B) on Db7 and hear how they lock straight into E and C on Cmaj7.",
      targetProgression: "Dm7 Db7 Cmaj7 A7 Dm7 Db7 Cmaj7",
      checkYourself:
        "Can you hear the bass walking smoothly D → Db → C while the tritone (F–B) stays identical to G7? Bonus: replace A7 in bar 4 with its tritone sub Eb7 and notice the bass drop all the way from E/Eb → D → Db → C."
    },
    {
      title: "Drill 2 · Classical Ger+6 to Altered Dominant Climax",
      prompt:
        "Play through this theatrical cadence where Ab7 functions as a German Augmented Sixth (Ger+6) expanding outward into C/G, followed by an altered dominant (Gaug) resolving to Cmaj9. Sing the rising chromatic line F → F# → G against the falling bass Ab → G.",
      targetProgression: "Cmaj7 Am7 Ab7 C/G Gaug Cmaj9",
      checkYourself:
        "Do you hear the outward semitone pinch on Ab7 → C/G (Ab falling to G while F# climbs to G), and the lush #5/b13 pull on Gaug → Cmaj9?"
    },
    {
      title: "Drill 3 · Barry Harris 6th-Diminished Gospel Walk-Up",
      prompt:
        "Loop this 8-note 6th-diminished phrase at a slow ballad tempo (72–80 BPM). Listen to how alternating C6 and Bdim7 inversions turns a static C major tonic into a flowing gospel choir, capped by a minor-6th (Fm6) plagal sigh.",
      targetProgression: "C6 Bdim7/D C6/E Bdim7/F C6/G Fm6 C6",
      checkYourself:
        "Can you trace the inner chromatic ripple G → Ab → A → Ab → G? Try improvising a simple pentatonic vocal melody over the top—every note will sit like velvet."
    },
    {
      title: "Drill 4 · Neo-Riemannian P/L/R & Negative Plagal Return",
      prompt:
        "Play this dominant-free cinematic progression slowly, holding two common tones across every chord change until Fm6 pulls you warmly back to C via negative-harmony plagal gravity.",
      targetProgression: "C Em E C#m A Am Fm6 C",
      checkYourself:
        "Identify each Neo-Riemannian move by ear: C→Em (L), Em→E (P), E→C#m (R), C#m→A (L), A→Am (P), then notice how Fm6→C brings you home with Ab→G plagal warmth instead of G7."
    }
  ]
};
