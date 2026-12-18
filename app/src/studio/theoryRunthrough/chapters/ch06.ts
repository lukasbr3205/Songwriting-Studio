import type { TheoryChapter } from "../types.ts";

export const chapter06: TheoryChapter = {
  id: "ch06-modal-mixture",
  number: 6,
  title: "Modal Mixture, Borrowed Chords & Chromatic Mediants",
  subtitle: "Stealing shadow, grandeur, and cinema from parallel modes without ever leaving your home key",
  levelRange: "Hooktheory II → Advanced",
  estimatedMinutes: 45,
  accentColor: "#2563eb",
  hooktheoryScope: "Hooktheory II · Ch. 7–8",
  overview:
    "Diatonic harmony gives a song a clear emotional home, but staying inside one seven-note scale for four minutes can feel emotionally flat. Modal mixture (also called modal interchange or borrowed chords) solves this by letting you reach across into any parallel mode that shares your tonic—most famously pulling minor iv, bVI, bVII, and bIII from parallel Aeolian into a major key—while keeping your tonal center locked in place. From the heart-tugging 6 → b6 → 5 sigh of IV → iv → I, to the soulful backdoor cadence (iv7 → bVII7 → I), the triumphant Mario cadence (bVI → bVII → I), Phrygian Neapolitan drama, and the awe-inspiring third-relations of film-score chromatic mediants, this chapter turns chromatic color into an intentional, repeatable songwriting vocabulary.",
  keyTakeaways: [
    "Modal mixture keeps the same tonic note (e.g., C) while borrowing chords from parallel modes (C Aeolian, C Dorian, C Lydian, C Mixolydian, C Phrygian) to shift emotional lighting without modulating.",
    "The lowered sixth scale degree (b6, Ab in C) is the engine of bittersweet nostalgia: it creates a downward half-step gravitational pull onto the stable fifth (5, G), powering IV → iv → I, iiø7 → I, and bVI → V.",
    "The Backdoor Progression (iv7 → bVII7 → I) resolves smoothly to tonic via b7 → 1 and b6 → 5 without a harsh leading tone, while the Aeolian / Mario Cadence (bVI → bVII → I) climbs in parallel whole steps for heroic lift.",
    "Borrowing beyond Aeolian unlocks signature modal flashes: Lydian II (weightless wonder), Mixolydian bVII and v (earthy rock groove), Dorian IV in minor (hopeful lift), Phrygian bII6 (tragic intensity), and the Picardy Third (radiant final major I).",
    "Chromatic mediants move by major or minor thirds to non-diatonic chords (I → bVI, I → VI, I → bIII, I → III, i → #iii), keeping one common tone as a pivot while shifting the other two voices by half step for instant cinematic scale.",
    "The richest modern progressions blend secondary dominants with modal mixture—pulling forward with tonicizing V/x chords and then opening sideways into borrowed shadow (such as I → V7/vi → vi → IV → iv → I).",
  ],
  sections: [
    {
      id: "ch06-s1-parallel-minor-borrowing",
      title: "1. Parallel Mode Borrowing: Pulling Shadow from Parallel Minor (Aeolian) into Major",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 7 (Modal Mixture & Borrowed Chords)",
      summary:
        "Learn why borrowing iv, bVI, bVII, bIII, and iiø7 from parallel minor into a major key keeps your home tonic intact while injecting instant bittersweet nostalgia, grit, and emotional depth.",
      deepDive: [
        "Every major key has a twin living at the exact same address: its parallel minor (Aeolian). C major (C–D–E–F–G–A–B) and C natural minor (C–D–Eb–F–G–Ab–Bb) share the exact same tonic (C), supertonic (D), subdominant (F), and dominant (G). Only three scale degrees change—3, 6, and 7 drop by a half step to b3 (Eb), b6 (Ab), and b7 (Bb). Because the tonic pillar C–G never moves, your ear never feels like the song changed keys when you swap a C major chord for one of its parallel-minor siblings. Instead, it feels like a cloud passing over the sun: the room stays the same, but the lighting shifts instantly from bright daylight to amber dusk.",
        "The single most potent note in all of parallel-minor borrowing is the lowered sixth scale degree, b6 (Ab in C major). In pure major, scale degree 6 (A) sits a whole step above 5 (G), making its downward pull gentle and relaxed. The moment you flatten 6 to b6 (Ab), you place it just a single half step above the ultra-stable fifth (G). Half-step proximity creates acoustic gravity: the ear hears b6 leaning heavily downward, aching to sigh onto 5. Every time you play IV → iv → I (F → Fm → C), an inner voice traces the chromatic line A → Ab → G (6 → b6 → 5). That descending chromatic sigh is the acoustic reason IV → iv → I sounds simultaneously tender, nostalgic, and resigned.",
        "That same b6 gravity explains the entire family of minor-borrowed predominant chords. Adding a major 6th to iv gives iv6 (Fm6: F–Ab–C–D), which doubles the emotional pull: Ab sighs down to G while D leans down to C (or up to E), creating the classic Beatles/jazz-ballad heartache. Extending iv to iv7 (Fm7: F–Ab–C–Eb) introduces b3 (Eb), which wants to resolve up by half step to the major third E (or down to D) when returning to C. Lowering the supertonic triad from ii (Dm) to ii° (Ddim: D–F–Ab) or iiø7 (Dm7b5: D–F–Ab–C) puts b6 on top of a 2–4–b6–1 frame—turning a routine ii–V–I into a tear-jerking minor-inflected cadence that still lands cleanly on bright major I.",
        "Beyond the minor subdominants, parallel Aeolian also supplies three powerhouse major triads built on the lowered scale degrees: bVI (Ab), bVII (Bb), and bIII (Eb). Because these chords are major in quality even though they come from a minor mode, they deliver a paradoxical emotional punch—dark and rebellious in root position relative to C major, yet wide, open, and anthemic in sonority. Notice how bVI (Ab–C–Eb) retains the tonic note C as its third, while bIII (Eb–G–Bb) retains the dominant note G as its third. Those shared anchor tones act like magnetic hinges, letting rock, pop, and indie songwriters leap into bold flat-side harmony without ever losing the thread of the home key.",
      ],
      concepts: [
        {
          term: "Parallel Minor Borrowing (Aeolian Mixture)",
          formula: "Major key I + chords from Parallel Natural Minor (b3, b6, b7)",
          explanation:
            "Substituting diatonic major-key chords with chords built from the parallel Aeolian scale sharing the same tonic note. Keeps the key center anchored while introducing darker, warmer, or grittier harmonic colors.",
          emotionalColor: "Bittersweet, nostalgic, cinematic, emotionally complex",
          example: "In C major: borrowing Fm (iv), Ab (bVI), Bb (bVII), Eb (bIII), or Dm7b5 (iiø7).",
        },
        {
          term: "The 6 → b6 → 5 Chromatic Sigh (IV → iv → I)",
          formula: "IV (4–6–1) → iv (4–b6–1) → I (1–3–5)",
          explanation:
            "The quintessential minor plagal cadence. Holding scale degrees 1 and 4 steady while dropping 6 down a semitone to b6 creates an irresistible half-step pull onto scale degree 5 of the tonic chord.",
          emotionalColor: "Heartbreaking nostalgia, wistful closure, tender resignation",
          example: "F (F–A–C) → Fm (F–Ab–C) → C (E–G–C): top/inner voice walks A → Ab → G.",
        },
        {
          term: "Minor Subdominant Extensions (iv6 & iv7)",
          formula: "iv6 = 4–b6–1–2 | iv7 = 4–b6–1–b3",
          explanation:
            "Coloring the borrowed iv chord with a major 6th (iv6, adding scale degree 2) or minor 7th (iv7, adding b3) intensifies the pull toward I. Note that iv6 (Fm6) shares the exact same four pitches as iiø7 (Dm7b5), simply with scale degree 4 in the bass.",
          emotionalColor: "Lush, aching, vintage pop ballad / jazz-inflected warmth",
          example: "Fm6 (F–Ab–C–D) → Cmaj7 (C–E–G–B), or Fm7 (F–Ab–C–Eb) → C.",
        },
        {
          term: "Half-Diminished Supertonic (iiø7 / ii°)",
          formula: "ii° = 2–4–b6 | iiø7 = 2–4–b6–1",
          explanation:
            "Borrowing the minor-key supertonic into major injects a poignant tritone (2 to b6) right before V7 or directly before I, giving standard ii–V–I turnarounds a soulful, bittersweet ache.",
          emotionalColor: "Yearning, sophisticated melancholy, gospel/jazz depth",
          example: "Dm7b5 → G7 → Cmaj7 (Ab in Dm7b5 resolves smoothly to G in G7 and Cmaj7).",
        },
        {
          term: "Flat-Side Major Triads (bIII, bVI, bVII)",
          formula: "bIII (b3–5–b7), bVI (b6–1–b3), bVII (b7–2–4)",
          explanation:
            "Major-quality chords rooted on the lowered degrees of parallel minor. Because each is a resonant major triad, they sound bold, heavy, and anthemic rather than fragile—forming the backbone of classic rock, grunge, and Britpop.",
          emotionalColor: "Heroic, defiant, swaggering, dramatic lift",
          example: "C → Eb → F → C (I → bIII → IV → I) or C → Ab → Bb → C (I → bVI → bVII → I).",
        },
      ],
      tables: [
        {
          caption: "Complete Modal Mixture Borrowed-Chord Palette in C Major (Parallel Aeolian & Neighboring Modes)",
          headers: ["Roman", "Symbol (Key of C)", "Chord Tones", "Altered Note(s)", "Source Mode", "Emotional Color & Primary Resolution"],
          rows: [
            ["iv", "Fm", "F–Ab–C", "b6 (Ab)", "Aeolian", "Bittersweet sigh; resolves to I (Ab → G) or V (Ab → G)"],
            ["iv6", "Fm6", "F–Ab–C–D", "b6 (Ab)", "Aeolian", "Vintage ache; Ab → G and D → C/E into I or Imaj7"],
            ["iv7", "Fm7", "F–Ab–C–Eb", "b6 (Ab), b3 (Eb)", "Aeolian", "Warm, soulful; powers Backdoor (iv7 → bVII7 → I) or iv7 → I"],
            ["ii° / iiø7", "Ddim / Dm7b5", "D–F–Ab(–C)", "b6 (Ab)", "Aeolian", "Tearful predominant; leads to V7 (G7) or directly to I"],
            ["bVI / bVImaj7", "Ab / Abmaj7", "Ab–C–Eb(–G)", "b6 (Ab), b3 (Eb)", "Aeolian", "Cinematic awe/drama; moves to bVII, V, iv, or back to I"],
            ["bVII / bVII7", "Bb / Bb7", "Bb–D–F(–Ab)", "b7 (Bb), [b6 (Ab)]", "Mixolydian / Aeolian", "Earthy swagger (bVII) or soulful gospel lift (bVII7 → I)"],
            ["bIII / bIIImaj7", "Eb / Ebmaj7", "Eb–G–Bb(–D)", "b3 (Eb), b7 (Bb)", "Aeolian / Dorian", "Bold rock lift or sci-fi shift; moves to IV, bVII, or bVI"],
            ["v / v7", "Gm / Gm7", "G–Bb–D(–F)", "b7 (Bb)", "Mixolydian / Aeolian", "Moody, modal dominant without leading-tone push; drifts to IV or I"],
            ["II", "D", "D–F#–A", "#4 (F#)", "Lydian", "Weightless wonder; floats directly to IV or back to I (no V needed)"],
            ["bII / bII6", "Db / Db/F", "Db–F–Ab", "b2 (Db), b6 (Ab)", "Phrygian", "Tragic Neapolitan tension; drops to V (Db → B/G, Ab → G) → i/I"],
          ],
        },
      ],
      examples: [
        {
          id: "ch06-ex1-bittersweet-sigh",
          title: "The Bittersweet Plagal Sigh (I → V → vi → IV → iv → I)",
          key: "C",
          mode: "major",
          tempoBpm: 78,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright, grounded home" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant", beats: 4, note: "Open forward motion" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Gentle diatonic shade" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Subdominant", beats: 2, note: "Places scale degree 6 (A) on top" },
            { roman: "iv", symbol: "Fm", degree: "chromatic", functionTag: "Borrowed", beats: 2, note: "Drops A → Ab (6 → b6) mid-bar" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Ab sighs down to G (b6 → 5)" },
          ],
          hookTheoryInsight:
            "Starting with the familiar diatonic arc I → V → vi → IV lulls the listener into standard pop warmth, so when F unexpectedly darkens into Fm on beat 3, the emotional gut-punch hits twice as hard. Splitting a single bar between IV and iv turns the chord change into a literal melody inside the harmony.",
          voiceLeading:
            "Focus on the descending chromatic line A (3rd of F) → Ab (3rd of Fm) → G (5th of C) while the root of C stays pinned as a common tone across F, Fm, and C. In the bass, F steps down a fourth to C for a warm plagal resolution without needing a B → C leading tone.",
          realSongs: [
            "Oasis — \"Don't Look Back in Anger\" (F → Fm → C chorus resolution)",
            "The Beatles — \"In My Life\" (D → Dm → A in A major)",
            "My Chemical Romance — \"Welcome to the Black Parade\" (C → Cm → G in G major)",
          ],
          guitarTip:
            "Play F as an F-shape barre at fret 1 (1–3–3–2–1–1) and simply lift your middle finger off the G string to turn F into Fm (1–3–3–1–1–1), then glide straight to open C so the A → Ab → G line rings clearly on the G string.",
          pianoTip:
            "Voice F as C–F–A in the right hand, Fm as C–F–Ab, and C as C–E–G: your thumb stays glued to C while your top finger sings the exact A → Ab → G sigh.",
        },
        {
          id: "ch06-ex2-borrowed-predominant",
          title: "Minor-Inflected Turnaround (Imaj7 → vi7 → iiø7 → V7 → Imaj7)",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Lush, open major home" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Smooth relative-minor descent" },
            { roman: "iiø7", symbol: "Dm7b5", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "Replaces A with b6 (Ab) for bittersweet pull" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Ab resolves to G; C resolves to B" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm, radiant arrival" },
          ],
          hookTheoryInsight:
            "Everyone's ear predicts a polite diatonic Dm7 after Am7. Swapping Dm7 for the parallel-minor Dm7b5 (iiø7) keeps the exact same bass motion (A → D → G → C) while introducing an unexpected flash of heartbreak right before the dominant brings the sun back out.",
          voiceLeading:
            "From Am7 (A–C–E–G) to Dm7b5 (D–F–Ab–C), the A drops a half step to Ab while C holds as a common tone. Moving into G7 (G–B–D–F), Ab falls a half step to G and C drops to B, leaving D and F locked in place before G7 resolves cleanly into Cmaj7.",
          realSongs: [
            "Stevie Wonder — \"Overjoyed\" (borrowed iiø7 and iv colors inside major)",
            "The Carpenters — \"Close to You\" (minor-borrowed predominant tension into bright major)",
            "Laufey — \"From the Start\" (jazz-pop iiø7 → V7 → Imaj7 mixture)",
          ],
          guitarTip:
            "Use the compact jazz shell for Dm7b5 on the middle strings (x–5–6–5–6–x), then drop the D bass to G (3–x–3–4–3–x for G7) so the Ab on the D string resolves cleanly down to G.",
          pianoTip:
            "In your right hand, play C–E–G–B (Cmaj7) → C–E–G–A (Am7) → C–F–Ab–D (Dm7b5) → B–D–F–G (G7). Every voice moves by a step or stays put.",
        },
      ],
      commonTraps: [
        "Leaving your melody stuck on natural 6 (A in C major) while the chord switches to iv (Fm) or bVI (Ab), creating an unintended minor-second clash against b6 (Ab). Resolve or pivot the melody to C, F, or Ab during the borrowed bar.",
        "Overusing iv → I on every single phrase until it loses its emotional surprise. Save minor plagal mixture for the pre-chorus cliff, the final line of a chorus, or the outro tag where the lyric turns reflective.",
        "Confusing parallel minor (C major borrowing from C minor) with relative minor (C major using A minor). Relative minor chords are already diatonic—modal mixture specifically requires sharing the same tonic note.",
      ],
      songwritingMoves: [
        "Split the bar before your chorus hook into two beats of IV and two beats of iv (F → Fm → C) so the vocal can hold the tonic note (C) while the chord underneath darkens dramatically.",
        "Replace a predictable IV → V → I ending with iv6 → I (Fm6 → C) for a bittersweet, intimate closing cadence that feels honest rather than overly triumphant.",
        "When writing a bright major-key verse that feels too sugary, swap your second vi chord for bVI (Am → Ab) to instantly raise the emotional stakes.",
      ],
    },
    {
      id: "ch06-s2-backdoor-and-mario",
      title: "2. The Backdoor Progression (iv7 → bVII7 → I) & The Mario / Aeolian Cadence (bVI → bVII → I)",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 7–8 (Backdoor & Aeolian Cadences)",
      summary:
        "Master the two most iconic non-dominant cadences in modern music: the silky, gospel-and-jazz Backdoor resolution (iv7 → bVII7 → I) and the heroic, anthemic Aeolian / Mario climb (bVI → bVII → I).",
      deepDive: [
        "For centuries, Western harmony treated the authentic cadence (V7 → I) as the primary front door back to tonic, driven by the sharp upward pull of the leading tone (7 → 1, B → C) and the downward pull of 4 → 3 (F → E). Modal mixture opens a completely different entrance—the Backdoor Cadence: iv7 → bVII7 → I (Fm7 → Bb7 → Cmaj7 in C major). Notice that the two chords preceding tonic form a miniature ii–V pair in the key of bIII (Eb major), yet instead of resolving to Eb, Bb7 steps up a whole step straight onto C major.",
        "Why does bVII7 → I feel so impossibly smooth, warm, and soulful? Look at the inner voices of Bb7 (Bb–D–F–Ab) moving to Cmaj7 (C–E–G–B) or C (C–E–G). There is no harsh leading-tone tritone screaming for resolution. Instead, b6 (Ab) sighs down a half step to 5 (G), 4 (F) glides down a half step to 3 (E), and both b7 (Bb) and 2 (D) rise gently by whole step to 1 (C) and 3 (E). You get two velvety downward half-step resolutions combined with an ascending whole-step bass lift (Bb → C). That is why jazz composers, soul balladeers, and neo-soul producers reach for the backdoor cadence whenever V7 feels too theatrical or predictable.",
        "Strip the dominant seventh off bVII and precede it with bVI, and you get one of the most exhilarating cadences in rock, pop, and video game scoring: bVI → bVII → I (Ab → Bb → C in C major)—affectionately nicknamed the Mario Cadence after Koji Kondo's Super Mario Bros. stage-clear fanfare. Harmonically, bVI → bVII → I starts deep inside parallel Aeolian (Ab and Bb belong to C natural minor) and climbs two consecutive whole steps up to a bright, triumphant major tonic.",
        "The psychological thrill of bVI → bVII → I comes from double-barreled momentum plus a modal twist at the finish line. As the bass marches upward Ab → Bb → C, the upper voices march in lockstep parallel motion (Eb → F → G and C → D → E). Because the first two chords establish minor-mode flat-side gravity, the listener half-expects a somber minor i (Cm) at the top of the stairs. Landing on bright major I (C, with that radiant E natural) feels like bursting out of a dark tunnel into sunlight—pure victory, defiance, and stadium-sized release.",
      ],
      concepts: [
        {
          term: "The Backdoor Dominant (bVII7 → I)",
          formula: "bVII7 (b7–2–4–b6) → I / Imaj7 (1–3–5–7)",
          explanation:
            "A borrowed dominant seventh chord built on the lowered seventh degree that resolves up by whole step to major I. It replaces the front-door V7 with a warmer, gospel-and-jazz resolution driven by b6 → 5 and 4 → 3.",
          emotionalColor: "Soulful, velvety, nostalgic, warmly triumphant",
          example: "Bb7 (Bb–D–F–Ab) → Cmaj7 (C–E–G–B) in C major.",
        },
        {
          term: "The Full Backdoor ii–V (iv7 → bVII7 → I)",
          formula: "iv7 → bVII7 → I (or Imaj7)",
          explanation:
            "Pairing borrowed iv7 with bVII7 creates a classic circle-of-fifths root drop (F → Bb) that sets up the backdoor arrival on I. Often extended to iv9 → bVII9 → Imaj9 in R&B and neo-soul.",
          emotionalColor: "Sophisticated, lush, romantic, effortless lift",
          example: "Fm7 → Bb7 → Cmaj7 (or Fm9 → Bb9 → Cmaj9).",
        },
        {
          term: "The Aeolian / Mario Cadence (bVI → bVII → I)",
          formula: "bVI → bVII → I (three major triads climbing by whole steps)",
          explanation:
            "Two major chords borrowed from parallel minor climbing in consecutive whole steps to resolve onto a major tonic. Combines minor-mode grit with a surprise major-mode victory.",
          emotionalColor: "Heroic, celebratory, anthemic, video-game triumph",
          example: "Ab → Bb → C in C major (or C → D → E in E major).",
        },
        {
          term: "Deceptive Backdoor Pivot (IV → iv7 → bVII7 → I)",
          formula: "IV → iv7 → bVII7 → I",
          explanation:
            "Combines the bittersweet IV → iv chromatic sigh with the warm upward surge of the backdoor dominant, extending a two-chord plagal move into a sweeping four-chord cadence.",
          emotionalColor: "Sweeping, cinematic, deeply satisfying resolution",
          example: "F → Fm7 → Bb7 → Cmaj7.",
        },
      ],
      tables: [
        {
          caption: "Comparing Four Major-Key Cadences in C Major (Voice-Leading & Emotional Payoff)",
          headers: ["Cadence Type", "Progression (Key of C)", "Key Voice-Leading Pulls", "Leading Tone (B → C)?", "Emotional Feel"],
          rows: [
            ["Authentic (Front Door)", "Dm7 → G7 → Cmaj7", "B → C (+1), F → E (-1)", "Yes (strongest pull)", "Crisp, decisive, classical/pop closure"],
            ["Minor Plagal", "Fm → C", "Ab → G (-1), C holds", "No", "Tender, bittersweet, intimate sigh"],
            ["Backdoor", "Fm7 → Bb7 → Cmaj7", "Ab → G (-1), F → E (-1), Bb → C (+2)", "No", "Warm, soulful, lush jazz/R&B lift"],
            ["Aeolian / Mario", "Ab → Bb → C", "Ab → Bb → C (+2, +2), Eb → F → G (+2, +2)", "No (modal climb)", "Heroic, bold, triumphant rock/fanfare"],
          ],
        },
      ],
      examples: [
        {
          id: "ch06-ex3-backdoor-soul",
          title: "Classic Soul & Jazz Backdoor (Imaj7 → IVmaj7 → iv7 → bVII7 → Imaj7)",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Lush, open tonic center" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Subdominant", beats: 4, note: "Diatonic warmth with E on top" },
            { roman: "iv7", symbol: "Fm7", degree: "chromatic", functionTag: "Borrowed", beats: 2, note: "Drops A → Ab and E → Eb" },
            { roman: "bVII7", symbol: "Bb7", degree: "chromatic", functionTag: "Backdoor", beats: 2, note: "Warm dominant lift without leading tone" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "Ab → G and F → E melt into Cmaj7" },
          ],
          hookTheoryInsight:
            "Moving from Fmaj7 into Fm7 → Bb7 feels like the floor opening into warm velvet. Instead of the brassy tension of G7, Bb7 glides upward into Cmaj7 with a relaxed, confident smile that has anchored jazz standards and R&B slow jams for eighty years.",
          voiceLeading:
            "On Fmaj7 (F–A–C–E) → Fm7 (F–Ab–C–Eb), two voices drop by half step simultaneously (A → Ab, E → Eb). Into Bb7 (Bb–D–F–Ab), Eb falls a half step to D while F and Ab stay locked. Finally, into Cmaj7 (C–E–G–B), Ab drops a half step to G, F drops a half step to E, and Bb steps up to C.",
          realSongs: [
            "Amy Winehouse — \"Love Is a Losing Game\" (Fm7 → Bb7 → C backdoor resolution)",
            "Jazz Standard — \"There Will Never Be Another You\" (iconic iv7 → bVII7 → Imaj7 bridge)",
            "The Carpenters — \"We've Only Just Begun\" (warm backdoor turnaround)",
          ],
          guitarTip:
            "Play Fm7 at the 8th fret (x–8–10–8–9–8), move your root down to the 6th fret for Bb9 (x–6–6–5–6–x or 6–x–6–5–6–x for Bb7), and slide up two frets to Cmaj7 (8–x–9–9–8–x) for buttery neo-soul voice leading.",
          pianoTip:
            "Keep your right hand hovering near middle C: Fmaj7 (E–G–A–C) → Fm7 (Eb–G–Ab–C) → Bb9 (D–F–Ab–C) → Cmaj7 (E–G–B–C). Notice how C sits like a pearl on top of all four chords!",
        },
        {
          id: "ch06-ex4-mario-anthem",
          title: "Heroic Mario / Aeolian Anthem (I → V → bVI → bVII → I)",
          key: "E",
          mode: "major",
          tempoBpm: 118,
          chords: [
            { roman: "I", symbol: "E", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright, ringing rock tonic" },
            { roman: "V", symbol: "B", degree: "5", functionTag: "Dominant", beats: 4, note: "Classic diatonic lift" },
            { roman: "bVI", symbol: "C", degree: "chromatic", functionTag: "Borrowed", beats: 2, note: "Deceptive half-step lift from B to C" },
            { roman: "bVII", symbol: "D", degree: "chromatic", functionTag: "Borrowed", beats: 2, note: "Climbing whole-step momentum" },
            { roman: "I", symbol: "E", degree: "1", functionTag: "Tonic", beats: 4, note: "Triumphant major arrival" },
          ],
          hookTheoryInsight:
            "Going from V (B) up a half step to bVI (C) acts as a supercharged deceptive cadence—darker and wider than the usual V → vi (B → C#m). Once you land on C, climbing C → D → E turns the deception into a soaring stadium finale.",
          voiceLeading:
            "B → C shifts the bass up a dramatic half step while B's third (D#) rises to E (3rd of C) and F# rises to G. Then C → D → E marches all three chord tones upward in parallel whole steps (C–E–G → D–F#–A → E–G#–B), maximizing forward energy.",
          realSongs: [
            "The Beatles — \"With a Little Help from My Friends\" (C → D → E final vocal cadence)",
            "Koji Kondo — \"Super Mario Bros.\" Stage Clear Fanfare (bVI → bVII → I)",
            "Electric Light Orchestra — \"Mr. Blue Sky\" (Db → Eb → F triumphant turnaround)",
          ],
          guitarTip:
            "Use big open cowboy chords in E major: E (0–2–2–1–0–0) → B (x–2–4–4–4–2) → C (x–3–2–0–1–0) → D (x–x–0–2–3–2) → E. Letting the open high E ring across E, C, and E glues the climb together.",
          pianoTip:
            "Play octave roots in the left hand (E → B → C → D → E) and crisp root-position triads in the right hand—this is one rare place where bold parallel fifths and octaves actually enhance the heroic, brassy fanfare feel.",
        },
      ],
      commonTraps: [
        "Using bVII7 (Bb7 in C) when your melody sits on the natural 7th (B natural)—that creates a grating minor-second clash between Bb and B. Hold scale degree 1 (C), 2 (D), or 4 (F) over bVII7 instead.",
        "Running bVI → bVII → I too slowly without rhythmic punch, which can make the parallel whole-step climb feel clunky rather than triumphant. Give bVI and bVII crisp harmonic rhythm (often half a bar each) driving into downbeat I.",
        "Forgetting that bVII7 → I works best when preceded by IV, iv7, or bVI; jumping straight from V7 to bVII7 usually sounds abrupt unless framed as a deliberate rock riff.",
      ],
      songwritingMoves: [
        "Swap the final V7 → I of your chorus for iv7 → bVII7 → Imaj7 (Fm7 → Bb7 → Cmaj7) to give the hook an instant neo-soul or vintage pop upgrade.",
        "Build a soaring song ending by looping bVI → bVII → I (Ab → Bb → C) three times while the vocal holds a sustained high tonic note (C) over all three chords.",
        "Combine both cadences in a single 8-bar bridge: climb out with bVI → bVII → I, then melt back into the final chorus with IV → iv7 → bVII7 → I.",
      ],
    },
    {
      id: "ch06-s3-other-modes-and-picardy",
      title: "3. Borrowing from Lydian, Mixolydian, Dorian & Phrygian (Plus the Picardy Third)",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 7–8 (Extended Modal Mixture & Neapolitan)",
      summary:
        "Expand your borrowed-chord palette beyond parallel Aeolian by pulling signature colors from every other parallel mode—Lydian II, Mixolydian v and bVII, Dorian IV, Phrygian bII6 (the Neapolitan), and the radiant Picardy Third.",
      deepDive: [
        "Most songwriters stop at parallel minor, but modal mixture works across all seven parallel modes. Every mode has one signature altered scale degree—its 'characteristic note'—and borrowing the chord that spotlights that note injects an unmistakable emotional flavor in a single measure. Think of it as an emotional color wheel centered on your tonic: Lydian sits brighter than major (#4), Mixolydian sits slightly earthier (b7), Dorian lifts minor out of gloom (natural 6), and Phrygian plunges into stark, dramatic intensity (b2).",
        "From parallel Lydian comes the major II chord (D major in C major), containing the raised fourth #4 (F#). Crucially, a Lydian II is NOT acting as a secondary dominant V/V—it does not resolve to V (G). Instead, it floats directly to IV (F, dropping F# → F natural in a shimmering chromatic slide) or glides right back to I (C). That I → II → IV → I loop (C → D → F → C) is pure sunlit optimism and wonder, powering everything from The Beatles' \"Eight Days a Week\" to CeeLo Green's \"Forget You\" and John Williams' soaring flight themes.",
        "From parallel Mixolydian come bVII (Bb) and the minor dominant v (Gm in C major). While bVII brings grounded classic-rock swagger (I → bVII → IV → I), borrowing minor v softens the dominant into a moody, hypnotic drift—replacing the bright leading tone B with b7 (Bb) so the progression feels nocturnal and driving rather than cadential. Flipping to a minor key, borrowing major IV from parallel Dorian (e.g., D major in A minor, or A major in E minor) introduces the natural 6th (F# in A minor). Instead of sinking into Aeolian tragedy, i → IV feels cool, groovy, and quietly hopeful—the signature pulse of Pink Floyd's \"Breathe\" and Daft Punk's \"Get Lucky.\"",
        "At the darkest edge of the palette sits parallel Phrygian's signature chord: the major bII triad (Db major in C minor or C major), classically known as the Neapolitan chord. Traditionally voiced in first inversion as bII6 (Db/F, putting scale degree 4 in the bass), it acts as a turbocharged minor predominant that slides into V (G) before resolving to i (Cm). Both chromatic tones—b2 (Db) and b6 (Ab)—collapse downward onto V and i, creating devastating tragic weight. Finally, at the opposite extreme, the Picardy Third borrows major I from parallel major at the very end of a minor-key song (i → ... → V → I), turning a dark piece's final breath into a beam of unexpected light.",
      ],
      concepts: [
        {
          term: "Lydian Major II (Non-Dominant II)",
          formula: "I → II → IV → I (features #4 resolving down to 4)",
          explanation:
            "A major chord built on scale degree 2 borrowed from parallel Lydian. Unlike V/V (which resolves to V), a Lydian II slides smoothly down to IV (#4 → 4) or floats back to I for weightless, bright uplift.",
          emotionalColor: "Wondrous, buoyant, sunlit, nostalgic optimism",
          example: "C → D → F → C (F# in D melts down a half step to F in F major).",
        },
        {
          term: "Mixolydian Minor Dominant (v) & Subtonic (bVII)",
          formula: "v = 5–b7–2 | bVII = b7–2–4",
          explanation:
            "Replacing major V with minor v removes the leading tone, creating a cool, hazy, forward-rolling groove. Paired with bVII, it anchors classic rock, folk, and indie anthem loops.",
          emotionalColor: "Earthy, hypnotic, laid-back swagger, nocturnal drive",
          example: "C → Gm → F → C (I → v → IV → I) or D → C → G → D (I → bVII → IV → I).",
        },
        {
          term: "Dorian Major IV (in Minor Keys)",
          formula: "i → IV (features natural 6 in a minor key)",
          explanation:
            "Borrowing major IV into a natural-minor song swaps the dark b6 for the bright natural 6, lifting the mood from bleak sorrow to stylish, bittersweet groove.",
          emotionalColor: "Cool, hopeful melancholy, funk/indie sophistication",
          example: "Am → D (or Em → A) — the F# in D major brightens the A minor frame.",
        },
        {
          term: "Phrygian bII / Neapolitan Sixth (bII6 → V → i)",
          formula: "bII6 (4 in bass, b6 & b2 above) → V → i",
          explanation:
            "A major triad built on the lowered second degree (b2), borrowed from parallel Phrygian. In first inversion (bII6), it shares the subdominant bass (4) with iv, then plunges dramatically into V (b2 dropping a diminished third to 7, or stepping through 1) and i.",
          emotionalColor: "Tragic, operatic, urgent, exotic darkness",
          example: "In A minor: Bb/D → E7 → Am (D → E bass step; Bb → G# → A dramatic resolution).",
        },
        {
          term: "The Picardy Third (Tierce de Picardie)",
          formula: "Minor key progression ... → V → I (major tonic)",
          explanation:
            "Ending a minor-key section or entire song on the parallel major tonic I by raising b3 to natural 3 on the final chord. Delivers sudden warmth, transcendence, or bittersweet peace.",
          emotionalColor: "Redemptive, transcendent, ray of sunlight after rain",
          example: "Am → F → Dm → E7 → A (final chord shifts from expected Am to glowing A major).",
        },
      ],
      tables: [
        {
          caption: "Parallel Mode Borrowing Guide: Signature Chords Across All Modes (Tonic = C or A)",
          headers: ["Source Mode", "Characteristic Note", "Signature Borrowed Chord", "Example in Home Key", "Emotional Signature"],
          rows: [
            ["Lydian", "#4", "II (major)", "C → D → F → C", "Floating wonder, bright lift, daydreaming"],
            ["Mixolydian", "b7", "bVII, v", "C → Bb → F → C; C → Gm → F", "Classic-rock swagger, hypnotic groove"],
            ["Dorian (into Minor)", "Natural 6", "IV (major)", "Am → D → Am", "Stylish, hopeful, groovy melancholy"],
            ["Phrygian", "b2", "bII (Neapolitan bII6)", "Am → Bb/D → E7 → Am", "Tragic intensity, flamenco/cinematic drama"],
            ["Parallel Major (into Minor)", "Natural 3", "I (Picardy Third)", "Am → Dm → E7 → A", "Sudden grace, luminous resolution, closure"],
          ],
        },
      ],
      examples: [
        {
          id: "ch06-ex5-lydian-lift",
          title: "The Sunlit Lydian Slide (I → II → IV → I)",
          key: "C",
          mode: "major",
          tempoBpm: 112,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright, stable starting point" },
            { roman: "II", symbol: "D", degree: "chromatic", functionTag: "Lydian Borrow", beats: 4, note: "Introduces shimmering #4 (F#) without going to V" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Subdominant", beats: 4, note: "F# melts down a half step to F natural" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm plagal return home" },
          ],
          hookTheoryInsight:
            "When D major appears in the key of C, classical ears expect G major next. Bypassing G and sliding straight down to F major turns the sharp F# into a magical chromatic sigh (G → F# → F → E across the four bars), creating one of pop's most irresistibly joyful yet nostalgic hooks.",
          voiceLeading:
            "Trace the hidden chromatic descent: G (5th of C) → F# (3rd of D) → F (root of F) → E (3rd of C). That four-note chromatic line (5 → #4 → 4 → 3) is the secret engine making I → II → IV → I feel seamless despite D and F having zero notes in common except A.",
          realSongs: [
            "The Beatles — \"Eight Days a Week\" (D → E → G → D in D major)",
            "CeeLo Green — \"Forget You\" (C → D → F → C in C major)",
            "David Bowie — \"Starman\" (uses Lydian II color in the verse/bridge)",
          ],
          guitarTip:
            "Play open C → open D → F (or Fmaj7: x–3–3–2–1–0) → C. The top voice on the high E and B strings naturally traces the smooth chromatic line if you voice C (G on top) → D (F# on top) → F (F on top) → C (E on top).",
          pianoTip:
            "Voice the right hand with the chromatic melody on top: C (C–E–G) → D (A–D–F#) → F (A–C–F) → C (G–C–E). Hear G → F# → F → E sing right down the soprano line.",
        },
        {
          id: "ch06-ex6-neapolitan-picardy",
          title: "Neapolitan Drama to Picardy Dawn (i → bII6 → V7 → I)",
          key: "A",
          mode: "minor",
          tempoBpm: 72,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic", beats: 4, note: "Somber minor foundation" },
            { roman: "bII6", symbol: "Bb/D", degree: "chromatic", functionTag: "Neapolitan", beats: 4, note: "Phrygian b2 (Bb) over subdominant bass D" },
            { roman: "V7", symbol: "E7", degree: "5", functionTag: "Dominant", beats: 4, note: "Bass steps D → E; Bb plunges to G#" },
            { roman: "I", symbol: "A", degree: "chromatic", functionTag: "Picardy 3rd", beats: 4, note: "Unexpected major third (C#) brings sudden light" },
          ],
          hookTheoryInsight:
            "This four-chord arc spans the entire emotional spectrum from pitch-black tragedy to radiant grace. Placing the Neapolitan Bb in first inversion (Bb/D) disguises it at first like a familiar Dm (iv) bass, so the Bb overhead hits with haunting Phrygian poignancy—making the final Picardy A major chord feel like breaking through storm clouds.",
          voiceLeading:
            "The bass walks cleanly A → D → E → A—identical to a standard i → iv → V → i cadence. Above it, the Neapolitan Bb drops a diminished third (two semitones) straight to G# (the leading tone of E7), creating a tight chromatic pincer around the tonic A (Bb and G# both converge onto A), while E7's D resolves down to the radiant C# of the Picardy A major chord.",
          realSongs: [
            "Ludwig van Beethoven — \"Moonlight Sonata\" (Op. 27, No. 2, mvt. 1: iconic bII6 → V7 → i)",
            "The Beatles — \"And I Love Her\" (classic Picardy-third major ending after a minor verse)",
            "Radiohead — \"Pyramid Song\" (haunting Phrygian bII harmonic sway)",
          ],
          guitarTip:
            "Play open Am (x–0–2–2–1–0) → Bb/D (x–x–0–3–3–1, open D string in the bass!) → open E7 (0–2–0–1–0–0) → open A major (x–0–2–2–2–0). The contrast between Bb/D and E7 sounds instantly cinematic on acoustic guitar.",
          pianoTip:
            "Left hand plays single low roots A → D → E → A. Right hand voices Am (A–C–E) → Bb (Bb–D–F) → E7 (G#–D–E) → A (A–C#–E). Notice how F drops to E and Bb pulls down to G# before opening into C#.",
        },
        {
          id: "ch06-ex7-dorian-groove",
          title: "Dorian Hopeful Groove (i7 → bVII → IV → i7)",
          key: "A",
          mode: "dorian",
          tempoBpm: 98,
          chords: [
            { roman: "i7", symbol: "Am7", degree: "1", functionTag: "Tonic", beats: 4, note: "Cool, introspective minor center" },
            { roman: "bVII", symbol: "G", degree: "7", functionTag: "Modal Subtonic", beats: 4, note: "Open, grounded minor-mode step" },
            { roman: "IV", symbol: "D", degree: "chromatic", functionTag: "Dorian Borrow", beats: 4, note: "Natural 6 (F#) lifts the shadow into warm glow" },
            { roman: "i7", symbol: "Am7", degree: "1", functionTag: "Tonic", beats: 4, note: "F# settles back to G/E over Am7" },
          ],
          hookTheoryInsight:
            "In pure A natural minor, the IV chord would be Dm—pulling the groove deeper into melancholy. Borrowing major D from A Dorian introduces F# right in the middle of the loop, giving the track a sleek, sun-dappled coolness that never feels heavy or defeated.",
          voiceLeading:
            "From Am7 (A–C–E–G) to G (G–B–D) to D (D–F#–A), the inner line walks gently G → G → F# → G (or C → B → A → A). Because D major shares the tonic note A with Am7, the return from IV to i7 feels effortless and hypnotic.",
          realSongs: [
            "Pink Floyd — \"Breathe\" (Em → A Dorian i → IV oscillation)",
            "Daft Punk — \"Get Lucky\" (Bm → D → F#m → E Dorian lift on the IV chord)",
            "Chris Isaak — \"Wicked Game\" (Bm → A → E: i → bVII → IV)",
          ],
          guitarTip:
            "Loop Am7 (x–0–2–0–1–0) → G6 (3–2–0–0–0–0) → D (x–x–0–2–3–2) → Am7, accenting the F# on the high E string of D so the Dorian lift sparkles.",
          pianoTip:
            "Voice Am7 (G–A–C–E) → G (G–B–D) → D (F#–A–D) → Am7 (G–A–C–E). That tiny half-step dip from G down to F# and back to G is the entire Dorian spell.",
        },
      ],
      commonTraps: [
        "Resolving Lydian II directly to V (D → G → C) and wondering why it lost its dreamy floating quality—that turns it into a functional secondary dominant (V/V) instead of a Lydian color chord. Move II → IV or II → I to preserve the Lydian shimmer.",
        "Using the Neapolitan bII in root position when you want smooth classical flow, creating an awkward tritone leap in the bass (Db → G in C minor). Putting the 3rd in the bass (Db/F → G) gives you a strong, smooth 4 → 5 bass step.",
        "Dropping a Picardy Third into the middle of a verse where you still need dark minor tension—save the major-tonic surprise for the final bar of a chorus, bridge, or outro.",
      ],
      songwritingMoves: [
        "In any minor-key verse that feels too bleak, swap your minor iv chord for a Dorian major IV on the second half of the progression to inject a sudden glint of hope.",
        "Try replacing a standard major-key V chord with Mixolydian minor v (C → Gm → F → C) in your verse, then bring back true major V (G) in the chorus so the hook explodes with fresh brightness.",
        "Use a Phrygian bII chord (Db in C, or F in E) as a dramatic one-bar pre-chorus cliffhanger right before slamming into V7.",
      ],
    },
    {
      id: "ch06-s4-chromatic-mediants",
      title: "4. Chromatic Mediants & Film-Score Harmony",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II · Ch. 8 → Advanced Film & Neo-Riemannian Harmony",
      summary:
        "Unlock the breathtaking third-relations behind Howard Shore, John Williams, Hans Zimmer, and Radiohead: how moving by major or minor thirds to non-diatonic chords shifts emotional worlds while clinging to a single common tone.",
      deepDive: [
        "Most everyday chord progressions move by fifths (V → I, ii → V) or by steps (IV → V, bVI → bVII → I). Chromatic mediants break that habit completely by moving the root by a major or minor third—up or down—to a chord of the SAME quality (major-to-major or minor-to-minor) that lies outside the diatonic key. From C major, the four primary chromatic mediants are Ab major (bVI, down a major 3rd), A major (VI, down a minor 3rd), Eb major (bIII, up a minor 3rd), and E major (III, up a major 3rd). Notice that every single one of those chords is major, just like C.",
        "Why do chromatic mediants sound so instantly cinematic—like a camera pulling back over a mountain range, a spaceship emerging from hyperspace, or a sudden wave of awe? It comes down to an astonishing voice-leading paradox: two chromatic mediants ALWAYS share exactly one common tone, while the other two voices shift by just one or two half steps! Take C major (C–E–G) moving to Ab major (Ab–C–Eb): the note C stays completely frozen in place, while E drops a half step to Eb and G rises a half step to Ab. One note anchors your ear in reality while the surrounding harmonic universe warps around it.",
        "Even more striking are minor-to-minor chromatic mediants—the dark secret weapon of sci-fi, fantasy, and villain themes. From A minor (A–C–E), moving up a major third to C# minor (#iii: C#–E–G#) holds E stationary while A drops a half step to G# and C rises a half step to C#. Moving down a major third from A minor to F minor (bvi: F–Ab–C) holds C stationary while A drops to Ab and E rises to F. That exact i → bvi progression (Gm → Ebm) is the terrifying two-chord heartbeat of John Williams' \"Imperial March\" and echoes across Hans Zimmer's *The Dark Knight* and Howard Shore's Mordor cues in *The Lord of the Rings*.",
        "In songwriting outside cinema, chromatic mediants are how artists like Radiohead, David Bowie, Pink Floyd, and The Beatles create unforgettable 'portal' moments. Radiohead's \"Creep\" opens with I → III (G → B)—a radiant, aching upward chromatic mediant where B stays glued in place across G (G–B–D) → B (B–D#–F#) while G drops a half step to F# and D rises a half step to D#. That single move lifts the song out of ordinary major-key comfort into raw, exposed vulnerability before landing on IV → iv.",
      ],
      concepts: [
        {
          term: "Major Chromatic Mediants (I → bVI, VI, bIII, III)",
          formula: "Root moves by ±3 or ±4 semitones; both chords are MAJOR; 1 common tone",
          explanation:
            "Third-related major triads that do not share a diatonic key. Retaining one common tone makes the leap feel smooth and inevitable, while the chromatic alteration (b6, #1, b3, or #5) creates instant tonal wonder.",
          emotionalColor: "Epic awe, fantasy wonder, radiant surprise, emotional lift",
          example: "C → Ab (common tone C), C → Eb (common tone G), C → E (common tone E), C → A (common tone E).",
        },
        {
          term: "Minor Chromatic Mediants (i → bvi, #iii, biii, vi)",
          formula: "Root moves by ±3 or ±4 semitones; both chords are MINOR; 1 common tone",
          explanation:
            "Third-related minor triads that produce dark, ominous, or otherworldly shifts. In Neo-Riemannian theory, i → bvi and i → #iii are PL/LP transformations—staples of sci-fi and dark fantasy scores.",
          emotionalColor: "Sinister, mysterious, cosmic dread, ancient magic",
          example: "Gm → Ebm (Imperial March: shares common tone Bb); Am → C#m (shares E).",
        },
        {
          term: "The Common-Tone Pivot Hinge",
          formula: "1 voice holds stationary + 2 voices shift by semitone/whole tone",
          explanation:
            "The acoustic glue that keeps chromatic mediants from sounding random. Keeping the shared pitch in the exact same octave (especially in the melody or top voice of your accompaniment) makes even extreme key-color jumps feel effortless.",
          emotionalColor: "Seamless magic, floating suspension, cinematic focus",
          example: "Hold high E in your vocal or guitar while chords shift C → A → C → E.",
        },
        {
          term: "Double Chromatic Mediant (Zero Common Tones)",
          formula: "Major ↔ Minor a third apart with opposite quality (e.g., C → Ebm, or C → Abm)",
          explanation:
            "When you flip both the third relation AND the chord quality (e.g., C major to Ab minor, or C major to Eb minor), zero common tones remain—producing a stark, surreal, or eerie sci-fi shock.",
          emotionalColor: "Uncanny, alien, dreamlike disorientation, plot twist",
          example: "C (C–E–G) → Abm (Ab–B–Eb): every single note slides by a half step!",
        },
      ],
      tables: [
        {
          caption: "Chromatic Mediant Matrix from C Major & A Minor (Common Tones & Cinematic Moods)",
          headers: ["Move", "Chords", "Root Motion", "Shared Common Tone", "Chromatic Shift(s)", "Cinematic / Songwriting Mood"],
          rows: [
            ["I → bVI", "C → Ab", "Down M3 (-4)", "C", "E → Eb, G → Ab", "Noble awe, fantasy horizon (Lord of the Rings, Hans Zimmer)"],
            ["I → bIII", "C → Eb", "Up m3 (+3)", "G", "C → Bb, E → Eb", "Heroic adventure, bold rock lift, mythic scale"],
            ["I → III", "C → E", "Up M3 (+4)", "E", "G → G#, C → B", "Luminous ache, exposed emotion (Radiohead \"Creep\")"],
            ["I → VI", "C → A", "Down m3 (-3)", "E", "C → C#, G → A", "Sunlit surge, triumphant key-change energy"],
            ["i → bvi", "Am → Fm", "Down M3 (-4)", "C", "A → Ab, E → F", "Ominous villainy, dark sci-fi (Star Wars, Dark Knight)"],
            ["i → #iii", "Am → C#m", "Up M3 (+4)", "E", "A → G#, C → C#", "Ancient mystery, brooding wonder, gothic suspense"],
          ],
        },
      ],
      examples: [
        {
          id: "ch06-ex8-fantasy-horizon",
          title: "The Fantasy Horizon Loop (I → bVI → bIII → bVII → I)",
          key: "C",
          mode: "major",
          tempoBpm: 74,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Grounded home horizon" },
            { roman: "bVI", symbol: "Ab", degree: "chromatic", functionTag: "Chrom. Mediant", beats: 4, note: "Common tone C holds; E → Eb, G → Ab" },
            { roman: "bIII", symbol: "Eb", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "Fifth above Ab; opens wide sky" },
            { roman: "bVII", symbol: "Bb", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "Fifth above Eb; builds heroic surge" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Whole-step Aeolian return to major I" },
          ],
          hookTheoryInsight:
            "Dropping straight from C to Ab launches the listener into immediate cinematic wonder via a chromatic mediant. From Ab, the progression climbs around the circle of fifths (Ab → Eb → Bb) until Bb steps back up onto C—giving you a massive, sweeping Lord of the Rings / Hans Zimmer arc in just four chords.",
          voiceLeading:
            "On C → Ab, keep C pinned in the upper register while E drops to Eb and G rises to Ab. Moving Ab → Eb → Bb keeps smooth shared tones (Eb holds across Ab and Eb; Bb holds across Eb and Bb), and Bb → C delivers the triumphant whole-step lift home.",
          realSongs: [
            "Howard Shore — \"The Lord of the Rings\" (frequent I → bVI and bIII → bVII → I mythic arcs)",
            "Hans Zimmer — \"Man of Steel\" / \"Wonder Woman\" (wide I → bVI → bVII → I heroic swells)",
            "Queen — \"Bohemian Rhapsody\" (chromatic mediant and flat-side dramatic pivots)",
          ],
          guitarTip:
            "Try this with lush suspended/open voicings or clean electric arpeggios: C (x–3–2–0–1–0) → Ab (4–6–6–5–4–4) → Eb (x–6–8–8–8–6) → Bb (6–8–8–7–6–6). Even better, capo 3 and play A → F → C → G shapes!",
          pianoTip:
            "Play wide open fifths in the left hand (C–G → Ab–Eb → Eb–Bb → Bb–F) and close triads in the right hand, holding C on top across the first two chords so the chromatic mediant shift shimmers.",
        },
        {
          id: "ch06-ex9-creep-mediant",
          title: "The Radiant Ache (I → III → IV → iv)",
          key: "G",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 4, note: "Calm, bright home" },
            { roman: "III", symbol: "B", degree: "chromatic", functionTag: "Chrom. Mediant", beats: 4, note: "B holds; G → F#, D → D# radiant lift" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Subdominant", beats: 4, note: "Deceptive half-step climb from B to C" },
            { roman: "iv", symbol: "Cm", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "E drops to Eb (6 → b6) before sighing to D in G" },
          ],
          hookTheoryInsight:
            "I → III → IV → iv is one of the most emotionally complete four-chord cycles ever written. G → B pulls the ceiling open with a bright chromatic mediant (simultaneously teasing V/vi), B → C resolves deceptively upward by half step instead of going to Em, and C → Cm breaks your heart right before returning to G.",
          voiceLeading:
            "Watch the mesmerizing inner chromatic line spanning all four bars: D (5th of G) → D# (3rd of B) → E (3rd of C) → Eb (3rd of Cm) → D (5th of G)! That rising-then-falling chromatic arch (5 → #5 → 6 → b6 → 5) is the mathematical reason the loop feels endlessly hypnotic.",
          realSongs: [
            "Radiohead — \"Creep\" (G → B → C → Cm throughout the entire song)",
            "The Hollies — \"The Air That I Breathe\" (exact I → III → IV → iv verse engine)",
            "Lana Del Rey — \"Get Free\" (same iconic chromatic-mediant-to-minor-plagal loop)",
          ],
          guitarTip:
            "Barre G at fret 3 (3–5–5–4–3–3), slide up to B at fret 7 (7–9–9–8–7–7), up one fret to C at fret 8 (8–10–10–9–8–8), and lift your middle finger for Cm (8–10–10–8–8–8). You can literally see the D → D# → E → Eb line on the G string.",
          pianoTip:
            "Voice G (B–D–G) → B (B–D#–F#) → C (C–E–G) → Cm (C–Eb–G) in your right hand so the middle finger visibly walks D → D# → E → Eb → D.",
        },
        {
          id: "ch06-ex10-dark-scifi-mediants",
          title: "Dark Sci-Fi Chromatic Mediants (i → bvi → i → #iii)",
          key: "A",
          mode: "minor",
          tempoBpm: 68,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic", beats: 4, note: "Cold, stark minor home" },
            { roman: "bvi", symbol: "Fm", degree: "chromatic", functionTag: "Chrom. Mediant", beats: 4, note: "Common tone C holds; A → Ab, E → F" },
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic", beats: 4, note: "Returns to eerie stillness" },
            { roman: "#iii", symbol: "C#m", degree: "chromatic", functionTag: "Chrom. Mediant", beats: 4, note: "Common tone E holds; A → G#, C → C#" },
          ],
          hookTheoryInsight:
            "Alternating a minor tonic with both its lower (bvi) and upper (#iii) major-third chromatic mediants creates an unsettling, vast atmosphere where normal diatonic gravity disappears. Neither Fm nor C#m exists in A minor, yet holding one shared note per change makes the shifts feel eerily inevitable.",
          voiceLeading:
            "From Am (A–C–E) to Fm (Ab–C–F), C stays glued while A and E expand outward by half steps to Ab and F. Returning to Am and then shifting to C#m (G#–C#–E), E stays glued while A drops to G# and C rises to C#. Both moves are symmetrical half-step expansions around a frozen pivot.",
          realSongs: [
            "John Williams — \"The Imperial March\" (Gm → Ebm: i → bvi iconic villain motif)",
            "Hans Zimmer — \"The Dark Knight\" (Dm → Bbm minor chromatic mediant tension)",
            "Pink Floyd — \"Shine On You Crazy Diamond\" (Gm → Ebm atmospheric minor mediant shift)",
          ],
          guitarTip:
            "Let high strings ring as pedal pivots: play Am (x–0–2–2–1–0) → Fm/C (x–3–3–1–1–x, keeping C on the B string) → Am → C#m (x–4–6–6–5–0, letting the open high E string shimmer across both Am and C#m!).",
          pianoTip:
            "Play slow, sustained synth pads or soft piano triads with sustain pedal cleared cleanly on each bar: Am (A–C–E) → Fm (Ab–C–F) → Am (A–C–E) → C#m (G#–C#–E).",
        },
      ],
      commonTraps: [
        "Jumping to a chromatic mediant with wild register leaps in the accompaniment, which breaks the common-tone magic and makes the change sound like an accidental wrong chord. Keep the shared note in the exact same octave.",
        "Forgetting to adjust your vocal melody when hitting III (E in C) or bVI (Ab in C)—singing a diatonic G natural over E major or A natural over Ab major creates a harsh semitone clash. Target the common tone (E over E, C over Ab) for effortless melodic glue.",
        "Stringing four unrelated chromatic mediants together in a row with no return to tonic or fifth-based anchor, which leaves the listener floating with no sense of home.",
      ],
      songwritingMoves: [
        "Need a jaw-dropping pre-chorus or bridge entrance? Jump straight from your tonic I to bVI (C → Ab) or bIII (C → Eb) while holding the common tone (C or G) in the vocal melody.",
        "Build a dark, atmospheric intro or breakdown by oscillating slowly between i and bvi (Am ↔ Fm, or Em ↔ Cm) over a pulsing bass synth or palm-muted guitar.",
        "Use I → III → IV → iv (G → B → C → Cm) when you want a verse that moves seamlessly from hopeful vulnerability to bittersweet heartbreak in four bars.",
      ],
    },
    {
      id: "ch06-s5-double-mixture-blending",
      title: "5. Double Mixture & Seamless Modal Blending",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II · Ch. 8 → Advanced Songwriting Synthesis",
      summary:
        "Combine everything you have learned—fusing secondary dominants with parallel-minor borrowing, chaining rock/Britpop flat-side loops, and tonicizing borrowed chords for rich, cohesive, pro-level progressions.",
      deepDive: [
        "Real hit songs rarely put music theory concepts in separate boxes. The magic of master songwriters—The Beatles, Oasis, Radiohead, Stevie Wonder, Elliott Smith, and modern indie-pop producers—is blending secondary dominants (Chapter 5) with modal mixture (Chapter 6) inside the same eight-bar phrase. Secondary dominants pull forward with bright, sharp-side leading-tone tension (like V7/vi, E7 in C, pushing onto Am), while modal mixture opens sideways into warm, flat-side shadow (like IV → iv → I, F → Fm → C). Putting both in one progression gives you emotional contrast in both directions: sharp-side yearning followed by flat-side nostalgia.",
        "Take one of the greatest 6-chord ballad progressions ever written: I → V7/vi → vi → IV → iv → I (C → E7 → Am → F → Fm → C). Notice the architecture: the first half uses a secondary dominant (E7, featuring G#) to climb emotionally into the relative minor (Am), while the second half drops into subdominant F, darkens via modal mixture to Fm (featuring Ab—the enharmonic twin of G#!), and sighs home to C. Your ear hears G# rising to A in bar 2, and then Ab falling to G in bar 5—a symmetrical sharp-up, flat-down emotional mirror.",
        "Another staple of seamless modal blending is the Britpop / Alternative Rock flat-side loop: I → bIII → bVII → IV → I (C → Eb → Bb → F → C). Look at the root motion: after the bold chromatic-mediant jump from C to Eb, every remaining chord falls by a perfect fifth (Eb → Bb → F → C)! That descending-fifths chain (often called the 'double plagal' or 'extended plagal' cascade) turns borrowed chords into a self-propelling circular engine. Even though Eb and Bb come from parallel minor, the relentless fifths pull makes the loop sound completely natural, swaggering, and endlessly repeatable.",
        "At the most advanced level lies double mixture (also called secondary mixture): either tonicizing a borrowed chord with its own secondary dominant (such as V7/bVI → bVI, i.e., Eb7 → Ab in C major), or borrowing a chord that is twice removed from the home major key—such as minor bvi (Abm in C major) or minor biii (Ebm in C major), which actually belong to C Phrygian/Locrian or the parallel minor of a borrowed chord. Used sparingly—one bar in a bridge or a single pivot chord before a key change—double mixture creates spine-tingling harmonic depth without ever sounding academic.",
      ],
      concepts: [
        {
          term: "Sharp-Side / Flat-Side Mirror (V/vi + iv)",
          formula: "I → V7/vi → vi → IV → iv → I",
          explanation:
            "Pairs a secondary dominant's upward chromatic pull (#5 → 6) with modal mixture's downward chromatic sigh (6 → b6 → 5). Balances bright forward urgency with bittersweet retrospection.",
          emotionalColor: "Sweepingly romantic, bittersweet, classic pop-ballad perfection",
          example: "C → E7 → Am → F → Fm → C (G# rises to A, then Ab falls to G).",
        },
        {
          term: "The Britpop / Rock Extended Plagal Loop",
          formula: "I → bIII → bVII → IV → I (descending fifths from bIII back to I)",
          explanation:
            "Leaps out to borrowed bIII via a chromatic mediant, then cascades down a chain of perfect fifths (bIII → bVII → IV → I). Combines modal grit with unstoppable rock-and-roll momentum.",
          emotionalColor: "Anthemic, swaggering, hypnotic, 90s alternative / classic rock",
          example: "C → Eb → Bb → F → C (or E → G → D → A → E).",
        },
        {
          term: "Tonicizing a Borrowed Chord (V7/bVI → bVI)",
          formula: "I → V7/bVI → bVI → bVII → I",
          explanation:
            "Applies a secondary dominant directly to a borrowed parallel-minor chord. Preparing bVI (Ab) with its own dominant Eb7 (V7/bVI) turns a sudden modal shift into a lush, deliberate arrival.",
          emotionalColor: "Grand, dramatic, Broadway/soul sophistication, seamless key color",
          example: "C → Eb7 → Ab → Bb → C (or C → Eb7 → Ab → Fm7 → G7 → C).",
        },
        {
          term: "Double Mixture (Twice-Borrowed Chords)",
          formula: "Borrowing minor quality onto an already-borrowed flat degree (e.g., bvi, biii)",
          explanation:
            "Taking a flat-side borrowed chord like bVI (Ab) and lowering its third to make it minor (bvi, Abm)—borrowing from the parallel minor of a borrowed region. Creates ultra-dark, dreamy, or impressionistic twists.",
          emotionalColor: "Dreamy, surreal, heart-wrenching, jazz/film-score nuance",
          example: "C → Ab → Abm → C (double-chromatic slide: E → Eb → Eb, C → C → B/Cb, G → Ab → Ab).",
        },
      ],
      tables: [
        {
          caption: "Signature Hybrid & Double-Mixture Formulas (Key of C Major)",
          headers: ["Formula Name", "Roman Numerals", "Chords in C", "Techniques Combined", "Best Song Section"],
          rows: [
            ["Bittersweet Ballad Arc", "I → V7/vi → vi → IV → iv → I", "C → E7 → Am → F → Fm → C", "Secondary dominant + Aeolian iv", "Chorus or heartfelt verse"],
            ["Britpop Fifths Cascade", "I → bIII → bVII → IV → I", "C → Eb → Bb → F → C", "Chromatic mediant + Mixolydian/Aeolian cascade", "Anthemic verse/chorus riff"],
            ["Tonicized Flat-Six", "I → V7/bVI → bVI → bVII → I", "C → Eb7 → Ab → Bb → C", "Secondary dominant of borrowed chord + Mario cadence", "Dramatic bridge or finale"],
            ["Neo-Soul Hybrid", "Imaj7 → V7/ii → ii7 → iv7 → bVII7 → Imaj7", "Cmaj7 → A7 → Dm7 → Fm7 → Bb7 → Cmaj7", "Secondary dominant + Backdoor cadence", "R&B / jazz-pop chorus"],
            ["Double-Mixture Veil", "I → bVI → bvi → I", "C → Ab → Abm → C", "Parallel Aeolian + Double mixture (bvi)", "Outro tag or dreamy bridge"],
          ],
        },
      ],
      examples: [
        {
          id: "ch06-ex11-ballad-synthesis",
          title: "The Complete Ballad Synthesis (I → V7/vi → vi → IV → iv → I)",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm, clear home" },
            { roman: "V7/vi", symbol: "E7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "Sharp-side pull: G# leans up to A" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Tender arrival on relative minor" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Subdominant", beats: 2, note: "Opens warmly with A natural" },
            { roman: "iv", symbol: "Fm", degree: "chromatic", functionTag: "Borrowed", beats: 2, note: "Flat-side shadow: A drops to Ab" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Ab sighs down to G on home tonic" },
          ],
          hookTheoryInsight:
            "This progression is a masterclass in emotional storytelling. E7 pushes the melody upward with sharp-side passion into Am, and then F → Fm exhales with flat-side vulnerability back to C. Even though G# and Ab are the exact same piano key, your ear hears G# as yearning upward and Ab as melting downward.",
          voiceLeading:
            "Follow the single inner voice that acts as the spine of the whole phrase: G (in C) → G# (in E7) → A (in Am and F) → Ab (in Fm) → G (in C). Every chromatic note is approached and left by half step, making the harmony feel utterly inevitable.",
          realSongs: [
            "Oasis — \"Don't Look Back in Anger\" (combines V/vi E major and IV → iv F → Fm in C)",
            "The Beatles — \"Something\" & \"In My Life\" (blending secondary dominants with iv mixture)",
            "Elliott Smith — \"Between the Bars\" / \"Waltz #2\" (masterful V/vi and minor-plagal blending)",
          ],
          guitarTip:
            "Play open C → open E7 → open Am → F barre → Fm barre → C. Keep your strumming gentle on E7 and let the G# → A → Ab → G voice-leading arc breathe on the G string.",
          pianoTip:
            "In your right hand, keep C and E nearby and let your thumb/index trace G → G# → A → Ab → G: C (G–C–E) → E7 (G#–B–D–E) → Am (A–C–E) → F (A–C–F) → Fm (Ab–C–F) → C (G–C–E).",
        },
        {
          id: "ch06-ex12-britpop-cascade",
          title: "The Britpop Extended Plagal Loop (I → bIII → bVII → IV → I)",
          key: "E",
          mode: "major",
          tempoBpm: 110,
          chords: [
            { roman: "I", symbol: "E", degree: "1", functionTag: "Tonic", beats: 4, note: "Punchy rock tonic" },
            { roman: "bIII", symbol: "G", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "Chromatic mediant lift (common tone B)" },
            { roman: "bVII", symbol: "D", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "Falls a fifth from G; Mixolydian grit" },
            { roman: "IV", symbol: "A", degree: "4", functionTag: "Subdominant", beats: 4, note: "Falls a fifth from D; brightens back toward E" },
            { roman: "I", symbol: "E", degree: "1", functionTag: "Tonic", beats: 4, note: "Falls a fifth from A; locks home" },
          ],
          hookTheoryInsight:
            "Jumping from E to G gives an immediate rebellious jolt, and from there the progression simply tumbles downhill in perfect fifths (G → D → A → E). Every bar feels like a fresh gear clicking into place—heavy, bright, and endlessly loopable.",
          voiceLeading:
            "E (E–G#–B) → G (G–B–D) pivots on B while G# drops to G. Then G → D → A → E creates a crisp descending-fifth chain where the root of each chord becomes the fifth of the next, and the third of A (C#) steps warmly back to B/E.",
          realSongs: [
            "Stone Temple Pilots — \"Interstate Love Song\" (flat-side rock cascade energy)",
            "The Beatles — \"Magical Mystery Tour\" / \"I Am the Walrus\" (extended plagal rock chains)",
            "Oasis — \"Champagne Supernova\" & \"Supersonic\" (blended bIII, bVII, IV, I Britpop loops)",
          ],
          guitarTip:
            "This progression was practically invented for open guitar chords in E: E → G → D → A → E! Add a slight palm-muted chug or strum all six strings wide open—every chord rings with massive natural resonance.",
          pianoTip:
            "Hammer punchy octave bass notes (E → G → D → A → E) in the left hand while keeping crisp, mid-register triads in the right hand: E (G#–B–E) → G (G–B–D) → D (F#–A–D) → A (E–A–C#) → E (E–G#–B).",
        },
        {
          id: "ch06-ex13-tonicized-bvi",
          title: "Tonicizing a Borrowed Chord (I → V7/bVI → bVI → bVII → I)",
          key: "C",
          mode: "major",
          tempoBpm: 88,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Bright, confident home" },
            { roman: "V7/bVI", symbol: "Eb7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "Tonicizes borrowed bVI via G → Ab and Db → C" },
            { roman: "bVI", symbol: "Ab", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "Lush, earned arrival on flat-six" },
            { roman: "bVII", symbol: "Bb", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "Climbs out of Ab with heroic lift" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Triumphant Aeolian return home" },
          ],
          hookTheoryInsight:
            "Jumping straight from C to Ab is dramatic; slipping Eb7 (V7/bVI) between them makes the arrival on Ab feel sweeping, intentional, and jaw-droppingly lush. Once Ab lands, climbing Bb → C brings the entire bridge roaring back to the home key.",
          voiceLeading:
            "Notice how C (C–E–G) → Eb7 (Eb–G–Bb–Db) keeps G as a common tone (like a chromatic mediant!) while adding the tritone G–Db that resolves directly into Ab–C of Ab major. From Ab, the parallel whole-step climb Ab → Bb → C seals the cadence.",
          realSongs: [
            "Queen — \"Killer Queen\" / \"Somebody to Love\" (secondary dominants targeting borrowed flat-side chords)",
            "Stevie Wonder — \"Sir Duke\" / \"Ribbon in the Sky\" (seamless tonicization of borrowed regions)",
            "The Beach Boys — \"God Only Knows\" (fluid secondary-dominant and modal-mixture blending)",
          ],
          guitarTip:
            "Play C (x–3–2–0–1–0) → Eb7 (x–6–5–6–4–x) → Ab (4–6–6–5–4–4) → Bb (6–8–8–7–6–6) → C (8–10–10–9–8–8), riding smoothly up the neck as the energy swells.",
          pianoTip:
            "Voice C (G–C–E) → Eb7 (G–Bb–Db–Eb) → Ab (Ab–C–Eb) → Bb (Bb–D–F) → C (C–E–G). Keeping G in place from C to Eb7 makes the sudden dominant seventh feel silky instead of jarring.",
        },
      ],
      commonTraps: [
        "Cramming a secondary dominant, a chromatic mediant, and a backdoor cadence into every four-bar verse until the listener loses track of where tonic actually is. Anchor at least half your phrase in clear diatonic harmony so the borrowed moments shine.",
        "Ignoring melodic chord-tone targeting when shifting between sharp-side secondary dominants (G#) and flat-side borrowed chords (Ab)—make sure your vocal line clearly commits to the new chromatic tone or pivots on a shared diatonic tone like C or E.",
        "Treating modal mixture as a random grab bag instead of matching the harmonic lighting to your lyric: sharp-side V/x leans forward with urgency, while flat-side iv, bVI, and bVII look inward or expand outward.",
      ],
      songwritingMoves: [
        "Use the 'Bright Verse / Borrowed Pre-Chorus / Blended Chorus' blueprint: keep the verse diatonic (I–V–vi–IV), pivot into a flat-side pre-chorus (bVI–bVII–I or iv7–bVII7), and seal the chorus with a single IV → iv → I sigh.",
        "Take any stale four-chord loop (I–V–vi–IV) and upgrade just two moments: make the approach to vi a secondary dominant (V7/vi), and split the final IV bar into IV → iv.",
        "When writing a bridge that needs to feel like a whole new world without permanently changing key, tonicize bVI (V7/bVI → bVI), linger on iv7, and ride bVII7 back through the backdoor into your final chorus.",
      ],
    },
  ],
  drills: [
    {
      title: "Drill 1: The Bittersweet Sigh — Upgrading a Diatonic Ballad with iv",
      prompt:
        "Load the progression below into the Studio in C major. First listen to the contrast between bar 3 (bright F major) and bar 4 (borrowed Fm), paying close attention to the A → Ab → G chromatic sigh. Then write a 4-bar vocal melody that holds C over F → Fm, or walks A → Ab → G directly with the harmony.",
      targetProgression: "C G Am F Fm C",
      checkYourself:
        "Does the shift from F to Fm feel like a sudden bittersweet shadow rather than a key change, and does your melody avoid clashing with Ab on the Fm chord?",
    },
    {
      title: "Drill 2: Front Door vs. Backdoor Cadence Swap",
      prompt:
        "Load this soulful C major progression using the Backdoor Cadence (Fm7 → Bb7 → Cmaj7). Loop it at ~78 BPM, then temporarily swap Fm7 → Bb7 for a standard Dm7 → G7 to hear the exact emotional difference between the sharp leading-tone front door and the velvety backdoor lift.",
      targetProgression: "Cmaj7 Am7 Fmaj7 Fm7 Bb7 Cmaj7",
      checkYourself:
        "Can you hear Ab → G and F → E melting downward into Cmaj7 on Bb7 → Cmaj7, and can you sing a relaxed soul melody that stays off B natural during the Bb7 bar?",
    },
    {
      title: "Drill 3: Chromatic Mediant Portal & Mario Climb",
      prompt:
        "Load this cinematic C major progression that leaps straight from tonic I to chromatic mediant bVI (Ab), opens to bIII (Eb), and climbs home via bVII → I. Hold the common tone C across C → Ab, then lift the melody upward on Bb → C for a triumphant finish.",
      targetProgression: "C Ab Eb Bb C",
      checkYourself:
        "Do you hear C holding as a common-tone anchor across C → Ab while the other voices shift by half step, and does Bb → C deliver a bold, heroic lift?",
    },
    {
      title: "Drill 4: Sharp-Side / Flat-Side Master Synthesis",
      prompt:
        "Load this hybrid progression combining a secondary dominant (E7 = V7/vi), a minor-plagal sigh (F → Fm), and a closing backdoor turnaround (Bb7 → C). Trace the chromatic inner line G → G# → A → Ab → G across the chords and compose a chorus hook that peaks on Am and softens on Fm.",
      targetProgression: "C E7 Am F Fm Bb7 C",
      checkYourself:
        "Can you hear how E7 pulls forward with bright urgency (G# → A) while Fm and Bb7 pull inward with warm nostalgia (A → Ab → G) before settling cleanly on C?",
    },
  ],
};
