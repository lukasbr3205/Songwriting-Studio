import type { TheoryChapter } from "../types.ts";

export const chapter04: TheoryChapter = {
  id: "ch04-secondary-dominants",
  number: 4,
  title: "Secondary Dominants, Tonicization & Dominant Chains",
  subtitle:
    "Borrowing another key's V7 to aim chromatic gravity at any diatonic chord—then chaining, expanding, or faking out the resolution.",
  levelRange: "Hooktheory II → Advanced",
  estimatedMinutes: 45,
  accentColor: "#16a34a",
  hooktheoryScope: "Hooktheory II · Ch. 4–5",
  overview:
    "Diatonic harmony gives you one strong gravitational magnet: V7 pulling home to I. Secondary dominants multiply that force fivefold. By temporarily borrowing the dominant seventh chord from another diatonic chord's home key, you inject a single chromatic leading tone that spotlights your target chord like a camera zoom—without ever abandoning your home key. From the yearning Beatles lift of V7/vi and the gospel warmth of V7/IV to jazz ii–V runways, Rhythm Changes dominant chains, and Radiohead's deceptive V/vi → IV fake-out, this chapter turns chromatic harmony into an intuitive songwriting toolkit.",
  keyTakeaways: [
    "Any diatonic major or minor triad (ii, iii, IV, V, vi) can be briefly treated as a temporary tonic by preceding it with its own V7 chord—a technique called tonicization.",
    "The diminished vii° chord cannot be tonicized because it contains an unstable tritone and cannot function as a resting key center.",
    "Each of the Big Five secondary dominants (V7/vi, V7/V, V7/IV, V7/ii, V7/iii) alters a specific scale degree and carries an unmistakable emotional fingerprint.",
    "You can stretch any single secondary dominant into a lush 3-chord secondary ii–V–target runway: major targets take a minor ii7 (Gm7 → C7 → F), while minor targets take a half-diminished iiø7 (Bm7b5 → E7 → Am).",
    "Chaining dominant sevenths down in fifths (E7 → A7 → D7 → G7 → C) creates effortless downhill momentum because every chord's b7 drops a half-step to become the next chord's major 3rd.",
    "Deceptive secondary resolutions like V7/vi → IV (E7 → F) and V7/V → IV (D7 → F) keep the chromatic thrill of the secondary dominant while subverting the expected landing into a brighter, wider surprise.",
  ],
  sections: [
    {
      id: "ch04-s1-tonicization-mechanics",
      title: "The Mechanics of Tonicization: Borrowing a Key's V7",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 4.1–4.2",
      summary:
        "How temporarily altering one diatonic note builds a brand-new tritone and artificial leading tone that pulls magnetically into any major or minor chord in your key.",
      deepDive: [
        "In a purely diatonic major key, only one chord—V7—contains the volatile tritone interval between scale degrees 4 and 7. That tritone is the engine of Western harmony: degree 7 (the leading tone) strains upward by half-step to 1, while degree 4 (the chordal 7th of V7) melts downward by half-step to 3. Every other chord in the key moves more gently because it lacks that razor-sharp half-step magnetism. Secondary dominants ask a brilliantly simple question: what if you wanted to approach vi, V, IV, ii, or iii with the exact same magnetic urgency that V7 brings to I?",
        "To pull that off, you pretend for two or four beats that your target chord is the tonic of its own temporary key, and you borrow that key's V7 chord. Want to spotlight G major (V) while you're in C major? Ask: 'What is the V7 of G major?' It's D7 (D–F#–A–C). Normally, the chord built on scale degree 2 in C major is D minor (D–F–A–C). Raising the F to F# flips a gentle minor ii chord into a bright, pressurized dominant seventh chord. That newly sharpened F# is an artificial leading tone—a chromatic note outside C major whose sole acoustic job is to resolve up a half-step into G.",
        "This brief gravitational spotlight is called tonicization, and it is fundamentally different from modulation. When you tonicize a chord, your listener never loses track of the home key; the chromatic note acts like a spotlight sweeping across a room while the floor stays bolted down. Once D7 resolves to G, G immediately resumes its normal job as V in C major and pulls you back home to C. Modulation, by contrast, tears up the lease and establishes a new home key for an entire section or chorus. Tonicization gives you the color and drama of leaving home without the structural commitment.",
        "Notice one crucial structural rule: in any major key, exactly five chords can be tonicized—ii, iii, IV, V, and vi. You cannot build a functional secondary dominant for vii° (Bdim in C major) because tonicization requires a stable major or minor chord to absorb the dominant's tension. If you play F#7 → Bdim, the ear refuses to hear Bdim as a point of arrival because Bdim itself contains a dissonant tritone (B–F). Every other diatonic triad, however, is fair game—giving you five chromatic portals hidden right inside your existing key.",
      ],
      concepts: [
        {
          term: "Tonicization vs. Modulation",
          formula: "Tonicization = 1–2 bar spotlight · Modulation = new permanent home",
          explanation:
            "Tonicization briefly treats a non-tonic chord as a temporary 'I' using its own V7 (or ii–V) before immediately snapping back to the original key. Modulation confirms a new key center with a full cadence and stays there across phrases.",
          emotionalColor: "A brief camera zoom or dramatic lighting shift without changing the room",
          example: "C → D7 → G7 → C tonicizes G for one bar while remaining firmly in C major",
        },
        {
          term: "Artificial Leading Tone",
          formula: "Raise the 3rd of a minor chord by 1 semitone (e.g., Em → E7)",
          explanation:
            "Turning a diatonic minor chord (ii, iii, or vi) into a major or dominant 7th chord raises its 3rd by a half-step, creating a chromatic pitch sitting exactly one semitone below the target chord's root.",
          emotionalColor: "Magnetic upward pull, heightened yearning, sudden focus",
          example: "In C major, changing Em (E–G–B) to E7 (E–G#–B–D) creates G#, which demands to rise to A in Am",
        },
        {
          term: "The Secondary Tritone Engine",
          formula: "Major 3rd (↑½ step) + Minor 7th (↓½ step) of V7/X",
          explanation:
            "Adding the minor 7th to a secondary dominant creates a local tritone between its 3rd and 7th. The 3rd resolves up a half-step to the target's root, while the 7th resolves down a half-step (to a major target's 3rd) or whole-step (to a minor target's 3rd).",
          emotionalColor: "Unmistakable forward momentum; removes ambiguity about where the harmony is headed",
          example: "In D7 → G, F# rises to G while C falls to B; in C7 → F, E rises to F while Bb falls to A",
        },
        {
          term: "Why vii° Cannot Be Tonicized",
          formula: "No V7/vii° in standard tonal harmony",
          explanation:
            "A diminished triad is inherently unstable and cannot serve as a temporary tonic. Attempting F#7 → Bdim resolves one tritone into another tritone, leaving the ear stranded rather than satisfied.",
          emotionalColor: "Unresolved suspension rather than arrival",
          example: "In C major, only Dm (ii), Em (iii), F (IV), G (V), and Am (vi) accept secondary dominants",
        },
      ],
      tables: [
        {
          caption: "Complete Secondary Dominant Matrix in C Major (The Big Five)",
          headers: [
            "Roman Numeral",
            "Chord in C",
            "Target Chord",
            "Chromatic Note(s)",
            "Leading Tone → Target",
            "7th → Resolution",
            "Signature Color",
          ],
          rows: [
            [
              "V7/V (II7)",
              "D7",
              "G (V)",
              "F# (#4)",
              "F# → G",
              "C → B",
              "Bright, soaring pre-chorus lift",
            ],
            [
              "V7/vi (III7)",
              "E7",
              "Am (vi)",
              "G# (#5)",
              "G# → A",
              "D → C",
              "Dramatic, yearning, bittersweet",
            ],
            [
              "V7/ii (VI7)",
              "A7",
              "Dm (ii)",
              "C# (#1)",
              "C# → D",
              "G → F",
              "Jazzy, nostalgic turnaround",
            ],
            [
              "V7/IV (I7)",
              "C7",
              "F (IV)",
              "Bb (b7)",
              "E → F (diatonic)",
              "Bb → A",
              "Bluesy, warm, soulful gospel shift",
            ],
            [
              "V7/iii (VII7)",
              "B7",
              "Em (iii)",
              "D# (#2), F# (#4)",
              "D# → E",
              "A → G",
              "Exotic, poignant, theatrical portal",
            ],
          ],
        },
      ],
      examples: [
        {
          id: "ch04-ex-1-diatonic-vs-tonicized",
          title: "The Before-and-After Transformation (V7/V Pre-Chorus Lift)",
          key: "C",
          mode: "major",
          tempoBpm: 98,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Home base; establishes F natural in the listener's ear" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Smooth diatonic dip to relative minor" },
            { roman: "V7/V", symbol: "D7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "Replaces diatonic Dm; F# ignites upward gravity into G" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 4, note: "Temporary arrival that immediately becomes the launchpad back to C" },
          ],
          hookTheoryInsight:
            "Compare C – Am – Dm – G with C – Am – D7 – G. The purely diatonic version feels polite and predictable; flipping Dm into D7 introduces #4 (F#), which injects an instant surge of daylight and anticipation right before the chorus.",
          voiceLeading:
            "Track the inner chromatic line: C (in C) → C (in Am) → C (7th of D7) → B (3rd of G), while a second voice climbs E → E → F# → G. That contrary motion—F# pushing up while C pulls down—locks the resolution to G into place.",
          realSongs: [
            "The Beatles – \"Yesterday\" (chorus turnarounds via secondary dominants)",
            "Elton John – \"Tiny Dancer\" (bright II7 lifts into V)",
            "John Denver – \"Take Me Home, Country Roads\" (classic pre-chorus II → V brightness)",
          ],
          guitarTip:
            "Play open C → Am → D7 → G. On D7 (xx0212), let the high F# on string 1 fret 2 ring clearly so you hear it resolve straight up to the G on string 1 fret 3.",
          pianoTip:
            "Voice C (E–G–C), Am (E–A–C), D7 (F#–A–C–D), G (G–B–D). Notice how C stays glued on top across the first three chords before dropping a half-step to B on G.",
        },
        {
          id: "ch04-ex-2-descending-chromatic-v-of-iv",
          title: "The Chromatic Line Cliché into IV (V7/IV)",
          key: "C",
          mode: "major",
          tempoBpm: 72,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Stable major triad with C on top" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic Color", beats: 4, note: "Top voice steps down a half-step: C → B" },
            { roman: "V7/IV", symbol: "C7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "B drops to Bb, instantly turning tonic C into V7 of F" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Bb melts down a half-step to A (3rd of F)" },
          ],
          hookTheoryInsight:
            "V7/IV is the only secondary dominant whose artificial leading tone (E → F) is already diatonic; instead of raising a note, it lowers scale degree 7 (B → Bb) to add a bluesy minor 7th. Because the root C never moves across three bars, the harmonic shift feels like warm water rising.",
          voiceLeading:
            "One single descending chromatic line powers the entire 4-bar phrase: C → B → Bb → A. Meanwhile, E stays stationary through C, Cmaj7, and C7 before stepping up a half-step to F on the arrival chord.",
          realSongs: [
            "The Beatles – \"Something\" (opening verse: C – Cmaj7 – C7 – F)",
            "The Beatles – \"Hey Jude\" (bridge launch: F7 → Bb)",
            "Stevie Wonder – \"Lately\" (gospel-inflected I7 → IV swells)",
          ],
          guitarTip:
            "Play C (x32010), lift your index finger for Cmaj7 (x32000), then drop your pinky onto string 3 fret 3 for C7 (x32310) before landing on F. Your ear will lock onto that descending C–B–Bb–A thread immediately.",
          pianoTip:
            "Hold C in the left hand for the first three chords while your right hand plays E–G–C → E–G–B → E–G–Bb → F–A–C. Barely a millimeter of finger movement yields huge emotional payoff.",
        },
      ],
      commonTraps: [
        "Forgetting to resolve the chromatic note: if you play E7 (with G#) and jump to a chord that ignores G#'s upward pull without intentional deceptive voice leading, the chromatic note sounds like a wrong note instead of a purposeful color.",
        "Clashing melody notes against the altered tone: singing a sustained G natural over an E7 chord (which contains G#) creates a harsh minor-ninth crunch unless you're deliberately leaning into a bluesy #9 tension.",
        "Over-tonicizing every single bar: if every chord is preceded by its own V7, the home key evaporates and your verse starts sounding like an aimless circus march. Save secondary dominants for structural pivot points.",
      ],
      songwritingMoves: [
        "Audition the 'Flip-to-7' test on any diatonic verse: take your existing I–vi–ii–V or I–iii–IV–V progression and convert ONE minor chord (ii, iii, or vi) into a dominant 7th right before its fifth-below neighbor.",
        "Use a first-inversion secondary dominant (putting the artificial leading tone in the bass, like E7/G# → Am or D7/F# → G) to create an irresistible ascending chromatic bassline (G → G# → A).",
        "Contrast verse and chorus gravity: keep your verse 100% diatonic, then drop a single V7/V or V7/vi in bar 8 to catapult the listener into the chorus.",
      ],
    },
    {
      id: "ch04-s2-big-five-emotions",
      title: "The Big Five Secondary Dominants & Their Signature Emotions",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 4.3–4.6",
      summary:
        "Why V/vi yearns, V/V soars, V/IV glows with blues warmth, V/ii turns bittersweet and jazzy, and V/iii opens a theatrical portal—and where each one hits hardest in a song.",
      deepDive: [
        "Not all secondary dominants feel alike. Even though all five use the exact same mechanical blueprint (borrowing V7 from a target chord's key), each one alters a different scale degree of your home key—and your brain reads each chromatic alteration through its relationship to tonic. Learning the Big Five as distinct emotional characters rather than abstract Roman numerals lets you reach for the exact mood a lyric demands.",
        "Start with the two pop titans: V/vi (E7 → Am in C) and V/V (D7 → G in C). Raising scale degree 5 to #5 (G → G#) in V/vi leans directly into the relative minor's harmonic-minor leading tone, producing an aching, dramatic pull that feels romantic, theatrical, and slightly dark—the beating heart of Beatles ballads, Motown choruses, and J-Pop anime hooks. Raising scale degree 4 to #4 (F → F#) in V/V borrows the luminous Lydian shimmer of the dominant key; instead of pulling inward toward minor sadness, it lifts the ceiling upward, making it the ultimate pre-chorus ramp.",
        "Now contrast those with V/IV (C7 → F in C) and V/ii (A7 → Dm in C). V/IV is the lone flat-side secondary dominant: it lowers scale degree 7 to b7 (B → Bb), immediately evoking Mixolydian warmth, blues grit, and gospel uplift. It's the classic 'bridge opener' because moving from tonic I to I7 → IV feels like stepping onto a sunlit porch. V/ii (A7 → Dm) raises scale degree 1 to #1 (C → C#), temporarily dislodging your home note itself! Because #1 pulls sharply into the minor ii chord, V/ii has an unmistakable nostalgic, jazzy sophistication—ideal for turnarounds that cycle smoothly into ii–V–I.",
        "Finally, meet the rarest and most cinematic of the five: V/iii (B7 → Em in C). Unlike the other four, which each introduce only one chromatic pitch, V/iii introduces TWO sharp accidentals at once—#2 (D#) and #4 (F#). That double-chromatic shock makes B7 → Em sound exotic, poignant, and slightly otherworldly, as if the song just stepped through a hidden velvet curtain. Elvis's 'Can't Help Falling in Love' bridge rides Em → B7 three times in a row precisely because that #2/#4 shimmer creates instant old-world romance.",
      ],
      concepts: [
        {
          term: "V/vi (III7 → vi)",
          formula: "In C: E7 → Am (alters G → G#, #5)",
          explanation:
            "The most emotionally charged secondary dominant in pop. Raising 5 to #5 borrows the leading tone of the relative minor, pulling hard toward bittersweet reflection.",
          emotionalColor: "Dramatic, yearning, soulful, nostalgic (Beatles, Motown, J-Pop)",
          example: "C → E7 → Am → F (classic ballad and anime-pop backbone)",
        },
        {
          term: "V/V (II7 → V)",
          formula: "In C: D7 → G (alters F → F#, #4)",
          explanation:
            "Turns the gentle minor ii chord into a gleaming major/dominant engine aimed straight at V. The #4 lifts energy upward rather than downward.",
          emotionalColor: "Bright, soaring, triumphant, anticipatory (pre-chorus rocket fuel)",
          example: "C → D7 → G7 → C (sunlit pop and classic rock lift)",
        },
        {
          term: "V/IV (I7 → IV)",
          formula: "In C: C7 → F (alters B → Bb, b7)",
          explanation:
            "Adds a bluesy b7 to your tonic chord so I can no longer rest—it has to lean warmly into IV. Requires the 7th (C7, not plain C) to signal chromatic tension.",
          emotionalColor: "Bluesy, warm, soulful, gospel-tinged homecoming",
          example: "C → C7 → F → Fm → C (vintage soul and Beatles bridge staple)",
        },
        {
          term: "V/ii (VI7 → ii)",
          formula: "In C: A7 → Dm (alters C → C#, #1)",
          explanation:
            "Replaces the soft relative minor (vi) with a bright dominant seventh whose #1 pulls smartly into ii, setting up a classic ii–V–I turnaround.",
          emotionalColor: "Jazzy, bittersweet, witty, conversational",
          example: "C → A7 → Dm7 → G7 (Tin Pan Alley & jazz-pop turnaround)",
        },
        {
          term: "V/iii (VII7 → iii)",
          formula: "In C: B7 → Em (alters D → D# and F → F#, #2 & #4)",
          explanation:
            "The only secondary dominant that introduces two chromatic notes simultaneously, creating a dramatic harmonic pivot into the shadowy mediant minor.",
          emotionalColor: "Exotic, poignant, theatrical, cinematic",
          example: "Em → B7 → Em → A7 → Dm → G7 (bridge of 'Can't Help Falling in Love')",
        },
      ],
      tables: [
        {
          caption: "Songwriter's Field Guide: Where Each of the Big Five Shines",
          headers: [
            "Secondary Dom",
            "Best Song Section",
            "Triad vs. 7th Flavor",
            "Melody Note to Spotlight",
            "Melody Note to Avoid",
          ],
          rows: [
            [
              "V/vi (E7)",
              "Verse bar 2, Pre-Chorus, Bridge",
              "E triad = bold rock/pop; E7 = soulful Motown pull",
              "G# → A (soaring yearning) or D → C",
              "G natural (clashes with G#)",
            ],
            [
              "V/V (D7)",
              "Pre-Chorus climax, Chorus lift",
              "D triad = bright indie/rock; D7 = classic pop/jazz",
              "F# → G (radiant #4 lift)",
              "F natural (clashes with F#)",
            ],
            [
              "V/IV (C7)",
              "Bridge opening, Gospel turn",
              "MUST be C7 (plain C is just diatonic I!)",
              "Bb → A (bluesy, tender release)",
              "B natural (clashes with Bb)",
            ],
            [
              "V/ii (A7)",
              "Turnaround (bars 7–8), Verse pivot",
              "A7 = smooth jazz/pop; A triad = Beatles folk-pop",
              "C# → D (crisp forward motion)",
              "C natural (unless blue-note #9)",
            ],
            [
              "V/iii (B7)",
              "Bridge drama, Theatrical B-section",
              "B7 = poignant vintage ballad; B triad = stark drama",
              "D# → E or F# → G (lush double-sharp glow)",
              "D natural or F natural",
            ],
          ],
        },
      ],
      examples: [
        {
          id: "ch04-ex-3-motown-yearning-v-of-vi",
          title: "The Yearning V7/vi Ballad & Soul Engine",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "I", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm, grounded opening" },
            { roman: "V7/vi", symbol: "E7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "G# ignites instant emotional ache" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "G# resolves up to A; D resolves down to C" },
            { roman: "V7/IV", symbol: "C7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "Pivot via Bb toward warm gospel IV" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Bb melts into A; wide open major bloom" },
            { roman: "V7/V", symbol: "D7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "F# lifts the energy upward into the cadence" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 4, note: "Suspended anticipation" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "F natural returns to pull everything back to C" },
          ],
          hookTheoryInsight:
            "This 8-bar arc weaves three of the Big Five—V7/vi, V7/IV, and V7/V—into a single breathing story: yearning inward (E7 → Am7), warming outward (C7 → F), and soaring upward (D7 → G7). Notice how the ear never feels lost because every chromatic departure lands cleanly on a diatonic pillar.",
          voiceLeading:
            "Watch the chromatic relay race in the upper voices: G (in Cmaj7) → G# (in E7) → A (in Am7) → Bb (in C7) → A (in F) → F# (in D7) → G (in G) → F (in G7). Nearly every bar moves by a single semitone.",
          realSongs: [
            "Ray Charles – \"Georgia on My Mind\" (I – V7/vi – vi – V7/IV – IV)",
            "Bill Withers – \"Ain't No Sunshine\" / classic Motown ballad turnarounds",
            "The Beatles – \"All My Loving\" & \"In My Life\" (soulful secondary dominant pivots)",
          ],
          guitarTip:
            "Use open or barre shapes with clear voice leading: Cmaj7 (x32000) → E7 (020100) → Am7 (x02010) → C7 (x32310) → F (133211) → D7 (xx0212) → G (320003) → G7 (320001). Listen to the top two strings sing.",
          pianoTip:
            "Keep your right hand anchored around middle C: B–E–G → B–D–E–G# → C–E–G–A → Bb–C–E–G → A–C–F → A–C–D–F# → B–D–G → B–D–F–G.",
        },
        {
          id: "ch04-ex-4-theatrical-v-of-iii-and-v-of-ii",
          title: "The Theatrical Bridge: V7/iii Meets V7/ii",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "iii", symbol: "Em", degree: "3", functionTag: "Mediant", beats: 4, note: "Shadowy bridge opening" },
            { roman: "V7/iii", symbol: "B7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "Double-sharp shimmer (D# & F#) pulls back to Em" },
            { roman: "iii", symbol: "Em", degree: "3", functionTag: "Mediant", beats: 4, note: "Poignant confirmation of iii" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "C# pivots smoothly out of Em toward Dm" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "C# resolves up to D; back on familiar ground" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Diatonic dominant homeward pull" },
          ],
          hookTheoryInsight:
            "This is the exact harmonic architecture behind one of the most famous bridges in pop history ('Can't Help Falling in Love'). Oscillating between iii and V7/iii creates a suspended, timeless feeling; then V7/ii acts as the exit ramp that steers you smoothly back into ii–V–I.",
          voiceLeading:
            "Between Em and B7, B stays as a common tone while E drops to D# and G drops to F#, then both snap back up to E and G. On A7, the voice shifts E → E, G → G (now the b7 of A7!), and B → C#, setting up C# → D and G → F into Dm7.",
          realSongs: [
            "Elvis Presley – \"Can't Help Falling in Love\" (bridge: iii – V7/iii – iii – V7/ii – ii – V7)",
            "The Beatles – \"Michelle\" & \"Till There Was You\" (theatrical V7/iii & V7/ii pivots)",
            "Billy Joel – \"She's Always a Woman\" (waltz-time secondary dominant turns)",
          ],
          guitarTip:
            "Open B7 (x21202) after Em (022000) is one of the most ergonomic moves on guitar: your middle finger stays glued to string 5 fret 2 (the common tone B) while your other fingers pivot effortlessly.",
          pianoTip:
            "Play Em (E–G–B) → B7 (D#–F#–A–B) → Em (E–G–B) → A7 (E–G–A–C#) → Dm7 (D–F–A–C) → G7 (D–F–G–B). Every chord transition moves by step or holds a common tone.",
        },
        {
          id: "ch04-ex-5-jazzy-turnaround-v-of-ii",
          title: "The Bittersweet Jazzy Turnaround (I – V7/ii – ii7 – V7)",
          key: "C",
          mode: "major",
          tempoBpm: 112,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright, relaxed home" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "Replaces Am7; C# injects instant jazz-pop sophistication" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "C# → D, G → F; bittersweet minor landing" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Smoothly cycles back to Cmaj7" },
          ],
          hookTheoryInsight:
            "Everyone knows the I–vi–ii–V '50s doo-wop loop (C – Am – Dm – G). Turning Am into A7 transforms innocent nostalgia into witty, grown-up sophistication—used everywhere from Nat King Cole and Laufey to indie-pop and R&B.",
          voiceLeading:
            "Look at the sleek chromatic rise inside the inner voice: C (in Cmaj7) → C# (in A7) → D (in Dm7) → D (in G7). That single C–C#–D climb gives the turnaround its effortless forward stride.",
          realSongs: [
            "Laufey – \"From the Start\" (bossa-nova VI7 → ii7 → V7 turnarounds)",
            "Nat King Cole – \"L-O-V-E\" (classic I – VI7 – ii7 – V7 swing)",
            "The Beatles – \"I Will\" (gentle pop I – VI7 – ii7 – V7 charm)",
          ],
          guitarTip:
            "Try shell voicings on strings 6, 4, and 3: Cmaj7 (8x99xx) → A7 (5x56xx) → Dm7 (x5x56x) → G7 (3x34xx). You'll hear the guide tones click together like clockwork.",
          pianoTip:
            "Play root in the left hand and 3rd+7th in the right: C + (E–B) → A + (G–C#) → D + (F–C) → G + (F–B). Notice how the right hand barely moves two frets' worth of keys.",
        },
      ],
      commonTraps: [
        "Using a plain major triad for V/IV: in C major, C major IS your tonic—playing C → F has zero secondary dominant pull. You MUST add the minor 7th (C7) to create the Bb → A tritone resolution.",
        "Stacking V/iii randomly in a bright pop chorus: because B7 introduces two chromatic sharps (D# and F#), dropping it without a clear melodic line can sound jarring. Introduce it in bridges or pre-choruses where the ear welcomes contrast.",
        "Leaving out the 7th when you want smooth voice leading: while rock songs often use major triads (E → Am or D → G) for punch, adding the 7th (E7, D7) supplies the downward-resolving tritone partner that makes ballads and soul grooves melt.",
      ],
      songwritingMoves: [
        "Match the secondary dominant to your lyric's emotional verb: reach for V7/V when the lyric rises in hope, V7/vi when it aches or confesses, V7/IV when it softens into warmth, and V7/iii when it reveals a secret.",
        "Try the 'Major-to-Dominant Flip' on bar 4 of a verse: stay on your tonic I for two bars, then drop the 7th into I7 (V7/IV) on beats 3–4 to launch effortlessly into a IV-chord chorus.",
        "Replace the vi chord in any I–vi–ii–V loop with V7/ii (A7 in C) on the final repeat of a verse to signal that a bigger chorus or key lift is coming.",
      ],
    },
    {
      id: "ch04-s3-secondary-ii-v",
      title: "Secondary ii–V Pairs (Interpolated Predominants)",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II · Ch. 5.1–5.2",
      summary:
        "Expanding any single secondary dominant into a lush 3-chord runway by inserting the target chord's own ii chord—the harmonic secret behind jazz, neo-soul, gospel, and Broadway.",
      deepDive: [
        "Once you can borrow a target chord's V7, the next leap is pure compositional alchemy: borrow its ii chord too. In tonal music, V7 rarely appears out of thin air—it loves to be preceded by its predominant partner, ii, forming the iconic ii–V–I cadence. When you insert a target chord's local ii right before its secondary dominant, you split a single 1-bar secondary dominant into a flowing 2-bar secondary ii–V pair (sometimes called an interpolated predominant). Suddenly, a basic 2-chord jump like C → F expands into a luxurious 4-chord journey: Cmaj7 → Gm7 → C7 → Fmaj7.",
        "The single most important rule for building secondary ii–V pairs depends on whether your target chord is MAJOR or MINOR. If your target chord is MAJOR (IV or V), its home key is major, so you borrow a smooth **minor seventh** chord (`ii7 → V7 → target`). To approach F major (IV) in C, you play `Gm7 → C7 → Fmaj7` (`ii7/IV → V7/IV → IV`). To approach G major (V) in C, you play `Am7 → D7 → G` (`ii7/V → V7/V → V`). Notice a wonderful gift on V: `Am7` is already diatonic `vi7` in C major! It acts as a stealth pivot—starting inside C major and smoothly reinterpreting itself as `ii7` of G the moment `D7` arrives.",
        "If your target chord is MINOR (vi, ii, or iii), its home key is minor—and in a minor key, the diatonic ii chord is **half-diminished** (`m7b5`, also written `ø7`). So approaching Am (vi) in C major uses `Bm7b5 → E7 → Am7` (`iiø7/vi → V7/vi → vi`). Approaching Dm (ii) uses `Em7b5 → A7 → Dm7` (`iiø7/ii → V7/ii → ii`). Approaching Em (iii) uses `F#m7b5 → B7 → Em7` (`iiø7/iii → V7/iii → iii`). Look closely at `Bm7b5 → E7 → Am7`: `Bm7b5` is ALREADY the diatonic `viiø7` of C major! That means you can step onto `Bm7b5` without a single accidental, let its poignant b5 tension hang in the air, and then ignite `E7` to pull straight into `Am`.",
        "Why do neo-soul, gospel, R&B, and Broadway writers adore secondary ii–V pairs? Because they slow down harmonic gravity and let the listener savor the approach. Instead of an abrupt chromatic ambush (`Cmaj7 → E7`), a secondary ii–V builds a smooth bassline descending in fifths (`B → E → A` or `G → C → F`) while the upper guide tones glide down by half-steps. Even better, you can substitute a plain `ii7` (`Bm7` instead of `Bm7b5`) on minor targets for a brighter, pop-folk sheen—exactly what Paul McCartney did in the opening bar of 'Yesterday' (`F → Em7 → A7 → Dm`).",
      ],
      concepts: [
        {
          term: "Secondary ii–V (Major Target)",
          formula: "ii7/X → V7/X → X (e.g., Gm7 → C7 → Fmaj7)",
          explanation:
            "Precedes a major target's secondary dominant with that target's minor ii7 chord. Creates a warm, gliding circle-of-fifths motion into IV or V.",
          emotionalColor: "Lush, soulful, warm, effortless gospel/neo-soul glide",
          example: "Cmaj7 → Gm7 → C7 → Fmaj7 (splits V7/IV into two bars of silky approach)",
        },
        {
          term: "Secondary iiø7–V7 (Minor Target)",
          formula: "iiø7/X → V7/X → X (e.g., Bm7b5 → E7 → Am7)",
          explanation:
            "Precedes a minor target's secondary dominant with a half-diminished m7b5 chord, supplying the minor key's signature b6 color (F natural in Bm7b5) before V7/X resolves.",
          emotionalColor: "Poignant, aching, cinematic, classic jazz & ballad heartbreak",
          example: "Fmaj7 → Bm7b5 → E7 → Am7 (the iconic cadence of 'Fly Me to the Moon' and 'Autumn Leaves')",
        },
        {
          term: "Stealth Diatonic Pivots (Am7 & Bm7b5)",
          formula: "vi7 = ii7/V · viiø7 = iiø7/vi",
          explanation:
            "In any major key, two secondary ii chords are already 100% diatonic: vi7 doubles as ii7/V, and viiø7 doubles as iiø7/vi. You can enter the secondary ii–V without any chromatic jolt.",
          emotionalColor: "Seamless sleight-of-hand; feels inevitable in hindsight",
          example: "C → Am7 → D7 → G (Am7 feels like home until D7 reveals it was ii7 of G all along)",
        },
        {
          term: "Bright Pop Variant (m7 Instead of m7b5)",
          formula: "ii7/vi → V7/vi → vi (e.g., Bm7 → E7 → Am)",
          explanation:
            "Swapping the dark m7b5 for a regular minor 7th chord on a minor target adds a sunlit Dorian hue—less dramatic than jazz, more open for folk, acoustic pop, and Beatles-style ballads.",
          emotionalColor: "Bittersweet yet luminous, acoustic, nostalgic",
          example: "In F major: F → Em7 → A7 → Dm (opening of The Beatles' 'Yesterday')",
        },
      ],
      tables: [
        {
          caption: "All Five Secondary ii–V Pairs in C Major",
          headers: [
            "Target Chord",
            "Target Quality",
            "Secondary ii–V in C",
            "Roman Analysis",
            "Is the ii Diatonic?",
            "Key Guide-Tone Motion",
          ],
          rows: [
            [
              "G (V)",
              "Major",
              "Am7 → D7 → G",
              "ii7/V → V7/V → V",
              "Yes (vi7)",
              "G → F# → G; C → C → B",
            ],
            [
              "F (IV)",
              "Major",
              "Gm7 → C7 → Fmaj7",
              "ii7/IV → V7/IV → IV",
              "No (borrows Bb)",
              "F → E → F; Bb → Bb → A",
            ],
            [
              "Am (vi)",
              "Minor",
              "Bm7b5 → E7 → Am7",
              "iiø7/vi → V7/vi → vi",
              "Yes (viiø7)",
              "A → G# → A; D → D → C",
            ],
            [
              "Dm (ii)",
              "Minor",
              "Em7b5 → A7 → Dm7",
              "iiø7/ii → V7/ii → ii",
              "No (borrows Bb)",
              "D → C# → D; G → G → F",
            ],
            [
              "Em (iii)",
              "Minor",
              "F#m7b5 → B7 → Em7",
              "iiø7/iii → V7/iii → iii",
              "No (borrows F#)",
              "E → D# → E; A → A → G",
            ],
          ],
        },
      ],
      examples: [
        {
          id: "ch04-ex-6-neo-soul-gospel-ii-v-to-iv",
          title: "The Neo-Soul & Gospel Runway to IV (Gm7 → C7 → Fmaj7)",
          key: "C",
          mode: "major",
          tempoBpm: 78,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Lush, open home base" },
            { roman: "ii7/IV", symbol: "Gm7", degree: "chromatic", functionTag: "Sec. Predom", beats: 2, note: "Bb enters softly as the minor 3rd of Gm7" },
            { roman: "V7/IV", symbol: "C7", degree: "chromatic", functionTag: "Sec. Dom", beats: 2, note: "F steps down to E while Bb holds as the b7" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Predominant", beats: 4, note: "Warm, radiant arrival; Bb resolves down to A" },
            { roman: "iiø7/vi", symbol: "Bm7b5", degree: "7", functionTag: "Sec. Predom", beats: 2, note: "Diatonic stealth pivot setting up Am7" },
            { roman: "V7/vi", symbol: "E7", degree: "chromatic", functionTag: "Sec. Dom", beats: 2, note: "G# pulls magnetically into vi" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Deep, soulful resolution" },
          ],
          hookTheoryInsight:
            "Compare jumping straight from Cmaj7 to Fmaj7 with inserting Gm7 → C7 in between. That 2-beat Gm7 softens the chromatic arrival of Bb, making the leap to Fmaj7 feel like sinking into a velvet armchair. Then Bm7b5 → E7 mirrors the exact same motion into Am7.",
          voiceLeading:
            "Notice the twin guide-tone slides: in Gm7 → C7 → Fmaj7, the 7th of Gm7 (F) drops a half-step to the 3rd of C7 (E) and rises back to F (or E stays as maj7 of Fmaj7!), while Bb drops to A. In Bm7b5 → E7 → Am7, A drops to G# and rises back to A, while F drops to E.",
          realSongs: [
            "Frank Sinatra – \"Fly Me to the Moon\" (Fmaj7 – Bm7b5 – E7 – Am7)",
            "Stevie Wonder – \"You Are the Sunshine of My Life\" (silky secondary ii–V runways)",
            "Daniel Caesar / H.E.R. – \"Best Part\" & neo-soul ballads (Gm7 – C7 – Fmaj7 lifts)",
          ],
          guitarTip:
            "Try 4-note jazz/neo-soul grips on strings 6–4–3–2: Cmaj7 (8x998x) → Gm7 (3x333x) → C7 (x3231x) → Fmaj7 (1x221x) → Bm7b5 (x2323x) → E7 (0x013x) → Am7 (5x555x).",
          pianoTip:
            "In Gm7 → C7 → Fmaj7, play root in LH and RH voicings (F–A–Bb–D) → (E–G–Bb–D) → (E–G–A–C). Only two fingers move by a single semitone per chord!",
        },
        {
          id: "ch04-ex-7-yesterday-bright-secondary-ii-v",
          title: "The Beatles' Bright Secondary ii–V (\"Yesterday\" Formula)",
          key: "F",
          mode: "major",
          tempoBpm: 94,
          chords: [
            { roman: "I", symbol: "F", degree: "1", functionTag: "Tonic", beats: 4, note: "Simple, plaintive home triad" },
            { roman: "ii7/vi", symbol: "Em7", degree: "7", functionTag: "Sec. Predom", beats: 2, note: "Uses bright Em7 instead of dark Em7b5 (borrows B natural)" },
            { roman: "V7/vi", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 2, note: "C# locks onto D minor" },
            { roman: "vi", symbol: "Dm", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Bittersweet arrival on relative minor" },
            { roman: "IV", symbol: "Bb", degree: "4", functionTag: "Predominant", beats: 2, note: "Warm step outward" },
            { roman: "V7", symbol: "C7", degree: "5", functionTag: "Dominant", beats: 2, note: "Clean cadence back to F" },
          ],
          hookTheoryInsight:
            "In F major, the textbook diatonic chord on degree 7 is Em7b5 (E–G–Bb–D). Paul McCartney brightened it to Em7 (E–G–B–D) before A7 → Dm, creating a gentle descending bassline (F → E → A → D) with a wistful, folk-ballad clarity instead of heavy jazz noir.",
          voiceLeading:
            "The bass steps gracefully F → E before leaping down a fifth A → D. Meanwhile, an inner voice traces A (in F) → B (in Em7) → C# (in A7) → D (in Dm)—a glowing melodic-minor ascent hidden inside a pop verse.",
          realSongs: [
            "The Beatles – \"Yesterday\" (opening: F – Em7 – A7 – Dm)",
            "Elliott Smith – \"Between the Bars\" / acoustic singer-songwriter minor-target turns",
            "Burt Bacharach – \"Close to You\" (bright secondary ii–V motion)",
          ],
          guitarTip:
            "Tune down a whole step and play G – F#m7 – B7 – Em, or stay in standard tuning in F: F (133211) → Em7 (020000) → A7 (x02020) → Dm (xx0231). Let the open strings bloom.",
          pianoTip:
            "Keep the right hand close to middle C: F (C–F–A) → Em7 (B–E–G) → A7 (C#–E–G) → Dm (D–F–A). Hear how the bottom note of your right hand climbs B → C# → D.",
        },
        {
          id: "ch04-ex-8-jazz-ii-of-ii-turnaround",
          title: "The Jazz-Pop iiø7/ii → V7/ii → ii7 Cascade",
          key: "C",
          mode: "major",
          tempoBpm: 108,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright tonic launch" },
            { roman: "iiø7/ii", symbol: "Em7b5", degree: "chromatic", functionTag: "Sec. Predom", beats: 2, note: "Lowers B to Bb, turning iii into a tense doorway to Dm" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 2, note: "C# pulls cleanly into Dm7" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Warm landing; sets up final cadence" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Homeward dominant" },
          ],
          hookTheoryInsight:
            "When a basic I–iii–vi–ii–V feels too polite, turning iii (Em7) into Em7b5 and vi (Am7) into A7 injects instant Great American Songbook elegance. It's the exact move that makes jazz standards and Stevie Wonder ballads glide without ever feeling clunky.",
          voiceLeading:
            "Follow the silky descending chromatic line: B (7th of Cmaj7) → Bb (b5 of Em7b5) → A (root of A7) → A (5th of Dm7) → G (root of G7), paired with E → E → C# → D.",
          realSongs: [
            "George & Ira Gershwin – \"Our Love Is Here to Stay\" (Em7b5 – A7 – Dm7)",
            "Stevie Wonder – \"Overjoyed\" (chromatic half-diminished secondary ii–Vs)",
            "Antonio Carlos Jobim – \"The Girl from Ipanema\" / bossa nova secondary ii–Vs",
          ],
          guitarTip:
            "Play Cmaj7 (x35453) → Em7b5 (x7878x or 012030) → A7 (x02020) → Dm7 (xx0211) → G7 (320001). On Em7b5 (012030), emphasize the Bb on string 5 fret 1.",
          pianoTip:
            "Voice Cmaj7 (E–G–B–D) → Em7b5 (E–G–Bb–D) → A7 (E–G–A–C#) → Dm7 (D–F–A–C). Notice that ONLY ONE NOTE changes between Cmaj7 and Em7b5 (B → Bb)!",
        },
      ],
      commonTraps: [
        "Using a minor ii7 when you actually want minor-key drama: Gm7 → C7 → F sounds silky because F is major, whereas Bm7 → E7 → Am sounds brighter and more folk-like than Bm7b5 → E7 → Am. Choose m7 vs. m7b5 deliberately for the mood.",
        "Giving each chord in a secondary ii–V a full 4 beats at a slow tempo: if the secondary ii–V lingers too long, the listener's ear forgets the original key and assumes you modulated. Keep interpolated ii–Vs brisk (2 beats each) when you want a passing runway.",
        "Clashing with the borrowed b5 in melody: over Em7b5 (E–G–Bb–D), singing a sustained B natural fights the Bb. Either bend the melody onto Bb/D or use plain Em7 instead.",
      ],
      songwritingMoves: [
        "Take any 4-beat secondary dominant in your song (like 1 full bar of E7 before Am) and split it in half: 2 beats of Bm7b5 + 2 beats of E7. Instant harmonic upgrade without changing your melody's landing note.",
        "Use a secondary ii–V to bridge two contrasting sections: end a C-major verse with 2 beats of Gm7 + 2 beats of C7 to launch into an F-major chorus with gospel-sized momentum.",
        "Stack two secondary ii–Vs back-to-back (F#m7b5 → B7 → Em7 → A7 → Dm7 → G7 → Cmaj7) for a classic jazz-pop turnaround that cascades all the way down the circle of fifths.",
      ],
    },
    {
      id: "ch04-s4-dominant-chains",
      title: "Extended Dominant Chains & Circle-of-Fifths Sequences",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II · Ch. 5.3–5.4",
      summary:
        "What happens when a secondary dominant resolves not to a resting triad, but into another dominant seventh chord—creating unstoppable Ragtime, Beatles, and Rhythm Changes momentum.",
      deepDive: [
        "So far, every secondary dominant we've built has resolved politely to a stable diatonic chord: E7 → Am, A7 → Dm, D7 → G. Now ask the mischievous composer's question: what if E7 resolves to A7 instead of Am? And what if A7 resolves to D7 instead of Dm? And D7 resolves to G7 instead of G? You've just built an extended dominant chain (also called a chain of secondary dominants or a backcycle): `V7/vi → V7/ii → V7/V → V7 → I`, which in C major is `E7 → A7 → D7 → G7 → C`.",
        "Each chord in the chain satisfies the previous chord's root motion (falling down a perfect fifth: E → A → D → G → C), yet immediately *refuses* to let the tension settle by keeping the new chord a pressurized dominant seventh! That creates a thrilling domino effect—like leaping from one stepping-stone to the next across a rushing river, unable to stop until you finally hit dry land on tonic C. George Gershwin immortalized this exact 4-chord sequence in the bridge of 'I Got Rhythm' (`III7 – VI7 – II7 – V7`, known to every jazz musician on Earth as the Rhythm Changes bridge), and you hear its DNA everywhere from Scott Joplin ragtime and 'Sweet Georgia Brown' to The Beatles' 'You Never Give Me Your Money' and Stevie Wonder.",
        "Why does a dominant chain sound so buttery smooth despite packing four chromatic notes in a row? The secret lies in **guide-tone voice leading**—the hidden dance between each chord's 3rd and 7th. Whenever any dominant 7th chord moves down a fifth to another dominant 7th chord, its **major 3rd drops by a half-step to become the next chord's minor 7th**, and its **minor 7th drops by a half-step to become the next chord's major 3rd**. Trace `E7 → A7 → D7 → G7 → C` in two voices: Voice 1 glides chromatically down `G# → G → F# → F → E`, while Voice 2 glides chromatically down `D → C# → C → B → C`! Two interlocking chromatic escalators carry the entire progression downhill with zero friction.",
        "You can enter a dominant chain at any link depending on how much runway you want. A 2-link chain (`A7 → D7 → G7 → C`, or `VI7 → II7 → V7 → I`) is the staple turnaround of ragtime, pop-rock, and gypsy jazz. A 3-link chain (`E7 → A7 → D7 → G7 → C`) powers entire 8-bar bridges (2 bars per dominant). Push all the way back to `B7 → E7 → A7 → D7 → G7 → C` (`VII7 → III7 → VI7 → II7 → V7 → I`) and you get a dizzying 5-dominant cascade that feels like a rollercoaster climbing to the apex before plunging home.",
      ],
      concepts: [
        {
          term: "Extended Dominant Chain (Backcycling)",
          formula: "V7/vi → V7/ii → V7/V → V7 → I (E7 → A7 → D7 → G7 → C)",
          explanation:
            "A sequence of consecutive dominant 7th chords whose roots descend in perfect fifths. Each chord resolves the previous dominant's root pull while injecting a fresh tritone that delays final rest.",
          emotionalColor: "Propulsive, playful, unstoppable domino momentum, vintage swagger",
          example: "E7 (2 bars) → A7 (2 bars) → D7 (2 bars) → G7 (2 bars) → C (Rhythm Changes bridge)",
        },
        {
          term: "Guide-Tone Chromatic Escalator (3rd ↔ b7th)",
          formula: "3rd of Chord 1 → b7 of Chord 2; b7 of Chord 1 → 3rd of Chord 2",
          explanation:
            "In any chain of dominant 7ths descending by fifths, the 3rd and 7th swap roles on every chord change—each stepping down by a single semitone to create two unbroken chromatic lines.",
          emotionalColor: "Effortless magnetic glide despite dense chromaticism",
          example: "E7 (G#, D) → A7 (G, C#) → D7 (F#, C) → G7 (F, B) → C (E, C)",
        },
        {
          term: "Rhythm Changes Bridge",
          formula: "III7 → VI7 → II7 → V7 (8 bars: 2 bars each)",
          explanation:
            "Named after George Gershwin's 1930 standard 'I Got Rhythm', this 8-bar dominant chain is one of the most reused bridge forms in jazz, swing, ragtime, and pop songwriting.",
          emotionalColor: "Buoyant, bright, classic Broadway/jazz lift that begs to resolve to the final A-section",
          example: "In Bb major: D7 → G7 → C7 → F7 (in C major: E7 → A7 → D7 → G7)",
        },
        {
          term: "Hybrid Chains (Mixing Dominants & ii7s)",
          formula: "E7 → Am7 → D7 → G7 or Bm7 → E7 → Am7 → D7 → Dm7 → G7",
          explanation:
            "You can relieve the relentless intensity of a pure dominant chain by inserting a brief minor 7th chord between links (turning A7 into Em7 → A7, or D7 into Am7 → D7), giving the ear micro-breaths.",
          emotionalColor: "Cooler, sleeker, more modern R&B/jazz-pop pacing",
          example: "E7 → A7 → Dm7 → G7 → Cmaj7 (breaks the chain on ii7 for a softer landing)",
        },
      ],
      tables: [
        {
          caption: "The Chromatic Guide-Tone Ladder in a Dominant Chain (C Major)",
          headers: [
            "Chord",
            "Function",
            "Root Motion",
            "Voice A (3rd / b7th)",
            "Voice B (b7th / 3rd)",
            "Motion to Next Chord",
          ],
          rows: [
            [
              "E7",
              "V7/vi (III7)",
              "Start on 3",
              "G# (3rd)",
              "D (b7th)",
              "Both drop ½ step → G & C#",
            ],
            [
              "A7",
              "V7/ii (VI7)",
              "↓ P5 (E → A)",
              "G (b7th)",
              "C# (3rd)",
              "Both drop ½ step → F# & C",
            ],
            [
              "D7",
              "V7/V (II7)",
              "↓ P5 (A → D)",
              "F# (3rd)",
              "C (b7th)",
              "Both drop ½ step → F & B",
            ],
            [
              "G7",
              "V7",
              "↓ P5 (D → G)",
              "F (b7th)",
              "B (3rd)",
              "F drops ½ step → E; B rises ½ step → C",
            ],
            [
              "Cmaj7",
              "I (Home)",
              "↓ P5 (G → C)",
              "E (3rd)",
              "C (root) / B (maj7)",
              "Full rest — tritone chain resolved!",
            ],
          ],
        },
      ],
      examples: [
        {
          id: "ch04-ex-9-rhythm-changes-bridge",
          title: "The Rhythm Changes Bridge (III7 → VI7 → II7 → V7 → I)",
          key: "C",
          mode: "major",
          tempoBpm: 132,
          chords: [
            { roman: "V7/vi", symbol: "E7", degree: "chromatic", functionTag: "Chain Link 1", beats: 8, note: "Bright, dramatic bridge launch (G# & D)" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Chain Link 2", beats: 8, note: "Guide tones drop ½ step to G & C#" },
            { roman: "V7/V", symbol: "D7", degree: "chromatic", functionTag: "Chain Link 3", beats: 8, note: "Guide tones drop ½ step to F# & C" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 8, note: "Final spring-loaded dominant (F & B)" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Triumphant return to the main hook" },
          ],
          hookTheoryInsight:
            "Starting a bridge on III7 (E7) immediately lifts the song out of its verse groove with a flash of G#. From there, the ear rides four consecutive fifths home—like a winding staircase that drops you right on the front doormat of C major.",
          voiceLeading:
            "Play ONLY the 3rd and 7th of each chord and listen: (G#–D) → (G–C#) → (F#–C) → (F–B) → (E–C). That parallel-tritone descent is the hidden harmonic engine underneath the entire bridge.",
          realSongs: [
            "George Gershwin – \"I Got Rhythm\" (the archetype: III7 – VI7 – II7 – V7)",
            "The Beatles – \"You Never Give Me Your Money\" (ragtime dominant chain coda)",
            "The Flintstones Theme (\"Meet the Flintstones\" — literal Rhythm Changes form)",
          ],
          guitarTip:
            "Try 3-note Freddie Green shell voicings on strings 6, 4, and 3: E7 (0x01xx or 12-x-12-13-x-x) → A7 (5x56xx) → D7 (x545xx) → G7 (3x34xx) → C (x320xx). Keep the strum crisp and percussive.",
          pianoTip:
            "Put roots in your left hand (E → A → D → G → C) and let your right hand slide chromatically downward by one key per chord: (G#–D) → (G–C#) → (F#–C) → (F–B) → (E–C).",
        },
        {
          id: "ch04-ex-10-sweet-georgia-ragtime-chain",
          title: "The Ragtime & Pop-Rock Turnaround (I – VI7 – II7 – V7)",
          key: "C",
          mode: "major",
          tempoBpm: 118,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Upbeat tonic home" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Chain Link 1", beats: 4, note: "Jumps into the chain with cheeky C# energy" },
            { roman: "V7/V", symbol: "D7", degree: "chromatic", functionTag: "Chain Link 2", beats: 4, note: "Keeps the bounce alive via F#" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Springs straight back into C" },
          ],
          hookTheoryInsight:
            "This 4-bar loop is pure kinetic joy. By skipping the minor ii chord and chaining A7 directly into D7 → G7, you eliminate every moment of solemnity—making it the go-to groove for jaunty Beatles tunes, ragtime piano, swing-pop, and upbeat showtunes.",
          voiceLeading:
            "Watch the chromatic inner descent from A7 onward: G (b7 of A7) → F# (3rd of D7) → F (b7 of G7) → E (3rd of C). Four consecutive half-steps pull the listener irresistibly back to bar 1.",
          realSongs: [
            "Ben Bernie & Maceo Pinkard – \"Sweet Georgia Brown\" (VI7 – II7 – V7 – I)",
            "The Beatles – \"When I'm Sixty-Four\" & \"Honey Pie\" (music-hall dominant chains)",
            "Salty Dog / Ragtime & Dixieland standards (\"Five Foot Two, Eyes of Blue\")",
          ],
          guitarTip:
            "Open chords shine here: C → A7 (x02020) → D7 (xx0212) → G7 (320001). Accent the off-beats (beats 2 and 4) for an instant vintage bounce.",
          pianoTip:
            "Try a stride left hand (low root on beats 1 & 3, midrange chord on 2 & 4) while your right hand outlines the descending guide-tone line G → F# → F → E.",
        },
        {
          id: "ch04-ex-11-all-of-me-chain-to-ii",
          title: "The Lyricist's Dominant Chain into ii7 (\"All of Me\" Move)",
          key: "C",
          mode: "major",
          tempoBpm: 104,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 8, note: "Open, confident statement" },
            { roman: "V7/vi", symbol: "E7", degree: "chromatic", functionTag: "Chain Link 1", beats: 8, note: "Dramatic lift; listener expects Am..." },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Chain Link 2", beats: 8, note: "...instead it flips bright into A7, extending the journey!" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 8, note: "Finally exhales onto bittersweet Dm7" },
          ],
          hookTheoryInsight:
            "Here's how you make a dominant chain feel romantic rather than comical: stretch each chord to 2 bars and break the chain on Dm7 instead of plowing all the way to C. E7 promises Am, A7 swerves into bright surprise, and Dm7 delivers a warm, sighing exhale.",
          voiceLeading:
            "The top voice can glide effortlessly: G (in Cmaj7) → G# (in E7) → G (in A7) → F (in Dm7), while the lower guide tone moves B → D → C# → C.",
          realSongs: [
            "Gerald Marks & Seymour Simons – \"All of Me\" (opening 8 bars: Cmaj7 – E7 – A7 – Dm7)",
            "The Beatles – \"Do You Want to Know a Secret\" / vintage jazz-pop verses",
            "Amy Winehouse – \"Valerie\" / retro-soul secondary dominant turns",
          ],
          guitarTip:
            "Let each chord breathe with rich 9th or 7th color: Cmaj7 (x32000) → E7 (020100) → A7 (x02020) → Dm7 (xx0211), adding gentle fingerpicked arpeggios.",
          pianoTip:
            "Use lush rootless or spread voicings: Cmaj7 (C | E–G–B–D) → E7 (E | D–G#–B) → A7 (A | C#–G–B) → Dm7 (D | C–F–A). Notice how B stays as a shimmering 9th/5th thread across the first three chords!",
        },
      ],
      commonTraps: [
        "Playing every chord in root position with jumping block chords: if you hop wildly up and down the keyboard or fretboard on E7 → A7 → D7 → G7, the progression sounds clunky and cartoonish. Keep your 3rds and 7ths moving by half-steps.",
        "Singing diatonic melodies blindly over a dominant chain: because every chord introduces a new sharp (G#, C#, F#), a melody locked to C major's white keys will rub painfully against the chords. Let your vocal melody ride the chromatic guide tones (G# → G → F# → F → E)!",
        "Forgetting to vary harmonic rhythm: 1 beat per dominant sounds frantic; 2 bars per dominant sounds majestic and jazz-standard; 1 bar per dominant sounds jaunty and Beatles-esque. Match the speed to your groove.",
      ],
      songwritingMoves: [
        "Build a melody directly on the descending guide-tone line (`G# → G → F# → F → E` over `E7 → A7 → D7 → G7 → C`): it sounds instantly catchy, sophisticated, and singable because every note is a chord tone.",
        "Use a dominant chain as a bridge 'reset button': when your verse and chorus share the same 4-chord diatonic loop, an 8-bar `III7 → VI7 → II7 → V7` bridge completely refreshes the listener's ear before the final chorus.",
        "Add a 9th (`E9 → A9 → D9 → G9`) for funk, soul, or Steely Dan polish—the 9th of each chord drops smoothly by whole-step or half-step to become the 5th of the next chord.",
      ],
    },
    {
      id: "ch04-s5-deceptive-resolutions",
      title: "Deceptive Secondary Resolutions & \"Fake-Out\" Voice Leading",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II · Ch. 5.5",
      summary:
        "Why breaking the rules on purpose—resolving V/vi to IV (Radiohead's 'Creep') or V/V to IV (Beatles & Fleetwood Mac)—produces some of the most iconic emotional plot twists in modern songwriting.",
      deepDive: [
        "Once your listener's ear is trained to expect a secondary dominant to resolve down a fifth (`E7 → Am`, `D7 → G`), you hold a superpower: you can pull the rug out at the exact moment of arrival. That move is a **deceptive secondary resolution**—setting up all the chromatic tension of a secondary dominant, then landing on an unexpected chord that still satisfies the voice leading in a brand-new way. Rather than sounding like a mistake, a great fake-out feels like a cinematic plot twist.",
        "The undisputed king of deceptive secondary resolutions in modern rock and soul is **`V/vi → IV`** (`E7 → F` in C major, or `B7 → C` in G major). You've felt this spine-tingling lift in Radiohead's 'Creep', Otis Redding's '(Sittin' On) The Dock of the Bay', Oasis's 'Don't Look Back in Anger', David Bowie's 'Space Oddity', and The Foundations' 'Build Me Up Buttercup'. Why does `E7 → F` sound so miraculously right when `E7` was supposed to go to `Am`? Look at the notes: `Am` is `A–C–E`, and `F` is `F–A–C`. They share **two common tones** (`A` and `C`)! In the temporary key of A minor, `F` is `bVI`—the exact deceptive cadence chord of A minor! So the artificial leading tone `G#` STILL resolves up by half-step to `A` (now glowing as the major 3rd of `F` instead of the dark root of `Am`), while the bass steps up dramatically by a single half-step (`E → F`). Expected minor grief suddenly blooms into radiant major triumph—and if you follow `F` with `Fm` (`IV → iv`), you get the devastating 'Creep' heartbreak drop.",
        "The second powerhouse fake-out is **`V/V → IV`** (`D7 → F` in C major, or `E7 → G` in D major)—the swaggering signature of The Beatles ('Eight Days a Week', 'Sgt. Pepper's'), CeeLo Green ('Forget You': `C – D7 – F – C`), and classic rock. Classical harmony textbooks used to frown on `II7 → IV` because the artificial leading tone `F#` doesn't rise to `G`; instead, it melts chromatically **downward** to `F` natural (`F# → F`)! That downward chromatic slump replaces polite classical propriety with cool, defiant rock-and-roll attitude. Because `D7` (`D–F#–A–C`) and `F` (`F–A–C`) share both `A` and `C`, the transition feels effortless while your ear savors the `F# → F → E` blues-inflected slide back to `C`.",
        "You can apply this exact same common-tone fake-out logic to other secondary dominants too. Try **`V7/ii → IV`** (`A7 → F`, sharing `A` while `C#` slides to `C`), **`V7/iii → I`** (`B7 → C`, the same deceptive `V → bVI` trick inside E minor, where `D# → E` lands on the 3rd of `C`!), or **evading to another secondary dominant** (`E7 → D7 → G` or `E7 → C7 → F`). The golden rule of fake-out voice leading is simple: if the artificial leading tone either resolves up a half-step to a chord tone of the surprise chord (`G# → A` in `E7 → F`) OR melts chromatically down a half-step into it (`F# → F` in `D7 → F`), your listener's ear won't just forgive the deception—it will get goosebumps.",
      ],
      concepts: [
        {
          term: "The 'Creep' Fake-Out (V/vi → IV)",
          formula: "In C: E or E7 → F (in G: B → C)",
          explanation:
            "Instead of resolving E7 to Am, you resolve it to F (which is bVI of A minor). F shares two notes (A & C) with Am, letting G# still resolve up to A while shifting the mood from minor ache to sunlit major.",
          emotionalColor: "Bittersweet triumph, sudden emotional bloom, cinematic plot twist",
          example: "C → E7 → F → Fm (Radiohead's 'Creep' transposed to C major)",
        },
        {
          term: "The Rock Defiance Fake-Out (V7/V → IV)",
          formula: "In C: D7 → F → C (in D: E7 → G → D)",
          explanation:
            "Cancels the upward pull of #4 (F#) by letting it sag chromatically down to natural 4 (F) on the IV chord, sharing A and C as common tones before returning home to I.",
          emotionalColor: "Swaggering, sunny, cheeky, classic Beatles & Motown-pop cool",
          example: "C → D7 → F → C (CeeLo Green's 'Forget You' & Beatles' 'Eight Days a Week')",
        },
        {
          term: "Deceptive V7/iii → I (The Mediant Plot Twist)",
          formula: "In C: B7 → Cmaj7 (in E minor: V7 → bVI)",
          explanation:
            "Just as E7 → F is a deceptive cadence in A minor, B7 → C is a deceptive cadence in E minor! The artificial leading tone D# resolves up by half-step to E (the 3rd of C), turning dark tension into home-key relief.",
          emotionalColor: "Wondrous, unexpected homecoming, theatrical sigh of relief",
          example: "Em → B7 → Cmaj7 → G (dramatic bridge-to-chorus surprise)",
        },
        {
          term: "Chromatic Chromaticism-to-Modal Combo (V/vi → IV → iv)",
          formula: "I → V/vi → IV → iv (C → E → F → Fm)",
          explanation:
            "Pairs a deceptive secondary dominant resolution (E → F) with modal interchange (F → Fm), creating an unbroken chromatic arch in the inner voice: G → G# → A → Ab → G.",
          emotionalColor: "Devastating longing, soaring euphoria followed by quiet heartbreak",
          example: "C → E → F → Fm → C (one of the most emotionally complete 4-bar loops in rock)",
        },
      ],
      tables: [
        {
          caption: "Expected vs. Deceptive Secondary Resolutions in C Major",
          headers: [
            "Secondary Dom",
            "Expected Target",
            "Deceptive Target",
            "Shared Tones with Expected",
            "Chromatic Voice Motion",
            "Emotional Plot Twist",
          ],
          rows: [
            [
              "V7/vi (E7)",
              "Am (vi)",
              "F or Fmaj7 (IV)",
              "A, C (2 tones)",
              "G# ↑ A (still resolves up!)",
              "Minor grief → radiant major bloom ('Creep')",
            ],
            [
              "V7/V (D7)",
              "G (V)",
              "F (IV)",
              "None with G; A & C with D7",
              "F# ↓ F (chromatic slump)",
              "Classical lift → swaggering rock defiance ('Forget You')",
            ],
            [
              "V7/iii (B7)",
              "Em (iii)",
              "C or Cmaj7 (I)",
              "E, G (2 tones)",
              "D# ↑ E (resolves to 3rd of I)",
              "Exotic shadow → sudden bright homecoming",
            ],
            [
              "V7/ii (A7)",
              "Dm (ii)",
              "Bb (bVII) or F (IV)",
              "D, F (with Bb); F, A (with F)",
              "C# ↑ D (to Bb) or C# ↓ C (to F)",
              "Jazzy pull → anthemic rock lift or warm soul pivot",
            ],
          ],
        },
      ],
      examples: [
        {
          id: "ch04-ex-12-creep-deceptive-arch",
          title: "The Iconic V/vi → IV → iv Chromatic Arch (\"Creep\" Blueprint)",
          key: "G",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 8, note: "Grounded major home (D in inner voice)" },
            { roman: "V/vi", symbol: "B", degree: "chromatic", functionTag: "Sec. Dom", beats: 8, note: "D# strains upward toward Em..." },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Deceptive Res", beats: 8, note: "...fake-out! D# resolves up to E (3rd of C) for a huge major bloom" },
            { roman: "iv", symbol: "Cm", degree: "chromatic", functionTag: "Borrowed Minor", beats: 8, note: "E drops to Eb, then back to D on G—pure heartbreak" },
          ],
          hookTheoryInsight:
            "Every songwriter should memorize this 4-chord marvel. It uses zero complex extensions—just four basic triads—yet its inner voice traces a symmetrical chromatic arch (`D → D# → E → Eb → D`) that takes the listener from calm, to yearning, to soaring hope, to quiet devastation, and back home.",
          voiceLeading:
            "Track the middle voice across all four chords: D (5th of G) → D# (3rd of B) → E (3rd of C) → Eb (b3 of Cm) → D (5th of G). Every single chord change is glued together by a 1-semitone step.",
          realSongs: [
            "Radiohead – \"Creep\" (G – B – C – Cm)",
            "The Hollies – \"The Air That I Breathe\" (same deceptive V/vi → IV → iv DNA)",
            "Oasis – \"Don't Look Back in Anger\" (C – G – Am – E – F – G – C uses E → F)",
          ],
          guitarTip:
            "Use full barre shapes moving up the neck so the chromatic voice rings clearly: G (355433) → B (799877) → C (8-10-10-9-8-8) → Cm (8-10-10-8-8-8). Notice the slide from fret 7 to fret 8 on B → C.",
          pianoTip:
            "Keep your right hand tightly clustered: G (B–D–G) → B (B–D#–F#) → C (C–E–G) → Cm (C–Eb–G). Hear how the middle finger literally draws the arc D–D#–E–Eb–D.",
        },
        {
          id: "ch04-ex-13-dock-of-the-bay-double-fakeout",
          title: "The Soulful Double Fake-Out (V7/vi → IV → V7/V)",
          key: "G",
          mode: "major",
          tempoBpm: 104,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 4, note: "Relaxed riverside home" },
            { roman: "V7/vi", symbol: "B7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "D# leans toward Em..." },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Deceptive Res", beats: 4, note: "...lands warmly on C (D# → E)" },
            { roman: "V7/V", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "C# lifts bright—and instead of resolving to D, loops straight back to G!" },
          ],
          hookTheoryInsight:
            "Otis Redding's '(Sittin' On) The Dock of the Bay' pulls off TWO secondary dominant fake-outs in a single 4-bar verse! B7 skips Em to bloom on C, and A7 skips D to drift effortlessly back to G. The result feels sun-drenched, unhurried, and timelessly cool.",
          voiceLeading:
            "The bass walks up G → B → C, then dips down to A before resolving to G. Meanwhile, the inner chromatic line climbs D → D# → E, then pivots via C# back to D on G—creating a gentle tidal sway.",
          realSongs: [
            "Otis Redding – \"(Sittin' On) The Dock of the Bay\" (verse: G – B7 – C – A)",
            "The Foundations – \"Build Me Up Buttercup\" (C – E7 – F – G: V7/vi → IV)",
            "David Bowie – \"Space Oddity\" (C – E7 – F – Fm deceptive lift)",
          ],
          guitarTip:
            "Slide a single E-shape barre chord up and down the neck just like Steve Cropper's original studio guitar part: G (3rd fret) → B7 (7th fret) → C (8th fret) → A (5th fret).",
          pianoTip:
            "Play sparse, soulful stabs: G (B–D–G) → B7 (A–B–D#–F#) → C (G–C–E) → A7 (G–A–C#–E). Let the groove breathe on beats 2 and 4.",
        },
        {
          id: "ch04-ex-14-forget-you-v-of-v-to-iv",
          title: "The Swaggering V7/V → IV Rock & Pop Loop",
          key: "C",
          mode: "major",
          tempoBpm: 126,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Punchy, upbeat tonic" },
            { roman: "V7/V", symbol: "D7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "F# injects bright, cocky lift" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Deceptive Res", beats: 4, note: "F# melts down to F natural—cool, defiant groove" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Plagal IV → I snap back home" },
          ],
          hookTheoryInsight:
            "There isn't even a V chord in this entire 4-bar chorus! By sliding D7 directly into F and resolving plagally (F → C), you dodge the formal sound of a V → I cadence and lock into a joyous, Motown-meets-Beatles stomp.",
          voiceLeading:
            "Focus on the irresistible 4-note descending chromatic thread: G (5th of C) → F# (3rd of D7) → F (root of F) → E (3rd of C). That G–F#–F–E line is pure pop gold.",
          realSongs: [
            "CeeLo Green – \"Forget You\" (C – D7 – F – C)",
            "The Beatles – \"Eight Days a Week\" (D – E7 – G – D)",
            "The Beatles – \"Sgt. Pepper's Lonely Hearts Club Band\" (G – A7 – C – G)",
          ],
          guitarTip:
            "Play open C → D7 (xx0212) → F (x33211) → C with a crisp eighth-note Motown chug. Emphasize the F# on D7 sliding straight down to F on the F chord.",
          pianoTip:
            "Voice C (E–G–C) → D7 (F#–A–C–D) → F (F–A–C) → C (E–G–C). Watch your thumb trace E → F# → F → E while your upper fingers stay practically motionless on A and C.",
        },
      ],
      commonTraps: [
        "Expecting a fake-out to work without voice-leading glue: jumping from D7 to Em or E7 to G ignores the artificial leading tone completely and sounds disconnected. Aim for chords that either catch the leading tone rising a half-step (E7 → F) or let it melt down a half-step (D7 → F).",
        "Over-explaining the chord with too many extensions in a rock fake-out: sometimes a raw triad (B → C in 'Creep' or E → F in 'Don't Look Back in Anger') hits harder than a dense B9 → Cmaj9 because the chromatic 3rd stands completely exposed.",
        "Forgetting to resolve the energy eventually: deceptive resolutions delay satisfaction brilliantly, but if a song never gives the ear a clean V → I or IV → I landing at the end of a chorus, the hook can feel perpetually ungrounded.",
      ],
      songwritingMoves: [
        "Audition the 'IV Substitution' on any V/vi in your drafts: if your verse currently goes `I – V7/vi – vi – IV`, cut out `vi` entirely and jump straight `I – V7/vi – IV` for an instant emotional lift.",
        "Follow `V/vi → IV` with `iv` (`C – E7 – F – Fm – C`) when a lyric pivots from a hopeful memory to a bittersweet realization.",
        "Use `I – V7/V – IV – I` (`C – D7 – F – C`) as a V-free chorus loop when you want high energy, swagger, and an infectious chromatic vocal hook (`G → F# → F → E`).",
      ],
    },
  ],
  drills: [
    {
      title: "Drill 1: Spotlight All Five Targets (The Secondary Dominant Tour)",
      prompt:
        "Load this C-major progression into the Studio and listen to how each secondary dominant illuminates its target: start on C, tonicize vi (E7 → Am), tonicize IV (C7 → F), tonicize V (D7 → G), and resolve home to C. Play or hum the artificial leading tone on every chromatic chord (G# → A, Bb → A, F# → G).",
      targetProgression: "C E7 Am C7 F D7 G C",
      checkYourself:
        "Can you hear how E7 feels yearning (#5), C7 feels warm and bluesy (b7), and D7 feels bright and soaring (#4)? Try changing E7 back to Em and D7 back to Dm to feel how much magnetic pull disappears.",
    },
    {
      title: "Drill 2: Expand 1 Chord into 3 (Secondary ii–V Upgrades)",
      prompt:
        "Take a plain I → IV → vi → V loop in C major and interpolate secondary ii–V runways before both IV (Gm7 → C7 → Fmaj7) and vi (Bm7b5 → E7 → Am7), then finish with a classic ii–V–I. Listen to how the bassline glides in fifths while the upper guide tones step down by half-steps.",
      targetProgression: "Cmaj7 Gm7 C7 Fmaj7 Bm7b5 E7 Am7 Dm7 G7 Cmaj7",
      checkYourself:
        "Notice why Gm7 is minor 7th (because Fmaj7 is major) while Bm7b5 is half-diminished (because Am7 is minor). Try swapping Bm7b5 for plain Bm7 to hear the brighter 'Yesterday' folk-pop flavor.",
    },
    {
      title: "Drill 3: Ride the Rhythm Changes Dominant Chain",
      prompt:
        "Load the classic 4-dominant chain in C major (E7 → A7 → D7 → G7 → C). On your instrument or with your voice, trace ONLY the descending chromatic guide-tone line (G# → G → F# → F → E) across all five chords without jumping octaves.",
      targetProgression: "E7 A7 D7 G7 Cmaj7",
      checkYourself:
        "Did every dominant 7th chord's 3rd drop by one semitone to become the next chord's b7? Next, try writing a catchy 4-bar bridge melody that lands on G#, G, F#, F, and E on the downbeats.",
    },
    {
      title: "Drill 4: Master Both Deceptive Fake-Outs (V/vi → IV & V7/V → IV)",
      prompt:
        "Compare the two most famous deceptive secondary resolutions back-to-back in C major: first the bittersweet 'Creep' arch (C → E7 → F → Fm), then the swaggering 'Forget You' loop (C → D7 → F → C). Hear how F major catches G# rising (G# → A) in the first half and catches F# melting downward (F# → F) in the second half.",
      targetProgression: "C E7 F Fm C D7 F C",
      checkYourself:
        "Can you sing the continuous inner chromatic line (G → G# → A → Ab → G → F# → F → E) across the entire 8-bar drill? That single melodic thread connects both fake-outs seamlessly.",
    },
  ],
};
