import type { TheoryChapter } from "../types.ts";

export const chapter01: TheoryChapter = {
  id: "ch01-foundations",
  number: 1,
  title: "Hooktheory I Foundations & Functional Gravity",
  subtitle:
    "Thinking in scale degrees, diatonic architecture, functional syntax, cadential punctuation, and melody–harmony gravity.",
  levelRange: "Foundation → Hooktheory II",
  estimatedMinutes: 50,
  accentColor: "#e11d48",
  hooktheoryScope: "Hooktheory I · Complete Core",
  overview:
    "Great songwriting rarely begins with isolated letter names like F# or Bb—it begins with gravity. Every note and chord in a key carries a specific psychological weight relative to home (tonic, ^1). This chapter builds the complete Hooktheory I foundation from first principles: how to hear melodies and chords relativistically in numbers (1–7 and Roman numerals), how diatonic triads and seventh chords emerge organically from the major and natural minor scales, how Tonic–Predominant–Dominant gravity drives harmonic motion (and why rock/pop deliberately bends it), how cadences punctuate song sections like grammar, and how melody notes interact with underlying chords to create effortless hooks.",
  keyTakeaways: [
    "Hear music relativistically: scale degrees (^1–^7) and Roman numerals (I–vii°) capture emotional function across all 12 keys simultaneously.",
    "Half-step proximity creates tonal gravity: in major, ^4 pulls down a semitone to ^3 and ^7 pulls up a semitone to ^1, forming the engine of Western harmony.",
    "Major and relative minor share the exact same 7 notes and 7 chords; tonal center is determined by harmonic rhythm, bass gravity, and cadential emphasis—not just the key signature.",
    "Functional harmony flows through three gravitational zones: Tonic (rest: I, vi, iii), Predominant (departure: IV, ii), and Dominant (tension: V, vii°).",
    "Cadences are harmonic punctuation: Half Cadences ask questions (ideal for pre-choruses), Authentic Cadences close periods, Deceptive Cadences extend phrases, and Plagal Cadences soften endings.",
    "Memorable melodies balance stability and yearning by anchoring chord tones (^1, ^3, ^5) on strong beats while using scale-degree tensions (9ths, 6ths, 4ths) and tendency-tone resolutions for emotional lift.",
  ],
  sections: [
    // =========================================================================
    // SECTION 1: Scale Degrees, Intervals & Relativistic Ear
    // =========================================================================
    {
      id: "ch01-s1-scale-degrees",
      title: "Scale Degrees, Intervals & the Relativistic Ear",
      level: "Foundation",
      hooktheoryRef: "Hooktheory I · Ch. 1–2",
      summary:
        "Why thinking in relative scale degrees (^1–^7), intervals, and Roman numerals—rather than fixed note names—unlocks instant transposition, pattern recognition, and songwriter intuition.",
      deepDive: [
        "Most musicians initially learn songs as rigid strings of letter names: 'C, then G, then Am, then F.' That absolute-pitch framing hides the single most important truth of tonal music: your ear does not care whether a song is in C major or Eb major—it cares about each pitch's distance and gravitational pull relative to the tonal center (tonic, ^1). Hooktheory's core pedagogical breakthrough is making this relativistic lens visual and immediate. Once you hear 'C–G–Am–F' as I–V–vi–IV (or Nashville numbers 1–5–6m–4), you instantly recognize the exact same emotional architecture in thousands of songs across all twelve keys.",
        "The major scale (W–W–H–W–W–W–H, or semitone offsets 0–2–4–5–7–9–11) is not an arbitrary staircase of seven notes; it is an asymmetric gravitational field. Because five steps are whole tones (2 semitones) and only two steps are half tones (1 semitone: ^3–^4 and ^7–^1), the ear can always orient itself inside the octave. Those two half-step bottlenecks are where tonal magnetism lives. Whenever a melody or inner voice lands on ^4 or ^7, the ear senses a tight half-step pull toward the nearest stable tonic-triad tone (^3 or ^1).",
        "From this asymmetry emerges the fundamental dichotomy of melody and harmony: stable tones versus active tendency tones. The tonic triad pitches—^1 (tonic), ^3 (mediant), and ^5 (dominant)—act as gravitational anchors where phrases can rest without demanding continuation. The remaining four scale degrees—^2 (supertonic), ^4 (subdominant), ^6 (submediant), and ^7 (leading tone)—are active tendency tones charged with directional potential energy: ^7 pulls urgently up a half step to ^1, ^4 pulls down a half step to ^3, ^6 leans gently down a whole step to ^5, and ^2 hovers between ^1 and ^3 like a fulcrum.",
        "Studio session players codified this relativistic mindset decades ago in the Nashville Number System (NNS). On a Nashville chart, chords are written as Arabic numerals (1, 4, 5, 6-) rather than fixed letters so a singer can shift a song up a minor third mid-rehearsal without anyone rewriting the chart. Pairing Roman numerals (uppercase for major, lowercase for minor, ° for diminished) with scale-degree hearing turns every song you study into reusable songwriting vocabulary rather than trivia locked to one key.",
      ],
      concepts: [
        {
          term: "Relativistic Hearing (Scale Degrees ^1–^7)",
          formula: "Major: 0, 2, 4, 5, 7, 9, 11 semitones from ^1",
          explanation:
            "Perceiving every melody note and chord root by its numbered position relative to the tonic rather than its absolute letter name. A ^3 in C (E) and a ^3 in Ab (C) produce the exact same warm, settled emotional sensation.",
          emotionalColor: "Clarity, instant pattern recognition, effortless transposition",
          example: "Hearing 'Let It Be' (C–G–Am–F) and 'With or Without You' (D–A–Bm–G) as the same I–V–vi–IV pattern.",
        },
        {
          term: "Stable Tones (Tonic Triad Anchors)",
          formula: "^1 (Tonic), ^3 (Mediant), ^5 (Dominant)",
          explanation:
            "The three pitches of the I chord. They define the key's center of gravity: ^1 is complete rest, ^5 is open/heroic stability, and ^3 supplies warmth and modal identity (major vs. minor).",
          emotionalColor: "Grounded, resolved, calm, authoritative",
          example: "Ending a chorus hook on ^1 for finality, or holding ^5 for an open, ringing anthem.",
        },
        {
          term: "Half-Step Tendency Tones (^4 → ^3 and ^7 → ^1)",
          formula: "^4 → ^3 (-1 semitone) | ^7 → ^1 (+1 semitone)",
          explanation:
            "The two strongest melodic and harmonic magnets in major keys. Together, ^4 and ^7 form a tritone (6 semitones) inside the V7 chord that collapses inward or outward onto the ^3 and ^1 of the I chord.",
          emotionalColor: "Urgent yearning, magnetic pull, unmistakable forward momentum",
          example: "In G major, C (^4) falling to B (^3) while F# (^7) rises to G (^1) across D7 → G.",
        },
        {
          term: "Whole-Step Tendency Tones (^2 and ^6)",
          formula: "^2 → ^1 or ^3 (±2 semitones) | ^6 → ^5 (-2 semitones)",
          explanation:
            "Softer, more nostalgic active tones. Because they sit a whole step away from tonic-triad anchors, they can linger without sounding harsh—making ^2 (the 9th) and ^6 (the 6th) the favorite color tones of modern pop melodies.",
          emotionalColor: "Bittersweet, wistful, suspended, cinematic",
          example: "A melody lingering on ^6 (A in C major) before sighing down to ^5 (G).",
        },
        {
          term: "Nashville Number System (NNS)",
          formula: "1, 2-, 3-, 4, 5, 6-, 7° (relative to key)",
          explanation:
            "A studio shorthand translating Roman numerals into fast-read Arabic numbers with rhythm slashes, diamonds (held chords), and inversions (e.g., 1/3 for I6). Ideal for live transposing and rapid arrangement sketching.",
          emotionalColor: "Practical, key-agnostic, studio-ready fluency",
          example: "Charting '1 | 5 | 6- | 4' instead of locking a vocal arrangement to C–G–Am–F.",
        },
      ],
      tables: [
        {
          caption: "Major Scale Degrees: Gravitational Role, Tendency Pull & Emotional Character (in C Major)",
          headers: ["Degree", "Note (Key of C)", "Stability", "Primary Pull", "Emotional & Songwriting Role"],
          rows: [
            ["^1 (Tonic)", "C", "Maximum Rest", "Home base", "Finality, arrival, home; anchors chorus resolutions."],
            ["^2 (Supertonic)", "D", "Active (Whole Step)", "→ ^1 or → ^3", "Forward motion, curiosity, lush 9th color over I."],
            ["^3 (Mediant)", "E", "Stable (Warm)", "Rests in tonic", "Defines major brightness; tender, singable melodic target."],
            ["^4 (Subdominant)", "F", "Active (Half Step)", "→ ^3 (strong)", "Gravity away from home; sighs down into ^3 for relief."],
            ["^5 (Dominant)", "G", "Stable (Open)", "Rests or → ^1", "Open strength, call-to-action; pairs with ^1 in power chords."],
            ["^6 (Submediant)", "A", "Active (Whole Step)", "→ ^5 (gentle)", "Wistful ache, nostalgia; pivots easily into relative minor."],
            ["^7 (Leading Tone)", "B", "Maximum Tension", "→ ^1 (urgent)", "Sharpest upward pull; drives dominant cadences home."],
          ],
        },
      ],
      examples: [
        {
          id: "ch01-s1-axis-relativistic",
          title: "The Relativistic Four-Chord Axis (I – V – vi – IV)",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Home anchor (^1–^3–^5)" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 4, note: "Introduces leading tone B (^7) & ^2 (D)" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "B (^7) rises to C (^1) inside minor warmth" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Adds ^4 (F) ready to fall back to ^3 (E)" },
          ],
          hookTheoryInsight:
            "This loop works in every genre because it visits all three gravitational zones smoothly without a harsh turnaround. Moving V → vi satisfies ^7 → ^1 melodically while withholding full tonic rest, and IV → I closes the loop with a gentle ^4 → ^3 sigh.",
          voiceLeading:
            "Top-line guide tones glide by step and common tone: C (I) → B (V) → C (vi) → C (IV) → C (I), while E (I) → D (V) → E (vi) → F (IV) → E (I). Every chord change requires at most a single whole-step or half-step shift.",
          realSongs: [
            "The Beatles — Let It Be (C major)",
            "U2 — With or Without You (D major)",
            "Adele — Someone Like You (A major)",
            "Bob Marley — No Woman, No Cry (C major)",
          ],
          guitarTip:
            "Play open C – G – Am – Fmaj7/C keeping your index finger anchored on the B-string 1st fret (C) across C, Am, and F to feel the common-tone glue.",
          pianoTip:
            "Keep your right hand in a tight middle-C zone: C–E–G (I) → B–D–G (V) → C–E–A (vi) → C–F–A (IV). Notice how little your fingers move.",
        },
        {
          id: "ch01-s1-tendency-magnetism",
          title: "Half-Step Tendency Magnetism (I – IV – V7 – I)",
          key: "G",
          mode: "major",
          tempoBpm: 124,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 4, note: "Stable triad: G–B–D" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Predominant", beats: 4, note: "Introduces ^4 (C) pulling toward B" },
            { roman: "V7", symbol: "D7", degree: "5", functionTag: "Dominant", beats: 4, note: "Traps both ^4 (C) and ^7 (F#) in a tritone" },
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 4, note: "C→B and F#→G resolve simultaneously" },
          ],
          hookTheoryInsight:
            "Adding the 7th (C, ^4) to the V chord (D) stacks both half-step tendency tones into one chord. That C–F# tritone is acoustically unstable, making the return to G feel inevitable and physically satisfying.",
          voiceLeading:
            "Watch the tritone collapse: F# (^7) climbs a half step to G (^1), while C (^4) drops a half step to B (^3). Meanwhile, D (^5) stays glued as a common tone into the G triad.",
          realSongs: [
            "The Beatles — Twist and Shout (D major)",
            "Ritchie Valens — La Bamba (C major)",
            "The Beatles — Here Comes the Sun (A major turnaround)",
          ],
          guitarTip:
            "Voice D7 as xx0212 and resolve to G (320003). Watch your index finger on the B-string 1st fret (C) release to open B while the high E-string 2nd fret (F#) slides up to 3rd fret (G).",
          pianoTip:
            "Play G–B–D → G–C–E → F#–C–D → G–B–D in your right hand; you will physically feel the outer fingers pinch inward/outward on F#→G and C→B.",
        },
        {
          id: "ch01-s1-scale-degree-pedal",
          title: "Scale-Degree Color Over a Tonic Pedal (I – IV/1 – Vsus4/1 – I)",
          key: "C",
          mode: "major",
          tempoBpm: 118,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Pure tonic stability" },
            { roman: "IV/1", symbol: "F/C", degree: "4", functionTag: "Pedal PD", beats: 4, note: "^4 (F) and ^6 (A) bloom over C bass" },
            { roman: "Vsus4/1", symbol: "Gsus4/C", degree: "5", functionTag: "Pedal Dom", beats: 4, note: "^2 (D) and ^4 (F) shimmer over C bass" },
            { roman: "Iadd9", symbol: "Cadd9", degree: "1", functionTag: "Tonic Color", beats: 4, note: "Keeps ^2 (D) ringing for modern openness" },
          ],
          hookTheoryInsight:
            "Locking ^1 in the bass lets you hear upper-structure scale degrees in pure isolation. Because the floor never moves, ^4, ^6, and ^2 register as shifting emotional colors rather than full harmonic departures—a staple of synth-pop and arena rock intros.",
          voiceLeading:
            "C remains frozen in the bass while upper voices trace E–G → F–A → F–G–D → E–G–D. The suspended F (^4) resolves gently down to E (^3) at the bar-4 arrival.",
          realSongs: [
            "Van Halen — Jump (C pedal synth riff)",
            "U2 — Where the Streets Have No Name (D pedal shimmer)",
            "Coldplay — Yellow (tonic-anchored add9/sus4 motion)",
          ],
          guitarTip:
            "Hold a C-shape bass note on the A-string 3rd fret (or capo up and drone an open string) while cycling upper-string triads so the ear hears every interval directly against ^1.",
          pianoTip:
            "Pulse octaves on C in your left hand while your right hand shifts C–E–G → C–F–A → D–F–G → D–E–G.",
        },
      ],
      commonTraps: [
        "Memorizing songs purely by letter names or guitar fret shapes without translating them into Roman numerals—this traps your ear in one key and blocks pattern transfer.",
        "Confusing chord tones with scale degrees: the 3rd of a IV chord is ^6 of the key, not ^3. Always track both the chord's internal interval and its global scale degree.",
        "Overusing ^1 on every phrase ending—landing on ^1 too early drains momentum before the chorus arrives.",
      ],
      songwritingMoves: [
        "Before writing chords, hum a drone on ^1 and sing each scale degree (^1–^7) slowly over it; notice which notes beg to move (^4, ^7) and which ones feel like a sigh (^6 → ^5).",
        "Translate your favorite three songs into Nashville numbers today; you will immediately uncover your personal taste in harmonic gravity.",
        "Start a verse melody on ^3 or ^5 instead of ^1 so that saving ^1 for the chorus hook feels like a genuine emotional arrival.",
      ],
    },

    // =========================================================================
    // SECTION 2: Diatonic Triads & Seventh Chords in Major & Natural Minor
    // =========================================================================
    {
      id: "ch01-s2-diatonic-chords",
      title: "Diatonic Triads & Seventh Chords in Major & Natural Minor",
      level: "Foundation",
      hooktheoryRef: "Hooktheory I · Ch. 3–4",
      summary:
        "How the seven diatonic triads and seventh chords emerge by stacking thirds on the scale, why relative major and minor share dual gravity, and why vi and iii behave so differently.",
      deepDive: [
        "Every diatonic chord is built by taking a scale degree as a root and stacking alternating scale tones (thirds) above it: 1–3–5 for a triad, and 1–3–5–7 for a seventh chord. Because the major scale's step pattern (W–W–H–W–W–W–H) is uneven, stacking thirds from each of the seven degrees automatically produces a fixed sequence of chord qualities: I (major), ii (minor), iii (minor), IV (major), V (major), vi (minor), and vii° (diminished). You do not have to memorize these arbitrarily—they are an inevitable geometric consequence of the scale itself.",
        "Stacking one more diatonic third onto each triad yields the seven diatonic seventh chords: Imaj7, ii7, iii7, IVmaj7, V7, vi7, and viiø7 (half-diminished, written m7b5). Notice the unique jewel in this set: only the V chord produces a major triad with a minor seventh (V7, the dominant seventh). That unique major-third + minor-seventh shell encloses the scale's single tritone (^7 and ^4), which is why V7 acts as a gravitational beacon pointing straight at I—whereas Imaj7 and IVmaj7 have a dreamy major seventh that softens their edges.",
        "Now rotate the exact same seven notes to start on ^6 (A–B–C–D–E–F–G instead of C–D–E–F–G–A–B). You have just created the relative natural minor scale (Aeolian: W–H–W–W–H–W–W). Because C major and A natural minor share the exact same seven pitches and seven chords (i, ii°, bIII, iv, v, bVI, bVII), modern pop lives in a state of dual-gravity. The chords Am–F–C–G and C–G–Am–F contain the exact same four harmonies; what decides whether the song feels bright/major or moody/minor is which chord occupies bar 1 (hypermetric strong beat), where the melody resolves, and which bass note feels like home.",
        "Common-tone overlap explains why diatonic chords substitute for one another so smoothly. Compare I (C–E–G) and vi (A–C–E): they share two out of three notes (C and E), differing by only a single whole step (G vs. A). That makes vi a natural dark twin of I—capable of extending tonic rest or catching a deceptive cadence. Compare iii (E–G–B): it shares two notes with I (E, G) AND two notes with V (G, B), making iii a harmonic chameleon—neither fully at rest like I nor strongly dominant like V, which gives it a floating, bittersweet ambiguity prized by indie and ballad writers.",
      ],
      concepts: [
        {
          term: "Major Diatonic Palette (Triads & 7ths)",
          formula: "I (Imaj7) · ii (ii7) · iii (iii7) · IV (IVmaj7) · V (V7) · vi (vi7) · vii° (viiø7)",
          explanation:
            "The seven native chords built exclusively from the notes of a major scale. Three are major (I, IV, V), three are minor (ii, iii, vi), and one is diminished (vii°).",
          emotionalColor: "Cohesive, bright, naturally balanced between light and shadow",
          example: "In C major: C, Dm, Em, F, G, Am, Bdim (or Cmaj7, Dm7, Em7, Fmaj7, G7, Am7, Bm7b5).",
        },
        {
          term: "Relative Major / Minor Dual-Gravity",
          formula: "Major ^6 = Relative Minor ^1 (e.g., C Major ↔ A Minor)",
          explanation:
            "Relative keys share identical pitch collections and chord pools. Songwriters exploit this axis to make verses feel moody in minor (vi) and choruses explode into major (I) without changing a single note of the scale.",
          emotionalColor: "Yin-yang contrast, seamless verse-to-chorus emotional shift",
          example: "Starting a verse on Am–F–C–G (minor gravity) and launching the chorus on C–G–Am–F (major gravity).",
        },
        {
          term: "Common-Tone Sharing (Why vi Substitutes for I)",
          formula: "I (C–E–G) ∩ vi (A–C–E) = {C, E} (2/3 overlap)",
          explanation:
            "Chords whose roots are a third apart always share two common tones in triads (and three in seventh chords). This 67% overlap lets vi absorb tonic energy while shifting the emotional hue from bright to reflective.",
          emotionalColor: "Bittersweet, intimate, reflective continuity",
          example: "Replacing an expected C chord with Am on a lyrical twist to darken the mood without derailing the melody.",
        },
        {
          term: "The Ambiguous Mediant (iii)",
          formula: "iii (E–G–B) shares {E, G} with I and {G, B} with V",
          explanation:
            "Because iii straddles tonic and dominant—containing the leading tone (^7) without the dominant root (^5) or tritone (^4)—it floats without strong directional pull. It works brilliantly as a gentle bridge from I to IV or vi.",
          emotionalColor: "Wistful, floating, nostalgic, cinematic suspension",
          example: "Moving I → iii → IV (C → Em → F) so the melody can glide down C → B → A.",
        },
        {
          term: "Natural Minor (Aeolian) Palette",
          formula: "i · ii° · bIII · iv · v (or V) · bVI · bVII",
          explanation:
            "Viewed from minor tonic ^1, the same diatonic pool yields dark minor tonics (i, iv, v) alongside warm, heroic major chords (bIII, bVI, bVII). In practice, songwriters often raise ^7 on the v chord to create a harmonic-minor V or V7 for stronger cadential pull.",
          emotionalColor: "Brooding, epic, cinematic, yearning",
          example: "In A minor: Am (i), Bdim (ii°), C (bIII), Dm (iv), Em (v), F (bVI), G (bVII).",
        },
      ],
      tables: [
        {
          caption: "Complete Diatonic Triad & Seventh Chord Map (C Major & Relative A Natural Minor)",
          headers: ["Major Roman", "Minor Roman", "Triad (C/Am)", "7th Chord", "Chord Tones", "Primary Function"],
          rows: [
            ["I", "bIII", "C", "Cmaj7", "C – E – G – B", "Tonic (Major) / Bright Mediant (Minor)"],
            ["ii", "iv", "Dm", "Dm7", "D – F – A – C", "Predominant (Major & Minor)"],
            ["iii", "v", "Em", "Em7", "E – G – B – D", "Tonic/Dom Ambiguous (Major) / Soft Dom (Minor)"],
            ["IV", "bVI", "F", "Fmaj7", "F – A – C – E", "Predominant (Major) / Epic Submediant (Minor)"],
            ["V", "bVII", "G", "G7", "G – B – D – F", "Dominant (Major) / Subtonic Lift (Minor)"],
            ["vi", "i", "Am", "Am7", "A – C – E – G", "Tonic Sub (Major) / Home Tonic (Minor)"],
            ["vii°", "ii°", "Bdim", "Bm7b5", "B – D – F – A", "Dominant Sub (Major) / Predominant (Minor)"],
          ],
        },
      ],
      examples: [
        {
          id: "ch01-s2-relative-gravity",
          title: "Dual-Gravity Axis: Minor Rotation (i – bVI – bIII – bVII)",
          key: "A",
          mode: "minor",
          tempoBpm: 92,
          chords: [
            { roman: "i", symbol: "Am", degree: "6", functionTag: "Minor Tonic", beats: 4, note: "Anchors A as home on beat 1" },
            { roman: "bVI", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Shares A & C; opens wide warmth" },
            { roman: "bIII", symbol: "C", degree: "1", functionTag: "Relative Maj", beats: 4, note: "Momentary bright sunlight" },
            { roman: "bVII", symbol: "G", degree: "5", functionTag: "Subtonic", beats: 4, note: "Whole-step lift back into Am" },
          ],
          hookTheoryInsight:
            "This is the exact same four-chord set as C–G–Am–F, rotated to start on Am. Simply placing Am on bar 1 flips the emotional gravity from triumphant major pop into moody, anthemic minor.",
          voiceLeading:
            "Notice the effortless common-tone chain: Am→F keeps {A, C} and only moves E→F; F→C keeps {C} and shifts A→G, F→E; C→G keeps {G} and moves C→B, E→D; G→Am steps everything cleanly upward (G→A, B→C, D→E).",
          realSongs: [
            "Eagle-Eye Cherry — Save Tonight (A minor)",
            "The Cranberries — Zombie (E minor)",
            "Linkin Park — Numb (F# minor)",
            "Luis Fonsi — Despacito (B minor)",
          ],
          guitarTip:
            "Strum Am – F – C – G with a strong accent on beat 1 of Am; notice how playing the same chords starting on C immediately turns the riff into a bright pop chorus.",
          pianoTip:
            "Voice Am (A–C–E) → F (A–C–F) → C (G–C–E) → G (G–B–D). The thumb barely moves while the bass drives the emotional narrative.",
        },
        {
          id: "ch01-s2-iii-pivot",
          title: "The Chameleon Mediant Bridge (I – iii – IV – V)",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Grounded home: C–E–G" },
            { roman: "iii", symbol: "Em", degree: "3", functionTag: "Mediant Bridge", beats: 4, note: "Keeps E & G; C slips down to B (^7)" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Lifts into open warmth: F–A–C" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 4, note: "Builds momentum back to I" },
          ],
          hookTheoryInsight:
            "Jumping straight from I to IV feels bold and direct; slipping iii in between creates a bittersweet, nostalgic bridge. Because Em shares E and G with C, only one note changes (C → B), giving the listener a delicate emotional exhale before F lifts the phrase.",
          voiceLeading:
            "Listen to the descending inner-voice line: C (on I) → B (on iii) → A (on IV) → G (on V). That smooth stepwise descent against an ascending bass (C → E → F → G) creates textbook contrary motion.",
          realSongs: [
            "Peter, Paul and Mary — Puff, the Magic Dragon (I–iii–IV–I)",
            "David Bowie — Space Oddity (Cmaj7–Em opening float)",
            "Plain White T's — Hey There Delilah (I–iii verse opening)",
          ],
          guitarTip:
            "Play C (x32010) → Em (022000) by simply lifting your index finger off the B-string 1st fret (C → B) and shifting your ring finger. Hear that single-semitone emotional shift.",
          pianoTip:
            "Keep E and G stationary in your right hand while moving your thumb C → B from C to Em, then step the whole hand gently up to F–A–C and G–B–D.",
        },
        {
          id: "ch01-s2-diatonic-sevenths",
          title: "Diatonic Seventh Flow (Imaj7 – vi7 – ii7 – V7)",
          key: "F",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "Imaj7", symbol: "Fmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Lush ^7 (E) softens tonic arrival" },
            { roman: "vi7", symbol: "Dm7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Shares F, A, C with Fmaj7!" },
            { roman: "ii7", symbol: "Gm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Adds ^4 (Bb) and ^1 (F)" },
            { roman: "V7", symbol: "C7", degree: "5", functionTag: "Dominant", beats: 4, note: "E (^7) & Bb (^4) form the resolving tritone" },
          ],
          hookTheoryInsight:
            "Upgrading triads to diatonic 7ths turns a simple 1950s doo-wop turnaround (I–vi–ii–V) into velvety R&B, neo-soul, or jazz-pop. Notice that Fmaj7 (F–A–C–E) and Dm7 (D–F–A–C) share three out of four notes—making the transition practically frictionless.",
          voiceLeading:
            "Follow the 7th of each chord as it resolves down by step into the 3rd of the next chord (the golden rule of guide-tone voice leading): E (7th of Fmaj7) → D (root of Dm7) → C (7th of Dm7) → Bb (3rd of Gm7); F (7th of Gm7) → E (3rd of C7); Bb (7th of C7) → A (3rd of Fmaj7).",
          realSongs: [
            "Maroon 5 — Sunday Morning (ii7–V7–Imaj7 core groove)",
            "Bart Howard — Fly Me to the Moon (full diatonic 7th cycle)",
            "Rodgers & Hart — Blue Moon (Imaj7–vi7–ii7–V7 classic)",
          ],
          guitarTip:
            "Use compact shell voicings on strings 6–4–3 (or 5–4–3) focusing on Root–3rd–7th: Fmaj7 (1x22xx) → Dm7 (x535xx) → Gm7 (3x33xx) → C7 (x323xx).",
          pianoTip:
            "Play root notes in your left hand and keep only the 3rd and 7th (guide tones) in your right hand: A–E (Fmaj7) → F–C (Dm7) → Bb–F (Gm7) → Bb–E (C7). Feel the silky half-step slides.",
        },
      ],
      commonTraps: [
        "Treating vii° (Bdim in C) as a standalone tonic-like chord in pop—its tritone (B–F) makes it act like a rootless V7, so it almost always wants to resolve immediately to I or vi.",
        "Adding 7ths indiscriminately to every chord in a punchy rock or folk song: maj7 chords soften rhythmic drive and can clash with a melody resting on ^1 (creating a minor-2nd rub against ^7).",
        "Assuming a song is in C major just because it has no sharps or flats—always check whether Am feels like home (A natural minor) before analyzing Roman numerals.",
      ],
      songwritingMoves: [
        "Build a verse around the relative minor (vi–IV–V) and launch the chorus on the relative major (I–V–vi–IV) for an instant 'sun coming out from behind the clouds' lift with zero key-change friction.",
        "Swap a standard I–IV change for I–iii–IV in your second verse to add a bittersweet passing shadow without rewriting the vocal hook.",
        "Keep triads tight and punchy in the chorus, then open up to diatonic 7ths (Imaj7, IVmaj7, ii7) in the bridge or pre-chorus to create lush harmonic contrast.",
      ],
    },

    // =========================================================================
    // SECTION 3: Functional Harmony: Tonic, Predominant & Dominant Gravity
    // =========================================================================
    {
      id: "ch01-s3-functional-harmony",
      title: "Functional Harmony: Tonic, Predominant & Dominant Gravity",
      level: "Foundation",
      hooktheoryRef: "Hooktheory I · Ch. 5–6",
      summary:
        "How chords organize into three gravitational families (T → PD → D → T), why harmonic tension curves shape storytelling, and why rock/pop retrogressions (V → IV) break classical rules so effectively.",
      deepDive: [
        "If diatonic chords are the words of a language, functional harmony is its grammar. Every diatonic chord belongs to one of three functional families based on how it manages tension relative to home: Tonic (T: I, vi, iii) represents rest and stability; Predominant (PD: IV, ii) creates departure and forward momentum away from home; and Dominant (D: V, vii°) generates maximum tension via the leading tone (^7) and tritone (^7 + ^4), demanding resolution back to Tonic.",
        "The master arc of Western harmony is the functional syntax T → PD → D → T. Think of it like inhaling, holding your breath, and exhaling—or like narrative story structure (setup → rising action → climax → resolution). You can prolong any zone by cycling within its family (for example, I → vi prolongs Tonic; IV → ii intensifies Predominant), or skip Predominant directly (T → D → T). What gives a progression its emotional arc is how long you linger in each zone and how sharply you ratchet tension before releasing it.",
        "Classical theory labels moving backward from Dominant to Predominant (V → IV) a 'retrogression' and largely avoids it because it defuses the leading tone's upward pull without resolving to I. Yet rock, blues, folk, and modern pop adore V → IV. Why? Because V → IV trades the tidy, formal 'bow tie' of V → I for an earthy, defiant, open-highway swagger. Dropping from V to IV relaxes tension step-by-step instead of snapping shut, which keeps a groove rolling endlessly—a core reason songs like 'Sweet Home Alabama' and 'All the Small Things' feel anthemic rather than polite.",
        "Two other essential functional pivots give songwriters enormous expressive control: deceptive motion (V → vi) and plagal motion (IV → I). In V → vi, Dominant tension resolves the leading tone (^7 → ^1) while the bass steps up to ^6 instead of dropping to ^1—turning an expected arrival into a bittersweet plot twist. In IV → I (the 'Amen' cadence), Predominant returns straight to Tonic with no leading tone at all: ^1 stays glued as a common tone while ^4 sighs down to ^3 and ^6 sighs down to ^5, producing warm, soulful, gospel-inflected closure.",
      ],
      concepts: [
        {
          term: "Tonic Family (T: I, vi, iii)",
          formula: "Anchors ^1 and/or ^3; lowest harmonic tension",
          explanation:
            "Chords of stability and home. I is full home; vi is dark/reflective home; iii is light/ambiguous home. Prolonging Tonic (e.g., I → vi) lets a verse breathe before committing to departure.",
          emotionalColor: "Stable, settled, grounded, reflective",
          example: "Opening a verse on I → vi (C → Am) to establish mood before moving to Predominant.",
        },
        {
          term: "Predominant Family (PD: IV, ii)",
          formula: "Contains ^4 (subdominant pull) without ^7 (leading tone)",
          explanation:
            "Chords of departure and lift that prepare the Dominant. IV feels wide, open, and anthemic (root ^4); ii (and ii7) feels tighter, more driven, and jazzier because its root sits a fifth above V (creating strong root-motion by fifth: ii → V → I).",
          emotionalColor: "Expansive, yearning, gathering momentum",
          example: "Swapping IV → V for ii7 → V7 to give a pre-chorus extra forward pull.",
        },
        {
          term: "Dominant Family (D: V, V7, vii°)",
          formula: "Contains ^7 (leading tone) + ^2 (and ^4 in V7/vii°)",
          explanation:
            "Chords of peak gravitational tension. The leading tone (^7) creates a razor-sharp half-step pull up to ^1, making V → I the strongest harmonic resolution in tonal music.",
          emotionalColor: "Urgent, climactic, expectant, dramatic",
          example: "Holding V7 at the end of a pre-chorus until the listener practically begs for the chorus downbeat.",
        },
        {
          term: "Rock/Pop Retrogression (V → IV)",
          formula: "D → PD → T (subverting classical D → T)",
          explanation:
            "Stepping down from V to IV intentionally bypasses the clinical V → I snap. It produces a relaxed, swaggering, or nostalgic release that loops effortlessly without sounding overly formal.",
          emotionalColor: "Anthemic, earthy, defiant, effortlessly looped",
          example: "G → D → C → G (I – V – IV – I) or C → G → F in pop-punk and classic rock.",
        },
        {
          term: "Harmonic Rhythm & Tension Curves",
          formula: "Rate of chord change (e.g., 1 chord/bar vs. 2 chords/bar)",
          explanation:
            "Functional gravity is amplified by timing. Accelerating harmonic rhythm (changing chords twice as fast into the V chord) compresses tension right before a chorus drop, while slowing harmonic rhythm on I creates spacious release.",
          emotionalColor: "Cinematic pacing, breath, surge and release",
          example: "Spending 4 beats each on I and vi, then 2 beats each on ii7 and V7 to slingshot into the chorus.",
        },
      ],
      tables: [
        {
          caption: "Functional Gravity Syntax: Allowed Paths & Emotional Effect",
          headers: ["Motion", "Example (Key of C)", "Syntax Class", "Emotional Effect & Best Songwriting Use"],
          rows: [
            ["T → PD → D → T", "C → F → G7 → C", "Standard Functional", "Complete narrative arc; ideal for strong hooks & choruses."],
            ["T → T (Prolongation)", "C → Am or C → Em", "Tonic Expansion", "Extends verse storytelling without rushing to a climax."],
            ["PD → PD (Intensify)", "F → Dm7", "Predominant Build", "Tightens departure energy right before hitting V."],
            ["D → T (Authentic)", "G7 → C", "Maximum Release", "Unmistakable arrival; launches choruses or closes songs."],
            ["D → vi (Deceptive)", "G → Am", "Surprise / Extension", "Bittersweet plot twist; stretches a 4-bar phrase to 8 bars."],
            ["D → PD (Retrogression)", "G → F", "Rock / Pop Syntax", "Anthemic downward swagger; avoids formal classical closure."],
            ["PD → T (Plagal)", "F → C", "Soft Resolution", "Warm, nostalgic, gospel/folk 'Amen' exhale."],
          ],
        },
      ],
      examples: [
        {
          id: "ch01-s3-functional-arc",
          title: "Classic Functional Arc with Tonic Prolongation (I – vi – ii7 – V7 – I)",
          key: "D",
          mode: "major",
          tempoBpm: 108,
          chords: [
            { roman: "I", symbol: "D", degree: "1", functionTag: "Tonic", beats: 4, note: "Home base (T)" },
            { roman: "vi", symbol: "Bm", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Prolongs Tonic with darker color (T)" },
            { roman: "ii7", symbol: "Em7", degree: "2", functionTag: "Predominant", beats: 4, note: "Root sits a 5th above V; strong drive (PD)" },
            { roman: "V7", symbol: "A7", degree: "5", functionTag: "Dominant", beats: 4, note: "Peak tritone tension: C# (^7) + G (^4) (D)" },
            { roman: "I", symbol: "D", degree: "1", functionTag: "Tonic", beats: 4, note: "Full gravity release (T)" },
          ],
          hookTheoryInsight:
            "This is the blueprint of T → PD → D → T with a fifth-cycle engine at its core (Bm → Em7 → A7 → D descends in perfect fifths). Because every root drops a fifth from bar 2 onward, the listener feels an unstoppable magnetic tumble straight home to D.",
          voiceLeading:
            "In Em7 → A7 → D, watch the guide tones glide down by semitone: D (7th of Em7) → C# (3rd of A7) → D (root of D), while G (3rd of Em7) stays as the 7th of A7 and drops to F# (3rd of D).",
          realSongs: [
            "Hoagy Carmichael — Heart and Soul (I–vi–ii–V)",
            "Ben E. King — Stand By Me (I–vi–IV–V cousin)",
            "The Police — Every Breath You Take (I–vi–IV–V cousin)",
          ],
          guitarTip:
            "Play D (xx0232) → Bm7 (x24232) → Em7 (022030) → A7 (x02020) → D. Keep your ring finger glued to the B-string 3rd fret (D) across D, Bm7, and Em7 for silky continuity.",
          pianoTip:
            "Right hand: F#–A–D (D) → F#–B–D (Bm) → G–B–D–E (Em7) → G–A–C#–E (A7) → F#–A–D (D). Every voice moves by at most one step.",
        },
        {
          id: "ch01-s3-rock-retrogression",
          title: "The Anthemic Rock/Pop Retrogression (I – V – IV – I)",
          key: "G",
          mode: "major",
          tempoBpm: 132,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright, confident home" },
            { roman: "V", symbol: "D", degree: "5", functionTag: "Dominant", beats: 4, note: "Raises energy without demanding a formal cadence" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Retrogression", beats: 4, note: "Steps down from V for open-road warmth" },
            { roman: "I", symbol: "G", degree: "1", functionTag: "Plagal Close", beats: 4, note: "Settles home smoothly via ^4 → ^3" },
          ],
          hookTheoryInsight:
            "In classical harmony, D → C (V → IV) is a forbidden retrogression; in rock and pop, it is pure gold. Stepping down from D to C releases the leading tone (F#) gently into E rather than snapping up to G, creating a massive, sing-along warmth that never sounds stuffy.",
          voiceLeading:
            "Notice the parallel downward weight from D to C (D–F#–A → C–E–G), followed by the plagal resolution C → G where G stays anchored as a common tone while E → D and C → B.",
          realSongs: [
            "Blink-182 — All the Small Things (C–G–F chorus: I–V–IV)",
            "Lynyrd Skynyrd — Sweet Home Alabama (D–C–G loop)",
            "Guns N' Roses — Sweet Child O' Mine (D–C–G verse loop)",
          ],
          guitarTip:
            "Try open G (320033) → D (xx0232) → Cadd9 (x32033) → G. Leaving the high D and G ringing across G and Cadd9 glues the retrogression into an arena-rock wall of sound.",
          pianoTip:
            "Play chunky rhythmic quarter-note triads in the right hand (B–D–G → A–D–F# → G–C–E → B–D–G) with octave bass roots to emphasize the bold downward step.",
        },
        {
          id: "ch01-s3-deceptive-plagal",
          title: "Deceptive Lift & Plagal Exhale (I – V – vi – IV – I)",
          key: "C",
          mode: "major",
          tempoBpm: 72,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm opening statement" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 4, note: "Builds expectation for home" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Deceptive", beats: 4, note: "B→C resolves, but A bass adds poignant ache" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Widens the emotional frame" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Plagal Close", beats: 4, note: "Soft 'Amen' resolution without leading tone" },
          ],
          hookTheoryInsight:
            "Pairing a deceptive move (G → Am) with a plagal close (F → C) is the secret behind countless tear-jerker ballads. You dodge the predictable G → C arrival on bar 3, open the sky on F, and then land softly on C with a gentle sigh instead of a dramatic bang.",
          voiceLeading:
            "From G to Am, B (^7) still satisfies its pull up to C (^1) while G steps up to A. From F to C, C stays locked in place while A → G and F → E sigh downward together.",
          realSongs: [
            "The Beatles — Let It Be (C–G–Am–F–C–G–F–C)",
            "Journey — Don't Stop Believin' (E–B–C#m–A)",
            "Elton John — Can You Feel the Love Tonight (deceptive & plagal phrasing)",
          ],
          guitarTip:
            "Let the high E and B strings ring softly on Am → Fmaj7 → C so the descending F → E voice leading shines at the top of your strum.",
          pianoTip:
            "In bars 4–5 (F → C), voice F as C–F–A and resolve to C–E–G; keeping C on the bottom of your right hand highlights the tender two-voice sigh (F–A → E–G).",
        },
      ],
      commonTraps: [
        "Writing a chorus that only alternates T and PD (e.g., I–IV–I–IV) without ever visiting V—great for hypnotic grooves, but it can lack a clear peak if the melody doesn't supply tension.",
        "Thinking V → IV is 'wrong' because of textbook classical rules; judge every harmonic move by the emotional syntax of your genre.",
        "Keeping harmonic rhythm mechanically identical across verse, pre-chorus, and chorus—even great chords go flat if the rate of change never breathes.",
      ],
      songwritingMoves: [
        "Double your harmonic rhythm in the final two bars of a pre-chorus (e.g., 2 beats of ii7, 2 beats of V7) to create an unmistakable slingshot into the chorus downbeat.",
        "Replace IV with ii7 in the second half of a verse to subtly tighten the Predominant pull toward V without changing the song's overall map.",
        "If a V → I ending feels too cheery or formal for an indie/folk lyric, try V → IV → I or end with a lingering IV → I plagal sigh.",
      ],
    },

    // =========================================================================
    // SECTION 4: Cadences & Harmonic Punctuation
    // =========================================================================
    {
      id: "ch01-s4-cadences",
      title: "Cadences & Harmonic Punctuation",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory I · Ch. 7 / Hooktheory II · Ch. 1",
      summary:
        "How the six core cadences (PAC, IAC, Half, Deceptive, Plagal, and Phrygian Half) act as musical punctuation marks that control phrase length, suspense, and verse-to-chorus lift.",
      deepDive: [
        "A chord progression without cadences is like a paragraph with no commas, periods, or question marks. A cadence is a two-chord harmonic formula at the end of a musical phrase that tells the listener whether a thought is finished, paused mid-sentence, asking a question, or taking a sudden plot twist. Mastering cadences is how songwriters control pacing across an entire 3-minute arrangement—making a pre-chorus feel like a coiled spring and a chorus downbeat feel like an explosion.",
        "Authentic cadences (V → I or V7 → I) are the periods of music, and they come in two strengths. A Perfect Authentic Cadence (PAC) requires both chords in root position AND the melody landing on ^1 over the I chord—delivering 100% closure, ideal for the end of a chorus or final song lyric. An Imperfect Authentic Cadence (IAC) softens that finality either by landing the melody on ^3 or ^5 over I, or by using an inverted chord (like V6 → I or vii°6 → I). Use IACs mid-verse or mid-chorus when you want resolution without accidentally signaling that the song is over.",
        "A Half Cadence (HC) ends a phrase on the Dominant (any chord → V, such as I → V, IV → V, or ii → V). It functions like a musical question mark or colon: suspended in mid-air, demanding an answer. In pop songwriting, the Half Cadence is the single most effective pre-chorus ending—parking on V (or Vsus4 → V) for a full bar, perhaps with a drum fill or vocal pickup, creates maximum gravitational hunger for the chorus to crash onto I. In minor keys, the dramatic Phrygian Half Cadence (iv6 → V, e.g., Dm/F → E in A minor) amplifies this suspense by dropping the bass a razor-sharp half step (b6 → ^5) into a major Dominant.",
        "Finally, Deceptive Cadences (V → vi, or V → bVI in minor) and Plagal Cadences (IV → I) expand your emotional punctuation toolkit. A Deceptive Cadence is an exclamation-point plot twist: the ear expects V → I closure, gets surprised by vi, and therefore grants you permission to extend a 4-bar phrase into 6 or 8 bars for a bigger lyrical payoff. A Plagal Cadence (IV → I) is a warm, reflective ellipsis—perfect for folk tags, hymn-like outros, or closing a chorus softly when a sharp leading-tone snap would feel too aggressive.",
      ],
      concepts: [
        {
          term: "Perfect Authentic Cadence (PAC)",
          formula: "V (or V7) → I (both root position, melody ends on ^1)",
          explanation:
            "The strongest possible musical full stop. Bass leaps ^5 → ^1 while the top melody resolves cleanly onto tonic ^1.",
          emotionalColor: "Definitive, triumphant, complete finality (Period '.')",
          example: "G7 → C with the vocal melody landing squarely on C (^1) at the end of a chorus.",
        },
        {
          term: "Imperfect Authentic Cadence (IAC)",
          formula: "V → I with melody on ^3 or ^5, OR inverted V6 → I",
          explanation:
            "Resolves harmonically to Tonic, but leaves a thread of openness so the song keeps breathing forward without feeling prematurely finished.",
          emotionalColor: "Resolved yet open, conversational, flowing (Semicolon ';')",
          example: "G → C while the melody rests on E (^3) or G (^5), ready for the next line.",
        },
        {
          term: "Half Cadence (HC)",
          formula: "I, ii, IV, or vi → V (phrase pauses on Dominant)",
          explanation:
            "Ends a phrase on unstable Dominant tension. Creates an irresistible antecedent 'question' that begs for a consequent 'answer'—the signature move of hit pre-choruses.",
          emotionalColor: "Suspenseful, expectant, leaning forward (Question mark '?')",
          example: "Ending a 4-bar pre-chorus on a held G chord (in C major) right before the chorus hits C.",
        },
        {
          term: "Deceptive Cadence (DC)",
          formula: "V (or V7) → vi (major) | V → bVI (minor)",
          explanation:
            "Subverts an expected tonic resolution by stepping the bass up to ^6 instead of ^1. Extends phrasing and deepens emotional vulnerability.",
          emotionalColor: "Bittersweet surprise, dramatic twist, poignant lift (Plot twist '—!')",
          example: "Building up to G7 as if the chorus is ending, then landing on Am to stretch the hook another four bars.",
        },
        {
          term: "Plagal & Phrygian Half Cadences",
          formula: "Plagal: IV → I | Phrygian Half: iv6 → V (minor, bass b6 → ^5)",
          explanation:
            "Two opposite emotional poles: Plagal (IV → I) offers warm, gentle closure without a leading tone; Phrygian Half (iv6 → V in minor) delivers fierce, cinematic drama via its half-step bass drop into a major V.",
          emotionalColor: "Plagal: warm/sacred/nostalgic | Phrygian Half: fierce/tragic/theatrical",
          example: "Plagal: F → C outro tag. Phrygian Half: Am → G → Dm/F → E7 ('Hit the Road Jack' / flamenco drama).",
        },
      ],
      tables: [
        {
          caption: "Cadence Punctuation Guide for Songwriters (Examples in C Major & A Minor)",
          headers: ["Cadence", "Formula", "Example", "Punctuation", "Best Song Section"],
          rows: [
            ["Perfect Authentic (PAC)", "V(7) → I (melody ^1)", "G7 → C (top: C)", "Period (.)", "Final chorus hook, song ending"],
            ["Imperfect Authentic (IAC)", "V → I (melody ^3/^5)", "G → C (top: E)", "Semicolon (;)", "Mid-verse or mid-chorus breathing room"],
            ["Half Cadence (HC)", "Any → V", "F → G (or Dm → G)", "Question (?)", "End of verse or pre-chorus lift"],
            ["Deceptive Cadence (DC)", "V(7) → vi (or bVI)", "G7 → Am", "Plot twist (—!)", "Bridge climax, extended final chorus"],
            ["Plagal Cadence (PC)", "IV → I", "F → C", "Warm exhale (...)", "Folk/gospel outro, tender ballad tag"],
            ["Phrygian Half (PHC)", "iv6 → V (in minor)", "Dm/F → E", "Dramatic colon (:)", "Minor pre-chorus, theatrical turnaround"],
          ],
        },
      ],
      examples: [
        {
          id: "ch01-s4-hc-to-pac",
          title: "Question & Answer Period: Half Cadence → PAC",
          key: "C",
          mode: "major",
          tempoBpm: 94,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Antecedent", beats: 4, note: "Phrase 1 opens on home" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Predominant", beats: 4, note: "Moves outward" },
            { roman: "I6/4", symbol: "C/G", degree: "1", functionTag: "Cadential 6/4", beats: 2, note: "Suspends ^4/^6 over dominant bass G" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Half Cadence", beats: 2, note: "Question mark: phrase pauses on V" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Consequent", beats: 4, note: "Phrase 2 answers the question" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Stronger fifth-cycle drive" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Maximum tritone pull" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "PAC", beats: 4, note: "Period: root-position arrival on ^1" },
          ],
          hookTheoryInsight:
            "This 8-bar 'period' structure (4-bar Question ending in a Half Cadence + 4-bar Answer ending in a PAC) is the backbone of singable pop hooks. Notice how C/G → G (the cadential 6/4) adds classy ballad polish right at the Half Cadence.",
          voiceLeading:
            "In bar 3, C/G (G–C–E) resolves its upper two voices down by step to G (G–B–D) while G stays locked in the bass. In bars 6–8, Dm7 → G7 → C resolves F→E and B→C cleanly onto the final tonic.",
          realSongs: [
            "Leonard Cohen — Hallelujah (pre-chorus builds to a massive Half Cadence before chorus I)",
            "Adele — Someone Like You (pre-chorus suspends on V before chorus drops onto I)",
            "The Beatles — Yesterday (classic antecedent HC to consequent PAC architecture)",
          ],
          guitarTip:
            "Play C/G as 332010 and smoothly lift into G (320003) so the low G bass note anchors both chords before the second phrase restarts.",
          pianoTip:
            "Hold a low G octave in your left hand across C/G → G while your right hand drops C–E–G down to B–D–G—instant songwriter ballast.",
        },
        {
          id: "ch01-s4-deceptive-cliffhanger",
          title: "Deceptive Cadence Phrase Extension (IV – V – vi – ii7 – V7 – I)",
          key: "G",
          mode: "major",
          tempoBpm: 80,
          chords: [
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Predominant", beats: 4, note: "Opens the pre-chorus lift" },
            { roman: "V", symbol: "D", degree: "5", functionTag: "Dominant", beats: 4, note: "Listener expects G (I) next" },
            { roman: "vi", symbol: "Em", degree: "6", functionTag: "Deceptive", beats: 4, note: "Plot twist! Extends the phrase emotionally" },
            { roman: "ii7", symbol: "Am7", degree: "2", functionTag: "Predominant", beats: 4, note: "Regroups for a second, deeper approach" },
            { roman: "V7", symbol: "D7", degree: "5", functionTag: "Dominant", beats: 4, note: "Higher tension with C (^4) added" },
            { roman: "I", symbol: "G", degree: "1", functionTag: "PAC", beats: 4, note: "Earned, deeply satisfying release" },
          ],
          hookTheoryInsight:
            "By denying G on bar 3 and substituting Em (vi), you turn a predictable 4-bar turn into a dramatic 6-bar arc. When G finally arrives on bar 6, it feels twice as rewarding because the listener had to wait for it.",
          voiceLeading:
            "From D to Em, F# (^7) resolves up to G (^1) while D steps up to E and A steps up to B—creating a warm upward swell. Then Em → Am7 → D7 → G tumbles home via descending fifths.",
          realSongs: [
            "Taylor Swift — All Too Well (bittersweet V → vi emotional turns)",
            "Green Day — Wake Me Up When September Ends (deceptive phrase extension)",
            "Ed Sheeran — Perfect (deceptive emotional lifts in the bridge)",
          ],
          guitarTip:
            "Swell your strumming dynamics into D, then drop to a tender, hushed pick on Em so the deceptive twist feels intimate before building back through Am7 → D7.",
          pianoTip:
            "Roll the Em chord slowly upward (E–G–B–E) on beat 1 of bar 3 to spotlight the emotional surprise, then drive quarter-note pulses through Am7 and D7.",
        },
        {
          id: "ch01-s4-phrygian-half",
          title: "Phrygian Half Cadence in Minor (i – bVII – iv6 – V7)",
          key: "A",
          mode: "minor",
          tempoBpm: 112,
          chords: [
            { roman: "i", symbol: "Am", degree: "6", functionTag: "Minor Tonic", beats: 4, note: "Bass starts on A (^1)" },
            { roman: "bVII", symbol: "G", degree: "5", functionTag: "Passing", beats: 4, note: "Bass steps down to G (b7)" },
            { roman: "iv6", symbol: "Dm/F", degree: "2", functionTag: "Phrygian PD", beats: 4, note: "First-inversion iv puts F (b6) in the bass" },
            { roman: "V7", symbol: "E7", degree: "3", functionTag: "Phrygian HC", beats: 4, note: "Bass drops half step F→E while G# raises tension" },
          ],
          hookTheoryInsight:
            "The Andalusian/Phrygian bassline (A → G → F → E) is one of the most magnetic descending walks in music history. Using Dm/F (iv6) instead of plain F adds a poignant D (^4) on top that pulls up to E while the bass drops F → E by a half step—creating wedge-like contrary motion into E7.",
          voiceLeading:
            "Watch the outer voices expand outward into E7: bass drops a semitone F → E, while top voice D climbs a whole step to E (or C climbs to B/G#). Raising G to G# in E7 creates a fierce leading tone back to Am.",
          realSongs: [
            "Ray Charles — Hit the Road Jack (Am–G–F–E7 Andalusian cadence)",
            "Dire Straits — Sultans of Swing (Dm–C–Bb–A7)",
            "Michael Jackson — Smooth Criminal (Am–G–F–E minor drama)",
          ],
          guitarTip:
            "Play Am (x02210) → G (320003) → Dm/F (1x0231, thumb on low F) → E7 (020100). Hear how that low F → E half-step drop locks in the drama.",
          pianoTip:
            "Walk your left hand down A → G → F → E in octaves while your right hand plays A–C–E → G–B–D → A–D–F → G#–B–D–E.",
        },
      ],
      commonTraps: [
        "Putting a strong PAC (V7 → I with melody on ^1) at the end of a verse—it accidentally closes the door right before the chorus, killing the lift.",
        "Leaving every phrase on a Half Cadence without ever paying off a full PAC—the song can feel perpetually restless and unanchored.",
        "Forgetting that melody position defines PAC vs. IAC: even if your chords play V → I, a melody ending on ^3 or ^5 keeps the cadence imperfect and open.",
      ],
      songwritingMoves: [
        "Audit your verse-to-chorus transition: if the chorus doesn't pop, try ending the pre-chorus on a Half Cadence (V or Vsus4 → V) with a 1-beat vocal pickup into the chorus downbeat.",
        "In your final chorus, replace the expected final V → I with a Deceptive Cadence (V → vi), repeat the hook line one last time over IV → V, and then deliver the true PAC for a stadium-sized finish.",
        "In a minor-key song, swap a plain bVI chord for iv6 (e.g., Dm/F in A minor) right before V7 to unlock the classic Phrygian Half Cadence sting.",
      ],
    },

    // =========================================================================
    // SECTION 5: Melody-Harmony Gravity: Chord Tones vs. Tendency Tones
    // =========================================================================
    {
      id: "ch01-s5-melody-gravity",
      title: "Melody–Harmony Gravity: Chord Tones vs. Tendency Tones",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory I · Ch. 8–9",
      summary:
        "How Hooktheory I pairs melody with harmony: anchoring chord tones on strong beats, leaning on expressive 9th/6th/4th color tensions, resolving tendency tones, and shaping contour against chord changes.",
      deepDive: [
        "A chord progression is only half of harmony—the other half is how your melody rubs against it. Every melody note you sing over a chord falls into one of two categories: a chord tone (root, 3rd, or 5th of the current chord, plus the 7th on seventh chords) or a non-chord tone (an extension or tension like the 9th, 11th/4th, or 13th/6th). Chord tones lock into the harmony with effortless consonance, giving a hook clarity and singability; non-chord tones create friction, yearning, and emotional color.",
        "The golden Hooktheory I insight is metric placement: strong beats (beats 1 and 3 in 4/4 time) magnify whatever note sits on them. Placing chord tones on strong beats anchors the listener's ear so the harmony reads clearly; placing a non-chord tone on a strong beat (an appoggiatura or suspension) creates a deliberate, heart-tugging ache that begs to resolve by step into a chord tone on the next beat. Conversely, non-chord tones on weak beats (passing tones connecting two chord tones, or neighbor tones stepping away and back) add fluid motion without destabilizing the groove.",
        "Among all non-chord tensions, three reign supreme in modern songwriting: the 9th (^2 over I), the 6th (^6 over I), and the suspended 4th (^4 over I or V). Notice that the 9th and 6th are the exact pentatonic color tones—they add lush, bittersweet nostalgia without clashing harshly against the triad. The 4th over a major chord (like F over C major) is sharper because it sits just a half step above the major 3rd (E); hold it briefly as a suspension or appoggiatura and resolve it down a semitone (^4 → ^3) for an instant, spine-tingling emotional sigh.",
        "Finally, great melodies treat chord changes as gravitational pivots. Instead of hopping randomly when a chord changes, try holding a single melody note across two chords (a common-tone pedal) so its emotional meaning transforms underneath your voice—for example, holding ^5 (G) turns from a stable 5th on C, into a wistful 9th on F, into a root on G, into a lush 7th on Am. Alternatively, match chord changes with stepwise contrary motion: when the bass climbs (IV → V), letting the melody step gently down creates balanced, memorable phrasing.",
      ],
      concepts: [
        {
          term: "Strong-Beat Chord Tones (Harmonic Anchors)",
          formula: "Beats 1 & 3 → Chord Root, 3rd, or 5th",
          explanation:
            "Landing on chord tones on strong beats makes melodies feel confident, catchy, and unmistakably locked to the progression. The 3rd of a chord is especially potent because it defines major vs. minor color.",
          emotionalColor: "Clear, memorable, grounded, effortlessly singable",
          example: "Singing E (3rd of C) on beat 1 of C, then stepping to F (root of F) on beat 1 of F.",
        },
        {
          term: "Expressive Color Tensions (9th & 6th)",
          formula: "Major 9th (+2 semitones) | Major 6th (+9 semitones)",
          explanation:
            "Non-chord tones that sit a whole step above chord tones. Because they avoid harsh minor-2nd clashes, melodies can lean on them freely for modern pop warmth and aching poignancy.",
          emotionalColor: "Bittersweet, nostalgic, lush, modern pop intimacy",
          example: "Holding D (^2, the 9th) over a C chord before gently dipping to C (^1) or rising to E (^3).",
        },
        {
          term: "Suspensions & Appoggiaturas (4 → 3 Pull)",
          formula: "Strong-beat dissonance → Stepwise resolution (e.g., ^4 → ^3)",
          explanation:
            "A suspension holds a note from the previous chord into a new chord where it becomes tense, then resolves down by step. An appoggiatura leaps directly onto a strong-beat tension and resolves by step—one of the most emotional devices in vocal writing.",
          emotionalColor: "Heart-tugging, expressive, dramatic release",
          example: "Holding C (^4) over a G chord (Gsus4) and resolving it down to B (^3) on beat 3.",
        },
        {
          term: "Passing & Neighbor Tones (Melodic Glue)",
          formula: "Passing: C – (D) – E | Neighbor: E – (F) – E",
          explanation:
            "Weak-beat non-chord tones that connect chord tones smoothly by step. Passing tones bridge leaps (turning a jump into a scale run); neighbor tones decorate a sustained pitch with gentle motion.",
          emotionalColor: "Fluid, natural, lyrical continuity",
          example: "Connecting C to E over a C chord by brushing through D on the 'and' of beat 1.",
        },
        {
          term: "Common-Tone Melodic Reframing",
          formula: "Same melody pitch → Changing harmonic interval underneath",
          explanation:
            "Repeating one vocal pitch while the chords shift underneath transforms its emotional meaning automatically—creating hypnotic, unforgettable pop hooks with minimal vocal range.",
          emotionalColor: "Hypnotic, focused, emotionally kaleidoscopic",
          example: "Singing G (^5) repeatedly across C (5th) → G (root) → Am7 (7th) → Fadd9 (9th).",
        },
      ],
      tables: [
        {
          caption: "Melody Tone Cheat Sheet Over a Major Triad (C Major: C–E–G)",
          headers: ["Melody Note", "Chord Interval", "Class", "Natural Resolution", "Emotional Flavor"],
          rows: [
            ["C (^1)", "Root", "Chord Tone", "At rest", "Home, certainty, strong closure."],
            ["D (^2)", "9th (2nd)", "Color Tension", "→ C or → E", "Open, yearning, modern pop sparkle."],
            ["E (^3)", "Major 3rd", "Chord Tone", "At rest", "Warm, sweet, tender major core."],
            ["F (^4)", "11th (4th)", "Active Tension", "→ E (half step!)", "Sharp ache; wants quick resolution down to 3rd."],
            ["G (^5)", "Perfect 5th", "Chord Tone", "At rest", "Strong, open, heroic, great pedal tone."],
            ["A (^6)", "13th (6th)", "Color Tension", "→ G (gentle)", "Nostalgic, soulful, wistful glow."],
            ["B (^7)", "Major 7th", "Color / Leading", "→ C (half step)", "Dreamy, cinematic, floating shimmer."],
          ],
        },
      ],
      examples: [
        {
          id: "ch01-s5-chord-tones-vs-color",
          title: "Expressive 9th & 6th Color Over Diatonic Harmony (Iadd9 – vi9 – IVmaj7 – Vsus4 – V)",
          key: "C",
          mode: "major",
          tempoBpm: 78,
          chords: [
            { roman: "Iadd9", symbol: "Cadd9", degree: "1", functionTag: "Tonic + 9th", beats: 4, note: "Highlights ^2 (D) shimmering over C" },
            { roman: "vi9", symbol: "Am9", degree: "6", functionTag: "Tonic Sub + 9th", beats: 4, note: "B (^7) becomes a lush 9th over Am" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Predominant", beats: 4, note: "E (^3) floats as a dreamy maj7 over F" },
            { roman: "Vsus4", symbol: "Gsus4", degree: "5", functionTag: "Dom Susp.", beats: 2, note: "Holds C (^1) as a 4th suspension" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 2, note: "Resolves C → B (^7) to pull back to C" },
          ],
          hookTheoryInsight:
            "Every chord here invites your melody to linger on a non-triadic color tone without harshness: D (9th of C), B (9th of Am), E (maj7 of F), and C (4th of Gsus4). Notice how the melody can simply float around the notes E–D–C–B while the harmony paints rich, shifting colors underneath.",
          voiceLeading:
            "Track the top-line suspension chain: D (9th of Cadd9) → B (9th of Am9) → E/C (maj7/5th of Fmaj7) → C (4th of Gsus4) → B (3rd of G) → C (root of Cadd9). Every dissonance resolves by step.",
          realSongs: [
            "The Police — Every Breath You Take (add9 arpeggio shimmer)",
            "Adele — Someone Like You (melody leans on ^2 and ^6 tensions)",
            "Coldplay — Fix You (suspended 4ths & add9 emotional warmth)",
            "Snow Patrol — Chasing Cars (common-tone melody reframed by changing chords)",
          ],
          guitarTip:
            "Play Cadd9 (x32030) → Am9 (x02410 or x02000 for Am7/add9 feel) → Fmaj7 (1x3210) → Gsus4 (3x0013) → G (320003). Let the open high E and B strings ring like bells.",
          pianoTip:
            "Keep a gentle pulsing 8th-note pattern in the right hand around B–C–D–E while the left hand plays slow, resonant root-fifth bass intervals.",
        },
        {
          id: "ch01-s5-tendency-resolution",
          title: "Suspensions & Tendency-Tone Pull (I – IV – Vsus4 – V7 – I)",
          key: "F",
          mode: "major",
          tempoBpm: 100,
          chords: [
            { roman: "I", symbol: "F", degree: "1", functionTag: "Tonic", beats: 4, note: "Melody anchors on A (^3) and F (^1)" },
            { roman: "IV", symbol: "Bb", degree: "4", functionTag: "Predominant", beats: 4, note: "Prepares F (^1) and Bb (^4)" },
            { roman: "Vsus4", symbol: "Csus4", degree: "5", functionTag: "Dom Susp.", beats: 2, note: "Carries F (^1) over C bass as a 4th suspension" },
            { roman: "V7", symbol: "C7", degree: "5", functionTag: "Dominant", beats: 2, note: "F resolves down to E (^7) while Bb (^4) pulls down" },
            { roman: "I", symbol: "F", degree: "1", functionTag: "Tonic", beats: 4, note: "E→F and Bb→A both resolve cleanly" },
          ],
          hookTheoryInsight:
            "Splitting a dominant bar into Vsus4 (2 beats) → V7 (2 beats) is one of the most reliable melodic hooks in pop and rock. Holding F (^1) from the Bb chord over the C bass creates an instant 4–3 suspension (F → E) that makes the vocal line feel like it is physically pulling the song forward.",
          voiceLeading:
            "Bar 2 prepares F (5th of Bb); bar 3 holds F over C bass (Csus4, creating tension), then resolves F → E on beat 3 (C7) while Bb stays active; bar 4 resolves E → F and Bb → A simultaneously.",
          realSongs: [
            "Tom Petty — Free Fallin' (F–Bb/F–F–Csus4 suspension lift)",
            "The Who — Pinball Wizard (driving sus4 → major resolutions)",
            "The Beatles — Let It Be (vocal tendency-tone resolutions ^4→^3 and ^2→^1)",
          ],
          guitarTip:
            "Play Csus4 (x33011 or x32011) → C7 (x32310) → F (133211). Focus on the D-string 3rd fret (F) dropping to 2nd fret (E) as the emotional hinge.",
          pianoTip:
            "In your right hand, play F–A–C (F) → F–Bb–D (Bb) → F–G–C (Csus4) → E–G–Bb–C (C7) → F–A–C (F). Hear the F → E → F melody sing on top.",
        },
      ],
      commonTraps: [
        "Holding ^4 (F in C major) as a long, unresolved note over a I chord without stepping to ^3 (E)—unlike the 9th or 6th, an unresolved natural 4th clashes sharply with the major 3rd.",
        "Writing a melody that exclusively jumps between chord roots—it sounds stiff and robotic, like a bassline rather than a human voice.",
        "Ignoring where the melody lands on bar 1 of a new chord: if every new chord starts on a random weak tension without resolution, the hook loses harmonic focus.",
      ],
      songwritingMoves: [
        "Write a 4-bar chorus hook using mostly ONE repeated note (try ^5 or ^3) while cycling four diatonic chords underneath—let the changing harmonic intervals do the emotional heavy lifting.",
        "Take a plain vocal phrase that lands on ^3 on beat 1, and delay it by one beat using ^4 as a strong-beat appoggiatura (^4 → ^3) for instant ballad emotion.",
        "When your bassline climbs upward (e.g., IV → V), steer your vocal melody gently downward in contrary motion to create balanced, unforgettable phrasing.",
      ],
    },
  ],
  drills: [
    {
      title: "Drill 1: Relativistic Transposition & Scale-Degree Ear",
      prompt:
        "Load the I – V – vi – IV progression below in C major, loop it, and sing the scale-degree numbers ('1–5–6–4' for the bass, then '3–2–1–1' or '5–5–5–6' as a melody). Next, transpose the entire loop up a whole step to D major (D – A – Bm – G) by ear without looking at a chart.",
      targetProgression: "C G Am F",
      checkYourself:
        "In D major, did you land cleanly on D – A – Bm – G, and could you still hear B (^6) sighing toward A (^5) and G (^4) pulling toward F# (^3)?",
    },
    {
      title: "Drill 2: Major vs. Relative Minor Dual-Gravity Flip",
      prompt:
        "Load this 8-bar progression that starts in A minor (i – bVI – bIII – bVII) and flips into its relative major chorus (I – V – vi – IV) using the exact same four chords. Notice how the shift in bar-1 accent completely transforms the mood without a single accidental.",
      targetProgression: "Am F C G C G Am F",
      checkYourself:
        "Can you feel bar 1 (Am) as moody home and bar 5 (C) as bright home, even though both halves use the exact same seven notes?",
    },
    {
      title: "Drill 3: Half Cadence → Deceptive Cadence → PAC Storytelling",
      prompt:
        "Load this 8-bar functional journey in G major: bars 1–4 end on a Half Cadence (D), bar 5–6 spring a Deceptive Cadence (D → Em), and bars 7–8 close with a strong ii7 – V7 – I Perfect Authentic Cadence. Improvise a vocal melody that pauses on ^2 (A) at bar 4 and resolves to ^1 (G) on bar 8.",
      targetProgression: "G C G/D D Em Am7 D7 G",
      checkYourself:
        "Did bar 4 (D) feel like an open question, bar 5 (Em) feel like an emotional surprise, and bar 8 (G with melody on G) feel like a definitive full stop?",
    },
    {
      title: "Drill 4: Common-Tone Melody & 4→3 Suspension Craft",
      prompt:
        "Load this lush diatonic color loop in C major. Hold or pulse the note G (^5) in your voice or top piano finger across the first three chords, then sing C → B → C across Gsus4 → G → Cadd9 to feel the 4–3 suspension resolve.",
      targetProgression: "Cadd9 Am9 Fmaj7 Gsus4 G Cadd9",
      checkYourself:
        "Could you hear G transform from a stable 5th (on Cadd9) to a warm 7th (on Am9) to a poignant 9th (on Fmaj7), and feel C drop a half step to B on Gsus4 → G?",
    },
  ],
};
