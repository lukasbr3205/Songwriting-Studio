import type { TheoryChapter } from "../types.ts";

export const chapter05: TheoryChapter = {
  id: "ch05-diminished",
  number: 5,
  title: "Secondary Leading-Tone & Diminished Seventh Harmony",
  subtitle: "Symmetry, chromatic bass climbs, common-tone shimmer, and the 4-way modulation portal",
  levelRange: "Hooktheory II → Masterclass",
  estimatedMinutes: 45,
  accentColor: "#0891b2",
  hooktheoryScope: "Hooktheory II · Ch. 6 + Chromatic Voice Leading",
  overview:
    "The fully diminished seventh chord (dim7) is the Swiss Army knife of tonal harmony. Built from four stacked minor thirds—two interlocking tritones that divide the 12-tone octave into four identical slices—it has no true acoustic root, which means only three distinct dim7 pitch-class collections exist in all of Western music. In songwriting, that symmetry unlocks four distinct superpowers: razor-sharp secondary leading-tone pulls that climb chromatically into any diatonic chord, silky descending passing bridges, weightless common-tone shimmers over a stationary bass, and an enharmonic 4-way portal that can drop any single note by a half step to become four different dominant seventh chords and pivot effortlessly into distant keys.",
  keyTakeaways: [
    "A dim7 chord stacks three minor thirds (1–b3–b5–bb7), forming two interlocking tritones; because 4 × 3 = 12 semitones, inverting any dim7 chord produces the exact same four pitch classes—leaving only three unique dim7 families in 12-tone music.",
    "Functionally, vii°7 is a rootless V7b9 (e.g., Bdim7 = B–D–F–Ab, the 3rd, 5th, b7th, and b9th of G7b9), packing double-tritone urgency without the weight of a dominant bass leap.",
    "Ascending passing diminished chords (#i°7 → ii, #ii°7 → iii, #iv°7 → V, #v°7 → vi) act as secondary leading-tone chords (vii°7/x), creating the signature chromatic bass staircase of gospel, Stevie Wonder, the Beatles, and J-Pop.",
    "Descending passing diminished chords (biii°7 → ii7, bvi°7 → V7) are NOT leading-tone chords; they are common-tone chromatic neighbor bridges where two voices melt downward by half step.",
    "Common-tone diminished sevenths (CT°7: C → Cdim7 → C, F → Fdim7 → F) keep the root stationary while upper voices slide by half step, creating dreamy Disney, Broadway, and classic pop shimmer without leaving the chord.",
    "The Barry Harris 4-Way Portal: lowering ANY one note of a dim7 chord by a half step transforms it into a dominant 7th chord, giving every dim7 four major and four minor resolution targets."
  ],
  sections: [
    {
      id: "ch05-sec01-anatomy-symmetry",
      title: "1. Anatomy & Symmetry of the Diminished 7th Chord",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 6.1",
      summary:
        "Understand why stacking minor thirds creates two interlocking tritones, collapses all twelve possible roots into just three pitch-class families, and turns vii°7 into a rootless V7b9.",
      deepDive: [
        "Most chords in tonal music are asymmetrical: a C major triad (4 semitones + 3 semitones) sounds unmistakably rooted on C, and inverting it changes the intervallic spacing above the bass. The fully diminished seventh chord (dim7) breaks that rule completely. Built from the formula 1–b3–b5–bb7, it stacks three minor thirds on top of one another—3 + 3 + 3 semitones—and the remaining gap from the diminished seventh (bb7) back up to the octave is one more minor third (3 semitones). Because 3 + 3 + 3 + 3 = 12, a dim7 chord divides the entire chromatic octave into four perfectly equal slices.",
        "That perfect rotational symmetry has a startling consequence: there are only THREE unique dim7 pitch-class collections in all of 12-tone equal temperament. Take Cdim7 (C–Eb–Gb–A). Move the bottom note C up an octave and you get Eb–Gb–A–C, which is Ebdim7. Invert it again and you get Gbdim7 (or F#dim7); invert it a third time and you get Adim7. All four names describe the exact same four piano keys or guitar pitches. Shift the whole shape up one half step to get the second family (C#dim7 / Edim7 / Gdim7 / Bbdim7), and up one more half step to get the third family (Ddim7 / Fdim7 / Abdim7 / Bdim7). Shift up a third half step and you are right back on Cdim7.",
        "Inside every dim7 chord sit two interlocking tritones separated by a minor third: in Bdim7 (B–D–F–Ab), B–F forms one tritone and D–Ab forms a second tritone. A standard dominant seventh chord (G7: G–B–D–F) has only one tritone (B–F), which already demands resolution to C–E. Adding Ab (the b9 of G7) creates the second tritone (D–Ab), which pulls inward to C–G or E–G. Strip the root G off the bottom of G7b9 and what remains is literally B–D–F–Ab—Bdim7. This is why vii°7 behaves like a rootless V7b9: it carries twice the harmonic tension of a regular V7 chord while keeping a compact, stepwise bassline.",
        "Because a dim7 chord has no acoustic fifth (no 3:2 harmonic ratio anchoring a single root), the human ear cannot tell which of its four notes is 'the root' until the next chord arrives. In isolation, Bdim7 sounds suspended in zero gravity—mysterious, noir, slightly unhinged. The instant it resolves to C major (B → C, F → E, Ab → G), your brain retroactively labels B as the leading tone and hears the chord as vii°7 in C. Resolve that exact same voicing to Eb major (D → Eb, Ab → G, F → G) and your brain hears Ddim7. Context, not spelling, defines the function."
      ],
      concepts: [
        {
          term: "Two Interlocking Tritones",
          formula: "1–b5 (tritone #1) + b3–bb7 (tritone #2)",
          explanation:
            "Every dim7 chord contains two simultaneous tritones (6 semitones apart). Each tritone wants to resolve inward to a third or outward to a sixth, giving dim7 chords twice the gravitational pull of a regular dominant 7th chord.",
          emotionalColor: "High-voltage suspense, noir drama, razor-sharp urgency",
          example: "Bdim7 = (B–F) + (D–Ab) → both tritones collapse into C–E–G (C major) or C–Eb–G (C minor)"
        },
        {
          term: "The 3 Diminished Families",
          formula: "12 semitones ÷ 3 semitones = 4 enharmonic names per family",
          explanation:
            "Because minor thirds divide the octave evenly, transposing any dim7 chord by 3, 6, or 9 semitones yields the exact same four pitch classes. Memorizing three shapes on guitar or piano gives you all twelve dim7 chords.",
          emotionalColor: "Kaleidoscopic, symmetrical, rootless suspension",
          example: "Family 1: C/Eb/Gb/A · Family 2: C#/E/G/Bb · Family 3: D/F/Ab/B"
        },
        {
          term: "Rootless V7b9 Equivalence",
          formula: "vii°7 = V7b9 without the root (3–5–b7–b9)",
          explanation:
            "Stack a dim7 chord a major third above any dominant root and you get that dominant's 3rd, 5th, b7th, and b9th. This explains why vii°7 resolves to both major and minor tonics with the exact same functional authority as V7.",
          emotionalColor: "Bittersweet, theatrical, intensely cadential",
          example: "G7b9 (G–B–D–F–Ab) minus G = Bdim7 (B–D–F–Ab) → resolves cleanly to C or Cm"
        },
        {
          term: "Half-Diminished (m7b5) vs. Fully Diminished (dim7)",
          formula: "m7b5 = 1–b3–b5–b7 vs. dim7 = 1–b3–b5–bb7",
          explanation:
            "The diatonic seventh chord on scale degree 7 of a major key is half-diminished (Bm7b5: B–D–F–A), which has only one tritone and feels warm and melancholic. Lowering the 7th by one half step (A → Ab, borrowed from C harmonic minor) creates the symmetrical Bdim7 with two tritones.",
          emotionalColor: "m7b5 = aching, tender longing · dim7 = sharp, dramatic, cinematic pull",
          example: "Bm7b5 (B–D–F–A) vs. Bdim7 (B–D–F–Ab)"
        }
      ],
      tables: [
        {
          caption: "The Three Unique Diminished 7th Pitch-Class Families",
          headers: [
            "Family",
            "Pitch Classes",
            "Enharmonic Chord Names",
            "Parent V7b9 Roots",
            "Primary Tonic Targets (Maj / Min)"
          ],
          rows: [
            [
              "Family I (0, 3, 6, 9)",
              "C – Eb – Gb – A",
              "Cdim7 · Ebdim7 · F#dim7 · Adim7",
              "Ab7b9 · B7b9 · D7b9 · F7b9",
              "Db/C# · E · G · Bb"
            ],
            [
              "Family II (1, 4, 7, 10)",
              "C# – E – G – Bb",
              "C#dim7 · Edim7 · Gdim7 · Bbdim7",
              "A7b9 · C7b9 · Eb7b9 · F#7b9",
              "D · F · Ab · B"
            ],
            [
              "Family III (2, 5, 8, 11)",
              "D – F – Ab – B",
              "Ddim7 · Fdim7 · Abdim7 · Bdim7",
              "Bb7b9 · Db7b9 · E7b9 · G7b9",
              "Eb · Gb/F# · A · C"
            ]
          ]
        }
      ],
      examples: [
        {
          id: "ch05-ex01-rootless-v7b9-cadence",
          title: "Rootless V7b9 Drama: Replacing V7 with vii°7",
          key: "C",
          mode: "major",
          tempoBpm: 88,
          chords: [
            { roman: "I", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright, grounded home base" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Prol.", beats: 4, note: "Relative minor warmth" },
            { roman: "IV", symbol: "Fmaj7", degree: "4", functionTag: "Predominant", beats: 4, note: "Opens up the harmonic horizon" },
            { roman: "vii°7", symbol: "Bdim7", degree: "7", functionTag: "Rootless V7b9", beats: 4, note: "Double-tritone tension (B–F & D–Ab)" },
            { roman: "I", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "B→C, F→E, Ab→G stepwise collapse" }
          ],
          hookTheoryInsight:
            "Swap the expected G7 at bar 4 for Bdim7 and the whole progression suddenly feels like a classic film score or dramatic power ballad. You still get full dominant resolution back to Cmaj7, but the borrowed Ab (scale degree b6) adds an instant pang of minor-key yearning right before the major tonic arrives.",
          voiceLeading:
            "From Fmaj7 (F–A–C–E) to Bdim7 (B–D–F–Ab): F stays as a common tone, A drops a half step to Ab, and C–E shift cleanly to B–D. Into Cmaj7 (C–E–G–B), B rises by half step to C, Ab drops by half step to G, and F drops by half step to E—three simultaneous semitone resolutions.",
          realSongs: [
            "Radiohead – 'Exit Music (For a Film)' (harmonic minor vii°7 tension into tonic)",
            "Muse – 'Space Dementia' (classical vii°7 dramatic cadences)",
            "The Beatles – 'Because' (interlocking dim7 tension over arpeggiated progressions)",
            "Beethoven – 'Pathétique Sonata, Op. 13' (opening vii°7 shockwave)"
          ],
          guitarTip:
            "Play Bdim7 as x-2-3-1-3-x (B–F–Ab–D). Notice you can slide that exact 4-finger grip up 3 frets (5th fret, 8th fret, 11th fret) and every position plays the exact same Bdim7 chord in a higher inversion!",
          pianoTip:
            "Hold G in the left hand beneath a right-hand Bdim7 (B–D–F–Ab) to hear G7b9, then lift the G so B is in the bass. Hear how Bdim7 keeps 100% of the pull while lightening the low end for a crisp B → C bass resolution."
        },
        {
          id: "ch05-ex02-minor-key-viidim7",
          title: "Harmonic Minor Gravity: i – iv – vii°7 – i",
          key: "A",
          mode: "minor",
          tempoBpm: 96,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic", beats: 4, note: "Dark, centered minor tonic" },
            { roman: "iv7", symbol: "Dm7", degree: "4", functionTag: "Predominant", beats: 4, note: "Deepens the minor melancholy" },
            { roman: "vii°7", symbol: "G#dim7", degree: "7", functionTag: "Leading-Tone", beats: 4, note: "Raised 7th (G#) + natural b6 (F) = double tritone" },
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic", beats: 4, note: "G#→A and F→E lock tightly into Am" }
          ],
          hookTheoryInsight:
            "In natural minor, the diatonic bVII chord (G) feels heroic and modal, not tense. Raising the 7th degree to G# creates G#dim7—the native vii°7 of A harmonic minor. Because F is already diatonic to A minor, G#dim7 sounds completely organic while delivering maximum gothic, baroque, or dramatic pop intensity.",
          voiceLeading:
            "Dm7 (D–F–A–C) shares two common tones (D and F) with G#dim7 (G#–B–D–F). Only two notes need to move: A drops a half step to G# and C drops a half step to B. Then G# rises to A and F falls to E, snapping into Am.",
          realSongs: [
            "Billie Eilish – 'No Time to Die' (Bond-style minor vii°7 suspense)",
            "Yngwie Malmsteen / Baroque metal idioms (swept vii°7 arpeggios into minor tonic)",
            "Adele – 'Skyfall' (dramatic harmonic-minor dominant/diminished color)",
            "J.S. Bach – 'Toccata and Fugue in D Minor' (iconic C#dim7 → Dm)"
          ],
          guitarTip:
            "Voice G#dim7 at the 4th fret as 4-x-3-4-3-x (G#–F–B–D) resolving directly to Am at the 5th fret (5-x-5-5-5-x or open Am). Keep the pinky on D and slide it to E on the B string for an effortless melodic hook.",
          pianoTip:
            "Play Dm7 as D–F–A–C, then simply move the top two notes down one half step each (A → G#, C → B) while holding D and F—instant G#dim7 in inversion with almost zero hand movement."
        }
      ],
      commonTraps: [
        "Treating dim7 as a 'scary' standalone chord instead of a voice-leading spring: a dim7 chord held for four full bars with no bass or voice motion can sound like a silent-film cliché (tying someone to railroad tracks). Give it 2 beats or 1 bar leading into a clear target.",
        "Confusing half-diminished (m7b5) with fully diminished (dim7): Bm7b5 (B–D–F–A) is a smooth iiø7 in A minor or a dreamy viiø7 in C major; Bdim7 (B–D–F–Ab) has the darker Ab that pulls sharply downward to G.",
        "Doubling the leading tone in an arrangement: when vii°7 resolves to I, the raised leading tone (B → C) already carries huge weight; keep it in one clear voice (often the bass) so your resolution doesn't sound clunky or produce parallel octaves."
      ],
      songwritingMoves: [
        "Swap your chorus turnaround V7 for vii°7 on the final repeat of a hook to ratchet up emotional intensity without changing the melody (as long as the melody isn't sitting on the dominant root).",
        "Use a single dim7 arpeggio shape ascending in minor thirds (every 3 frets on guitar, or inverting up the keyboard) as a 2-beat dramatic fill right before a chorus drop.",
        "Pair a major-key vocal melody with vii°7 underneath on an accented syllable—the hidden b6 scale degree creates an instant bittersweet tug even inside an upbeat pop song."
      ]
    },
    {
      id: "ch05-sec02-ascending-passing",
      title: "2. Secondary Leading-Tone Chords & Ascending Passing Diminished",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 6.2",
      summary:
        "Insert chromatic dim7 stepping stones (#i°7, #ii°7, #iv°7, #v°7) between diatonic chords to build unstoppable upward momentum in gospel, soul, Beatles pop, and J-Pop.",
      deepDive: [
        "Just as secondary dominants (V7/ii, V7/V, V7/vi) borrow a dominant 7th chord from another key to spotlight any diatonic chord, secondary leading-tone chords (vii°7/ii, vii°7/iii, vii°7/V, vii°7/vi) borrow that target chord's dim7 leading-tone chord. Because every vii°7 is a rootless V7b9, #i°7 → ii (C#dim7 → Dm7) is functionally identical to A7b9 → Dm7—except the bass doesn't have to leap to A. Instead, the bass walks smoothly up by half steps: C → C# → D.",
        "That chromatic bass staircase is one of the most exhilarating sounds in popular music. In any major key, four whole-step gaps sit between adjacent diatonic bass notes: 1–2 (C–D), 2–3 (D–E), 4–5 (F–G), and 5–6 (G–A). Drop a dim7 chord into any of those four half-step cracks and you get the four classic ascending passing diminished chords: #i°7 → ii (C#dim7 → Dm7), #ii°7 → iii (D#dim7 → Em7), #iv°7 → V (F#dim7 → G or C/G), and #v°7 → vi (G#dim7 → Am7). Notice why there is no #iii°7 → IV or #vii°7 → I: E–F and B–C are already half steps, so there is no chromatic crack to fill!",
        "Each of the four ascending passing diminished chords has its own signature genre flavor. #i°7 → ii (C → C#dim7 → Dm7) is the bedrock of gospel walk-ups, Stevie Wonder grooves, and classic Tin Pan Alley verses. #iv°7 → I/5 (F → F#dim7 → C/G → G7) is the ultimate church-and-Beatles emotional lift, driving the bass up from 4 through #4 to 5 while holding C on top. And #v°7 → vi (G → G#dim7 → Am7) is the crown jewel of J-Pop, City Pop, and anime ballads—delivering a luminous, heart-tugging climb from V straight into the relative minor vi.",
        "Why does an ascending passing dim7 feel so much smoother than a root-position secondary dominant? Two reasons: bass economy and common-tone glue. When C moves to C#dim7 (C#–E–G–Bb) and then to Dm7 (D–F–A–C), the notes E and G stay completely stationary from C to C#dim7 while only the bass nudges up from C to C# and a single upper voice adds Bb. Then C# rises to D, E rises to F, and G rises to A (while Bb drops to A or slides cleanly). Every single voice moves by zero, one, or two semitones—maximum harmonic drama with minimum physical effort."
      ],
      concepts: [
        {
          term: "Secondary Leading-Tone (vii°7/x)",
          formula: "Dim7 built a half step below any major or minor target chord",
          explanation:
            "Functions as a rootless secondary dominant V7b9 targeting chord x. The bass note of the dim7 chord is the raised leading tone of the target chord, pulling upward by a single half step.",
          emotionalColor: "Uplifting, gospel-infused, purposeful forward surge",
          example: "C#dim7 → Dm7 = vii°7/ii (rootless A7b9) in C major"
        },
        {
          term: "The Chromatic Bass Staircase",
          formula: "I → #i°7 → ii7 → #ii°7 → iii7",
          explanation:
            "Filling two consecutive whole-step gaps (1–#1–2–#2–3) creates a five-note chromatic bass ascent that feels like climbing stairs straight toward the emotional peak of a chorus or pre-chorus.",
          emotionalColor: "Joyful, soulful, inevitable upward momentum",
          example: "C → C#dim7 → Dm7 → D#dim7 → Em7"
        },
        {
          term: "The Gospel IV → #iv°7 → I/5 Lift",
          formula: "F → F#dim7 → C/G → G7 → C",
          explanation:
            "Instead of resolving #iv°7 directly to root-position V (G), gospel and classic pop writers resolve it to the cadential 6/4 chord (I/5 = C/G). The bass hits G (scale degree 5) while the upper voices hold C and E, prolonging the climax before G7 finally settles home.",
          emotionalColor: "Triumphant, warm, nostalgic church-choir swell",
          example: "F → F#dim7 → C/G → G7 (Ray Charles, Beatles, Elton John)"
        },
        {
          term: "The J-Pop V → #v°7 → vi Climb",
          formula: "IVmaj7 → V7 → #v°7 → vi7",
          explanation:
            "A staple of Japanese pop, City Pop, and modern R&B. Inserting G#dim7 (vii°7/vi, rootless E7b9) between G and Am turns the standard IV–V–vi deceptive climb into a soaring, bittersweet chromatic ascent.",
          emotionalColor: "Luminous, wistful, anime-ending-credits catharsis",
          example: "Fmaj7 → G7 → G#dim7 → Am7"
        }
      ],
      tables: [
        {
          caption: "Complete Ascending Secondary Leading-Tone Map (Key of C Major)",
          headers: [
            "Roman Numeral",
            "Chord Move",
            "Secondary Function",
            "Hidden V7b9",
            "Bass Climb",
            "Signature Genre Use"
          ],
          rows: [
            [
              "I → #i°7 → ii7",
              "C → C#dim7 → Dm7",
              "vii°7/ii",
              "A7b9 (no A)",
              "C → C# → D",
              "Gospel walk-ups, Stevie Wonder, jazz-pop verses"
            ],
            [
              "ii7 → #ii°7 → iii7",
              "Dm7 → D#dim7 → Em7",
              "vii°7/iii",
              "B7b9 (no B)",
              "D → D# → E",
              "Extended soul staircases, Motown bridges"
            ],
            [
              "IV → #iv°7 → I/5 (or V)",
              "F → F#dim7 → C/G (or G)",
              "vii°7/V",
              "D7b9 (no D)",
              "F → F# → G",
              "Gospel cadences, Beatles, Elton John, Broadway"
            ],
            [
              "V → #v°7 → vi7",
              "G → G#dim7 → Am7",
              "vii°7/vi",
              "E7b9 (no E)",
              "G → G# → A",
              "J-Pop, City Pop, R&B pre-choruses, Oasis/Britpop"
            ]
          ]
        }
      ],
      examples: [
        {
          id: "ch05-ex03-gospel-staircase",
          title: "The Gospel & Soul Chromatic Staircase",
          key: "C",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 2, note: "Grounded starting step" },
            { roman: "#i°7", symbol: "C#dim7", degree: "chromatic", functionTag: "vii°7/ii", beats: 2, note: "Bass climbs C → C#; E & G hold" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 2, note: "Warm arrival on D" },
            { roman: "#ii°7", symbol: "D#dim7", degree: "chromatic", functionTag: "vii°7/iii", beats: 2, note: "Bass climbs D → D#; F# & A pull up" },
            { roman: "iii7", symbol: "Em7", degree: "3", functionTag: "Tonic Prol.", beats: 2, note: "Luminous arrival on E" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 2, note: "Natural half-step E → F" },
            { roman: "#iv°7", symbol: "F#dim7", degree: "chromatic", functionTag: "vii°7/V", beats: 2, note: "Peak chromatic push F → F#" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Full 8-step chromatic ascent lands on G!" }
          ],
          hookTheoryInsight:
            "Every single beat pair climbs one half step in the bass: C–C#–D–D#–E–F–F#–G. The listener feels an unstoppable, joyful elevator ride straight from Tonic (1) to Dominant (5). Giving each chord 2 beats keeps the diminished chords nimble and kinetic rather than heavy.",
          voiceLeading:
            "Keep the melody or top voice cycling cleanly around G–A–B–C while the bass walks chromatically underneath. Notice that C#dim7 (C#–E–G–Bb) shares E and G with C major, and F#dim7 (F#–A–C–Eb) shares A and C with F major—the upper voices barely twitch while the bass drives the groove.",
          realSongs: [
            "Stevie Wonder – 'Sir Duke' & 'Signed, Sealed, Delivered' (gospel/soul chromatic climbs)",
            "Ray Charles – 'Georgia on My Mind' (classic #i°7 and #iv°7 bass motion)",
            "Sam Cooke – 'A Change Is Gonna Come' (gospel passing diminished lifts)",
            "John Legend – 'Ordinary People' (soul piano chromatic passing chords)"
          ],
          guitarTip:
            "Use the 5th-string-root dim7 grip for the entire climb: C#dim7 = x-4-5-3-5-x, D#dim7 = x-6-7-5-7-x, F#dim7 = x-9-10-8-10-x (or low 6th-string 2-x-1-2-1-x). Alternating compact barre triads/m7s with that sliding dim7 grip makes the fretboard feel like a staircase.",
          pianoTip:
            "Play the chromatic bass line (C–C#–D–D#–E–F–F#–G) in octaves in the left hand while keeping the right hand inside the middle C–C octave. Let the right hand hold common tones across every diatonic-to-dim7 pair so the progression glides instead of jumping."
        },
        {
          id: "ch05-ex04-beatles-iv-sharpiv-i5",
          title: "The Beatles & Gospel IV → #iv°7 → I/5 Lift",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Home base" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Opens the chorus" },
            { roman: "#iv°7", symbol: "F#dim7", degree: "chromatic", functionTag: "vii°7/V", beats: 4, note: "F → F# while C and A stay locked" },
            { roman: "I/5", symbol: "C/G", degree: "1", functionTag: "Cadential 6/4", beats: 2, note: "Bass arrives on G; Eb→E, A→G" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Cadential dominant" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm resolution home" }
          ],
          hookTheoryInsight:
            "This four-chord cadence (F → F#dim7 → C/G → G7) is pure songwriting gold. The magic happens because C stays in the upper voices across all three chords (F, F#dim7, C/G) while the bass rises F → F# → G. That pedal C creates a choir-like suspension that makes the arrival on C/G feel twice as big as a plain G chord.",
          voiceLeading:
            "F (F–A–C) → F#dim7 (F#–A–C–Eb): two notes (A and C) stay frozen, F nudges up to F#, and Eb sneaks in from below. Then F#dim7 → C/G (G–C–E–G): F# rises to G, Eb rises to E (a double chromatic lift!), and C stays glued in place.",
          realSongs: [
            "The Beatles – 'Till There Was You' & 'Martha My Dear' (classic IV → #iv°7 → I/5)",
            "Elton John – 'Goodbye Yellow Brick Road' (chromatic bass lifts into cadential 6/4)",
            "Billy Joel – 'Piano Man' & 'She's Always a Woman' (lush passing dim7 turns)",
            "Queen – 'Somebody to Love' (gospel choir IV → #iv°7 → I/5 climax)"
          ],
          guitarTip:
            "On acoustic guitar, play F as 1-3-3-2-1-1 (or x-x-3-2-1-1), then simply lift your index finger on the 6th string up one fret to F#dim7 (2-x-1-2-1-x), then resolve to C/G (3-3-2-0-1-0). Your index finger on the B string (note C) never even moves!",
          pianoTip:
            "Hold C5 in your right-hand pinky across F, F#dim7, and C/G. Move the inner voices A–C → A–C–Eb → G–C–E while the left hand walks F → F# → G. You'll immediately hear the 'Queen / Elton John' piano magic."
        },
        {
          id: "ch05-ex05-jpop-v-sharpv-vi",
          title: "The J-Pop / City Pop Emotional Pre-Chorus (V → #v°7 → vi)",
          key: "C",
          mode: "major",
          tempoBpm: 112,
          chords: [
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Predominant", beats: 4, note: "Lush, nostalgic opener" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Sets up the climb" },
            { roman: "#v°7", symbol: "G#dim7", degree: "chromatic", functionTag: "vii°7/vi", beats: 2, note: "Rootless E7b9; bass climbs G → G#" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub.", beats: 4, note: "Bittersweet arrival on Am7" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 2, note: "Prepares the turnaround" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Strong pull home" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Clean resolution" }
          ],
          hookTheoryInsight:
            "In J-Pop, City Pop, and modern R&B, the 'Royal Road' progression (IVmaj7 – V7 – iii7 – vi7) gets supercharged when you replace iii7 with #v°7 (G#dim7) or drop G#dim7 right between G7 and Am7. Because G7 (G–B–D–F) and G#dim7 (G#–B–D–F) share THREE out of four notes, moving only the bass from G to G# turns a bright dominant into a weeping secondary leading-tone chord that melts into Am7.",
          voiceLeading:
            "Look at the economy from G7 to G#dim7: B, D, and F stay 100% identical! Only the bass slides up a single semitone (G → G#). Then into Am7 (A–C–E–G), G# rises to A, B rises to C, D rises to E, and F rises to G (or drops to E)—a total four-voice bloom.",
          realSongs: [
            "Tatsuro Yamashita – 'Ride on Time' / City Pop catalog (signature V7 → #v°7 → vi7)",
            "Oasis – 'Don't Look Back in Anger' (famous G → G#dim7 → Am pre-chorus climb)",
            "Utada Hikaru – 'First Love' (luminous J-Pop passing dim7 voice leading)",
            "Bruno Mars – 'When I Was Your Man' (emotional V → #v°7 → vi ballad lift)"
          ],
          guitarTip:
            "Play G7 as 3-x-3-4-3-x, then slide ONLY your index finger up one fret to G#dim7 (4-x-3-4-3-x) while keeping your other three fingers frozen on the fretboard, then slide into Am7 (5-x-5-5-5-x). It's one of the slickest 3-chord moves on guitar.",
          pianoTip:
            "Play B–D–F in your right hand over G in the left hand (G7). Keep your right hand completely still and move your left hand up one black key to G# (G#dim7), then resolve left hand to A and right hand up to C–E–G (Am7)."
        }
      ],
      commonTraps: [
        "Putting an ascending dim7 chord in a spot where no half-step gap exists (like between iii and IV, or vii and I): E → F is already a half step, so forcing an 'E#dim7' creates Fdim7, which is a common-tone chord rather than an ascending passing chord.",
        "Leaving the bass static when you want an ascending passing feel: if your bassist stays on C while the guitar plays C#dim7, you lose the chromatic bass staircase and create a tense slash-chord clash instead.",
        "Over-stacking all four ascending dim7 chords in every single verse: using one or two strategic chromatic climbs (like #iv°7 → I/5 at the end of a verse or #v°7 → vi entering the chorus) hits far harder than turning the whole song into a constant chromatic slide."
      ],
      songwritingMoves: [
        "Take any standard four-chord pop loop (like C – G – Am – F) and split the G bar into 2 beats of G + 2 beats of G#dim7 leading into Am—instant Oasis / J-Pop lift with zero melody rewrites.",
        "In a pre-chorus that sits on IV (F) for two bars, turn the second bar into F#dim7 resolving to C/G on the chorus downbeat for a massive gospel/Beatles launch.",
        "Keep your vocal melody hovering on a common tone (like C across F → F#dim7 → C/G, or B/D across G7 → G#dim7) so the chords shift cinematically underneath a simple, singable hook."
      ]
    },
    {
      id: "ch05-sec03-descending-passing",
      title: "3. Descending Passing Diminished Chords",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II · Ch. 6.3 + Chromatic Voice Leading",
      summary:
        "Discover why descending dim7 chords like biii°7 → ii7 (Ebdim7 → Dm7) and bvi°7 → V7 (Abdim7 → G7) are NOT leading-tone chords, and how they create velvet-smooth jazz-pop and bossa nova descents.",
      deepDive: [
        "When songwriters first encounter Ebdim7 → Dm7 (biii°7 → ii7) in a jazz standard or classic pop turnaround (Cmaj7 → Em7 → Ebdim7 → Dm7 → G7), they often assume it works just like an ascending diminished chord in reverse. From first principles, it cannot: a leading tone MUST resolve UP by a half step into the root of its target. Here, the bass moves DOWN by a half step (Eb → D). So what is Ebdim7 actually doing?",
        "Spell out the notes and the secret jumps off the page. Ebdim7 contains Eb–Gb–A–C (which is enharmonically F#–A–C–Eb, Family I). Look at its target chord, Dm7 (D–F–A–C). Two notes—A and C—are ALREADY common tones in Dm7! Meanwhile, the other two notes sit a single half step above Dm7's root and minor third: Eb slides down a half step to D, and Gb (F#) slides down a half step to F. Rather than acting as a secondary leading-tone chord, biii°7 is a common-tone chromatic neighbor bridge: it holds the top half of Dm7 completely still while the bottom half melts downward by semitones.",
        "The second iconic descending diminished move—bvi°7 → V7 (Abdim7 → G7)—is even sleeker. Spell out Abdim7: Ab–B–D–F (Family III). Now spell out G7: G–B–D–F. Three out of four notes (B, D, and F) are ALREADY inside G7! Literally the ONLY note that moves is the bass: Ab drops one half step to G. In other words, Abdim7 → G7 is just a G7b9 chord with its b9 (Ab) temporarily placed in the bass before resolving down to the root G. That single-note melt is why Abdim7 → G7 feels like exhaling a long, sighing breath right before a cadence.",
        "Because descending passing diminished chords resolve downward by semitone rather than straining upward like leading tones, they carry a completely different emotional temperature. Ascending dim7 chords feel bright, eager, and gospel-charged; descending dim7 chords feel wistful, nostalgic, urbane, and slightly melancholic—the signature harmonic perfume of Tin Pan Alley, bossa nova, Billy Joel ballads, Stevie Wonder, and modern jazz-pop."
      ],
      concepts: [
        {
          term: "The biii°7 → ii7 Turnaround",
          formula: "iii7 → biii°7 → ii7 → V7 (Em7 → Ebdim7 → Dm7 → G7)",
          explanation:
            "Replaces the standard VI7 (A7) in a iii–VI–ii–V turnaround with a descending chromatic bassline (E → Eb → D). Ebdim7 shares A and C with Dm7 while Eb → D and Gb → F melt downward by half step.",
          emotionalColor: "Sophisticated, nostalgic, smooth classic-pop melancholy",
          example: "Cmaj7 → Em7 → Ebdim7 → Dm7 → G7"
        },
        {
          term: "The bvi°7 → V7 Single-Note Melt",
          formula: "vi7 → bvi°7 → V7 (Am7 → Abdim7 → G7)",
          explanation:
            "Abdim7 (Ab–B–D–F) shares B, D, and F with G7 (G–B–D–F). Dropping only the bass from Ab to G converts the dim7 instantaneously into V7—effectively resolving a b9 suspension in the bass.",
          emotionalColor: "Sighing, cinematic, velvet-smooth tension release",
          example: "Am7 → Abdim7 → G7 → Cmaj7"
        },
        {
          term: "Common-Tone Bridge vs. Leading-Tone Pull",
          formula: "Ascending = bass up ½ step (vii°7/x) · Descending = bass down ½ step (upper-neighbor bridge)",
          explanation:
            "Ascending dim7 chords create dominant tension targeting the next root from below. Descending dim7 chords act as chromatic passing/neighbor suspensions whose upper voices are mostly already sitting inside the destination chord.",
          emotionalColor: "Ascending = striving upward · Descending = drifting gracefully downward",
          example: "C#dim7 → Dm7 (leading tone) vs. Ebdim7 → Dm7 (common-tone melt)"
        },
        {
          term: "Double Chromatic Descent (G/B → Bbdim7 → Am7 → Abdim7 → G7)",
          formula: "7 → b7 → 6 → b6 → 5 in the bass",
          explanation:
            "Combining a descending bii/bvii°7 (Bbdim7 → Am7) with bvi°7 (Abdim7 → G7) produces a continuous five-note chromatic bass waterfall from scale degree 7 all the way down to 5.",
          emotionalColor: "Deeply romantic, bossa-nova cool, heartbreaking elegance",
          example: "C → G/B → Bbdim7 → Am7 → Abdim7 → G7"
        }
      ],
      tables: [
        {
          caption: "Ascending vs. Descending Passing Diminished Mechanics (Key of C)",
          headers: [
            "Direction",
            "Example",
            "Bass Motion",
            "Common Tones with Target",
            "True Harmonic Role",
            "Emotional Feel"
          ],
          rows: [
            [
              "Ascending",
              "C#dim7 → Dm7",
              "Up ½ step (C# → D)",
              "0 (all 4 voices resolve)",
              "Secondary leading-tone (vii°7/ii = rootless A7b9)",
              "Energetic, gospel surge, bright forward push"
            ],
            [
              "Descending",
              "Ebdim7 → Dm7",
              "Down ½ step (Eb → D)",
              "2 notes held (A, C); Eb→D, Gb→F",
              "Chromatic upper-neighbor / common-tone bridge",
              "Wistful, urbane, smooth jazz-pop sigh"
            ],
            [
              "Ascending",
              "F#dim7 → G",
              "Up ½ step (F# → G)",
              "0 (or C held into C/G)",
              "Secondary leading-tone (vii°7/V = rootless D7b9)",
              "Triumphant lift, church/Beatles climax"
            ],
            [
              "Descending",
              "Abdim7 → G7",
              "Down ½ step (Ab → G)",
              "3 notes held (B, D, F); only Ab→G moves",
              "Rootless/inverted G7b9 bass suspension",
              "Velvet melt, noir elegance, tender exhale"
            ]
          ]
        }
      ],
      examples: [
        {
          id: "ch05-ex06-biii-turnaround",
          title: "The Velvet Jazz-Pop Turnaround (iii7 → biii°7 → ii7 → V7)",
          key: "C",
          mode: "major",
          tempoBpm: 94,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm home tonic" },
            { roman: "iii7", symbol: "Em7", degree: "3", functionTag: "Tonic Prol.", beats: 2, note: "Starts the descent on E" },
            { roman: "biii°7", symbol: "Ebdim7", degree: "chromatic", functionTag: "Desc. Pass. Dim", beats: 2, note: "Bass melts E → Eb; A & C prepare Dm7" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 2, note: "Eb→D, Gb→F smooth landing" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Classic ii–V cadence" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Settles home" }
          ],
          hookTheoryInsight:
            "Compare Em7 – A7 – Dm7 – G7 with Em7 – Ebdim7 – Dm7 – G7. The A7 version has a punchy circle-of-fifths bounce; the Ebdim7 version replaces that leap with a silky chromatic slide (E → Eb → D) that sounds effortlessly classy and nostalgic. It's the secret sauce behind countless standards, Disney ballads, and Laufey-style modern jazz-pop songs.",
          voiceLeading:
            "Em7 (E–G–B–D) → Ebdim7 (Eb–Gb–A–C): E→Eb and G→Gb descend by half step while B→A and D→C descend by whole step. Then from Ebdim7 into Dm7 (D–F–A–C), A and C freeze completely while Eb→D and Gb→F slide down one more half step.",
          realSongs: [
            "Cole Porter – 'Night and Day' (classic biii°7 descending chromatic turnaround)",
            "Laufey – 'From the Start' (modern bossa/jazz-pop chromatic passing dim7s)",
            "Billy Joel – 'Just the Way You Are' (silky jazz-pop descending passing harmony)",
            "Antônio Carlos Jobim – 'Corcovado (Quiet Nights of Quiet Stars)' (signature descending dim7 elegance)"
          ],
          guitarTip:
            "Play Em7 at the 7th fret (x-7-9-7-8-x), slide down one fret to Ebdim7 (x-6-7-5-7-x), then slide down one more fret into Dm7 (x-5-7-5-6-x), and pivot to G7 (3-x-3-4-3-x). Your hand glides smoothly down the neck one fret per chord.",
          pianoTip:
            "Voice Em7 as E + (G–B–D), Ebdim7 as Eb + (Gb–A–C), and Dm7 as D + (F–A–C). Notice how your top two fingers (A and C) stay completely locked on Ebdim7 → Dm7 while only your thumb and left hand drop one half step."
        },
        {
          id: "ch05-ex07-double-chromatic-waterfall",
          title: "The Double Chromatic Waterfall (B → Bb → A → Ab → G)",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 2, note: "Bass starts on C" },
            { roman: "V/7", symbol: "G/B", degree: "5", functionTag: "Inversion", beats: 2, note: "Bass steps down to B" },
            { roman: "bvii°7", symbol: "Bbdim7", degree: "chromatic", functionTag: "Desc. Pass. Dim", beats: 2, note: "Bass melts B → Bb; E & G hold" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub.", beats: 2, note: "Bb→A, Db→C smooth landing" },
            { roman: "bvi°7", symbol: "Abdim7", degree: "chromatic", functionTag: "Bass b9 Melt", beats: 2, note: "B–D–F already belong to G7!" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Single-note bass melt Ab → G" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Lush, cinematic resolution" }
          ],
          hookTheoryInsight:
            "Here you stack two descending diminished bridges back-to-back to create a continuous six-note chromatic descent in the bass: C → B → Bb → A → Ab → G. Unlike a rock 'line cliché' over a single static chord, every chromatic bass step here gets its own lush, shifting harmony.",
          voiceLeading:
            "Bbdim7 (Bb–Db–E–G) shares E and G with Am7 (A–C–E–G) while Bb→A and Db→C slide down by half step. Then Abdim7 (Ab–B–D–F) shares B, D, and F with G7 (G–B–D–F), so only Ab→G moves. Two ultra-smooth semitone waterfalls in a row.",
          realSongs: [
            "The Beatles – 'Michelle' & 'Something' (chromatic descending basslines with dim7 bridges)",
            "Stevie Wonder – 'Overjoyed' (velvet descending dim7 passing voicings)",
            "Frank Sinatra / Nelson Riddle arrangements (classic C → G/B → Bbdim7 → Am7 → Abdim7 → G7)",
            "Sufjan Stevens – 'Chicago' / chamber-pop chromatic bass descents"
          ],
          guitarTip:
            "Keep the entire descent on the 5th and 6th strings: C (x-3-2-0-1-0) → G/B (x-2-0-0-3-x) → Bbdim7 (x-1-2-0-2-x) → Am7 (x-0-2-0-1-0) → Abdim7 (4-x-3-4-3-x) → G7 (3-x-3-4-3-x). Open G string rings like a bell through the first four chords!",
          pianoTip:
            "Play the descending chromatic bass line (C–B–Bb–A–Ab–G) with steady quarter-note pulse in the left hand. In the right hand, notice how B–D–F on Abdim7 doesn't move a single millimeter when the left hand drops from Ab to G."
        }
      ],
      commonTraps: [
        "Trying to force a descending dim7 chord to resolve to a major triad in root position when a minor 7th or dominant 7th target is what makes the common-tone glue work: Ebdim7 → Dm7 glows because A and C stay held; Abdim7 → G7 glows because B, D, and F stay held.",
        "Spelling or thinking of Ebdim7 → Dm7 as 'D#dim7 → Dm7': while the pitches are identical, thinking 'Eb' clarifies that the bass is resolving DOWN to D, which helps you voice the upper notes (A and C) as stationary common tones.",
        "Rushing the tempo: descending diminished chords shine when the listener has time to savor the half-step sighs. At blistering punk tempos, they blur; at ballad, mid-tempo groove, or bossa nova tempos, they feel hypnotic."
      ],
      songwritingMoves: [
        "Take any standard iii–vi–ii–V turnaround (Em7 – Am7 – Dm7 – G7) and swap Am7 for Ebdim7 to instantly give your verse a vintage jazz-pop or bossa nova glow.",
        "Before a big chorus turnaround on V7 (G7), steal the first 2 beats of the G7 bar for bvi°7 (Abdim7) right after Am7—your audience will feel a gorgeous, sighing half-step drop into the dominant.",
        "Write a vocal melody that sits peacefully on scale degree 5 (G) or 1 (C) during a descending dim7 turnaround; the shifting chromatic chords underneath will make a simple sustained note feel deeply emotional."
      ]
    },
    {
      id: "ch05-sec04-common-tone-dim7",
      title: "4. Common-Tone Diminished Seventh (CT°7)",
      level: "Advanced",
      hooktheoryRef: "Chromatic Prolongation · CT°7",
      summary:
        "Hold the root completely stationary while two upper voices slide by half step (C → Cdim7 → C, F → Fdim7 → F) to create weightless Disney, Broadway, and classic pop shimmer.",
      deepDive: [
        "So far we have seen diminished seventh chords that push upward by half step (ascending secondary leading-tone) and melt downward by half step (descending passing bridge). The third great use of dim7 doesn't move the bass at all: the Common-Tone Diminished Seventh (CT°7). In C → Cdim7 → C (or Cmaj7 → Cdim7 → Cmaj7), the root C stays anchored in the bass the entire time.",
        "Because C does not move, Cdim7 (C–Eb–Gb–A, Family I) is NOT functioning as a dominant or a leading-tone chord—it has zero cadential gravity. Instead, it is a pure chromatic embellishment of the C major triad. Look at each voice: C holds steady as a common-tone pedal; E dips a half step down to Eb and blooms back up to E; G dips a half step down to Gb (F#) and blooms back up to G; and an optional inner voice steps from G up to A (or holds the 6th) and returns to G. It's a double chromatic lower-neighbor motion wrapped around a stationary root.",
        "That stationary root gives CT°7 an unmistakable emotional aura: dreamy, wistful, nostalgic, and magical—like sunlight refracting through a prism without the camera ever leaving the room. Classic Hollywood, Golden Age Disney ('When You Wish Upon a Star'), Rodgers & Hammerstein, Brian Wilson, and Stevie Wonder all adore CT°7 because it lets you linger on a tonic (I → CT°7 → I) or subdominant (IV → CT°7/IV → IV) for twice as long without the harmony ever feeling stagnant.",
        "You can also use CT°7 as a springboard rather than a boomerang. In C → F → Fdim7 → C/E, the F stays stationary as F major transforms into Fdim7 (F–Ab–B–D), creating a sudden dark cloud of minor-iv flavor—and then B→C, D→E, F→E/G resolve cleanly into first-inversion tonic C/E! Notice that Fdim7 is enharmonically Bdim7 (vii°7 in C), so CT°7 on IV doubles as an inverted vii°7 that slides gracefully back to tonic."
      ],
      concepts: [
        {
          term: "Common-Tone Diminished 7th (CT°7)",
          formula: "I → I°7 → I (e.g., C → Cdim7 → C) or IV → IV°7 → IV (F → Fdim7 → F)",
          explanation:
            "A non-dominant diminished 7th chord that shares its root (the common tone) with the major triad or major 7th chord it decorates. It prolongs harmony rather than driving toward a new key or cadence.",
          emotionalColor: "Dreamy, nostalgic, shimmering Disney/Broadway magic",
          example: "Cmaj7 → Cdim7 → Cmaj7"
        },
        {
          term: "Double Chromatic Neighbor Motion",
          formula: "E → Eb → E and G → Gb → G over a held C root",
          explanation:
            "The voice-leading engine inside CT°7: while the bass holds 1, the 3rd and 5th both dip a half step into b3 and b5 (creating a brief shadow of diminished color) before rising right back to 3 and 5.",
          emotionalColor: "Chiaroscuro—brief bittersweet shadow dissolving into warm light",
          example: "C (C–E–G) → Cdim7 (C–Eb–Gb–A) → C (C–E–G)"
        },
        {
          term: "Subdominant CT°7 Pivot (IV → IV°7 → I/3)",
          formula: "F → Fdim7 → C/E",
          explanation:
            "Fdim7 shares F with F major (common-tone shimmer), but because Fdim7 = Bdim7 (vii°7 of C), it simultaneously acts as an inverted dominant-function chord that resolves smoothly down a half step in the bass (F → E) into C/E.",
          emotionalColor: "Heart-swelling, cinematic bittersweetness",
          example: "F → Fdim7 → C/E → Dm7 → G7 → C"
        },
        {
          term: "CT°7 on V (Dominant Shimmer)",
          formula: "G7 → Gdim7 → G7 (or C/G → Gdim7 → C/G)",
          explanation:
            "Holding scale degree 5 (G) in the bass while dipping into Gdim7 (G–Bb–Db–E) creates a bluesy, noir prolongation on the dominant before finally launching into the chorus.",
          emotionalColor: "Smoky, suspenseful, vintage lounge intrigue",
          example: "G7 → Gdim7 → G7 → Cmaj7"
        }
      ],
      tables: [
        {
          caption: "Common-Tone Diminished 7th (CT°7) Voice-by-Voice Anatomy",
          headers: [
            "Voice",
            "I → CT°7 → I (in C)",
            "Motion",
            "IV → CT°7/IV → I/3 (in C)",
            "Motion"
          ],
          rows: [
            [
              "Bass (Root)",
              "C → C → C",
              "Stationary common-tone pedal",
              "F → F → E",
              "Held F, then steps down ½ step to E"
            ],
            [
              "Voice 2 (3rd)",
              "E → Eb → E",
              "Lower chromatic neighbor (−½, +½)",
              "A → Ab → G",
              "Smooth chromatic descent (A → Ab → G)"
            ],
            [
              "Voice 3 (5th)",
              "G → Gb → G",
              "Lower chromatic neighbor (−½, +½)",
              "C → B → C",
              "Lower chromatic neighbor (−½, +½)"
            ],
            [
              "Voice 4 (Color)",
              "G → A → G (or B → A → B)",
              "Gentle 6th/7th shimmer",
              "C → D → C (or E)",
              "Upper neighbor bloom"
            ]
          ]
        }
      ],
      examples: [
        {
          id: "ch05-ex08-disney-tonic-shimmer",
          title: "The Disney & Broadway Tonic Shimmer (I → CT°7 → I)",
          key: "C",
          mode: "major",
          tempoBpm: 78,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm, open opening chord" },
            { roman: "CT°7", symbol: "Cdim7", degree: "chromatic", functionTag: "CT°7 Shimmer", beats: 4, note: "Root C stays frozen; E→Eb, G→Gb" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Shadow dissolves back into light" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Prol.", beats: 4, note: "Gentle turn into the phrase" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 2, note: "Sets up cadence" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Resolves home" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Peaceful tonic arrival" }
          ],
          hookTheoryInsight:
            "Sitting on Cmaj7 for three straight bars would normally feel static. Dropping Cdim7 into bar 2 keeps the root glued to C while bathing the harmony in a fleeting, nostalgic shadow. When Cmaj7 returns in bar 3, it feels newly illuminated—the exact harmonic opening gesture of classic Broadway ballads and storybook film scores.",
          voiceLeading:
            "Hold C in the bass for all 12 beats of bars 1–3. In the upper voices, E–G–B (Cmaj7) shifts down cleanly to Eb–Gb–A (Cdim7)—three parallel half-step/whole-step dips—and then floats right back up to E–G–B.",
          realSongs: [
            "Leigh Harline – 'When You Wish Upon a Star' (opening I → CT°7 shimmer ethos)",
            "Frank Churchill – 'Someday My Prince Will Come' (storybook CT°7 nostalgia)",
            "The Beach Boys – 'God Only Knows' (Brian Wilson's stationary-bass chromatic color)",
            "Norah Jones – 'Don't Know Why' (gentle jazz-pop chromatic tonic coloring)"
          ],
          guitarTip:
            "Play Cmaj7 as x-3-2-0-0-0 (or x-3-5-4-5-x), then shift to Cdim7 as x-3-4-2-4-x (keeping your index finger rooted on C at the 3rd fret of the A string), and glide right back to Cmaj7.",
          pianoTip:
            "Sustain a low C octave in your left hand across bars 1–3 with the damper pedal (clearing the pedal on each chord change while re-striking or holding C). In your right hand, alternate E–G–B → Eb–Gb–A → E–G–B with a soft, bell-like touch."
        },
        {
          id: "ch05-ex09-subdominant-ct-pivot",
          title: "Subdominant Shimmer & Classic Pop Release (IV → CT°7/IV → I/3)",
          key: "C",
          mode: "major",
          tempoBpm: 86,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Home base" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Warm emotional swell" },
            { roman: "CT°7/IV", symbol: "Fdim7", degree: "chromatic", functionTag: "CT°7 / vii°7", beats: 4, note: "Holds F; A→Ab, C→B creates dark ache" },
            { roman: "I/3", symbol: "C/E", degree: "1", functionTag: "Tonic (1st Inv)", beats: 4, note: "F→E bass step + Ab→G resolution" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 2, note: "Continues stepwise bass E → D" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Cadential dominant" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Full resolution" }
          ],
          hookTheoryInsight:
            "You probably already know the heartbreak of IV → iv → I (F → Fm → C). Upgrading Fm to Fdim7 adds the leading tone B right inside the chord, making the transition into C/E twice as poignant—it combines the dark minor-plagal ache of Ab→G with the razor-sharp leading-tone pull of B→C.",
          voiceLeading:
            "F (F–A–C) → Fdim7 (F–Ab–B–D): F stays anchored while A→Ab and C→B drop by half step. Then Fdim7 → C/E (E–G–C–E): F drops a half step to E, Ab drops a half step to G, and B rises a half step back to C!",
          realSongs: [
            "The Beatles – 'In My Life' & 'If I Fell' (bittersweet IV → minor/dim7 → I turns)",
            "Elton John – 'Your Song' (classic pop subdominant chromatic coloring)",
            "Queen – 'Love of My Life' (heart-tugging IV → CT°7/IV → I/3 ballad move)",
            "Stevie Wonder – 'Lately' (lush chromatic subdominant prolongations)"
          ],
          guitarTip:
            "Play F as 1-x-3-2-1-x, slide the middle/upper notes into Fdim7 (1-x-0-1-0-x — open D and B strings ring effortlessly!), then lift your thumb/index off the 1st fret into C/E (0-3-2-0-1-0). Effortless campfire-to-Broadway magic.",
          pianoTip:
            "Hold F in the left hand for F (F–A–C) and Fdim7 (F–Ab–B–D), then let the left hand drop one white key to E while the right hand resolves Ab→G and B→C into C/E."
        }
      ],
      commonTraps: [
        "Resolving CT°7 to the wrong chord when you wanted a tonic shimmer: if you play C → Cdim7 → Dm7, your ear suddenly reinterprets Cdim7 as an awkward passing chord instead of a dreamy tonic decoration. To get the pure CT°7 shimmer, return to C (or step smoothly to a chord sharing the resolved voices like C/E after Fdim7).",
        "Clashing melody notes against CT°7: if your vocal melody sits on the natural 3rd (E) or natural 5th (G) while the band plays Cdim7 (C–Eb–Gb–A), you'll get a harsh minor-second rub. Put the melody on the common tone C (or let the melody dip down to Eb/Gb with the chord) for a glassy, consonant shimmer.",
        "Using heavy, distorted power chords or aggressive staccato strumming on CT°7: this chord thrives on sustain, acoustic resonance, piano pedal, or lush strings/pads so the listener can hear the upper voices bloom."
      ],
      songwritingMoves: [
        "Opening a ballad with two bars of I? Split them into 1 bar of Imaj7 + 1 bar of CT°7 (Idim7) + 1 bar of Imaj7 to create an instant cinematic curtain-raiser before the first lyric even finishes.",
        "Upgrade your favorite IV → iv → I (F → Fm → C) heartbreaker to F → Fdim7 → C/E on the bridge or final chorus for extra Broadway/Queen grandeur.",
        "Hold a single vocal note on scale degree 1 (C) across Cmaj7 → Cdim7 → Cmaj7—the stationary pitch feels like a spotlight while the harmony shimmers around it."
      ]
    },
    {
      id: "ch05-sec05-four-way-portal",
      title: "5. The 4-Way Diminished 7th Portal (Enharmonic Reinterpretation & Barry Harris)",
      level: "Masterclass",
      hooktheoryRef: "Masterclass · Enharmonic Modulation & Barry Harris",
      summary:
        "Unlock the ultimate modulation hack: treat any of a dim7 chord's four notes as a leading tone—or drop any single note by a half step (the Barry Harris secret)—to teleport seamlessly into four distant keys.",
      deepDive: [
        "Everything we learned in Section 1 about symmetry now pays off at the masterclass level. Because a diminished seventh chord divides the octave into four identical minor thirds, ANY one of its four notes can act as a leading tone (^7) pulling up a half step into a new tonic. Take Bdim7 (B–D–F–Ab). If your ear treats B as the leading tone, it resolves to C major or C minor. Re-spell that exact same chord as Ddim7 (D–F–Ab–Cb), and D pulls up into Eb major or Eb minor. Re-spell it as Fdim7 (F–Ab–Cb–Ebb), and F pulls up into Gb major or Gb minor. Re-spell it as G#dim7 (G#–B–D–F), and G# pulls up into A major or A minor. One single chord is a 4-way revolving door into EIGHT keys (four major, four minor) spaced a minor third apart—including a key a full tritone away (C → Gb)!",
        "Jazz legend Barry Harris popularized an even more practical way to see this portal, often called the Drop-One Rule: lower ANY ONE note of a dim7 chord by a half step, and it instantly transforms into a Dominant 7th chord! Test it on Bdim7 (B–D–F–Ab): lower B → Bb and you get Bb–D–F–Ab (Bb7, resolving to Eb/Ebm); lower D → Db and you get B–Db–F–Ab = Db–F–Ab–Cb (Db7, resolving to Gb/Gbm); lower F → E and you get B–D–E–G# = E–G#–B–D (E7, resolving to A/Am); lower Ab → G and you get G–B–D–F (G7, resolving to C/Cm). One dim7 chord is literally the mother of four dominant seventh chords!",
        "The mirror image of Barry Harris's rule is equally magical: RAISE any one note of a dim7 chord by a half step, and it becomes a minor 6th (m6) / half-diminished (m7b5) chord! Raise B → C in Bdim7 (B–D–F–Ab) and you get C–D–F–Ab = Fm6 (or Dm7b5). Raise D → Eb and you get Abm6 (Fm7b5). Raise F → F# and you get Bm6 (G#m7b5). Raise Ab → A and you get Dm6 (Bm7b5). This is the geometric backbone of Barry Harris's famous 6th-Diminished Scale (C–D–E–F–G–Ab–A–B): alternate inversions of C6 (C–E–G–A) with inversions of Ddim7 (D–F–Ab–B), and you can harmonize an entire melody with silky, Ellington-and-Gospel block chords where every melody note gets its own moving chord.",
        "For songwriters, the 4-Way Portal solves the hardest problem in arrangement: how to modulate to a distant key (especially up a minor third from C to Eb, or down a minor third from C to A) without a cheesy truck-driver gear shift. Approach Bdim7 naturally inside your home key of C major (for example, Cmaj7 → Dm7 → Bdim7), then drop B down a half step to Bb7 and land on Ebmaj7! Because Bdim7 belongs completely naturally to C major AND sits one half step away from Bb7 (V7 of Eb), the listener's ear glides through the wormhole before they even realize the key center has teleported."
      ],
      concepts: [
        {
          term: "Enharmonic Reinterpretation (4-Way Portal)",
          formula: "1 dim7 chord = vii°7 of 4 major keys + 4 minor keys (minor-3rd axis)",
          explanation:
            "Because all four intervals in a dim7 chord are minor thirds, the listener cannot tell which note is the leading tone until it resolves. Enter the chord from one key and exit through any of the other three leading tones.",
          emotionalColor: "Surreal, cinematic teleportation—effortless key-center plot twist",
          example: "Enter Bdim7 in C major → exit as Ddim7 into Eb major (or G#dim7 into A major)"
        },
        {
          term: "The Barry Harris Drop-One Rule",
          formula: "Lower ANY 1 note of a dim7 by ½ step → Dominant 7th chord",
          explanation:
            "Every dim7 chord sits exactly one semitone above four different dominant 7th chords (whose roots themselves form a dim7 family). Dropping one finger by one fret or one piano key unlocks four instant V7 → I modulations.",
          emotionalColor: "Effortless jazz-gospel alchemy, instant pivot authority",
          example: "Bdim7 (B–D–F–Ab): B→Bb = Bb7 · D→Db = Db7 · F→E = E7 · Ab→G = G7"
        },
        {
          term: "The Raise-One Rule (m6 / m7b5)",
          formula: "Raise ANY 1 note of a dim7 by ½ step → m6 (or m7b5) chord",
          explanation:
            "The exact inverse of the Drop-One Rule. Raising any single voice of a dim7 by a half step turns tension into a lush minor-6th or half-diminished chord—ideal for smooth minor-key turnarounds and neo-soul voicings.",
          emotionalColor: "Warm, bittersweet, velvety jazz-ballad bloom",
          example: "Bdim7 (B–D–F–Ab): raise Ab→A = Dm6 / Bm7b5 · raise B→C = Fm6 / Dm7b5"
        },
        {
          term: "Barry Harris Major 6th-Diminished Scale",
          formula: "1–2–3–4–5–b6–6–7 = C6 (C–E–G–A) + Ddim7 (D–F–Ab–B)",
          explanation:
            "Adding b6 (Ab) to the C major scale creates an 8-note symmetrical scale that splits cleanly into two alternating 4-note chords: tonic C6 on chord tones and Ddim7 on passing tones. Every step up the scale alternates stability and shimmering motion.",
          emotionalColor: "Classic gospel piano, Duke Ellington big band, timeless harmonic motion",
          example: "C6 → Ddim7 → C6/E → Fdim7 → C6/G → Abdim7 → C6/A → Bdim7 → C6"
        }
      ],
      tables: [
        {
          caption: "The 4-Way Dominant-7 & Key Resolution Matrix (Starting from Bdim7: B – D – F – Ab)",
          headers: [
            "Note Lowered (−½ step)",
            "Resulting Dom7",
            "Enharmonic Dim7 Role",
            "Target Keys (Maj / Min)",
            "Distance from Home Key C"
          ],
          rows: [
            [
              "Ab → G",
              "G7 (G–B–D–F)",
              "Bdim7 = vii°7 in C",
              "C major / C minor",
              "Home Key (0 semitones)"
            ],
            [
              "B → Bb",
              "Bb7 (Bb–D–F–Ab)",
              "Ddim7 = vii°7 in Eb",
              "Eb major / Eb minor",
              "Up a minor 3rd (+3 semitones)"
            ],
            [
              "D → Db",
              "Db7 (Db–F–Ab–Cb)",
              "Fdim7 = vii°7 in Gb",
              "Gb major / F# minor",
              "Tritone away (+6 semitones!)"
            ],
            [
              "F → E",
              "E7 (E–G#–B–D)",
              "G#dim7 = vii°7 in A",
              "A major / A minor",
              "Down a minor 3rd (−3 semitones)"
            ]
          ]
        }
      ],
      examples: [
        {
          id: "ch05-ex10-portal-c-to-eb",
          title: "Stealth Modulation Portal: C Major → Eb Major via Bdim7 → Bb7",
          key: "C",
          mode: "major",
          tempoBpm: 90,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Home Tonic", beats: 4, note: "Establishes C major" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Predominant", beats: 4, note: "Natural phrase expansion" },
            { roman: "vii°7 → vii°7/bIII", symbol: "Bdim7", degree: "7", functionTag: "4-Way Portal", beats: 2, note: "Enters as vii°7 in C (B–D–F–Ab)" },
            { roman: "V7 (in Eb)", symbol: "Bb7", degree: "chromatic", functionTag: "Drop-One Pivot", beats: 2, note: "Drop B → Bb! D–F–Ab stay frozen" },
            { roman: "I (in Eb)", symbol: "Ebmaj7", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "Luminous lift up a minor 3rd to Eb!" },
            { roman: "IV (in Eb)", symbol: "Abmaj7", degree: "chromatic", functionTag: "New Predom.", beats: 4, note: "Confirms the new key of Eb" },
            { roman: "V7 (in Eb)", symbol: "Bb7", degree: "chromatic", functionTag: "New Dom.", beats: 2, note: "Locks in Eb major" },
            { roman: "I (in Eb)", symbol: "Ebmaj7", degree: "chromatic", functionTag: "New Tonic", beats: 2, note: "Feels like home" }
          ],
          hookTheoryInsight:
            "Modulating up a minor third (C → Eb) is one of the most thrilling lifts in film music and progressive pop—it feels brighter and more heroic than a standard half-step shift. Using Bdim7 → Bb7 makes the jump completely seamless because three notes (D–F–Ab) never move; only B slips down to Bb.",
          voiceLeading:
            "Fmaj7 (F–A–C–E) → Bdim7 (B–D–F–Ab) feels 100% diatonic/harmonic-minor in C. Then B drops a single half step to Bb while D–F–Ab stay completely still, birthing Bb7 (Bb–D–F–Ab). Finally, D→Eb and Ab→G resolve cleanly into Ebmaj7 (Eb–G–Bb–D).",
          realSongs: [
            "Stevie Wonder – 'Golden Lady' & 'All in Love Is Fair' (seamless dim7/dominant key pivots)",
            "The Beatles – 'Penny Lane' (chromatic pivot modulations between major keys)",
            "Franz Schubert – 'String Quintet in C' (classic enharmonic dim7 modulations across minor thirds)",
            "Koji Kondo / Japanese RPG scores (C → Eb heroic bridge modulations via dim7 portals)"
          ],
          guitarTip:
            "Play Bdim7 as x-2-3-1-3-x (B–F–Ab–D), then drop ONLY your index/middle finger on the 5th string down one fret to Bb7 (x-1-3-1-3-x), then resolve straight to Ebmaj7 (x-6-8-7-8-x or x-x-1-3-3-3). One finger moves one fret and you're in a brand-new key.",
          pianoTip:
            "Play D–F–Ab in your right hand over B in your left hand (Bdim7). Keep your right hand completely frozen and drop your left hand one half step to Bb (Bb7), then glide right into Ebmaj7 (Eb + G–Bb–D)."
        },
        {
          id: "ch05-ex11-portal-c-to-a",
          title: "Bright Bridge Teleport: C Major → A Major via Bdim7 → E7",
          key: "C",
          mode: "major",
          tempoBpm: 98,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Home Tonic", beats: 4, note: "Home key C major" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Sets up the pivot" },
            { roman: "vii°7 → vii°7/VI", symbol: "Bdim7", degree: "7", functionTag: "4-Way Portal", beats: 2, note: "B–D–F–G# (same keys as B–D–F–Ab)" },
            { roman: "V7 (in A)", symbol: "E7", degree: "chromatic", functionTag: "Drop-One Pivot", beats: 2, note: "Drop F → E! B–D–G# stay frozen" },
            { roman: "I (in A)", symbol: "Amaj7", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "Radiant shift to A major (+3 sharps!)" },
            { roman: "vi7 (in A)", symbol: "F#m7", degree: "chromatic", functionTag: "New vi", beats: 4, note: "Confirms the new sunny key" },
            { roman: "ii7 (in A)", symbol: "Bm7", degree: "chromatic", functionTag: "New ii", beats: 2, note: "Prepares A cadence" },
            { roman: "V7 (in A)", symbol: "E7", degree: "chromatic", functionTag: "New V7", beats: 2, note: "Locks in A major" }
          ],
          hookTheoryInsight:
            "Jumping from C major (0 sharps) to A major (3 sharps) feels like stepping out of a shaded room into bright afternoon sunlight. Using the exact same Bdim7 portal from the previous example—but dropping F → E instead of B → Bb—teleports you straight into E7 → Amaj7 with zero friction.",
          voiceLeading:
            "From Bdim7 (B–D–F–G#), drop ONLY the note F down one half step to E. Immediately you are holding E–G#–B–D (E7), which resolves with classic V7 → I certainty into Amaj7 (A–C#–E–G#).",
          realSongs: [
            "Queen – 'Bohemian Rhapsody' & 'Don't Stop Me Now' (theatrical dim7-to-distant-key pivots)",
            "Beach Boys – 'Wouldn't It Be Nice' (radiant chromatic key-center leaps)",
            "Joni Mitchell / jazz-folk bridges (effortless minor-3rd key shifts)"
          ],
          guitarTip:
            "Play Bdim7 at the 4th fret (4-x-3-4-3-x = G#–F–B–D), drop the D-string 3rd fret (F) down one fret to the 2nd fret (E) while letting the open low E string ring—instant E7 (0-2-2-1-3-0 or x-x-2-4-3-4) into Amaj7 (x-0-2-1-2-0)!",
          pianoTip:
            "Hold B–D–F–G# in the right hand; drop ONLY your ring finger from F down to E (B–D–E–G#) with E in the left hand, then resolve cleanly to A + (A–C#–E–G#)."
        },
        {
          id: "ch05-ex12-barry-harris-6th-dim",
          title: "Barry Harris 6th-Diminished Scale Walk (C6 + Ddim7)",
          key: "C",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "I6", symbol: "C6", degree: "1", functionTag: "Tonic 6th", beats: 2, note: "C–E–G–A (melody on C)" },
            { roman: "vii°7/I", symbol: "Ddim7", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "D–F–Ab–B (melody on D)" },
            { roman: "I6/3", symbol: "C6/E", degree: "1", functionTag: "Tonic Inv.", beats: 2, note: "E–G–A–C (melody on E)" },
            { roman: "vii°7/I", symbol: "Fdim7", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "F–Ab–B–D (melody on F)" },
            { roman: "I6/5", symbol: "C6/G", degree: "1", functionTag: "Tonic Inv.", beats: 2, note: "G–A–C–E (melody on G)" },
            { roman: "vii°7/I", symbol: "Abdim7", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "Ab–B–D–F (melody on Ab)" },
            { roman: "I6/6", symbol: "C6/A", degree: "1", functionTag: "Tonic Inv.", beats: 2, note: "A–C–E–G (melody on A)" },
            { roman: "vii°7", symbol: "Bdim7", degree: "7", functionTag: "Leading-Tone", beats: 2, note: "B–D–F–Ab (melody on B → C6!)" }
          ],
          hookTheoryInsight:
            "Instead of sitting statically on one C chord for four bars while your melody climbs the scale, Barry Harris's 6th-Diminished system harmonizes EVERY single scale tone by alternating C6 inversions with Ddim7 inversions. Even though the chord symbols look complex, you are only ever using TWO chords: C6 and Family III dim7!",
          voiceLeading:
            "Every single voice moves strictly upward by step along the 8-note C major 6th-diminished scale (C–D–E–F–G–Ab–A–B–C). No leaps, no muddy clashes—just pure four-part choir/horn-section motion that sounds like Duke Ellington, gospel organ, and modern neo-soul all at once.",
          realSongs: [
            "Duke Ellington – 'Satin Doll' & big-band sax soli (6th-diminished block-chord voicings)",
            "Cory Henry / Snarky Puppy & gospel organists (6th-diminished walk-ups over tonic)",
            "George Shearing – 'Lullaby of Birdland' (locked-hands 6th-diminished piano style)",
            "Jacob Collier & Robert Glasper (modern neo-soul 6th-diminished reharmonizations)"
          ],
          guitarTip:
            "Practice this as Drop-2 voicings on the top four strings (D–G–B–E): alternate the four inversions of C6 (which are also Am7 inversions!) with the single movable dim7 shape (every 3 frets). Once your hand learns the alternating rhythm, you can harmonize any major melody on the fly.",
          pianoTip:
            "Play four-note close-position chords in your right hand climbing up the keyboard: C–E–G–A → D–F–Ab–B → E–G–A–C → F–Ab–B–D → G–A–C–E → Ab–B–D–F → A–C–E–G → B–D–F–Ab → C–E–G–A. Keep a light C pedal in the left hand to hear how luminous it sounds over a tonic groove."
        }
      ],
      commonTraps: [
        "Forgetting to confirm the new key after exiting the 4-way portal: if you pivot Cmaj7 → Bdim7 → Bb7 → Ebmaj7 and then immediately jump back to C, the modulation feels like an accidental detour. Follow the new tonic with at least a IV–V–I or ii–V–I in the new key so the listener's ear settles in.",
        "Dropping the wrong note when aiming for a specific key: remember the target key is always a fifth BELOW the dominant 7th you create (dropping B→Bb gives Bb7, which resolves to Eb—not Bb!).",
        "Overcomplicating the Barry Harris scale: don't memorize 8 separate chords—remember it is literally just TWO chords (I6 and vii°7) taking turns up the scale."
      ],
      songwritingMoves: [
        "Stuck writing a bridge that feels too similar to your verse? End the chorus on vii°7 (Bdim7 in C), drop B → Bb7, and launch the bridge in Eb major—then use that same Bdim7 at the end of the bridge (dropping Ab → G7) to teleport right back to C major for the final chorus!",
        "Use Barry Harris 6th-diminished alternating chords (C6 → Ddim7 → C6/E → Fdim7) as a 2-bar gospel/neo-soul intro or turnaround to give a simple major-key song instant harmonic richness.",
        "When arranging horns, backing vocals, or strings over a sustained tonic bar, harmonize a stepwise melody line using alternating I6 and vii°7 inversions for effortless, pro-level lushness."
      ]
    }
  ],
  drills: [
    {
      title: "Drill 1: The Gospel Chromatic Staircase",
      prompt:
        "Load this 8-chord ascending progression in C major into Studio and loop it at 90 BPM. Listen to how each secondary leading-tone dim7 chord (C#dim7, D#dim7, F#dim7) bridges a whole-step gap in the bass. Then compose a simple 4-bar vocal or lead melody that stays mostly on C, E, and G while the chromatic bass staircase climbs underneath.",
      targetProgression: "C C#dim7 Dm7 D#dim7 Em7 F F#dim7 G7",
      checkYourself:
        "Can you hear that C#dim7 pulls upward into Dm7 (rootless A7b9), D#dim7 pulls into Em7 (rootless B7b9), and F#dim7 pulls into G7 (rootless D7b9)—and why no dim7 chord was needed between Em7 and F?"
    },
    {
      title: "Drill 2: The Velvet Descending Turnaround",
      prompt:
        "Load this jazz-pop turnaround in C major and compare how Ebdim7 → Dm7 feels against C#dim7 → Dm7 from Drill 1. Next, swap the last two bars to try the double-waterfall descent (C → G/B → Bbdim7 → Am7 → Abdim7 → G7) and listen for the single-note melt from Abdim7 into G7.",
      targetProgression: "Cmaj7 Em7 Ebdim7 Dm7 G7 Cmaj7",
      checkYourself:
        "On piano or guitar, can you spot the two frozen common tones (A and C) shared by Ebdim7 and Dm7, and confirm why Ebdim7 is a chromatic neighbor bridge rather than a leading-tone chord?"
    },
    {
      title: "Drill 3: Disney / Broadway Common-Tone Shimmer",
      prompt:
        "Play this progression slowly (76–82 BPM) with sustained voicings. Notice how Cdim7 keeps the root C stationary for pure tonic shimmer, while Fdim7 holds F before stepping down a half step into C/E. Try singing or playing a single sustained C note across the first three chords.",
      targetProgression: "Cmaj7 Cdim7 Cmaj7 Fmaj7 Fdim7 C/E Dm7 G7",
      checkYourself:
        "Do you hear the difference between Cdim7 (non-dominant shimmer returning to Cmaj7) and Fdim7 (which acts both as CT°7/IV and as an inverted vii°7 pulling cleanly into C/E)?"
    },
    {
      title: "Drill 4: The 4-Way Barry Harris Modulation Portal",
      prompt:
        "Load this modulation from C major to Eb major via Bdim7 → Bb7. Once you hear how smoothly B drops to Bb, duplicate the arrangement and try two alternate exits from the EXACT same Bdim7 bar: (1) drop F → E7 → Amaj7, and (2) drop D → Db7 → Gbmaj7 (a tritone away!).",
      targetProgression: "Cmaj7 Dm7 Bdim7 Bb7 Ebmaj7 Cm7 Fm7 Bb7",
      checkYourself:
        "Can you name all four dominant 7th chords hiding one half step below Bdim7 (G7, Bb7, Db7, E7) and their four target keys (C, Eb, Gb, A) without looking back at the table?"
    }
  ]
};
