import type { TheoryChapter } from "../types.ts";

export const chapter03: TheoryChapter = {
  id: "ch03-extensions",
  number: 3,
  title: "Extended, Suspended, Added-Tone & Quartal Harmony",
  subtitle:
    "Move beyond triads into guide-tone voice leading, lush upper extensions, weightless suspensions, playable voicing architecture, and modern polychordal color.",
  levelRange: "Hooktheory II → Advanced",
  estimatedMinutes: 60,
  accentColor: "#d97706",
  hooktheoryScope: "Hooktheory II · Ch. 3 + Jazz Voicing Craft",
  overview:
    "Triads give a song its structural skeleton—happy, sad, tense, resolved—but seventh chords, upper extensions (9ths, 11ths, 13ths), suspensions, and non-tertian voicings supply its emotional temperature, lighting, and genre fingerprint. From the first principles of acoustics and voice leading, every color note obeys a simple law: the 3rd and 7th (guide tones) steer harmonic gravity, while upper extensions add overtone shimmer only when they avoid clashing by a minor ninth against an active chord tone. Mastering how to voice these notes across guitar and piano—dropping redundant 5ths, respecting the Low Interval Limit, and stacking triads or fourths in the upper register—unlocks everything from glistening pop-folk hooks and Steely Dan studio sheen to neo-soul vamps, jazz standards, and cinematic film scores.",
  keyTakeaways: [
    "The 3rd and 7th are the guide tones of any seventh chord: they establish chord quality and harmonic function, and in circle-of-fifths motion the 7th of one chord resolves smoothly by half step to the 3rd of the next.",
    "Extensions (9, 11, 13) are simply scale degrees 2, 4, and 6 placed above the 7th; an extension becomes an 'avoid note' when it sits a harsh minor ninth (13 semitones) above an essential chord tone—most famously the natural 11th clashing against a major 3rd, which #11 resolves.",
    "Suspended chords (sus2, sus4, and the 9sus4 slash hybrid like F/G) strip away the 3rd to erase major/minor polarity, creating floating tension that stretches cadences, while Steely Dan's 'mu major' (add2) keeps the 3rd and clusters the 2nd right beside it.",
    "Great voicings omit the acoustically redundant perfect 5th, keep roots and fifths clean below the Low Interval Limit (around E3), and spread 3rds, 7ths, and extensions via Root–3–7 shells, Drop-2/Drop-3 shapes, and open spread triads.",
    "Stacking perfect fourths (quartal harmony like the 'So What' chord) suspends functional pull for modal drift, while upper-structure triads (slash polychords like D/C for Cmaj13#11, A/G for G13#11, E/G for G13b9, and Eb/G for G7#9#5) unlock advanced jazz and film colors from simple triads."
  ],
  sections: [
    {
      id: "ch03-sec1-sevenths-guide-tones",
      title: "The Five Essential Seventh Chords & Guide-Tone Gravity",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 3 — Seventh Chords",
      summary:
        "Learn the five foundational seventh-chord qualities (maj7, m7, 7, m7b5, dim7), two dramatic melodic-minor colors (m(maj7) and maj7#5), and why the 3rd and 7th act as the magnetic guide-tone engine of harmony.",
      deepDive: [
        "Adding a fourth stacked third on top of a triad creates a seventh chord, immediately transforming a blunt harmonic statement into a nuanced emotional space. In tonal and contemporary songwriting, five seventh-chord archetypes do roughly 95% of the heavy lifting: major seventh (maj7: 1–3–5–7), minor seventh (m7: 1–b3–5–b7), dominant seventh (7: 1–3–5–b7), half-diminished seventh (m7b5: 1–b3–b5–b7), and fully diminished seventh (dim7: 1–b3–b5–bb7). Each quality has an unmistakable acoustic signature driven by the intervals inside it. A maj7 contains two overlapping triads—for instance, Cmaj7 fuses C major (C–E–G) with E minor (E–G–B)—giving it that nostalgic, sunlit bittersweetness. A m7 fuses a minor triad with its relative major (Am7 = A minor + C major), softening minor melancholy into warm, conversational groove.",
        "Why do dominant 7th, m7b5, and dim7 chords feel so much more urgent than maj7 or m7? The answer is the tritone (six semitones, an augmented 4th or diminished 5th). A dominant 7th chord (like G7) traps a tritone directly between its major 3rd (B) and minor 7th (F). B pulls upward by half step to C, while F pulls downward by half step to E—an inward or outward magnetic snap that defines functional resolution. Half-diminished (m7b5) places its tritone between the root and b5 (B–F in Bm7b5), creating a yearning, dark-velvet predominant that craves resolution to V7. Fully diminished (dim7) stacks two interlocking tritones a minor third apart (B–F and D–Ab in Bdim7), producing a symmetrical four-way pivot chord with maximum tension and no single gravitational center until it resolves.",
        "Once you look past the root and fifth, you discover the single most important principle of jazz and pop voice leading: the 3rd and 7th are the chord's 'guide tones.' The root tells you where the bass is anchored, and the perfect 5th merely reinforces the root's strongest overtone—it carries almost zero harmonic information. Strip a chord down to its 3rd and 7th alone, and your ear still instantly identifies whether it is major, minor, or dominant. Even better, when chords move around the circle of fifths (such as Dm7 → G7 → Cmaj7), the guide tones form two silky, interlocking voice-leading lines: the 7th of the first chord falls by a half step (or whole step) to become the 3rd of the next, while the 3rd holds as a common tone to become the new 7th. In Dm7 → G7 → Cmaj7, C→B holds and F→F→E glides down—zero jumping, pure liquid continuity.",
        "Beyond the five diatonic workhorses, two cinematic seventh chords born from melodic and harmonic minor deserve a place in every songwriter's conceptual palette: the minor-major seventh (m(maj7): 1–b3–5–7) and the augmented major seventh (maj7#5: 1–3–#5–7). Because m(maj7) embeds an augmented triad on its upper three notes (C–Eb–G–B contains Eb–G–B), it radiates noir mystery, spy-thriller intrigue, and bittersweet longing—most famously heard in descending bass 'line clichés' (Am → Am(maj7) → Am7 → Am6). Meanwhile, maj7#5 (like C–E–G#–B, built on the bIII degree of melodic minor) pairs a dreamy major 7th with an upward-straining #5, producing a surreal, floating wonder heard in impressionist film cues and progressive neo-soul. Even when a chord engine or simple chart expresses them as slash hybrids (such as E/A or G#dim7 passing into Am7), hearing their internal augmented triad unlocks their exact emotional pull."
      ],
      concepts: [
        {
          term: "Guide Tones (3rd & 7th)",
          formula: "3rd (major/minor quality) + 7th (stability vs. pull)",
          explanation:
            "The two tones that define a chord's identity and harmonic drive. In fifth-based progressions, the 7th of each chord resolves downward by step into the 3rd of the next chord, creating an effortless inner melody.",
          emotionalColor: "Seamless, magnetic, conversational forward motion",
          example: "Dm7 (F, C) → G7 (F, B) → Cmaj7 (E, B)"
        },
        {
          term: "Major 7th (maj7) & Minor 7th (m7)",
          formula: "maj7: 1–3–5–7 | m7: 1–b3–5–b7",
          explanation:
            "The two stable, tritone-free pillars of contemporary harmony. Maj7 blends major brightness with minor wistfulness; m7 rounds off stark minor angst into soulful, groove-ready warmth.",
          emotionalColor: "maj7: nostalgic, sunlit, dreamy | m7: smooth, intimate, relaxed",
          example: "Cmaj7 (C–E–G–B), Am7 (A–C–E–G)"
        },
        {
          term: "Dominant 7th (7)",
          formula: "1–3–5–b7 (tritone between 3 and b7)",
          explanation:
            "A major triad paired with a minor 7th. The internal tritone between the 3rd and b7 generates strong directional pull toward a chord a fifth below—or serves as a gritty, non-resolving blues tonic.",
          emotionalColor: "Urgent, bluesy, magnetically unresolved",
          example: "G7 (G–B–D–F) → Cmaj7 (C–E–G–B)"
        },
        {
          term: "Half-Diminished (m7b5) & Fully Diminished (dim7)",
          formula: "m7b5: 1–b3–b5–b7 | dim7: 1–b3–b5–bb7",
          explanation:
            "m7b5 is the signature ii chord of minor keys (and viiø7 in major), combining a diminished triad with a mournful minor 7th. dim7 stacks minor thirds symmetrically, acting as a chromatic passing bridge or rootless V7b9.",
          emotionalColor: "m7b5: bittersweet, noir, yearning | dim7: dramatic, tense, pivoting",
          example: "Bm7b5 → E7 → Am7; Cmaj7 → C#dim7 → Dm7"
        },
        {
          term: "Melodic-Minor Colors: m(maj7) & maj7#5",
          formula: "m(maj7): 1–b3–5–7 | maj7#5: 1–3–#5–7",
          explanation:
            "Conceptual seventh chords that embed an augmented triad inside a seventh shell. m(maj7) drives classic chromatic line clichés and noir endings; maj7#5 creates weightless, dreamlike Lydian-Augmented lifts.",
          emotionalColor: "m(maj7): enigmatic, noir, cinematic | maj7#5: surreal, floating, luminous",
          example: "Line cliché: Am → Am/G# (implied Am(maj7)) → Am7/G → D7/F#"
        }
      ],
      tables: [
        {
          caption: "The Five Essential Seventh Chords + Melodic-Minor Colors",
          headers: ["Chord", "Formula", "Guide Tones", "Tritone?", "Primary Function & Vibe"],
          rows: [
            ["Cmaj7", "1–3–5–7", "E & B", "No", "Tonic (Imaj7) or Subdominant (IVmaj7); lush, nostalgic rest"],
            ["Cm7", "1–b3–5–b7", "Eb & Bb", "No", "Predominant (ii7), Tonic (i7, vi7); soulful, grounded groove"],
            ["C7", "1–3–5–b7", "E & Bb", "Yes (E–Bb)", "Dominant (V7), Secondary Dom, Blues I7; urgent pull"],
            ["Cm7b5", "1–b3–b5–b7", "Eb & Bb (+Gb)", "Yes (C–Gb)", "Minor predominant (iiø7), Major viiø7; yearning tension"],
            ["Cdim7", "1–b3–b5–bb7", "Eb & A (Bbb)", "Two (C–Gb, Eb–A)", "Chromatic passing chord, rootless V7b9; dramatic pivot"],
            ["Cm(maj7)*", "1–b3–5–7", "Eb & B", "No (Aug Eb–G–B)", "Noir tonic / line-cliché passing step; mysterious tension"],
            ["Cmaj7#5*", "1–3–#5–7", "E & B (+G#)", "No (Aug C–E–G#)", "Lydian Augmented color (bIIImaj7#5); dreamy, cinematic"]
          ]
        },
        {
          caption: "Guide-Tone Voice Leading in a C Major ii7–V7–Imaj7–vi7 Cycle",
          headers: ["Progression Step", "Chord", "Guide Tone A (3rd/7th)", "Guide Tone B (7th/3rd)", "Motion"],
          rows: [
            ["1. Predominant", "Dm7", "F (b3)", "C (b7)", "Sets up smooth descent"],
            ["2. Dominant", "G7", "F (b7) — holds", "B (3) — drops ½ step", "C→B half-step pull creates tritone F–B"],
            ["3. Tonic", "Cmaj7", "E (3) — drops ½ step", "B (7) — holds", "F→E resolves tritone cleanly"],
            ["4. Relative Minor", "Am7", "E (5) / C (b3)", "G (b7) — drops whole step", "Seamless shift into warm minor color"]
          ]
        }
      ],
      examples: [
        {
          id: "ch03-ex1-guide-tone-cascade",
          title: "Liquid Guide-Tone Cascade (ii7–V7–Imaj7–VI7)",
          key: "C",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Guide tones F (b3) & C (b7)" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "C drops ½ step to B; F holds to form tritone F–B" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "F drops ½ step to E; B holds as shimmering maj7" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "B drops to A/G while C# enters to pull back to Dm7" }
          ],
          hookTheoryInsight:
            "Even though the bass leaps in bold fourths and fifths (D→G→C→A), the progression feels effortlessly smooth because the inner guide tones barely move—sliding down by half steps like a hidden vocal harmony.",
          voiceLeading:
            "Track the two inner voices: C → B → B → A (or G) and F → F → E → C#. Every chord change retains at least one common tone or resolves by a single semitone.",
          realSongs: [
            "Frank Sinatra / Bart Howard — 'Fly Me to the Moon' (circle-of-fifths seventh guide-tone chain)",
            "Bill Withers — 'Just the Two of Us' (maj7 and dominant 7th guide-tone smoothness)",
            "Laufey — 'From the Start' (bossa-inflected ii7–V7–Imaj7 voice leading)"
          ],
          guitarTip:
            "Play the roots on the 6th/5th strings and place the 3rd and 7th strictly on the D and G strings: Dm7 (x-5-3-5-x-x), G7 (3-x-3-4-x-x), Cmaj7 (x-3-2-4-x-x), A7 (5-x-5-6-x-x). Watch your middle voices glide by a single fret.",
          pianoTip:
            "Play single roots in the left hand and lock your right hand to just two notes (the 3rd and 7th): [F, C] → [F, B] → [E, B] → [G, C#]. Notice your right hand never shifts position."
        },
        {
          id: "ch03-ex2-minor-noir-passing",
          title: "Noir Minor Cadence & Diminished Bridge (i7 → #idim7 → iiø7 → V7)",
          key: "A",
          mode: "minor",
          tempoBpm: 84,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic", beats: 2, note: "Stable minor home base" },
            { roman: "i(maj7)/7", symbol: "E/G#", degree: "chromatic", functionTag: "Line Cliché", beats: 2, note: "G# enters in bass/inner voice—noir m(maj7) tension" },
            { roman: "i7/b7", symbol: "Am7/G", degree: "1", functionTag: "Tonic Walk", beats: 2, note: "Chromatic descent reaches warm b7 (G)" },
            { roman: "iiø7", symbol: "Bm7b5", degree: "2", functionTag: "Minor Predom", beats: 2, note: "Half-diminished tritone (B–F) deepens yearning" },
            { roman: "V7", symbol: "E7", degree: "5", functionTag: "Dominant", beats: 4, note: "G# leading tone + D b7 snap back to A minor" },
            { roman: "vii°7/ii", symbol: "A#dim7", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "Double-tritone chromatic bridge into Bm7b5" },
            { roman: "i7", symbol: "Am7", degree: "1", functionTag: "Tonic", beats: 2, note: "Soft, velvety minor-7th landing" }
          ],
          hookTheoryInsight:
            "Combining a descending chromatic line cliché with m7b5 and dim7 gives minor-key ballads dramatic, movie-score momentum without ever sounding cliché or stiff.",
          voiceLeading:
            "The descending chromatic line A → G# → G → F (in Bm7b5) → E (in E7) stitches five distinct chord qualities into a single inevitable melodic arc.",
          realSongs: [
            "Led Zeppelin — 'Stairway to Heaven' (descending minor line cliché Am → Am(maj7)/G# → Am7/G)",
            "Amy Winehouse — 'Back to Black' / 'Love Is a Losing Game' (minor iiø7–V7 emotional ache)",
            "Radiohead — 'Exit Music (For a Film)' (noir chromatic inner-voice movement)"
          ],
          guitarTip:
            "Anchor an open A-minor grip and walk the descending voice on the G string (2nd fret A → 1st fret G# → open G) before grabbing Bm7b5 (x-2-3-2-3-x) into E7 (0-2-0-1-0-0).",
          pianoTip:
            "Hold an A–C–E skeleton in the right hand while your thumb walks down A → G# → G → F (meeting B–D in Bm7b5) → E (over E–G#–B–D)."
        }
      ],
      commonTraps: [
        "Slapping a maj7 onto every I chord when the vocal melody sits on the root note (C over Cmaj7 creates a sharp minor-9th/major-7th rub against B; switch to C6 or Cadd9 when the melody rests on 1).",
        "Using full five- or six-string barre seventh chords at fast tempos, which muddies the midrange instead of letting clean 3–7 guide tones speak.",
        "Confusing m7b5 with dim7: m7b5 has a minor 7th (10 semitones) and belongs naturally on ii in minor keys, whereas dim7 has a diminished 7th (9 semitones) and functions as a rootless dominant or chromatic passing chord."
      ],
      songwritingMoves: [
        "Write a four-chord verse using triads, then upgrade ONLY the two chords where you want emotional lift or nostalgia to maj7 and m7—contrast makes extensions pop.",
        "Map your chord progression's 3rds and 7ths on paper or at the keyboard first, then hum a counter-melody that literally follows that smooth guide-tone line.",
        "Use a passing dim7 chord a half step below your target m7 chord (e.g., Cmaj7 → C#dim7 → Dm7) to add instant Motown, Beatles, or jazz-pop forward motion."
      ]
    },
    {
      id: "ch03-sec2-extensions-avoid-notes",
      title: "Ninths, Elevenths, Thirteenths & Avoid Notes",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 3 — Upper Extensions & Color Tones",
      summary:
        "Stack thirds past the octave to build 9th, 11th, and 13th chords, decode the acoustics of the minor-9th avoid-note clash, and choose effortlessly between maj9, m9, 9, add9, and 6/9.",
      deepDive: [
        "If you keep stacking diatonic thirds past the 7th, you cross the octave into the upper extensions: the 9th (the 2nd an octave up), the 11th (the 4th an octave up), and the 13th (the 6th an octave up). Because a seven-note scale only has seven pitch classes, stacking 1–3–5–7–9–11–13 eventually uses every single note of the parent scale! That explains why extensions are never random—they are literally the remaining scale tones floated above the seventh-chord foundation, shifting the chord's color from primary hues (triads) to rich atmospheric lighting (sunset amber, misty indigo, neon gloss).",
        "So why can't you just stack every diatonic extension onto every chord? The culprit is an acoustic phenomenon called the minor-9th rub (a semitone plus an octave, 13 semitones). When an upper extension sits exactly a minor 9th above a core chord tone below it—especially the 3rd—their overtones collide harshly and destabilize the chord's identity. The most famous example is the natural 11th (F) on a Cmaj7 chord: F sits a minor 9th above the major 3rd (E), blurring the boundary between C major (tonic) and F major (subdominant). Jazz and film composers solve this in one clean stroke: raise the 11th by a half step to #11 (F#). Now the distance from E to F# is a spacious major 9th (14 semitones), transforming a muddy clash into radiant, floating Lydian color (Cmaj9#11).",
        "The exact same acoustic test explains avoid notes on other chord types. On a dominant 7th chord (G7), the natural 11th (C) clashes a minor 9th above the major 3rd (B)—so either omit the 3rd entirely to create a G9sus4, or raise the 11th to #11 (C#) for a bright Lydian-dominant bite. On a minor 7th chord (Am7), the natural 11th (D) sits a whole step above the minor 3rd (C)—no minor-9th clash at all, which is why m11 is one of the lush pillars of neo-soul! However, the minor 6th/b13 (F on Am7 in A Aeolian) DOES sit a minor 9th above the 5th (E), pulling the ear away from Am7 toward Fmaj7; that is why jazz and R&B writers prefer the bright Dorian natural 13th (F#) on minor chords.",
        "Finally, distinguish between true extended chords (maj9, m9, 9) and added-tone chords (add9, 6, 6/9). A true '9' chord (like Cmaj9 or C9) ALWAYS implies the 7th is present beneath the 9th; an 'add9' chord (Cadd9 = C–E–G–D) skips the 7th altogether, keeping the clear, ringing punch of a pop/rock triad with a glistening bell-like 9th on top. Meanwhile, the 6/9 chord (1–3–5–6–9, e.g., C–E–G–A–D) replaces the 7th with the major 6th and 9th—essentially a major pentatonic scale voiced as a chord. Because it has no leading-tone 7th to clash against a tonic melody note, 6/9 is the ultimate warm, cinematic resting chord for song endings and acoustic ballads."
      ],
      concepts: [
        {
          term: "True Extensions (maj9, m9, 9) vs. add9",
          formula: "maj9: 1–3–5–7–9 | m9: 1–b3–5–b7–9 | add9: 1–3–5–9",
          explanation:
            "True 9th chords include the 7th, creating a smooth, jazzy, R&B warmth. add9 omits the 7th so the chord retains open pop-rock clarity while gaining a shimmering upper sparkle.",
          emotionalColor: "maj9/m9: velvety, sophisticated, late-night | add9: crystalline, open, anthemic",
          example: "Cmaj9 (C–E–G–B–D) vs. Cadd9 (C–E–G–D)"
        },
        {
          term: "The Minor-9th Avoid-Note Rub",
          formula: "Chord tone + 13 semitones (m9) = destabilizing clash",
          explanation:
            "An upper tension becomes an 'avoid note' when it sits a minor 9th above a structural chord tone (most notoriously natural 11 over a major 3rd). Avoid notes work as brief passing melodies, not sustained chord tones.",
          emotionalColor: "Muddy, conflicting harmonic gravity unless resolved or altered",
          example: "F (11) over E (3) in Cmaj7 blurs I and IV"
        },
        {
          term: "The #11 Lydian Fix",
          formula: "1–3–(5)–7–9–#11 (Major 9th above the 3rd)",
          explanation:
            "Raising the natural 11th by one semitone eliminates the minor-9th rub against the major 3rd, unlocking wide, optimistic, cinematic Lydian shimmer on Imaj7, IVmaj7, and bVImaj7.",
          emotionalColor: "Weightless, wondrous, cinematic, futuristic",
          example: "Fmaj7#11 (F–A–C–E–B) or Cmaj13#11 (voiced as D/C)"
        },
        {
          term: "m9 & m11 (The Neo-Soul Pillars)",
          formula: "m9: 1–b3–5–b7–9 | m11: 1–b3–5–b7–9–11",
          explanation:
            "Because the minor 3rd is a whole step below the 11th, minor chords welcome BOTH the 9th and natural 11th with zero minor-9th clashes—making m9 and m11 endlessly sustain-friendly.",
          emotionalColor: "Lush, introspective, deep-pocket neo-soul and lo-fi",
          example: "Dm9 (D–F–A–C–E), Em9 (E–G–B–D–F#)"
        },
        {
          term: "The 6/9 Tonic Cushion",
          formula: "1–3–5–6–9 (Major Pentatonic Chord)",
          explanation:
            "Swaps the major 7th for the major 6th plus 9th. Ideal whenever the lead vocal holds the root note (where a maj7 would rub) or when you want a rich, grounded, sunlit ending chord.",
          emotionalColor: "Warm, classic, glowing, completely at rest",
          example: "C6 (C–E–G–A) + D on top → C6/9 (often voiced as C–E–A–D–G)"
        }
      ],
      tables: [
        {
          caption: "Extension Formulas & Avoid-Note Reference by Seventh-Chord Quality",
          headers: ["Chord Family", "Available Tensions", "Avoid Note(s)", "Why It Clashes", "Go-To Fix"],
          rows: [
            ["maj7 (I, IV)", "9, #11, 13 (6)", "Natural 11", "m9 above major 3rd", "Raise to #11 or omit 11 (use maj9 / 6/9)"],
            ["m7 (ii, vi, Dorian)", "9, 11, 13 (Dorian)", "b13 (in Aeolian)", "m9 above 5th (pulls to bVI)", "Use m9, m11, or Dorian natural 13"],
            ["7 (V7 diatonic)", "9, 13 (or b9, #9, #11, b13)", "Natural 11", "m9 above major 3rd", "Drop 3rd for 9sus4 (F/G), or use #11"],
            ["m7b5 (iiø7)", "11, b13 (natural 9 in Locrian #2)", "b9", "m9 above root", "Use natural 11 or natural 9 (Locrian ♮2)"]
          ]
        }
      ],
      examples: [
        {
          id: "ch03-ex3-neosoul-ninths",
          title: "Neo-Soul Ninths Vamp (ii9 → V9 → Imaj9 → vi9)",
          key: "F",
          mode: "major",
          tempoBpm: 82,
          chords: [
            { roman: "ii9", symbol: "Gm9", degree: "2", functionTag: "Predominant", beats: 4, note: "A (9th) sits warmly on top of Gm7" },
            { roman: "V9", symbol: "C9", degree: "5", functionTag: "Dominant", beats: 4, note: "D (9th) softens dominant bite into velvet groove" },
            { roman: "Imaj9", symbol: "Fmaj9", degree: "1", functionTag: "Tonic", beats: 4, note: "G (9th) & E (maj7) glow above F major" },
            { roman: "vi9", symbol: "Dm9", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "E (9th) carries over as a common tone from Fmaj9" }
          ],
          hookTheoryInsight:
            "Upgrading a standard ii–V–I–vi turnaround to 9th chords turns a brisk jazz cadence into a hypnotic, slow-burning R&B/neo-soul pocket where every chord melts into the next.",
          voiceLeading:
            "Notice the top-voice shimmer: A (9 of Gm9) → G (5 of C9) → G (9 of Fmaj9) → E (9 of Dm9), while the inner 3rds and 7ths glide smoothly down by half steps (F→E, Bb→A).",
          realSongs: [
            "D'Angelo — 'Untitled (How Does It Feel)' (lush maj9 and m9 gospel-soul voicings)",
            "Erykah Badu — 'Didn't Cha Know' (floating minor-9th and major-9th harmonic bed)",
            "Bruno Mars / Anderson .Paak (Silk Sonic) — 'Leave the Door Open' (classic 9th and maj9 soul sheen)"
          ],
          guitarTip:
            "Use compact 4-string jazz-soul shapes without barres: Gm9 (3-x-3-3-3-5 or x-10-8-10-10-x), C9 (x-3-2-3-3-x), Fmaj9 (x-8-7-9-8-x), Dm9 (x-5-3-5-5-x). Keep your thumb or index muting unused strings.",
          pianoTip:
            "Put single bass roots in the left hand and play rootless 4-note voicings in the right: Gm9 [F–A–Bb–D], C9 [E–G–Bb–D], Fmaj9 [E–G–A–C], Dm9 [F–A–C–E]. Minimal finger movement!"
        },
        {
          id: "ch03-ex4-add9-lydian-lift",
          title: "Crystalline add9 Pop & Lydian #11 Lift",
          key: "G",
          mode: "major",
          tempoBpm: 108,
          chords: [
            { roman: "Iadd9", symbol: "Gadd9", degree: "1", functionTag: "Tonic", beats: 4, note: "A (add9) rings cleanly without the 7th" },
            { roman: "vi9", symbol: "Em9", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "F# (9th) adds poignant, airy ache" },
            { roman: "IVadd9", symbol: "Cadd9", degree: "4", functionTag: "Subdominant", beats: 4, note: "D (add9) preserves open guitar chime" },
            { roman: "IVmaj13#11", symbol: "D/C", degree: "4", functionTag: "Lydian Lift", beats: 4, note: "D triad over C bass = C–D(9)–F#(#11)–A(13) shimmer" }
          ],
          hookTheoryInsight:
            "Keeping the 7th out on Gadd9 and Cadd9 gives the progression bright, stadium-ready clarity, while slipping the D major triad over the C bass (D/C) introduces a breathtaking Lydian #11 lift right before looping home.",
          voiceLeading:
            "The high D and A act as shimmering pedal tones across Gadd9 and Cadd9, then F# enters on D/C to resolve upward by half step directly back to G.",
          realSongs: [
            "The Police — 'Every Breath You Take' (iconic stacked-5th add9 guitar arpeggios)",
            "Coldplay — 'Fix You' / 'Yellow' (ringing add9 and open pedal voicings)",
            "John Mayer — 'Slow Dancing in a Burning Room' (expressive add9 and m9 guitar double-stops)"
          ],
          guitarTip:
            "Keep your ring finger planted on the B string 3rd fret (D) across Gadd9 (3-x-0-2-3-3), Em9 (0-2-2-0-3-2), and Cadd9 (x-3-2-0-3-3), then slide into D/C (x-3-0-2-3-2) for effortless acoustic resonance.",
          pianoTip:
            "Spread the left hand in open 5ths (G–D, E–B, C–G) and let the right hand arpeggiate close 2nd/3rd clusters (A–B–D, F#–G–B, D–E–G, then F#–A–D over C)."
        }
      ],
      commonTraps: [
        "Playing the natural 11th in the middle of a major chord voicing (like an F natural right above E in Cmaj7)—if you want that note, either suspend the chord (remove E) or raise F to F# (#11).",
        "Overloading every chord in a chorus with 9ths, 11ths, and 13ths at once; dense extensions lower harmonic contrast and can crowd out a busy vocal melody.",
        "Forgetting that 'C9' means C dominant 9 (with Bb), not Cadd9 or Cmaj9—writing '9' when you meant 'add9' injects an unintended bluesy flat-7th."
      ],
      songwritingMoves: [
        "Hold a single high note from the major pentatonic scale (like 5 or 9) as an inverted pedal across all four chords of a chorus—it automatically turns plain triads into add9, m11, and maj9 colors.",
        "When ending a song on the tonic while the singer sustains scale degree 1, voice the final chord as I6 (or 6/9) instead of Imaj7 to avoid the sharp minor-2nd clash with the leading tone.",
        "Swap a plain IV chord at the end of a pre-chorus for a Lydian V/IV slash chord (e.g., D/C in G major or G/F in C major) to inject instant #11 lift before the downbeat."
      ]
    },
    {
      id: "ch03-sec3-suspended-mu-major",
      title: "Suspended Chords (sus2, sus4, 9sus4) & Delaying Resolution",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 3 — Suspensions & Added-2nd Color",
      summary:
        "Harness sus2, sus4, the soulful 9sus4 (F/G) hybrid, and Steely Dan's 'mu major' (add2) voicing to stretch tension, create floating modal atmosphere, and weave rhythmic hooks directly into your harmony.",
      deepDive: [
        "A suspended chord temporarily replaces the chord's 3rd with either the perfect 4th (sus4: 1–4–5) or the major 2nd (sus2: 1–2–5). Because the 3rd is the sole note that tells the listener whether a triad is major (happy/bright) or minor (sad/dark), removing it erases emotional polarity. The result is an open, weightless, hovering sound—neither happy nor sad, neither fully home nor fully away. In Renaissance and Baroque counterpoint, a suspension was a strict three-step drama: a consonant note from the previous chord was held over (prepared), became a tense 4th against the new bass (suspended), and then fell by step to the 3rd (resolved). Modern songwriters kept that glorious Vsus4 → V release, but also realized you never HAVE to resolve a sus chord if floating ambiguity is the point.",
        "Comparing sus4 and sus2 reveals two very different gravitational pulls. A sus4 chord (like Gsus4: G–C–D) contains a tight whole-step rub between the 4th and 5th (C–D) and a strong acoustic pull for the 4th to melt downward by half step into the major 3rd (C → B). That makes Vsus4 → V (Gsus4 → G) and Isus4 → I (Csus4 → C) unbeatable for stretching the anticipation right before a chorus drops. A sus2 chord (like Csus2: C–D–G) is actually an inversion of a sus4 built on the 5th (Gsus4 = G–C–D) and consists of two stacked perfect fifths (C–G–D)! Because fifths are acoustically open and stable, sus2 feels airy, panoramic, and modern—perfect for cinematic indie verses, acoustic folk intros, and lingering tonic holds.",
        "When you add a minor 7th and major 9th to a sus4 chord, you unlock one of the most beloved chords in soul, gospel, R&B, and 1970s–80s pop: the 9sus4 (1–4–5–b7–9). Look closely at the notes of G9sus4 (G–C–D–F–A): above the bass note G, the upper notes are simply an F major triad (F–A–C) or a Dm7 chord (D–F–A–C)! That is why songwriters and session charts almost universally write G9sus4 as the slash hybrid **F/G** (IV/V) or **Dm7/G** (ii7/V). Because F/G has no B natural (no tritone), it softens the harsh dominant push of G7 into a silky, uplifted, hopeful hover—ideal for pre-choruses, gospel turnarounds, and smooth key changes.",
        "Finally, meet the cousin of sus2 that defined the sleek, high-craft studio sound of Steely Dan: the **'mu major' chord** (often notated `add2` or `add9`, voiced with the major 2nd clustered right next to the major 3rd). Unlike sus2, which removes the 3rd, the mu major KEEPS the major 3rd and wedges the 2nd directly beside it—for example, voicing C major as C–D–E–G (or in first inversion, E–G–C–D, putting the root and 2nd in a glowing major-second rub in the upper voices). That close 2nd–3rd cluster produces a shimmering, slightly nostalgic, hi-fi pop-jazz sheen that sounds far richer than a plain triad yet punchier and more grounded than a maj7."
      ],
      concepts: [
        {
          term: "sus4 (Suspended Fourth)",
          formula: "1–4–5 (3rd replaced by perfect 4th)",
          explanation:
            "Creates buoyant, expectant tension that naturally wants to relax downward by a half step (4 → 3) into a major triad—or stay unresolved for open, windswept rock/folk color.",
          emotionalColor: "Expectant, uplifting, yearning to exhale",
          example: "Gsus4 (G–C–D) → G (G–B–D)"
        },
        {
          term: "sus2 (Suspended Second)",
          formula: "1–2–5 (stacked fifths: 1–5–9)",
          explanation:
            "Replaces the 3rd with the major 2nd. Because its intervals invert into stacked perfect fifths, sus2 feels spacious, neutral, and modern—requiring far less urgency to resolve than sus4.",
          emotionalColor: "Airy, panoramic, cinematic, open-hearted",
          example: "Dsus2 (D–E–A) → D (D–F#–A)"
        },
        {
          term: "9sus4 Slash Hybrid (IV/V or ii7/V)",
          formula: "1–4–5–b7–9 = IV triad over 5 bass (e.g., F/G)",
          explanation:
            "The signature soul, gospel, and yacht-rock dominant. Stacking a IV major triad (or ii7) over the 5 bass delivers a lush, tritone-free dominant hover that glides into I without sounding dated.",
          emotionalColor: "Silky, soulful, buoyant, anthemic pre-chorus lift",
          example: "F/G (G9sus4) → Cmaj9 (or F/G → G7 → C)"
        },
        {
          term: "Steely Dan 'Mu Major' (Close add2)",
          formula: "1–2–3–5 (2nd clustered right next to 3rd)",
          explanation:
            "Unlike sus2, the mu major keeps the major 3rd and tucks the 2nd right against it (often with the 3rd in the bass or inner voice). It delivers glossy, sunlit studio sophistication with triad punch.",
          emotionalColor: "Glossy, bittersweet, hi-fi pop-jazz shimmer",
          example: "Cadd9 voiced closely as [C–D–E–G] or [E–G–C–D]"
        }
      ],
      tables: [
        {
          caption: "Suspensions vs. Added-Second Voicings Compared",
          headers: ["Chord", "Formula", "3rd Present?", "Harmonic Pull", "Signature Use Case"],
          rows: [
            ["Csus4", "1–4–5 (C–F–G)", "No", "Strong pull 4→3", "Delaying resolution (Vsus4 → V; Isus4 → I)"],
            ["Csus2", "1–2–5 (C–D–G)", "No", "Low / floating", "Open acoustic intros, indie/folk pedal hooks"],
            ["F/G (G9sus4)", "G–C–D–F–A", "No", "Smooth soul V→I", "Pre-chorus lift, gospel/R&B dominant hover"],
            ["Cadd9 (wide)", "C–E–G–D (9 on top)", "Yes", "Stable tonic", "Ringing pop/rock choruses, arpeggiated guitar"],
            ["Mu Major (add2)", "C–D–E–G (close)", "Yes", "Stable, glossy", "Steely Dan / yacht-rock / hi-fi pop piano grooves"]
          ]
        }
      ],
      examples: [
        {
          id: "ch03-ex5-soul-9sus4-lift",
          title: "Soul & Gospel 9sus4 Pre-Chorus Lift (IVmaj7 → iii7 → ii7 → V9sus4)",
          key: "C",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Subdominant", beats: 4, note: "Warm launchpad" },
            { roman: "iii7", symbol: "Em7", degree: "3", functionTag: "Tonic Mediant", beats: 4, note: "Smooth stepwise bass descent" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Sets up the upper structure of V9sus4" },
            { roman: "V9sus4", symbol: "F/G", degree: "5", functionTag: "Soul Dominant", beats: 2, note: "F triad over G bass = silky G9sus4 hover" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Optional crisp C→B release before downbeat" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic", beats: 4, note: "Radiant chorus landing" }
          ],
          hookTheoryInsight:
            "Dropping F/G (G9sus4) at the peak of a descending pre-chorus suspends time for two beats—the bass moves to V, signaling that the chorus is imminent, while the upper triad stays on IV to hold back the final release.",
          voiceLeading:
            "Notice how Dm7 (D–F–A–C) glides into F/G (G + F–A–C) with three common tones in the upper voices; then C falls a half step to B on G7 (or directly to E/B in Cmaj9).",
          realSongs: [
            "Carole King — 'You've Got a Friend' (classic IV/V 9sus4 dominant warmth)",
            "Earth, Wind & Fire — 'September' / 'After the Love Has Gone' (signature F/G and ii7/V soul dominants)",
            "Stevie Wonder — 'Lately' & 'Ribbon in the Sky' (lush suspended dominant resolutions)"
          ],
          guitarTip:
            "Grab F/G cleanly as 3-x-3-2-1-1 (thumb on low G, or omit the high E: 3-x-3-2-1-x), then lift your index/middle slightly or shift to G7 (3-x-3-4-3-x) to hear the 4→3 snap.",
          pianoTip:
            "Play root-position F–A–C in your right hand while your left hand steps down from F → E (over G–B–D) → D (over F–A–C) → G (keeping F–A–C right on top for instant F/G magic)."
        },
        {
          id: "ch03-ex6-sus-hook-delay",
          title: "Acoustic Suspension-Resolution Hook (Isus2 → I → Vsus4 → V)",
          key: "D",
          mode: "major",
          tempoBpm: 114,
          chords: [
            { roman: "Isus2", symbol: "Dsus2", degree: "1", functionTag: "Tonic Sus", beats: 2, note: "Open E (2nd) floats before settling" },
            { roman: "I", symbol: "D", degree: "1", functionTag: "Tonic", beats: 2, note: "E rises to F#—instant sunlit arrival" },
            { roman: "IVadd9", symbol: "Gadd9", degree: "4", functionTag: "Subdominant", beats: 4, note: "Mu-major/add9 sparkle on IV" },
            { roman: "vi7", symbol: "Bm7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Warm minor contrast" },
            { roman: "Vsus4", symbol: "Asus4", degree: "5", functionTag: "Dom Sus", beats: 2, note: "D (4th) delays the dominant resolution" },
            { roman: "V", symbol: "A", degree: "5", functionTag: "Dominant", beats: 2, note: "D falls ½ step to C#, pulling back to D" }
          ],
          hookTheoryInsight:
            "Suspensions turn static chords into miniature melodies. Instead of sitting on a plain D or A triad for four beats, moving 2→3 on the tonic and 4→3 on the dominant gives the rhythm track its own singing hook.",
          voiceLeading:
            "Two crisp inner-voice resolutions frame the loop: E → F# opens the phrase on Dsus2 → D, and D → C# closes the phrase on Asus4 → A.",
          realSongs: [
            "Tom Petty — 'Free Fallin'' (iconic I → Isus4 → I → Vsus4 acoustic motion)",
            "The Who — 'Pinball Wizard' (driving sus4-to-major rhythmic hooks)",
            "Steely Dan — 'Deacon Blues' / 'Peg' (mu-major add2 clusters and sleek 9sus4 dominants)"
          ],
          guitarTip:
            "On open D, lift your middle finger off the high E string (Dsus2: x-x-0-2-3-0) and hammer it back onto fret 2 (D: x-x-0-2-3-2). On A, add your pinky on B-string fret 3 (Asus4: x-0-2-2-3-0) then lift to fret 2 (A).",
          pianoTip:
            "Keep A and D anchored in your right hand across Dsus2 [D–E–A] → D [D–F#–A], and on Gadd9 try a close Steely Dan mu-major cluster [G–A–B–D] in the middle register."
        }
      ],
      commonTraps: [
        "Playing a natural major 3rd in the vocal melody or piano right hand directly on top of a sus4 chord—if both 3 and 4 sound simultaneously in the same octave, you get an unintended minor-2nd crunch instead of a clean suspension.",
        "Resolving every single sus4 immediately on beat 3 like a textbook exercise; sometimes letting V9sus4 (F/G) move straight to Imaj9 without ever touching a regular V7 sounds far more modern.",
        "Voicing a Steely Dan mu-major cluster (1–2–3–5) too low on the piano (below C4), where the close major-2nd rub turns muddy instead of bell-like."
      ],
      songwritingMoves: [
        "Replace a standard V7 at the end of your pre-chorus with IV/V (like F/G in C, or G/A in D) for two full bars to create a huge, buoyant lift into the chorus.",
        "Chain three unrelated sus2 chords in parallel (e.g., Dsus2 → Csus2 → Bbsus2) for a brooding, ambiguous bridge that floats free of major/minor clichés.",
        "Give a plain major chord instant studio polish by voicing it in first inversion with the added 2nd tucked next to the root in the upper register (e.g., Cadd9/E voiced E–G–C–D)."
      ]
    },
    {
      id: "ch03-sec4-voicing-architecture",
      title: "Shell Voicings, Drop-2/Drop-3 & Guitar/Piano Voicing Architecture",
      level: "Advanced",
      hooktheoryRef: "Jazz & Contemporary Voicing Craft",
      summary:
        "Master the physics of clean chord voicings: omit redundant 5ths, steer with Root–3–7 and Root–7–3 shells, open up tight chords via Drop-2/Drop-3 and spread triads, and respect the Low Interval Limit.",
      deepDive: [
        "Two songwriters can play the exact same chord chart—Dm7, G7, Cmaj7, A7—and one sounds muddy and amateur while the other sounds like a Grammy-winning record. The difference is **voicing**: how you distribute, omit, double, and space the chord tones across the frequency spectrum. First-principles voicing starts with subtraction. The perfect 5th of a chord (G in Cmaj7) is already generated strongly as the third harmonic overtone of the root note. Unless the 5th is altered (b5 in m7b5, #5 in aug) or serves as the top melody note, omitting it immediately clears midrange clutter and frees a finger for a 9th or 13th. Similarly, when doubling notes in an arrangement, double stable pillars (roots or 5ths)—never double active tendency tones like the 3rd or 7th of a dominant chord, which exaggerates tension and invites ugly parallel octaves.",
        "The leanest, most powerful voicing system in modern music is the **shell voicing**: just the Root plus the two guide tones, arranged as either **Root–3–7** (3rd in the middle, 7th on top) or **Root–7–3** (7th in the middle, 3rd on top). On piano, a left-hand Root–7 or Root–3 shell lets your right hand add melodies, 9ths, and 13ths effortlessly; on guitar, 3-note shells (made famous by Freddie Green, Wes Montgomery, and neo-soul players) cut through a dense bass-and-drums mix with surgical clarity. Better yet, alternating between Root–3–7 and Root–7–3 around the circle of fifths guarantees that your upper two voices glide smoothly by half step with almost zero hand movement.",
        "When you want a lush, four-note chord without the cramped boxiness of close-position keyboard blocks, use **Drop-2** and **Drop-3** voicings. Take any close-position four-note chord (all notes within an octave, e.g., Cmaj7: C–E–G–B from bottom to top). Count down from the top note: B is #1, G is #2, E is #3, C is #4. To make a **Drop-2 voicing**, drop the 2nd-highest note (G) down an octave → G–C–E–B. Instantly, the chord breathes with a wide, balanced sheen AND maps ergonomically onto four adjacent guitar strings (D–G–B–E or A–D–G–B)! To make a **Drop-3 voicing**, drop the 3rd-highest note (E) down an octave → E–C–G–B, creating a wide bass-to-tenor gap that sits naturally on guitar strings 6–4–3–2 (skipping the A string) and sounds orchestral on piano. The same logic applies to **spread triads**: dropping the middle note of a triad down an octave (or raising the 3rd an octave to spell 1–5–3, like C–G–E) turns a plain triad into a soaring, cinematic ballad voicing.",
        "Underlying every great voicing rule is a hard psychoacoustic boundary known as the **Low Interval Limit (LIL)**. As pitches descend into the bass register, their fundamental frequencies get closer together in Hertz while their upper overtones grow denser; once two low notes fall within the human ear's 'critical bandwidth,' they beat against each other and turn to acoustic mud. As a practical rule of thumb: avoid minor 2nds, major 2nds, and 7ths below roughly C3–D3; avoid major and minor 3rds below roughly E3–G3; and keep bass intervals wide—octaves, perfect 5ths (down to roughly C2), or tenths (a 3rd plus an octave, like C2–E3). Keeping the bottom open and clustering your colorful 2nds, 3rds, and 7ths from middle C upward makes every mix sound instantly wider and louder."
      ],
      concepts: [
        {
          term: "Shell Voicings (R–3–7 & R–7–3)",
          formula: "Root + 3rd + 7th (5th omitted)",
          explanation:
            "Strips a seventh chord to its absolute functional core. Alternating R–3–7 and R–7–3 through fifth-based progressions locks the guide tones into smooth half-step motion.",
          emotionalColor: "Crisp, uncluttered, rhythmic, mix-friendly",
          example: "Dm7 (D–C–F: R–7–3) → G7 (G–B–F: R–3–7) → Cmaj7 (C–B–E: R–7–3)"
        },
        {
          term: "Omitting the 5th & Smart Doubling",
          formula: "Drop natural P5; never double active 3rds or 7ths",
          explanation:
            "Because the perfect 5th is reinforced acoustically by the root's overtone series, removing it declutters the midrange without changing chord identity, leaving room for 9ths and 13ths.",
          emotionalColor: "Transparent, modern, balanced frequency spread",
          example: "G9 voiced G–B–F–A (no D) sounds cleaner than G–B–D–F–A"
        },
        {
          term: "Drop-2 Voicings",
          formula: "Close 4-note chord → drop 2nd note from top down 1 octave",
          explanation:
            "Transforms cramped block chords into spacious, balanced four-note voicings that fit comfortably on four adjacent guitar strings and shine in horn sections, neo-soul keys, and chord-melody.",
          emotionalColor: "Warm, cohesive, glossy, ensemble-ready",
          example: "Close Cmaj7 [C–E–G–B] → Drop-2 [G–C–E–B]"
        },
        {
          term: "Drop-3 & Spread Triads",
          formula: "Drop-3: drop 3rd from top | Spread Triad: 1–5–3",
          explanation:
            "Creates an expansive gap between the bass note and the upper cluster, delivering wide, orchestral resonance on piano and classic 6th-string-root jazz shapes on guitar.",
          emotionalColor: "Expansive, cinematic, soaring, open-voiced",
          example: "Spread C triad [C3–G3–E4]; Drop-3 Cmaj7 [C3–B3–E4–G4]"
        },
        {
          term: "The Low Interval Limit (LIL)",
          formula: "Wide intervals below E3 (8ve, P5, 10th); close colors above C4",
          explanation:
            "The psychoacoustic floor below which close intervals (2nds, 3rds, tritones) beat harshly and turn muddy. Respecting the LIL separates pro arrangements from cluttered demos.",
          emotionalColor: "Clean low end, clear vocals, effortless mix headroom",
          example: "Use C2–G2–E3 (10th) instead of C2–E2–G2 (muddy low 3rd)"
        }
      ],
      tables: [
        {
          caption: "Low Interval Limit (LIL) & Voicing Spacing Cheatsheet",
          headers: ["Interval", "Approx. Lowest Clean Pitch", "What Happens Below Limit", "Arrangement Fix"],
          rows: [
            ["Perfect 8ve", "No limit (down to E1/A0)", "Remains clear and supportive", "Ideal bass/left-hand foundation"],
            ["Perfect 5th", "C2–G2 (power chord floor)", "Below C2 grows growly/thick", "Use single bass root or octave below C2"],
            ["Major/Minor 3rd", "E3–G3 (below middle C)", "Overtones beat; chord turns muddy", "Invert to a 10th (root in bass, 3rd an octave up)"],
            ["Major/Minor 2nd", "C4–D4 (middle C & up)", "Harsh rumble; loses pitch clarity", "Keep add2/9th clusters in the mid-to-high register"],
            ["Tritone / 7th", "F3–B3 (guide-tone zone)", "Heavy, murky low-mid buildup", "Place 3–7 shells cleanly between F3 and G4"]
          ]
        },
        {
          caption: "Close Position vs. Drop-2 vs. Drop-3 (Cmaj7 Reference)",
          headers: ["Voicing Type", "Bottom-to-Top Spelling", "Span", "Best Instrument / Role"],
          rows: [
            ["Close Position", "C4–E4–G4–B4", "Major 7th", "Right-hand piano stabs, tight backing vocals"],
            ["Drop-2 (Root Pos.)", "C3–G3–B3–E4", "Major 10th", "Guitar string sets (A–D–G–B / D–G–B–E), rich keys"],
            ["Drop-2 (2nd Inv.)", "G3–C4–E4–B4", "Major 10th", "Smooth voice-led guitar comping & horn pads"],
            ["Drop-3 (Root Pos.)", "C3–B3–E4–G4", "Twelfth", "6th-string-root jazz guitar (skip A string), ballad piano"],
            ["Shell (R–7–3)", "C3–B3–E4", "Major 10th", "Groove comping, neo-soul, leaving space for bass & vocal"]
          ]
        }
      ],
      examples: [
        {
          id: "ch03-ex7-alternating-shells",
          title: "Alternating Shell-Voicing Cycle (R–7–3 ↔ R–3–7)",
          key: "Bb",
          mode: "major",
          tempoBpm: 98,
          chords: [
            { roman: "ii7", symbol: "Cm7", degree: "2", functionTag: "R–3–7 Shell", beats: 4, note: "Voice C–Eb–Bb (5th omitted)" },
            { roman: "V7", symbol: "F7", degree: "5", functionTag: "R–7–3 Shell", beats: 4, note: "Voice F–Eb–A (Eb holds, Bb→A)" },
            { roman: "Imaj7", symbol: "Bbmaj7", degree: "1", functionTag: "R–3–7 Shell", beats: 4, note: "Voice Bb–D–A (Eb→D, A holds)" },
            { roman: "V7/ii", symbol: "G7", degree: "chromatic", functionTag: "R–7–3 Shell", beats: 4, note: "Voice G–F–B (smooth pivot back to Cm7)" }
          ],
          hookTheoryInsight:
            "Every jazz and R&B pro knows this secret: by alternating Root–3–7 and Root–7–3 shells, you only need three notes per chord to sound fuller, groovier, and cleaner than a six-note barre chord.",
          voiceLeading:
            "Watch the two upper voices stay glued inside a narrow 4-semitone band: [Eb, Bb] → [Eb, A] → [D, A] → [F, B] → [Eb, Bb]. Zero wasted motion, zero low-end mud.",
          realSongs: [
            "Bill Evans — 'Autumn Leaves' (textbook alternating shell and rootless guide-tone comping)",
            "Tom Misch — 'It Runs Through Me' (clean 3-note guitar shell voicings driving the pocket)",
            "Norah Jones — 'Don't Know Why' (open, uncluttered piano shells leaving huge room for vocal)"
          ],
          guitarTip:
            "Play Cm7 (8-x-8-8-x-x), F7 (x-8-7-8-x-x), Bbmaj7 (6-x-7-7-x-x), G7 (3-x-3-4-x-x). Three fingers per chord, zero barre fatigue, instant neo-soul clarity.",
          pianoTip:
            "Play roots with your left pinky (C3, F2, Bb2, G2) and the two guide tones with your left thumb + right hand (or both in the right hand above F3), staying strictly above the Low Interval Limit."
        },
        {
          id: "ch03-ex8-spread-triad-ballad",
          title: "Wide Spread-Triad & Drop-2 Ballad Architecture",
          key: "Eb",
          mode: "major",
          tempoBpm: 72,
          chords: [
            { roman: "I", symbol: "Eb", degree: "1", functionTag: "Spread 1–5–3", beats: 4, note: "Voice Eb3–Bb3–G4 (soaring 10th)" },
            { roman: "V/7", symbol: "Bb/D", degree: "5", functionTag: "Stepwise Bass", beats: 4, note: "Voice D3–Bb3–F4 (clean 10th to G→F)" },
            { roman: "vi7", symbol: "Cm7", degree: "6", functionTag: "Drop-2", beats: 4, note: "Voice C3–G3–Bb3–Eb4 (wide open minor)" },
            { roman: "IVmaj7", symbol: "Abmaj7", degree: "4", functionTag: "Drop-3", beats: 4, note: "Voice Ab2–G3–C4–Eb4 (cinematic warmth)" }
          ],
          hookTheoryInsight:
            "Even a familiar I–V6–vi–IV ballad feels grand and orchestral when you open the triads into 1–5–3 spread voicings and Drop-2/Drop-3 seventh shapes instead of pounding root-position blocks.",
          voiceLeading:
            "The bass descends stepwise (Eb → D → C → Ab) while the soaring top line gently steps down in parallel tenths (G → F → Eb → Eb), creating breathtaking contrapuntal balance.",
          realSongs: [
            "Adele — 'Someone Like You' (wide spread arpeggiated triads with open 10ths)",
            "Eric Johnson — 'Cliffs of Dover' / John Mayer — 'Stop This Train' (spread-triad guitar voicings)",
            "Bon Iver — 'Holocene' (spacious open-register voicings that leave massive air in the mix)"
          ],
          guitarTip:
            "Play spread triads across the A–D–B strings (skipping the G string) or E–A–G strings: e.g., Eb (x-6-8-x-8-x), Bb/D (x-5-8-x-6-x), Cm7 (x-3-5-3-4-x), Abmaj7 (4-x-5-5-4-x).",
          pianoTip:
            "Roll the left hand softly over a 10th (Eb2–Bb2–G3 or Ab2–Eb3–C4) and keep the right hand light above C4 so the low end stays crystal clear."
        }
      ],
      commonTraps: [
        "Playing close-position root-position triads or 7th chords in the left hand below C3—this violates the Low Interval Limit and turns your piano or synth pad into unfocused rumble.",
        "Doubling the 3rd of a dominant 7th chord across both hands (or guitar and keys simultaneously), which makes the harmony feel stiff and brassy.",
        "Thinking every chord in a band arrangement needs all five or six notes in one instrument—let the bass player cover the root while guitar or keys focus on 3–7–9–13."
      ],
      songwritingMoves: [
        "Take a plain 4-chord verse you already wrote and re-voice every triad as a 1–5–3 spread triad (putting the 3rd on top an octave higher)—watch the melody space open up immediately.",
        "On guitar, learn just two Drop-2 shapes (one on the top four strings, one on strings 5–2) and slide them through your chord changes to eliminate awkward fretboard leaps.",
        "When arranging piano + bass guitar, strip the piano left hand to sparse 3–7 shells above F3 so the bass owns the sub-120 Hz floor completely."
      ]
    },
    {
      id: "ch03-sec5-quartal-upper-structures",
      title: "Quartal, Quintal & Upper-Structure Triad Voicings",
      level: "Advanced",
      hooktheoryRef: "Modal Jazz, Neo-Soul & Film Scoring Harmony",
      summary:
        "Break free from stacked thirds with quartal ('So What') and quintal voicings, and build instant film-score and altered-jazz harmony by stacking simple upper-structure triads over a bass or guide-tone shell.",
      deepDive: [
        "Everything we have built so far—triads, sevenths, 9ths, 11ths, 13ths—belongs to **tertian harmony** (chords built by stacking 3rds). Stacked thirds naturally emphasize strong major/minor identity and functional pull toward a tonic. Now ask a first-principles question: what happens if you stack **perfect fourths** instead (**quartal harmony**), or **perfect fifths** (**quintal harmony**)? Because fourths and fifths have no leading-tone tritones and no obvious root, the harmony suddenly floats in zero gravity. A three-note quartal stack like D–G–C can function equally well as a rootless Dm11, an F6/9, a G9sus4, or an Am11 depending purely on what note the bass plays underneath! That chameleon ambiguity is the heartbeat of modal jazz, McCoy Tyner piano comping, neo-soul keys, and modern ambient film scores.",
        "The most famous quartal voicing in music history is Bill Evans's **'So What' chord**, immortalized on Miles Davis's 1959 masterpiece *Kind of Blue*. From bottom to top, it stacks three perfect fourths topped by a single major third: **D–G–C–F–A** (functioning as Dm11, with the intervals 1–11–b7–b3–5). Notice why it sounds so regal and balanced: the stacked fourths in the bottom and middle create an open, resonant pillar with zero mud, while the major third on top (F–A) adds just enough warm tertian focus for the ear to latch onto a melody. Because the entire voicing belongs to D Dorian, you can slide the exact same shape diatonically up a step to E–A–D–G–B (Em11) and back—turning a static one-chord modal vamp into shimmering, architectural movement. Flipping fourths into **quintal stacks** (like C–G–D–A) creates an even wider, pastoral, Aaron Copland / John Williams cinematic horizon.",
        "If quartal voicings unlock modal stillness, **upper-structure triads** (a practical subset of **polychords**) unlock the richest extended and altered harmony on earth—using nothing more than simple major and minor triads you already know! The trick is dead simple: play a bass note (or a 3–7 guide-tone shell) in the lower register, and stack a contrasting major or minor triad in the upper register. Your ear fuses the two layers into a single breathtaking extended chord without you ever having to calculate six-note formulas on the fly.",
        "Four essential upper-structure pairings cover a huge swath of film, neo-soul, and modern jazz color. First, **D/C** (a major triad a whole step above the root, II/I) yields C–D(9)–F#(#11)–A(13) = **Cmaj13#11** (pure, gleaming Lydian wonder—every sci-fi and Pixar sunrise cue). Second, **A/G** over a G7 shell (B–F) yields A(9)–C#(#11)–E(13) = **G13#11** (bright, sleek Lydian Dominant). Third, **E/G** over a G7 shell (B–F) yields E(13)–G#(b9)–B(3) = **G13b9** (sophisticated, glistening jazz-ballad dominant tension). Fourth, **Eb/G** over a G7 shell (B–F) yields Eb(#5/b13)–G(1)–Bb(#9) = **G7#9#5** (searing, soulful altered-dominant bite that resolves explosively to Cmaj9 or Cm9). Once you think in 'simple triad over shell/bass,' complex modern harmony becomes as intuitive as basic triads."
      ],
      concepts: [
        {
          term: "Quartal Harmony & the 'So What' Voicing",
          formula: "P4 + P4 + P4 + M3 (e.g., D–G–C–F–A = Dm11)",
          explanation:
            "Replaces stacked 3rds with stacked perfect 4ths, erasing rigid functional gravity. The 'So What' shape gives modal vamps and neo-soul progressions an airy, architectural glow.",
          emotionalColor: "Cool, spacious, hypnotic, modal sophistication",
          example: "D–G–C–F–A (Dm11) sliding smoothly to E–A–D–G–B (Em11)"
        },
        {
          term: "Quintal Voicings (Stacked Fifths)",
          formula: "1–5–9–(13) (e.g., C–G–D–A)",
          explanation:
            "Stacks perfect fifths vertically across a wide register. Delivers immense acoustic stability, open-sky grandeur, and zero major/minor bias.",
          emotionalColor: "Heroic, pastoral, vast, cinematic",
          example: "C3–G3–D4–A4 (open C6/9-style quintal horizon)"
        },
        {
          term: "Upper-Structure Triads (Polychords)",
          formula: "Simple Major/Minor Triad (top) + Bass or 3–7 Shell (bottom)",
          explanation:
            "Generates 11th, 13th, and altered dominant colors effortlessly by placing a clear triad in the upper register above a contrasting root or guide-tone foundation.",
          emotionalColor: "Rich, colorful, instantly legible even when heavily altered",
          example: "D/C (Cmaj13#11), A/G (G13#11), E/G (G13b9), Eb/G (G7#9#5)"
        },
        {
          term: "Lydian Upper Structure (II/I → maj13#11)",
          formula: "Major triad a whole step above bass (e.g., D/C)",
          explanation:
            "Supplies the 9, #11, and 13 simultaneously above the tonic bass, creating the signature shimmering, uplifting wonder of film scores and progressive pop.",
          emotionalColor: "Luminous, wondrous, floating, cinematic",
          example: "Cmaj7 → D/C → Cmaj7 (C Lydian shimmer)"
        },
        {
          term: "Altered Dominant Upper Structures (Eb/G, E/G, A/G)",
          formula: "bVI/V → 7#9#5 | VI/V → 13b9 | II/V → 13#11",
          explanation:
            "Stacking Eb, E, or A major over a G7 shell (G–B–F) dials in exact levels of dominant spice—from sleek Lydian dominant (A/G) to glossy 13b9 (E/G) to fierce altered 7#9#5 (Eb/G).",
          emotionalColor: "A/G: bright bite | E/G: silky noir tension | Eb/G: fiery gospel/jazz pull",
          example: "Dm9 → Eb/G (G7#9#5) → Cmaj9"
        }
      ],
      tables: [
        {
          caption: "Upper-Structure Triad Cheatsheet (Over C Tonic or G7 Dominant Shell)",
          headers: ["Slash / Upper Triad", "Bottom Layer", "Resulting Chord", "Tensions Added", "Genre & Emotional Color"],
          rows: [
            ["D/C (II over I)", "C (or C–E–B)", "Cmaj13#11", "9 (D), #11 (F#), 13 (A)", "Film score, dream-pop; radiant Lydian lift"],
            ["G/C (V over I)", "C bass", "Cmaj9 (no 3rd)", "5 (G), 7 (B), 9 (D)", "Open ambient / acoustic shimmer"],
            ["A/G (II over V)", "G7 shell (G–B–F)", "G13#11", "9 (A), #11 (C#), 13 (E)", "Fusion, neo-soul; bright Lydian Dominant"],
            ["E/G (VI over V)", "G7 shell (G–B–F)", "G13b9", "13 (E), b9 (G#), 3 (B)", "Jazz ballad, classic film; glossy chromatic pull"],
            ["Eb/G (bVI over V)", "G7 shell (G–B–F)", "G7#9#5", "#5/b13 (Eb), 1 (G), #9 (Bb)", "Gospel, R&B, modern jazz; fiery altered crunch"],
            ["Db/G (bV over V)", "G7 shell (G–B–F)", "G7b9#11", "#11 (Db), b7 (F), b9 (Ab)", "Dark noir, tritone-sub hybrid; intense tension"]
          ]
        }
      ],
      examples: [
        {
          id: "ch03-ex9-sowhat-quartal-drift",
          title: "'So What' Modal Quartal Drift (D Dorian)",
          key: "D",
          mode: "dorian",
          tempoBpm: 112,
          chords: [
            { roman: "i11 (quartal)", symbol: "Dm9", degree: "1", functionTag: "So What i11", beats: 4, note: "Voice quartally: D–G–C–F–A (Dm11)" },
            { roman: "ii11 (quartal)", symbol: "Em9", degree: "2", functionTag: "Quartal Planing", beats: 2, note: "Slide exact shape up a step: E–A–D–G–B" },
            { roman: "i11 (quartal)", symbol: "Dm9", degree: "1", functionTag: "So What i11", beats: 2, note: "Glide right back to D–G–C–F–A" },
            { roman: "bVIImaj9", symbol: "Cmaj9", degree: "7", functionTag: "Modal Contrast", beats: 4, note: "Open quartal/quintal breath: C–G–D–E–B" },
            { roman: "ii11 (quartal)", symbol: "Em9", degree: "2", functionTag: "Quartal Planing", beats: 4, note: "Hover on Dorian brightness before looping" }
          ],
          hookTheoryInsight:
            "Instead of pushing toward a V→I cadence, quartal voicings let you 'plane' (slide a single shape parallel through the Dorian scale), creating a cool, hypnotic groove where rhythm and timbre take center stage.",
          voiceLeading:
            "Every single voice moves in crisp parallel stepwise motion between Dm11 [D–G–C–F–A] and Em11 [E–A–D–G–B], preserving identical interval spacing across the entire bar.",
          realSongs: [
            "Miles Davis (Bill Evans) — 'So What' (the namesake D–G–C–F–A quartal voicing)",
            "Herbie Hancock — 'Maiden Voyage' (floating modal quartal/sus harmonic architecture)",
            "Robert Glasper / Erykah Badu — 'Afro Blue' (modern neo-soul quartal planing)"
          ],
          guitarTip:
            "Standard guitar tuning (E–A–D–G–B–E) is literally built in perfect fourths with a major third on top—it IS a 'So What' chord! Barre frets 5 or 10 across strings 5–1 (e.g., x-5-5-5-6-5 for Dm11, x-7-7-7-8-7 for Em11).",
          pianoTip:
            "Split the 'So What' chord cleanly between hands: Left hand plays D3–G3–C4 (two 4ths), Right hand plays F4–A4 (a 3rd). Slide every white key up one step for Em11 [E–A–D | G–B]."
        },
        {
          id: "ch03-ex10-upper-structure-turnaround",
          title: "Upper-Structure Polychord Turnaround (ii9 → V7#9#5 → Imaj13#11)",
          key: "C",
          mode: "major",
          tempoBpm: 86,
          chords: [
            { roman: "ii9", symbol: "Dm9", degree: "2", functionTag: "Predominant", beats: 4, note: "Lush Dorian-ready launchpad" },
            { roman: "V7#9#5 (bVI/V)", symbol: "Eb/G", degree: "5", functionTag: "Altered US", beats: 2, note: "Eb triad over G7 shell (G–B–F) = fiery G7#9#5" },
            { roman: "V13b9 (VI/V)", symbol: "E/G", degree: "5", functionTag: "US 13b9", beats: 2, note: "E triad over G7 shell = glossy G13b9 pivot" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic", beats: 2, note: "Warm release of altered dominant tension" },
            { roman: "Imaj13#11 (II/I)", symbol: "D/C", degree: "1", functionTag: "Lydian US", beats: 2, note: "D triad over C bass = gleaming Cmaj13#11 bloom" }
          ],
          hookTheoryInsight:
            "Moving from an Eb triad to an E triad over a G7 foundation creates an intoxicating chromatic climb right before landing on Cmaj9 and blooming into a Lydian D/C sunrise.",
          voiceLeading:
            "Track the upper-structure triads' top voices: Eb–G–Bb (on Eb/G) slides smoothly upward by half step into E–G#–B (on E/G), which resolves effortlessly into E–G–B–D (Cmaj9) and lifts into F#–A–D (D/C).",
          realSongs: [
            "Stevie Wonder — 'Golden Lady' / 'Overjoyed' (gospel-jazz upper-structure altered dominants)",
            "John Williams — 'E.T.' / 'Jurassic Park' (II/I Lydian polychords like D/C for soaring wonder)",
            "Snarky Puppy — 'Lingus' (upper-structure polychord stacks over pedal bass lines)"
          ],
          guitarTip:
            "Voice upper structures with a bass note on the 6th string and a crisp triad on the top three strings: Eb/G (3-x-x-3-4-3), E/G (3-x-x-4-5-4), D/C (x-3-x-2-3-2). Let the open space between bass and triad do the work.",
          pianoTip:
            "Hold the G7 tritone shell [B3–F4] (or G2 in bass + B3–F4) in the left hand while your right hand plays clean root-position triads above: [Eb–G–Bb] → [E–G#–B], then resolve to C2–E3–B3 + [D–G–A] and lift to [D–F#–A] over C."
        }
      ],
      commonTraps: [
        "Smashing an upper-structure triad into the exact same octave as the lower shell—polychords need clear register separation so the ear hears a crisp triad floating above a distinct harmonic floor.",
        "Using quartal voicings indiscriminately in a classic functional pop chorus where listeners crave clear major/minor emotional hooks; save quartal harmony for modal grooves, intros, bridges, and cinematic atmospheres.",
        "Forgetting to keep the 3–7 guide-tone shell underneath an altered dominant upper structure (like Eb over G): without B and F underneath, Eb/G just sounds like an Eb major chord in first inversion rather than G7#9#5."
      ],
      songwritingMoves: [
        "Take a static two-bar minor chord in a verse or bridge and plane a 'So What' quartal shape up and down the Dorian scale (i11 → ii11 → i11) to create instant neo-soul motion without changing key.",
        "Replace a predictable V7 right before your final chorus with an upper-structure altered dominant (bVI/V like Eb/G over a G7 shell) to make the tonic arrival feel twice as cathartic.",
        "End a major-key song by alternating Imaj7 with II/I (e.g., Cmaj7 → D/C → Cmaj7) over a sustained tonic pedal for a timeless, wide-screen film-score fadeout."
      ]
    }
  ],
  drills: [
    {
      title: "Drill 1: Guide-Tone Threading (3rds & 7ths Only)",
      prompt:
        "Load the progression below into the Studio or play it on guitar/piano. Strip away all 5ths and play ONLY the root in the bass plus the 3rd and 7th in the middle register, alternating Root–3–7 and Root–7–3 so your inner voices move by half step or hold as common tones.",
      targetProgression: "Dm7 G7 Cmaj7 A7 Dm7 G7 Cmaj7",
      checkYourself:
        "On Dm7 → G7 → Cmaj7, verify that C (7th of Dm7) drops a half step to B (3rd of G7) while F holds, and then F (7th of G7) drops a half step to E (3rd of Cmaj7) while B holds. Your upper hand should barely move across all seven chords."
    },
    {
      title: "Drill 2: Avoid-Note Surgery & Extension Upgrade",
      prompt:
        "Load this C-major loop and audition the difference between crisp add9 clarity, velvety 9th extensions, and a Lydian #11 upper-structure lift on the final bar. Sing or play an F# over D/C and compare how open it feels versus an F natural over Cmaj9.",
      targetProgression: "Cadd9 Am9 Fmaj9 D/C",
      checkYourself:
        "Confirm that Cadd9 rings brightly with no 7th, Am9 welcomes its 9th (B) smoothly, Fmaj9 glows warmly, and D/C (C–D–F#–A) eliminates the minor-9th avoid-note clash by raising F to F# (#11)."
    },
    {
      title: "Drill 3: Soul 9sus4 Pre-Chorus & Delaying Resolution",
      prompt:
        "Practice stretching dominant tension using the classic F/G (G9sus4) slash hybrid before resolving, then compare it to a plain Vsus4 → V acoustic cadence. Write a two-bar vocal hook that rides the 4→3 resolution.",
      targetProgression: "Fmaj7 Em7 Dm7 F/G G7 Cmaj9",
      checkYourself:
        "Verify that F/G shares three common tones (F–A–C) with Dm7 while the bass steps up to G, creating a buoyant, tritone-free hover until G7 introduces B natural to snap home to Cmaj9."
    },
    {
      title: "Drill 4: Upper-Structure Altered Turnaround & Lydian Bloom",
      prompt:
        "Play this modern jazz/neo-soul turnaround while keeping the bottom register clean (above the Low Interval Limit) and separating the upper triads cleanly into the higher register. Notice how simple triads (Eb, E, D) transform into G7#9#5, G13b9, and Cmaj13#11.",
      targetProgression: "Dm9 Eb/G E/G Cmaj9 D/C",
      checkYourself:
        "Verify that Eb/G and E/G sit cleanly above a G–B–F dominant implication (producing #9/#5 then 13/b9), resolve warmly into Cmaj9, and bloom upward into a gleaming Lydian D/C finale."
    }
  ]
};
