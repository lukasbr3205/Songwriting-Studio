import type { TheoryChapter } from "../types.ts";

export const chapter12: TheoryChapter = {
  id: "ch12-form-playbooks",
  number: 12,
  title: "Song Form, Tension Architecture & Genre Harmonic Playbooks",
  subtitle:
    "Synthesizing every harmonic tool into full-song tension arcs—and mastering the signature chord languages of Pop, Rock, Indie, J-Pop, Neo-Soul, Gospel, and Film Scoring.",
  levelRange: "Hooktheory II → Masterclass",
  estimatedMinutes: 55,
  accentColor: "#4f46e5",
  hooktheoryScope: "Complete Songwriting Synthesis & Genre Playbooks",
  overview:
    "Knowing chords in isolation is vocabulary; arranging them across a three-minute emotional arc is storytelling. In this capstone chapter, you will zoom out to the macro architecture of a song—learning how section entry chords, harmonic rhythm, and the 'withheld tonic' trick engineer effortless lift between verses, pre-choruses, choruses, and bridges. Then you will tour four complete genre harmonic playbooks—Pop/Rock/Indie, J-Pop/Anime/VGM, Neo-Soul/R&B/Gospel, and Film/Ambient/Progressive—so you can fluently cross-pollinate harmonic idioms into your own unmistakable voice.",
  keyTakeaways: [
    "Section contrast is engineered primarily by three dials: which chord opens the section (e.g., vi or IV vs. I), how fast the chords change (harmonic rhythm), and whether the tonic is grounded or withheld.",
    "The 'withheld tonic' trick denies root-position I across the verse or pre-chorus so that landing on I at Bar 1 of the chorus feels like an explosive emotional release.",
    "Rotating the exact same four chords (I–V–vi–IV vs. vi–IV–I–V vs. IV–I–V–vi) completely transforms a song's center of gravity without changing a single chord in the palette.",
    "J-Pop and anime harmony thrives on deceptive momentum (the Royal Road IVmaj7 → V7 → iii7 → vi7), urban secondary dominants (Marunouchi Sadistic), and chromatic passing dim7 bridges.",
    "Neo-Soul, R&B, and Gospel unlock lush, liquid motion through m9/maj9 pads, chromatic gospel walkups (#iv°7), backdoor cadences (iv9 → bVII9 → Imaj9), and chromatic planing.",
    "Film scoring and progressive writing expand scale beyond diatonic keys using chromatic mediants (I → bVI → bIII), Lydian float (I → II), Phrygian dread (i → bII), and long pedal-point crescendos.",
  ],
  sections: [
    {
      id: "ch12-sec01-macro-form",
      title: "Macro Song Form & Harmonic Contrast Across Sections",
      level: "Hooktheory II",
      hooktheoryRef: "Songwriting Synthesis — Macro Form & Section Contrast",
      summary:
        "How to architect Verse, Pre-Chorus, Chorus, Bridge, and 32-bar AABA forms so every section transition feels inevitable, lifted, and emotionally earned.",
      deepDive: [
        "Most amateur songs fail not because their chord progression is bad, but because every section uses the same harmonic posture. If your verse, pre-chorus, and chorus all start on root-position I, change chords every four beats, and resolve cleanly back to I on Bar 4, the listener's ear hears a single endless loop rather than a journey. Great songwriters treat harmony as macro-architecture across a Verse → Pre-Chorus → Chorus → Post-Chorus → Bridge → Outro timeline, deliberately contrasting entry chords, tonal stability, and harmonic rhythm at every boundary.",
        "The cleanest way to manufacture effortless section lift is **entry-chord contrast**. Start the verse on `vi` (intimate, reflective) or a low-energy `I` with slow chord changes (1 chord per bar or every 2 bars). When the **pre-chorus** arrives, pivot immediately onto `IV` or `ii`—chords that naturally lean away from home—double the harmonic rhythm if you want urgency, and park on `V` (or `Vsus4 → V`) for a suspended half cadence on the final bar. That coils the harmonic spring so tightly that when the **chorus** bursts in on root-position `I` (for triumphant release) or `IV` (for wide-open soaring lift), the transition hits like gravity.",
        "Modern pop's sharpest structural weapon is the **Withheld Tonic (Delayed-I) Trick**. Instead of giving away root-position `I` in the verse, you withhold it entirely across the verse and pre-chorus—cycling through `vi → IV` or `ii → IV → V`—so the ear grows hungry for home base. The moment the chorus downbeat finally lands on root-position `I`, the acoustic relief feels massive even without louder drums or higher vocals. Conversely, if you want a dreamy, hypnotic chorus that floats forever (like Fleetwood Mac's 'Dreams' or Katy Perry's 'Teenage Dream'), withhold `I` *inside* the chorus by alternating `IV` and `V`.",
        "Alongside modern Verse–Chorus form stands the classic **32-bar AABA form** (four 8-bar sections) that powered Tin Pan Alley, jazz standards, and early Beatles masterpieces. Because the `A` section repeats twice and carries the hook at its opening or closing cadence, the 8-bar `B` section (the 'middle eight' or bridge) has one job: harmonic departure. Classic AABA bridges leap immediately to `IV`, `iv`, or a bright secondary-dominant chain (`III7 → VI7 → II7 → V7`) so that returning to the final `A` section feels like coming home from a long trip.",
      ],
      concepts: [
        {
          term: "Entry-Chord Contrast",
          formula: "Verse on vi/I → Pre-Chorus on IV/ii → Chorus on I/IV",
          explanation:
            "Starting adjacent sections on different functional pillars (tonic vs. subdominant vs. relative minor) instantly signals a new chapter to the listener before the melody even unfolds.",
          emotionalColor: "Clear narrative progression, effortless lift",
          example: "Verse: Em–C | Pre-Chorus: Am7–D | Chorus: G–D–Em–C",
        },
        {
          term: "The Withheld Tonic (Delayed I)",
          formula: "Deny root-position I until Bar 1 of the Chorus",
          explanation:
            "Avoiding the I chord during the verse or pre-chorus builds subconscious acoustic hunger, making the chorus's arrival on I feel twice as explosive.",
          emotionalColor: "Coiled anticipation → euphoric sunrise release",
          example: "Pre-Chorus: Em → C → Am7 → D → Chorus: G!",
        },
        {
          term: "Harmonic Rhythm Acceleration",
          formula: "Verse: 1 chord/bar → Pre-Chorus: 2 chords/bar → Chorus: 1 chord/bar",
          explanation:
            "Changing chords faster in the pre-chorus (harmonic acceleration) raises perceived heartbeat and urgency right before opening back up into wide, anthemic chorus bars.",
          emotionalColor: "Rising pulse, breathless momentum",
          example: "Slow D–Bm verse into faster Em7–G–Asus4–A pre-chorus",
        },
        {
          term: "AABA 32-Bar Song Form",
          formula: "A (8 bars) → A (8 bars) → B Bridge (8 bars) → A (8 bars)",
          explanation:
            "The gold-standard form of jazz standards and classic pop. Uses the B section ('middle eight') to visit remote harmonies (IV, iv, or secondary-dominant chains) before landing on V7 to launch the final A.",
          emotionalColor: "Timeless, conversational, tightly crafted",
          example: "Yesterday, Something, Over the Rainbow, Autumn Leaves",
        },
      ],
      tables: [
        {
          caption: "Section-by-Section Harmonic Contrast Blueprint (in C Major)",
          headers: ["Section", "Best Entry Chord", "Harmonic Rhythm", "Exit / Cadence", "Emotional Job"],
          rows: [
            ["Verse", "I (C) or vi (Am)", "Slow (1 chord per 1–2 bars)", "Open or half cadence (V or IV)", "Establish setting, intimacy, and storytelling space"],
            ["Pre-Chorus", "IV (F) or ii (Dm7)", "Accelerated (2 chords/bar)", "Hard half cadence on V (G / Gsus4→G)", "Build tension, lift register, and point straight at the chorus"],
            ["Chorus", "I (C) or IV (F)", "Broad & punchy (1 chord/bar)", "Strong tonic loop or deceptive turn", "Deliver emotional thesis, hook, and maximum width"],
            ["Post-Chorus", "IV (F) or vi (Am)", "Steady, hypnotic", "Cycles cleanly back to Verse 2", "Let the hook echo and cool down without losing groove"],
            ["Bridge", "IV (F), iv (Fm), or III7 (E7)", "Fresh & exploratory", "Big dominant cliffhanger (V7 / I6/4→V)", "Break ear fatigue, shift perspective, and supercharge Final Chorus"],
          ],
        },
      ],
      examples: [
        {
          id: "ch12-ex01-withheld-tonic-launch",
          title: "The Withheld-Tonic Pre-Chorus into Chorus Explosion",
          key: "G",
          mode: "major",
          tempoBpm: 118,
          chords: [
            { roman: "vi", symbol: "Em", degree: "6", functionTag: "Pre-Ch Start", beats: 4, note: "Withholds G; dark reflective setup" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Lifts upward without resolving home" },
            { roman: "ii7", symbol: "Am7", degree: "2", functionTag: "Pre-Dom", beats: 4, note: "Deepens tension; still no G chord" },
            { roman: "V", symbol: "D", degree: "5", functionTag: "Half Cadence", beats: 4, note: "Coils the spring hard on V" },
            { roman: "I", symbol: "G", degree: "1", functionTag: "CHORUS BOOM", beats: 4, note: "First G chord! Instant sunrise release" },
            { roman: "V", symbol: "D", degree: "5", functionTag: "Dominant", beats: 4, note: "Keeps chorus energy soaring" },
            { roman: "vi", symbol: "Em", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Adds emotional depth" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Loops smoothly back into G" },
          ],
          hookTheoryInsight:
            "Bars 1–4 starve the listener of G major for sixteen full beats while climbing through pre-dominant and dominant tension (`Em → C → Am7 → D`). When Bar 5 finally drops onto root-position G, the chorus feels massive purely through harmonic relief.",
          voiceLeading:
            "Notice the bass architecture: E → C → A → D creates a falling-thirds pre-chorus chain ending on scale degree 5, which then resolves by strong descending 5th (D → G) on the chorus downbeat.",
          realSongs: [
            "Kelly Clarkson — Since U Been Gone (withheld tonic pre-chorus into I)",
            "Carly Rae Jepsen — Call Me Maybe (delayed tonic launch)",
            "Katy Perry — Firework (pre-chorus tension into explosive I chorus)",
          ],
          guitarTip:
            "Palm-mute power chords or arpeggiate Bars 1–4 (`Em → C → Am7 → D`) with eighth-note builds on the D chord, then strum wide open-position G (320033) on Bar 5.",
          pianoTip:
            "Keep the pre-chorus in the middle octave with a pulsing eighth-note right hand and light left hand; on Bar 5 (G), drop the left hand down an octave to G1–G2 for instant orchestral weight.",
        },
        {
          id: "ch12-ex02-aaba-bridge",
          title: "Classic AABA Middle-Eight Bridge (IV → iv → I → VI7 → II7 → V7)",
          key: "C",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Bridge Start", beats: 4, note: "Fresh departure away from C" },
            { roman: "iv", symbol: "Fm", degree: "chromatic", functionTag: "Borrowed", beats: 4, note: "A→Ab chromatic tearjerker shift" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic Touch", beats: 4, note: "Brief breath on home base" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "C# sparks a circle-of-fifths chain" },
            { roman: "V7/V", symbol: "D7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "F# pulls brightly toward G" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Sets up the triumphant return to A" },
          ],
          hookTheoryInsight:
            "This 6-chord bridge architecture packs maximum contrast into 8 bars: first it melts emotionally with modal mixture (`F → Fm → C`), then it revs up a dazzling secondary-dominant staircase (`A7 → D7 → G7`) that slingshots you back into the final A section.",
          voiceLeading:
            "Watch the chromatic inner line: A (in F) → Ab (in Fm) → G (in C and A7) → F# (in D7) → F (in G7) → E (when A returns on C). Six consecutive descending half steps glue the entire bridge together.",
          realSongs: [
            "The Beatles — Something (classic middle-eight harmonic departure)",
            "Harold Arlen — Over the Rainbow (AABA bridge lift)",
            "George Gershwin — I Got Rhythm (chain of secondary dominants)",
          ],
          guitarTip:
            "Play F (133211) → Fm (133111) → C (x32010) → A7 (x02020) → D7 (xx0212) → G7 (320001). Listen for the smooth chromatic line on the G/B strings.",
          pianoTip:
            "Bring out the descending chromatic melody A4 → Ab4 → G4 → G4 → F#4 → F4 inside your right-hand voicings so the bridge sings like a Broadway string section.",
        },
        {
          id: "ch12-ex03-harmonic-acceleration",
          title: "Verse-to-Pre-Chorus Harmonic Acceleration",
          key: "D",
          mode: "major",
          tempoBpm: 124,
          chords: [
            { roman: "I", symbol: "D", degree: "1", functionTag: "Slow Verse", beats: 4, note: "Wide, patient tonic bar" },
            { roman: "vi", symbol: "Bm", degree: "6", functionTag: "Slow Verse", beats: 4, note: "Gentle relative minor sway" },
            { roman: "ii7", symbol: "Em7", degree: "2", functionTag: "Accel Pre-Ch", beats: 2, note: "Harmonic rhythm doubles to 2 beats!" },
            { roman: "IV", symbol: "G", degree: "4", functionTag: "Accel Pre-Ch", beats: 2, note: "Lifts upward toward A" },
            { roman: "Vsus4", symbol: "Asus4", degree: "5", functionTag: "Suspension", beats: 2, note: "D hangs suspended over A bass" },
            { roman: "V", symbol: "A", degree: "5", functionTag: "Dominant", beats: 2, note: "D resolves to C#; launches Chorus" },
          ],
          hookTheoryInsight:
            "Doubling the chord-change speed from 4 beats per chord to 2 beats per chord—then capping it with a `Vsus4 → V` suspension—creates visceral forward acceleration without speeding up the tempo by a single BPM.",
          voiceLeading:
            "D stays glued as a common tone across D, Bm (3rd), Em7 (7th), G (5th), and Asus4 (4th), before finally resolving down a half step to C# on A—and snapping right back up to D on the chorus downbeat.",
          realSongs: [
            "The Killers — Mr. Brightside (pre-chorus acceleration into chorus)",
            "Sia — Chandelier (pre-chorus harmonic build)",
            "Adele — Rolling in the Deep (tightening pre-chorus cadence)",
          ],
          guitarTip:
            "Keep your ring finger planted on the 2nd string 3rd fret (D) across D (xx0232), Em7 (022030), G (320033), and Asus4 (x02230), then slide it back to 2nd fret for A (x02220).",
          pianoTip:
            "Hold D5 at the top of your right hand through all five chords until Asus4 resolves to A (D5 → C#5), giving the listener a laser-focused tension cue.",
        },
      ],
      commonTraps: [
        "Giving away your chorus's best chord move in the verse: if the verse already uses the big `IV → V → I` anthem cadence, the chorus has nowhere left to climb.",
        "Writing a bridge that stays in the exact same 4-chord loop as the chorus: a bridge should change at least two of the three macro dials (entry chord, harmonic rhythm, or modal/borrowed color).",
        "Ending the pre-chorus on root-position I: resolving home *before* the chorus starts deflates the downbeat of the chorus.",
      ],
      songwritingMoves: [
        "Map your song on a single index card before arranging: write only the Entry Chord and Exit Chord of each section (e.g., Verse `vi→IV`, Pre-Chorus `ii→V`, Chorus `I→IV`, Bridge `bVI→V`) and verify no two adjacent sections start the same way.",
        "If your chorus feels flat, cut root-position `I` out of the preceding pre-chorus and end the pre-chorus on `Vsus4 → V` (or `I6/4 → V`) so the chorus downbeat feels like opening a door.",
        "Try an AABA form for your next acoustic or piano ballad—restricting yourself to 8-bar sections forces tighter melodies and a much bolder middle-eight bridge.",
      ],
    },
    {
      id: "ch12-sec02-pop-rock-indie",
      title: "Pop, Rock & Indie Harmonic Playbooks",
      level: "Hooktheory II",
      hooktheoryRef: "Genre Playbooks — Pop, Rock & Indie",
      summary:
        "Decode the core harmonic engines behind five decades of Western pop, rock, grunge, Britpop, and indie—and learn how rotations and modal borrowings keep familiar bones sounding fresh.",
      deepDive: [
        "Start with the most commercially durable loop in modern music: the **Axis progression (`I → V → vi → IV`)**. Its genius isn't accidental—it visits all three harmonic functions (tonic, dominant, subdominant) with zero harsh dissonances and wraps around cleanly via a warm plagal `IV → I` loop. Even more important for songwriters are its **four rotations**: starting on `vi` (`vi → IV → I → V`, e.g., `Em → C → G → D`) flips the exact same four chords from sunlit optimism into epic, melancholic cinema ('Africa', 'Numb', 'Save Tonight'); starting on `IV` (`IV → I → V → vi`) creates wistful, sunset nostalgia; starting on `V` (`V → vi → IV → I`) feels restless and propulsive.",
        "Two historical progressions remain indestructible workhorses across genres. The **Doo-Wop progression (`I → vi → IV → V`)** descends smoothly in thirds (`C → Am → F`) before turning around on `V`, delivering timeless warmth from 1950s ballads ('Stand by Me', 'Earth Angel') to modern pop ('Baby', 'Perfect'). Its dark, fiery cousin is the **Andalusian Cadence (`i → bVII → bVI → V7`, e.g., `Am → G → F → E7`)**, which marches down natural minor before snapping into harmonic minor's raised leading tone (`G#`) on `V7`—fueling everything from flamenco and Dick Dale surf rock to 'Hit the Road Jack' and 'Sultans of Swing'.",
        "**Rock, Grunge, and Britpop** break out of diatonic sweetness through **flat-side modal mixture**—specifically pairing major `I` and `IV` with borrowed minor-mode major chords **`bIII` and `bVII`** (`I → bIII → bVII → IV`, e.g., `E → G → D → A`). Because `bIII` and `bVII` introduce the minor 3rd and minor 7th of the blues/pentatonic scale as full major triads, power-chord riffs built on this skeleton sound simultaneously heroic, gritty, and rebellious—the DNA of Nirvana, Oasis, AC/DC, and Queens of the Stone Age.",
        "**Post-Punk, Dream-Pop, and Modern Indie** take the opposite path: instead of gritty flat-side power chords, they cultivate **tonal ambiguity and open-string shimmer**. By camping on `IVmaj7`, `V6`, and `vi7` (or oscillating `IVmaj7 ↔ Iadd9` and `IVmaj7 → iii7 → vi7`) while letting upper guitar strings ring as drone extensions, bands like The Smiths, Beach House, Alvvays, and Phoebe Bridgers create bittersweet, suspended spaces that feel neither fully happy nor fully sad.",
      ],
      concepts: [
        {
          term: "The Four Axis Rotations",
          formula: "I–V–vi–IV · vi–IV–I–V · IV–I–V–vi · V–vi–IV–I",
          explanation:
            "Same four chords, four completely different emotional worlds depending on which chord gets Bar 1's metrical weight.",
          emotionalColor: "Anthemic (I) / Epic-Melancholic (vi) / Wistful (IV) / Driving (V)",
          example: "G–D–Em–C vs. Em–C–G–D",
        },
        {
          term: "Doo-Wop Turnaround (I–vi–IV–V)",
          formula: "I → vi → IV → V (or ii → V)",
          explanation:
            "Moves down by thirds (C→Am→F) sharing two common tones per step before a classic dominant turnaround—effortless, singable, and warm.",
          emotionalColor: "Nostalgic, tender, timeless, sing-along",
          example: "C → Am → F → G (or G → Em → C → D)",
        },
        {
          term: "Andalusian Cadence (i–bVII–bVI–V)",
          formula: "i → bVII → bVI → V7  [Bass: 1 → b7 → b6 → 5]",
          explanation:
            "A stepwise descending minor tetrachord capped by a major/dominant V chord from harmonic minor, creating irresistible dramatic heat.",
          emotionalColor: "Fiery, dramatic, classic-rock, noir-surf",
          example: "Am → G → F → E7",
        },
        {
          term: "Britpop / Grunge Flat-Side Mixture",
          formula: "I → bIII → bVII → IV (borrowed from parallel minor)",
          explanation:
            "Replaces diatonic minor chords with bIII and bVII major chords, aligning directly with the minor pentatonic scale for defiant rock energy.",
          emotionalColor: "Gritty, swaggering, defiant, arena-rock",
          example: "E → G → D → A (or A → C → G → D)",
        },
        {
          term: "Indie Tonic-Avoidance Shimmer",
          formula: "IVmaj7 → V6 → vi7 (or IVmaj7 → iii7 → vi7)",
          explanation:
            "Deliberately sidesteps root-position I in favor of lush major-7th and minor-7th chords that hover in wistful, open-ended longing.",
          emotionalColor: "Dreamy, bittersweet, atmospheric, nostalgic",
          example: "Fmaj7 → G/B → Am7 (or Cmaj7 → D/F# → Em7)",
        },
      ],
      tables: [
        {
          caption: "Pop, Rock & Indie Signature Progression Reference",
          headers: ["Playbook", "Roman Numerals", "Concrete Example", "Emotional Signature & Lineage"],
          rows: [
            ["Pop Anthem Axis", "I → V → vi → IV", "C → G → Am → F", "Uplifting, universal; Let It Be, With or Without You, Someone Like You"],
            ["Epic Minor Axis", "vi → IV → I → V", "Am → F → C → G", "Cinematic, yearning; Africa, Numb, Save Tonight, Zombie"],
            ["Doo-Wop Classic", "I → vi → IV → V", "G → Em → C → D", "Warm, classic; Stand by Me, Perfect, Unchained Melody"],
            ["Andalusian Cadence", "i → bVII → bVI → V7", "Am → G → F → E7", "Fiery, descending tension; Hit the Road Jack, Sultans of Swing"],
            ["Grunge / Britpop", "I → bIII → bVII → IV", "E → G → D → A", "Defiant, pentatonic grit; Nirvana, Oasis, AC/DC, Blur"],
            ["Modern Indie Shimmer", "IVmaj7 → V6 → vi7", "Fmaj7 → G/B → Am7", "Wistful, hazy, non-resolving; Phoebe Bridgers, Alvvays, Beach House"],
          ],
        },
      ],
      examples: [
        {
          id: "ch12-ex04-epic-minor-axis",
          title: "Epic Minor-Start Axis Rotation (vi → IV → I → V)",
          key: "G",
          mode: "major",
          tempoBpm: 98,
          chords: [
            { roman: "vi", symbol: "Em", degree: "6", functionTag: "Minor Start", beats: 4, note: "Opens in shadow on relative minor" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Pre-Dom", beats: 4, note: "Warm upward lift" },
            { roman: "I", symbol: "G", degree: "1", functionTag: "Bright Peak", beats: 4, note: "Sunlight breaks through in Bar 3" },
            { roman: "V", symbol: "D", degree: "5", functionTag: "Dominant", beats: 4, note: "Deceptive push right back into Em" },
          ],
          hookTheoryInsight:
            "Notice how starting on `Em` turns the `D → Em` turnaround into a deceptive cadence every four bars. Because the progression begins in shadow (`Em`), crests in light (`G`), and falls back into shadow (`D → Em`), it naturally carries a bittersweet, heroic arc.",
          voiceLeading:
            "Keep B and G shimmering in the upper voices across Em, C (G), and G, then let G step down to F# on D before rising right back to G on Em.",
          realSongs: [
            "Toto — Africa (chorus)",
            "Linkin Park — Numb",
            "Eagle-Eye Cherry — Save Tonight",
            "The Cranberries — Zombie (adapted minor-start loop)",
          ],
          guitarTip:
            "Play open Em (022000) → Cadd9 (x32033) → G (320033) → D (xx0232) to let the high D and G strings ring as a unifying indie/rock drone.",
          pianoTip:
            "Voice Em as E4–G4–B4, C as E4–G4–C5, G as D4–G4–B4, and D as D4–F#4–A4 so your right hand barely moves an inch across all four bars.",
        },
        {
          id: "ch12-ex05-andalusian",
          title: "The Andalusian Cadence (i → bVII → bVI → V7)",
          key: "A",
          mode: "minor",
          tempoBpm: 112,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Minor Tonic", beats: 4, note: "Bass: A" },
            { roman: "bVII", symbol: "G", degree: "7", functionTag: "Natural Minor", beats: 4, note: "Bass steps down whole step A→G" },
            { roman: "bVI", symbol: "F", degree: "6", functionTag: "Natural Minor", beats: 4, note: "Bass steps down whole step G→F" },
            { roman: "V7", symbol: "E7", degree: "5", functionTag: "Harmonic Minor", beats: 4, note: "Bass drops half step F→E; G# pulls fiercely to A" },
          ],
          hookTheoryInsight:
            "The magic happens between Bars 2 and 4: G natural in Bar 2 belongs to A natural minor, then F drops by half step to E while G snaps up to G# in E7—delivering an instant surge of flamenco/rock drama.",
          voiceLeading:
            "Bass walks down the minor tetrachord A → G → F → E. Upper voices can echo the exact same descent (C→B→A→G#) or hold E on top as a fierce pedal tone.",
          realSongs: [
            "Ray Charles — Hit the Road Jack",
            "Dire Straits — Sultans of Swing (verse)",
            "Del Shannon — Runaway (verse)",
            "The Beach Boys — Good Vibrations (verse)",
          ],
          guitarTip:
            "Use barred or open voicings with a crisp percussive strum: Am (x02210) → G (320003) → F (133211) → E7 (020100). Accent the G# on the G string 1st fret during E7.",
          pianoTip:
            "Play bold octave bass hits A2 → G2 → F2 → E2 in the left hand while the right hand plays syncopated stabs descending C5–E5 → B4–D5 → A4–C5 → G#4–D5.",
        },
        {
          id: "ch12-ex06-grunge-britpop",
          title: "Britpop / Grunge Flat-Side Power Loop (I → bIII → bVII → IV)",
          key: "E",
          mode: "modal",
          tempoBpm: 122,
          chords: [
            { roman: "I", symbol: "E", degree: "1", functionTag: "Rock Tonic", beats: 4, note: "Bright major tonic root" },
            { roman: "bIII", symbol: "G", degree: "chromatic", functionTag: "Borrowed bIII", beats: 4, note: "Gritty leap up a minor 3rd from E minor" },
            { roman: "bVII", symbol: "D", degree: "7", functionTag: "Mixolydian bVII", beats: 4, note: "Anthemic flat-seven rock chord" },
            { roman: "IV", symbol: "A", degree: "4", functionTag: "Plagal Return", beats: 4, note: "Plagal A→E rock turnaround" },
          ],
          hookTheoryInsight:
            "Notice that all four roots (E, G, D, A) sit straight inside the E minor pentatonic scale, yet every chord is a full major triad! That clash between major-chord muscle and minor-pentatonic roots is the exact recipe for swaggering 90s rock.",
          voiceLeading:
            "G# (in E) drops a half step to G natural (in G), then D enters as a common tone between G and D before A pulls back to E via a bluesy plagal cadence.",
          realSongs: [
            "Nirvana — Smells Like Teen Spirit / In Bloom (flat-side rock mixture)",
            "Oasis — Live Forever / Supersonic (Britpop bVII & bIII swagger)",
            "AC/DC — Back in Black (Mixolydian rock power)",
          ],
          guitarTip:
            "Play loud open chords or barre chords E (022100) → G (320033) → D (xx0232) → A (x02220) with a slightly overdriven amp; double-stop bends on the E minor pentatonic scale sit effortlessly over every bar.",
          pianoTip:
            "Give it rock piano punch by playing open 5ths/octaves in the left hand and hammering crisp root-position triads in the right hand with minimal sustain pedal.",
        },
      ],
      commonTraps: [
        "Using `I–V–vi–IV` with root-position block chords and predictable 4-bar phrasing: it immediately sounds generic unless you customize the rhythm, inversions, extensions (add9/maj7), or melody.",
        "Mixing Indie `IVmaj7` shimmer with heavy root-position `V7 → I` cadences: a hard dominant 7th shatters the hazy, suspended atmosphere of dream-pop and indie rock.",
        "Over-complicating Grunge/Britpop with jazz extensions: `bIII` and `bVII` borrowings hit hardest as raw major triads or power chords—adding 9ths and 13ths softens their grit.",
      ],
      songwritingMoves: [
        "Take a tired `I–V–vi–IV` chorus and rotate it to `vi–IV–I–V` for the verse (or vice versa) so both sections share harmonic DNA while feeling emotionally distinct.",
        "Inject instant Indie character into a pop progression by replacing `IV` with `IVmaj7`, `I` with `Iadd9`, and `vi` with `vi7`, then starting your phrase on `IVmaj7`.",
        "Swap a standard `IV → V` rock pre-chorus for a flat-side `bIII → IV → bVII → I` climb for raw Britpop/grunge lift.",
      ],
    },
    {
      id: "ch12-sec03-jpop-anime-vgm",
      title: "J-Pop, Anime & Video Game Harmony",
      level: "Advanced",
      hooktheoryRef: "Genre Playbooks — J-Pop, Shibuya-kei & VGM",
      summary:
        "Master the high-velocity emotional craft of Japanese pop, anime openings, and Nintendo/JRPG soundtracks: the Royal Road, Marunouchi Sadistic, chromatic passing dim7s, and euphoric semitone modulations.",
      deepDive: [
        "No modern genre packs more harmonic sophistication into catchy hooks than J-Pop, anime themes, and Japanese video game music (VGM). Its cornerstone is the **Royal Road progression (`Ōdō Shinkō`: `IVmaj7 → V7 → iii7 → vi7`, e.g., `Fmaj7 → G7 → Em7 → Am7`)**. Rather than opening safely on `I`, the Royal Road drops you straight into the warm, soaring ache of `IVmaj7`, pushes up to `V7`, and then *deceptively* sidesteps `I` into `iii7` before landing on `vi7`. Because it denies a full root-position tonic cadence, the progression feels like running forward into an endless sunset—pure bittersweet momentum.",
        "Equally iconic is the **'Just the Two of Us' / Marunouchi Sadistic progression (`IVmaj7 → V7/vi → vi7 → Vm7 → I7`, e.g., `Fmaj7 → E7 → Am7 → Gm7 → C7`)**. Born from Grover Washington Jr. and Bill Withers's 1981 R&B classic and immortalized in Japanese pop by Shiina Ringo's 'Marunouchi Sadistic' (and later YOASOBI, Eve, and Fujii Kaze), it makes two surgical upgrades to the Royal Road: first, swapping diatonic `V7` for secondary dominant `V7/vi` (`E7`) introduces a sleek chromatic leading tone (`G# → A`); second, closing the loop with a secondary `ii–V` of IV (`Gm7 → C7`) turns the return to `Fmaj7` into an irresistible urban jazz-pop slingshot.",
        "Classic video game composers like **Koji Kondo** (*Super Mario*, *Zelda*) and **Nobuo Uematsu** (*Final Fantasy*) perfected the art of **chromatic passing diminished-7th bridges**. Whenever a progression steps up a whole tone—like `IV → V` (`F → G`) or `V → vi` (`G → Am`)—inserting a chromatic passing `dim7` chord (`F → F#dim7 → G → G#dim7 → Am`, or `Fmaj7 → F#dim7 → C/G → E7/G# → Am7`) packs ragtime, Tin Pan Alley, and jazz voice leading into a playful, singable loop that never loses its melodic clarity.",
        "Finally, J-Pop and anime arrangements are famous for the **Final-Chorus Semitone Modulation** (the euphoric 'key-change lift' up a half step, e.g., C major → Db major). Right after the bridge or instrumental break, you hit the new dominant (`Ab7` or hybrid `Gb/Ab`) and launch the final chorus a semitone higher. That tiny half-step shift brightens the singer's vocal timbre and resets the listener's dopamine for the song's grand finale.",
      ],
      concepts: [
        {
          term: "The Royal Road (Ōdō Shinkō)",
          formula: "IVmaj7 → V7 → iii7 → vi7",
          explanation:
            "The signature J-Pop and anime chord loop. Launches on nostalgic IVmaj7 and uses a deceptive V7 → iii7 → vi7 detour to sustain bittersweet forward momentum.",
          emotionalColor: "Bittersweet, soaring, heroic, nostalgic",
          example: "Fmaj7 → G7 → Em7 → Am7",
        },
        {
          term: "Marunouchi Sadistic / Just the Two of Us",
          formula: "IVmaj7 → V7/vi → vi7 → Vm7 → I7",
          explanation:
            "A stylish urban jazz-pop loop combining a sharp secondary dominant into vi (E7→Am7) with a smooth secondary ii–V back to IV (Gm7→C7→Fmaj7).",
          emotionalColor: "Stylish, nocturnal, groovy, effortlessly cool",
          example: "Fmaj7 → E7 → Am7 → Gm7 → C7",
        },
        {
          term: "VGM Chromatic Passing dim7",
          formula: "IV → #iv°7 → I6/4 (or V) → #v°7 → vi",
          explanation:
            "Fills whole-step bass gaps with diminished-7th passing chords, creating playful, orchestral voice leading with minimal hand movement.",
          emotionalColor: "Whimsical, adventurous, lush, classic-Nintendo",
          example: "Fmaj7 → F#dim7 → C/G → E7/G# → Am7",
        },
        {
          term: "Euphoric Semitone Modulation",
          formula: "Old Key → bVI7 (new V7) → New Key (+1 semitone)",
          explanation:
            "Lifting the final chorus up a half step (e.g., C major → Db major via Ab7) elevates vocal brightness and delivers an unmistakable climactic rush.",
          emotionalColor: "Triumphant, adrenaline-charged, finale lift",
          example: "In C major: F → G7 → Ab7 → Db (chorus now in Db!)",
        },
      ],
      tables: [
        {
          caption: "J-Pop, Anime & VGM Signature Formulas (in C Major)",
          headers: ["Formula Name", "Roman Numerals", "Concrete Symbols", "Key Voice-Leading Hook"],
          rows: [
            ["Royal Road (Ōdō)", "IVmaj7 → V7 → iii7 → vi7", "Fmaj7 → G7 → Em7 → Am7", "Deceptive V7→iii7 sidestep avoids early tonic finality"],
            ["Marunouchi Sadistic", "IVmaj7 → V7/vi → vi7 → Vm7 → I7", "Fmaj7 → E7 → Am7 → Gm7 → C7", "Chromatic G#→A pull + Bb→A resolution back to Fmaj7"],
            ["VGM Chromatic Climb", "IVmaj7 → #iv°7 → I6/4 → V7/vi → vi7", "Fmaj7 → F#dim7 → C/G → E7/G# → Am7", "Continuous chromatic bass climb F→F#→G→G#→A"],
            ["Anime Final-Chorus Lift", "IV → V → (New V7) → New I", "F → G → Ab7 → Db", "Chromatic pivot Ab7 lifts the entire song up one semitone"],
          ],
        },
      ],
      examples: [
        {
          id: "ch12-ex07-royal-road",
          title: "The Royal Road (IVmaj7 → V7 → iii7 → vi7 → ii7 → V7 → Imaj7)",
          key: "C",
          mode: "major",
          tempoBpm: 132,
          chords: [
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Nostalgic Open", beats: 4, note: "E on top gives instant shimmering warmth" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Builds bright upward energy" },
            { roman: "iii7", symbol: "Em7", degree: "3", functionTag: "Deceptive Step", beats: 4, note: "Sidesteps C for bittersweet elegance" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Deepens emotional gravity" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Pre-Dom", beats: 4, note: "Sets up the classic ii–V turnaround" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Pulls strongly toward home" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic Release", beats: 4, note: "Lush, earned major-7th resolution" },
          ],
          hookTheoryInsight:
            "Notice the two-part emotional payoff: Bars 1–4 (`Fmaj7 → G7 → Em7 → Am7`) float in heroic, bittersweet longing, and Bars 5–7 (`Dm7 → G7 → Cmaj7`) finally deliver the grounded ii–V–I closure the ear has been waiting for.",
          voiceLeading:
            "E5 floats as a luminous common tone across Fmaj7 (7th), Em7 (root), Am7 (5th), and Cmaj7 (3rd), while the bass traces a crisp cycle-of-fifths tail (A → D → G → C).",
          realSongs: [
            "Official HIGE DANdism — Pretender",
            "RADWIMPS — Sparkle / Zenzenzense",
            "Yoko Takahashi — A Cruel Angel's Thesis",
            "LiSA — Gurenge",
          ],
          guitarTip:
            "Use bright 7th voicings with open high strings: Fmaj7 (1x3210 or xx3210) → G7 (320001) → Em7 (022030) → Am7 (x02010) → Dm7 (xx0211) → G7 → Cmaj7 (x32000).",
          pianoTip:
            "Play driving eighth-note anime-pop piano comps in the right hand centered around C4–E4–G4–B4 while the left hand plays crisp octave bass roots with snappy syncopations on the '& of 4'.",
        },
        {
          id: "ch12-ex08-marunouchi-sadistic",
          title: "The Marunouchi Sadistic / Just the Two of Us Loop",
          key: "C",
          mode: "major",
          tempoBpm: 108,
          chords: [
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Groove Anchor", beats: 4, note: "Lush major-7th pocket" },
            { roman: "V7/vi", symbol: "E7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "G# adds urban tension pulling to Am7" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Minor Target", beats: 4, note: "Slick minor landing" },
            { roman: "Vm7", symbol: "Gm7", degree: "chromatic", functionTag: "Sec. ii", beats: 2, note: "Bb introduces warm Mixolydian color" },
            { roman: "I7", symbol: "C7", degree: "chromatic", functionTag: "V7/IV", beats: 2, note: "Slingshots right back into Fmaj7" },
          ],
          hookTheoryInsight:
            "This 4-bar loop is pure perpetual motion: `E7` pulls into `Am7`, then `Gm7 → C7` acts as a mini ii–V in the key of F major to slingshot you back into `Fmaj7`. You can loop it for an entire verse and chorus and it never loses its urban sheen.",
          voiceLeading:
            "Track the chromatic guide-tone line: A (in Fmaj7) → G# (in E7) → G (in Am7 and Gm7) → Bb/E (in C7) → A (back in Fmaj7). Every chord transition moves by a single semitone or whole step.",
          realSongs: [
            "Shiina Ringo — Marunouchi Sadistic",
            "YOASOBI — Yoru ni Kakeru (Racing into the Night)",
            "Bill Withers & Grover Washington Jr. — Just the Two of Us",
            "Fujii Kaze — Shinunoga E-Wa",
          ],
          guitarTip:
            "Play compact R&B/funk shell voicings up the neck: Fmaj7 (x8 10 9 10 x) → E7 (x7979x) → Am7 (5x555x) → Gm7 (3x333x) → C7 (x3535x) with tight ghost-note strums.",
          pianoTip:
            "Voice this on an electric piano (Rhodes) with close-position right-hand 7th chords: E4–G4–A4–C5 (Fmaj7) → D4–G#4–B4 (E7) → E4–G4–A4–C5 (Am7) → D4–F4–G4–Bb4 (Gm7) → E4–G4–Bb4–C5 (C7).",
        },
        {
          id: "ch12-ex09-vgm-chromatic-climb",
          title: "VGM Chromatic Passing dim7 Climb (Fmaj7 → F#dim7 → C/G → E7/G# → Am7)",
          key: "C",
          mode: "major",
          tempoBpm: 116,
          chords: [
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Pre-Dom", beats: 2, note: "Bass: F" },
            { roman: "#iv°7", symbol: "F#dim7", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "Bass climbs F→F#; dramatic lift" },
            { roman: "I6/4", symbol: "C/G", degree: "5", functionTag: "Passing 6/4", beats: 2, note: "Bass climbs F#→G; bright suspension" },
            { roman: "V6/5/vi", symbol: "E7/G#", degree: "chromatic", functionTag: "Sec. Dom 6/5", beats: 2, note: "Bass climbs G→G#; leading tone to A" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Target", beats: 4, note: "Bass arrives on A; 5-note chromatic ascent complete!" },
          ],
          hookTheoryInsight:
            "Five consecutive chromatic bass notes (`F → F# → G → G# → A`) turn a simple move from IV to vi into an unforgettable, joyous adventure theme. Notice how every chord feels simultaneously playful and harmonically sophisticated.",
          voiceLeading:
            "While the bass climbs chromatically F → F# → G → G# → A, keep C and E (or C–Eb–E–D–C) weaving smoothly in the upper voices so the top line counterbalances the bass ascent.",
          realSongs: [
            "Koji Kondo — Super Mario World (Overworld & Ending Themes)",
            "Koji Kondo — Super Mario 64 (Dire, Dire Docks)",
            "Nobuo Uematsu — Final Fantasy VIII (Eyes on Me)",
          ],
          guitarTip:
            "Play this cleanly on the low E and middle strings: Fmaj7 (1x221x) → F#dim7 (2x121x) → C/G (3x201x) → E7/G# (4x243x) → Am7 (5x555x).",
          pianoTip:
            "Walk the left hand chromatically F2 → F#2 → G2 → G#2 → A2 with a light bounce while keeping the right hand compact between C4 and E5.",
        },
      ],
      commonTraps: [
        "Overloading every single bar with chromatic passing chords: J-Pop and VGM harmony sparkles because chromatic spice (`E7`, `F#dim7`) is balanced by clear, singable diatonic landing pads (`Fmaj7`, `Am7`).",
        "Using a half-step key change without a clear pivot chord: jumping abruptly from C to Db without a brief `Ab7` (or `Gb/Ab`) dominant pickup sounds like a tape splice instead of a triumphant lift.",
        "Forgetting melody singability over dense chords: anime hooks soar because the vocal melody rides strong diatonic guide tones (3rds and 7ths) right through the chromatic changes.",
      ],
      songwritingMoves: [
        "Upgrade a standard `IV → V → vi` pop chorus to the full Royal Road (`IVmaj7 → V7 → iii7 → vi7`) to inject instant anime-style bittersweet sweep.",
        "Slip a 2-beat `Vm7 → I7` secondary turnaround at the end of Bar 4 (e.g., `Gm7 → C7` in C major) whenever your loop starts on `IVmaj7`.",
        "Bridge any whole-step bass climb (`IV → V` or `I → ii`) with a 2-beat chromatic passing `dim7` chord (`#iv°7` or `#i°7`) for playful, orchestral motion.",
      ],
    },
    {
      id: "ch12-sec04-neosoul-rnb-gospel",
      title: "Neo-Soul, R&B & Gospel Harmony",
      level: "Masterclass",
      hooktheoryRef: "Genre Playbooks — Neo-Soul, R&B & Gospel",
      summary:
        "Unlock the lush, vocal-like harmonic language of gospel organs, Rhodes pianos, and modern R&B: extended m9/maj9 pads, chromatic gospel walkups, backdoor cadences, and liquid chromatic planing.",
      deepDive: [
        "The first rule of Neo-Soul and modern R&B (D'Angelo, Erykah Badu, Frank Ocean, H.E.R., Daniel Caesar, Robert Glasper) is that **triads are too sharp-edged; 9th chords are the new baseline**. Replacing `Dm` with `Dm9` and `C` with `Cmaj9` softens the acoustic perimeter of every chord because the 9th sits a gentle whole step above the root and forms a luminous major 3rd against the 7th. Even better, a `Dm9` chord without its root is literally an `Fmaj7` triad-plus-7th—meaning your right hand can play effortless major-7th and minor-7th shapes over shifting bass notes.",
        "At the emotional core of soul and R&B sits the **Gospel Walkup**: `I → I6 → IV → #iv°7 → I6/4 → V7/ii → ii7 → V7` (in C major: `C → C/E → F → F#dim7 → C/G → A7 → Dm7 → G7`). Look at the bass line: `C → E → F → F# → G → A → D → G`. Every single bar moves with vocal inevitability—the `#iv°7` (`F#dim7`) pushes chromatically into the cadential `I6/4` (`C/G`), which steps up to secondary dominant `A7` (`V7/ii`) to launch a rich `ii7 → V7` turnaround. It is church-organ counterpoint refined to perfection.",
        "When Neo-Soul wants a resolution that feels like warm honey instead of a crisp classical cadence, it reaches for the **Backdoor Cadence (`iv9 → bVII9 → Imaj9`, e.g., `Fm9 → Bb9 → Cmaj9`)**. Borrowed from the parallel minor, `Bb9` approaches `Cmaj9` from a whole step below instead of a fifth above. Why does it resolve so effortlessly? Because `Bb9` contains `F–Ab–C–D`—the exact notes of `Fm6`—meaning the inner voices glide smoothly into `Cmaj9` (`Ab→G`, `F→E`, `D→E/C`, `Bb→B/C`) with zero tritone harshness.",
        "Finally, Neo-Soul and contemporary gospel adore **chromatic side-slipping (constant-structure planing)** paired with **tritone substitution**: `Em9 → Ebm9 → Dm9 → Db9 → Cmaj9`. Here, `Ebm9` isn't a functional key change—it is a pure chromatic slide connecting `iii9` (`Em9`) down to `ii9` (`Dm9`), and `Db9` replaces `G7` as its tritone substitute, allowing the bass to glide down five consecutive semitones (`E → Eb → D → Db → C`) while every upper voice drips downward in liquid parallel warmth.",
      ],
      concepts: [
        {
          term: "Neo-Soul m9 / maj9 Palette",
          formula: "m9 (1–b3–5–b7–9) · maj9 (1–3–5–7–9)",
          explanation:
            "Extended 9th chords replace bare triads as the default harmonic floor, creating velvety, intimate R&B and neo-soul color.",
          emotionalColor: "Velvety, intimate, warm, late-night",
          example: "Dm9, Em9, Cmaj9, Fmaj9",
        },
        {
          term: "The Gospel Chromatic Walkup",
          formula: "I → I6 → IV → #iv°7 → I6/4 → V7/ii → ii7 → V7",
          explanation:
            "Combines first inversion, chromatic passing diminished 7th, cadential 6/4, and secondary dominant into a soaring, vocal-like bass climb.",
          emotionalColor: "Uplifting, spiritual, soaring, soulful",
          example: "C → C/E → F → F#dim7 → C/G → A7 → Dm7 → G7",
        },
        {
          term: "The Backdoor Cadence",
          formula: "iv9 → bVII9 → Imaj9  [Bass: 4 → b7 → 1]",
          explanation:
            "Resolves to tonic from a whole step below (bVII9 → Imaj9) instead of from V7, delivering lush, non-harsh soul/jazz closure.",
          emotionalColor: "Floating, golden, nostalgic, hip-hop soul",
          example: "Fm9 → Bb9 → Cmaj9",
        },
        {
          term: "Chromatic Planing & Tritone Sub",
          formula: "iii9 → biii9 → ii9 → bII9 → Imaj9",
          explanation:
            "Slides a single lush m9 grip chromatically downward into a tritone-substituted dominant (bII9), creating an unbroken semitone bass descent into tonic.",
          emotionalColor: "Liquid, hypnotic, effortlessly sophisticated",
          example: "Em9 → Ebm9 → Dm9 → Db9 → Cmaj9",
        },
      ],
      tables: [
        {
          caption: "Neo-Soul, R&B & Gospel Harmonic Playbook (in C Major)",
          headers: ["Move", "Roman Numerals", "Concrete Symbols", "Bass & Voice-Leading Secret"],
          rows: [
            ["Gospel Walkup", "I → I6 → IV → #iv°7 → I6/4 → V7/ii → ii7 → V7", "C → C/E → F → F#dim7 → C/G → A7 → Dm7 → G7", "Bass climbs C→E→F→F#→G→A→D→G; unstoppable upward momentum"],
            ["Backdoor Cadence", "iv9 → bVII9 → Imaj9", "Fm9 → Bb9 → Cmaj9", "Bb9 shares upper structure with Fm6; Ab→G and F→E melt into Cmaj9"],
            ["Chromatic Planing", "iii9 → biii9 → ii9 → bII9 → Imaj9", "Em9 → Ebm9 → Dm9 → Db9 → Cmaj9", "Five-note chromatic bass glide E→Eb→D→Db→C with parallel upper voices"],
            ["Soulful Vm9→I9 Detour", "Imaj9 → Vm9 → I9 → IVmaj9", "Cmaj9 → Gm9 → C9 → Fmaj9", "Secondary ii–V into IV9 bathes the chorus in warm Stevie Wonder soul"],
          ],
        },
      ],
      examples: [
        {
          id: "ch12-ex10-gospel-walkup",
          title: "The Classic Gospel Walkup (I → I6 → IV → #iv°7 → I6/4 → V7/ii → ii7 → V7)",
          key: "C",
          mode: "major",
          tempoBpm: 86,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 2, note: "Bass: C" },
            { roman: "I6", symbol: "C/E", degree: "1", functionTag: "Soft Tonic", beats: 2, note: "Bass leaps up to E, aiming at F" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Pre-Dom", beats: 2, note: "Bass steps E→F" },
            { roman: "#iv°7", symbol: "F#dim7", degree: "chromatic", functionTag: "Passing Dim", beats: 2, note: "Bass climbs chromatically F→F#" },
            { roman: "I6/4", symbol: "C/G", degree: "5", functionTag: "Cadential 6/4", beats: 2, note: "Bass hits G; soaring gospel peak" },
            { roman: "V7/ii", symbol: "A7", degree: "chromatic", functionTag: "Sec. Dom", beats: 2, note: "Bass steps G→A; C# pulls to Dm7" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Pre-Dom", beats: 2, note: "Bass drops to D" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 2, note: "Bass hits G; ready to resolve back to C" },
          ],
          hookTheoryInsight:
            "Every two beats, the bass climbs higher up the ladder (`C → E → F → F# → G → A`) before cascading down a strong `Dm7 → G7 → C` turnaround. It is the musical equivalent of a choir standing up together.",
          voiceLeading:
            "Keep C5 singing across the first five chords (`C`, `C/E`, `F`, `F#dim7`, `C/G`), then step it up to C#5 on `A7` and resolve to D5 on `Dm7` and B4/C5 through `G7 → C`.",
          realSongs: [
            "Stevie Wonder — Isn't She Lovely (gospel-soul passing chords)",
            "Beyoncé — Love on Top (soaring gospel walkup architecture)",
            "Donnie Trumpet & The Social Experiment — Sunday Candy",
          ],
          guitarTip:
            "Fingerpick or hybrid-pick the bass line cleanly on strings 5 & 6: C (x32010) → C/E (032010) → F (133211) → F#dim7 (2x121x) → C/G (332010) → A7 (x02020) → Dm7 (xx0211) → G7 (320001).",
          pianoTip:
            "Play warm Hammond organ or gospel piano voicings—keep your right hand triads close around C4–G4 while your left hand walks the bass line firmly in octaves.",
        },
        {
          id: "ch12-ex11-neosoul-planing",
          title: "Neo-Soul Chromatic Planing & Tritone Sub (Em9 → Ebm9 → Dm9 → Db9 → Cmaj9)",
          key: "C",
          mode: "major",
          tempoBpm: 80,
          chords: [
            { roman: "iii9", symbol: "Em9", degree: "3", functionTag: "Lush Start", beats: 4, note: "Bass: E · F# on top shimmers" },
            { roman: "biii9", symbol: "Ebm9", degree: "chromatic", functionTag: "Planing Slide", beats: 2, note: "Exact same m9 shape dropped 1 semitone" },
            { roman: "ii9", symbol: "Dm9", degree: "2", functionTag: "Pre-Dom 9", beats: 2, note: "Bass lands on D; warm soul pocket" },
            { roman: "bII9", symbol: "Db9", degree: "chromatic", functionTag: "Tritone Sub", beats: 4, note: "Replaces G7; bass glides D→Db" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic Release", beats: 4, note: "Bass glides Db→C; velvety resolution" },
          ],
          hookTheoryInsight:
            "Because your right hand literally slides one grip down by half steps (`Em9 → Ebm9 → Dm9`), the ear accepts the completely non-diatonic `Ebm9` without blinking—it feels like stepping off a curb into warm water.",
          voiceLeading:
            "Bass descends chromatically E → Eb → D → Db → C. Notice how the guide tones of Db9 (F and Cb/B) are the *exact* tritone of G7 (B and F), so F resolves down a half step to E and B resolves up/stays as the major 7th of Cmaj9.",
          realSongs: [
            "D'Angelo — Untitled (How Does It Feel) (lush neo-soul planing)",
            "Daniel Caesar & H.E.R. — Best Part (extended R&B turnarounds)",
            "Jill Scott — Golden (chromatic neo-soul slides)",
          ],
          guitarTip:
            "Use the iconic neo-soul m9 grip on the A string: Em9 (x7577x) → slide down one fret to Ebm9 (x6466x) → slide down one fret to Dm9 (x5355x) → Db9 (x4344x) → Cmaj9 (x3243x). Add gentle hammer-ons on the B string!",
          pianoTip:
            "Play rootless Rhodes voicings in the right hand: G4–B4–D5–F#5 (Em9) → Gb4–Bb4–Db5–F5 (Ebm9) → F4–A4–C5–E5 (Dm9) → F4–Ab4–B4–Eb5 (Db9) → E4–G4–B4–D5 (Cmaj9).",
        },
        {
          id: "ch12-ex12-backdoor-soul",
          title: "Lush Backdoor Soul Loop (Imaj9 → Vm9 → I9 → IVmaj9 → iv9 → bVII9)",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic 9", beats: 4, note: "Warm home pocket" },
            { roman: "Vm9", symbol: "Gm9", degree: "chromatic", functionTag: "Sec. ii9", beats: 2, note: "Opens secondary ii–V to IV" },
            { roman: "I9", symbol: "C9", degree: "chromatic", functionTag: "V9/IV", beats: 2, note: "Smoothly pulls to Fmaj9" },
            { roman: "IVmaj9", symbol: "Fmaj9", degree: "4", functionTag: "Subdominant", beats: 4, note: "Golden soul arrival" },
            { roman: "iv9", symbol: "Fm9", degree: "chromatic", functionTag: "Backdoor iv9", beats: 2, note: "Darkens Fmaj9 into minor melancholy" },
            { roman: "bVII9", symbol: "Bb9", degree: "chromatic", functionTag: "Backdoor bVII9", beats: 2, note: "Floats up a whole step back into Cmaj9" },
          ],
          hookTheoryInsight:
            "This progression pairs two of soul music's warmest devices back to back: a secondary ii–V into IV (`Gm9 → C9 → Fmaj9`), followed immediately by a minor-iv backdoor cadence (`Fm9 → Bb9 → Cmaj9`). Zero harsh V7 chords—pure liquid silk.",
          voiceLeading:
            "Watch the top melody melt downward across the bridge: A (in Fmaj9) → Ab (in Fm9 and Bb9) → G (in Cmaj9), while E (in Fmaj9) → Eb (in Fm9) → D (in Bb9 and Cmaj9).",
          realSongs: [
            "Stevie Wonder — Overjoyed (lush secondary ii–V & backdoor motion)",
            "Silk Sonic — Leave the Door Open (70s soul/R&B backdoor warmth)",
            "Frank Ocean — Thinkin Bout You (extended R&B major/minor 9ths)",
          ],
          guitarTip:
            "Voicings on strings 6/5–4–3–2: Cmaj9 (x3243x) → Gm9 (3x3335 or x 10 8 10 10 x) → C9 (x3233x) → Fmaj9 (x8798x or 1x2213) → Fm9 (1x1113) → Bb9 (x10111).",
          pianoTip:
            "Keep your right hand glued around G4–A4–C5–D5–E5; when moving from Fmaj9 to Fm9 and Bb9, simply drop A4→Ab4 and E4→Eb4→D4 for effortless Rhodes voice leading.",
        },
      ],
      commonTraps: [
        "Playing every 9th chord in thick root-position low-register piano voicings: stacking 1–3–5–7–9 below Middle C turns velvety neo-soul into acoustic mud. Put the root in the left hand and the 3–5–7–9 upper structure in the right hand.",
        "Forcing a straight-eighth rock groove onto neo-soul harmony: these lush chords breathe best with behind-the-beat pocket, ghost notes, and subtle J Dilla / gospel swing.",
        "Over-using chromatic planing until the song loses its tonal center: always anchor your chromatic slides to a clear diatonic target like `ii9` or `Imaj9`.",
      ],
      songwritingMoves: [
        "Convert any plain pop ballad (`I → IV → iv → I`) into a lush R&B track by upgrading every chord to a 9th and inserting `bVII9` before the return home (`Cmaj9 → Fmaj9 → Fm9 → Bb9 → Cmaj9`).",
        "Add instant neo-soul swagger to a `iii → ii → V → I` turnaround by sliding chromatically through `biii9` and substituting `bII9` for `V` (`Em9 → Ebm9 → Dm9 → Db9 → Cmaj9`).",
        "Use the Gospel Walkup (`I → I6 → IV → #iv°7 → I6/4`) as an electrifying 2-bar bridge launch into your final chorus.",
      ],
    },
    {
      id: "ch12-sec05-film-ambient-prog",
      title: "Film Scoring, Ambient & Progressive Harmony",
      level: "Masterclass",
      hooktheoryRef: "Genre Playbooks — Film Scoring, Ambient & Prog",
      summary:
        "Step beyond functional pop cadences into widescreen storytelling: chromatic mediants for epic awe, Lydian float for magic, Phrygian ostinatos for dread, and orchestral pedal-point tension arcs.",
      deepDive: [
        "In film scoring, ambient music, and progressive rock, the goal is rarely a tidy 4-bar pop cadence—it is **world-building**. The most powerful tool for instant cinematic scale is the **Chromatic Mediant**: moving directly between two major (or two minor) chords whose roots are a major or minor 3rd apart, such as `C → Ab`, `C → Eb`, or `C → E`. Because the two chords do not belong to the same diatonic scale, yet share **one pivot common tone** (e.g., C in `C → Ab`, or G in `C → Eb`, or E in `C → E`), the ear experiences a breathtaking sense of teleportation—the exact harmonic engine behind John Williams, Hans Zimmer, Howard Shore, and Muse.",
        "When a scene calls for wonder, childhood nostalgia, or floating sci-fi magic, composers reach for **Lydian Levitation**: alternating tonic `I` with the bright major chord built on scale degree 2 (`I → II`, or over a tonic pedal, `Imaj7 → II/1`, e.g., `Cmaj7 → D/C`). Because the raised `#4` (`F#` in C Lydian) replaces the heavy downward pull of diatonic `F`, the progression never wants to collapse back to earth—it hovers in mid-air like the flying bicycles in *E.T.* or the ambient shimmer of Brian Eno and Sigur Rós.",
        "For thriller suspense, ancient mystery, or progressive-metal menace, flip to **Phrygian Dread**: anchoring a minor tonic against the major chord a single half step above it (`i → bII`, e.g., `Em → F` or over a pedal `Em → F/E`). That grinding semitone friction (`E` against `F`) creates immediate psychological claustrophobia. Pairing it with `bvii` (`Em → F → Dm → Em`) builds dark, ritualistic ostinatos that sustain tension for minutes without ever resolving.",
        "Finally, master the **Orchestral-Band Pedal Arc**. Great film cues (*Inception*'s 'Time', *Interstellar*) and progressive epics (Pink Floyd, Radiohead, Tool) often keep the harmony remarkably slow and elemental—repeating a 4-chord chromatic or minor cycle (`i → bVI → bIII → bVII`) or holding a subterranean tonic pedal—while manufacturing massive emotional climaxes through **register expansion** (adding sub-bass and high violins), **rhythmic subdivision** (whole notes → eighth-note ostinatos → pounding sixteenths), and **timbral layering**.",
      ],
      concepts: [
        {
          term: "Chromatic Mediants",
          formula: "I → bVI · I → bIII · I → III · I → VI (roots a 3rd apart)",
          explanation:
            "Links two chords of the same quality a 3rd apart via a single shared common tone while shifting the other two voices by half step, creating instant widescreen awe.",
          emotionalColor: "Epic, cosmic, heroic, otherworldly",
          example: "C → Ab → Eb → G (or Am → F#m)",
        },
        {
          term: "Lydian Levitation (I → II)",
          formula: "Imaj7 → II (or Imaj7 → II/1 pedal)",
          explanation:
            "Uses the raised #4 inside the major II chord to cancel downward harmonic gravity, producing weightless wonder and magic.",
          emotionalColor: "Magical, hopeful, weightless, sci-fi nostalgia",
          example: "Cmaj7 → D/C → Cmaj7 → D",
        },
        {
          term: "Phrygian Dread (i → bII)",
          formula: "i → bII (or i → bII/1 → bvii → i)",
          explanation:
            "Pits the minor tonic against a major chord just one semitone above it, generating dark, ancient, thriller-grade suspense.",
          emotionalColor: "Ominous, tense, exotic, subterranean",
          example: "Em → F/E → Dm → Em",
        },
        {
          term: "Pedal-Point & Dynamic Layering Arc",
          formula: "Static/slow harmony + expanding register & subdivision",
          explanation:
            "Lets a single slow harmonic cycle build an entire 3-minute climax by progressively adding low octaves, high strings, and faster rhythmic pulses.",
          emotionalColor: "Hypnotic, monumental, cathartic crescendo",
          example: "Hans Zimmer 'Time', Pink Floyd, Sigur Rós, Radiohead",
        },
      ],
      tables: [
        {
          caption: "Cinematic, Ambient & Progressive Mood Palette",
          headers: ["Mood / Scene", "Harmonic Device", "Concrete Symbols", "Acoustic Mechanism"],
          rows: [
            ["Epic Wonder / Heroism", "Chromatic Mediants", "C → Ab → Eb → G", "Single common tone pivot + dual half-step voice shifts"],
            ["Magic / Sci-Fi Float", "Lydian I → II", "Cmaj7 → D/C → Cmaj7 → D", "Raised #4 (F#) cancels downward subdominant gravity"],
            ["Thriller / Dark Mystery", "Phrygian i → bII", "Em → F/E → Dm → Em", "Half-step b2 (F→E) tension grinds above the minor root"],
            ["Tragic Monumental Build", "Slow Minor Cycle + Pedal", "Am → F → C → G (over slow crescendo)", "Simple harmonic floor lets orchestration & register carry the arc"],
          ],
        },
      ],
      examples: [
        {
          id: "ch12-ex13-chromatic-mediant-wonder",
          title: "Epic Chromatic Mediant Wonder (I → bVI → bIII → V)",
          key: "C",
          mode: "modal",
          tempoBpm: 72,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Heroic Home", beats: 4, note: "Pure, sunlit C major" },
            { roman: "bVI", symbol: "Ab", degree: "chromatic", functionTag: "Chrom. Mediant", beats: 4, note: "C stays glued as common tone; E→Eb, G→Ab!" },
            { roman: "bIII", symbol: "Eb", degree: "chromatic", functionTag: "Chrom. Mediant", beats: 4, note: "Eb & G pivot; vast cosmic expansion" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Dominant Pull", beats: 4, note: "G holds as pivot; B pulls triumphantly back to C" },
          ],
          hookTheoryInsight:
            "Watch how every single transition pivots on one shared note while the rest of the harmony warps into a new color universe (`C` pivots `C→Ab`, `Eb` pivots `Ab→Eb`, `G` pivots `Eb→G`). In just four chords, you get the sweeping scale of a movie trailer.",
          voiceLeading:
            "Keep the top voice sleek and minimal: C5 (in C) → C5 (in Ab) → Bb4 (in Eb) → B4 (in G) → C5 (back in C). That tiny upper-voice neighbor motion (`C → Bb → B → C`) makes massive chromatic leaps sound completely natural.",
          realSongs: [
            "John Williams — Star Wars / Superman (chromatic mediant fanfares)",
            "Howard Shore — The Lord of the Rings (Fellowship awe shifts)",
            "Muse — Knights of Cydonia (operatic chromatic mediants)",
          ],
          guitarTip:
            "Swell into each chord with a volume pedal or shimmer reverb: C (x32010) → Ab (466544) → Eb (x68886) → G (355433).",
          pianoTip:
            "Play wide, open orchestral left-hand octaves (C2–C3 → Ab1–Ab2 → Eb2–Eb3 → G1–G2) and hold your right-hand common tones smoothly with generous damper pedal.",
        },
        {
          id: "ch12-ex14-lydian-float",
          title: "Lydian Magic & Ambient Float (Imaj7 → II/1 → Imaj7 → II)",
          key: "C",
          mode: "lydian",
          tempoBpm: 82,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Lydian Home", beats: 4, note: "Shimmering open major 7th" },
            { roman: "II/1", symbol: "D/C", degree: "2", functionTag: "Lydian Pedal", beats: 4, note: "F# blooms over held C bass — pure levitation" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Lydian Home", beats: 4, note: "Exhales gently back into Cmaj7" },
            { roman: "II", symbol: "D", degree: "2", functionTag: "Lydian Lift", beats: 4, note: "Bass finally releases C→D, floating upward" },
          ],
          hookTheoryInsight:
            "Stacking a D major triad over a C bass (`D/C`) gives you C–D–F#–A—an instant `Cmaj13#11` sound using two simple chords! Because the F# never pulls downward like F natural, the music feels completely weightless.",
          voiceLeading:
            "Over a held C bass, E→F# and G→A glide upward in parallel and float back down (F#→E, A→G). When the bass finally steps up to D in Bar 4, the horizon opens wide.",
          realSongs: [
            "John Williams — Flying Theme from E.T. (Lydian magic)",
            "Fleetwood Mac — Dreams (two-chord Lydian float)",
            "Joe Satriani — Flying in a Blue Dream (Lydian guitar atmosphere)",
          ],
          guitarTip:
            "Play Cmaj7 (x32000) → D/C (x30232, letting the C bass ring under the open D chord) → Cmaj7 → D (xx0232). Add delay and ambient reverb.",
          pianoTip:
            "Hold a soft C2–C3 octave in the left hand while arpeggiating C4–E4–G4–B4 (Cmaj7) and D4–F#4–A4 (D/C) in the right hand like falling snow.",
        },
        {
          id: "ch12-ex15-phrygian-dread",
          title: "Phrygian Thriller & Prog Dread (i → bII/1 → bvii → i)",
          key: "E",
          mode: "phrygian",
          tempoBpm: 94,
          chords: [
            { roman: "i", symbol: "Em", degree: "1", functionTag: "Phrygian Home", beats: 4, note: "Dark, hollow minor foundation" },
            { roman: "bII/1", symbol: "F/E", degree: "chromatic", functionTag: "Phrygian bII", beats: 4, note: "F major grinds a half step over low E pedal" },
            { roman: "bvii", symbol: "Dm", degree: "7", functionTag: "Modal Tension", beats: 4, note: "Bass shifts down to D; shadows deepen" },
            { roman: "i", symbol: "Em", degree: "1", functionTag: "Dark Return", beats: 4, note: "Whole-step climb D→E back into dread" },
          ],
          hookTheoryInsight:
            "Notice how `F/E` creates an immediate, chilling tension—the ear feels the low E trying to hold its ground while the F major triad presses down on it from just one semitone above.",
          voiceLeading:
            "E holds as a dark bass drone across Bars 1–2 while B→C and G→A creep upward by step, then collapse onto Dm (`D–F–A`) before dragging back up to Em.",
          realSongs: [
            "Radiohead — Pyramid Song (Phrygian bII mystery)",
            "Jefferson Airplane — White Rabbit (Phrygian tension)",
            "Metallica — Wherever I May Roam (Phrygian heavy ostinato)",
          ],
          guitarTip:
            "Play open Em (022000), then slide your fingers up one fret while keeping the low E and high E strings open for a haunting F/E (033210), then Dm (xx0231) → Em.",
          pianoTip:
            "Pulse a quiet, ominous low E1–E2 ostinato in the left hand while rolling sparse, dry triads (E–G–B → F–A–C → D–F–A → E–G–B) in the middle register.",
        },
      ],
      commonTraps: [
        "Changing chords too fast during a chromatic mediant or Lydian cue: cinematic chords need space (4–8 beats per chord) so the listener can absorb the shift in color universe.",
        "Stacking muddy extensions onto Phrygian `i → bII` chords: the semitone rub between `E` and `F` is already intense—keep the voicings stark and open so the friction reads clearly.",
        "Relying only on chord changes for energy instead of arrangement arcs: in ambient and film scoring, dynamic swells, register shifts, and rhythmic layering carry half the emotional weight.",
      ],
      songwritingMoves: [
        "Turn a normal pop bridge into a jaw-dropping cinematic moment by leaping from your tonic `I` straight to `bVI` (`C → Ab`), holding it for two full bars, and sliding through `G` back into the final chorus.",
        "Use a two-chord Lydian pedal (`Cmaj7 → D/C`) as an atmospheric intro or outro to give your track a nostalgic, floating frame.",
        "Build a dark prog or alternative-rock verse on a hypnotic `Em → F/E` Phrygian ostinato, then break out into bright major chords for the chorus to maximize light-vs-shadow contrast.",
      ],
    },
  ],
  drills: [
    {
      title: "Drill 1: Engineer a Withheld-Tonic Pre-Chorus into a Chorus Explosion",
      prompt:
        "Load this 8-bar G major sequence into the Studio arrangement. Bars 1–4 (`Em → C → Am7 → D`) withhold the G tonic completely; Bars 5–8 (`G → D → Em → C`) unleash it. Write a quiet, stepwise melody for Bars 1–4 and leap up a 4th or 5th onto B4 or D5 right on Bar 5's G chord.",
      targetProgression: "Em C Am7 D G D Em C",
      checkYourself:
        "Can you feel the acoustic relief when G finally arrives on Bar 5? Does your melody's highest note align with the chorus launch rather than peaking too early in the pre-chorus?",
    },
    {
      title: "Drill 2: Combine Marunouchi Sadistic & the Royal Road (J-Pop Synthesis)",
      prompt:
        "Load this C major J-Pop chorus progression. Notice how Bars 1–4 use the slick urban Marunouchi turnaround (`Fmaj7 → E7 → Am7 → Gm7 → C7`) to slingshot right into the soaring Royal Road (`Fmaj7 → G7 → Em7 → Am7`).",
      targetProgression: "Fmaj7 E7 Am7 Gm7 C7 Fmaj7 G7 Em7 Am7",
      checkYourself:
        "Can you hear the chromatic pull of G#→A (`E7 → Am7`) and Bb→A (`Gm7 → C7 → Fmaj7`)? Try singing a bright, syncopated hook that targets E5 and C5 across the changes.",
    },
    {
      title: "Drill 3: Groove a Neo-Soul Planing & Backdoor Loop",
      prompt:
        "Load this C major Neo-Soul cycle at 78–84 BPM. Feel the liquid chromatic slide (`Em9 → Ebm9 → Dm9 → Db9 → Cmaj9`) resolve into a warm backdoor turnaround (`Fm9 → Bb9 → Cmaj9`).",
      targetProgression: "Em9 Ebm9 Dm9 Db9 Cmaj9 Fm9 Bb9 Cmaj9",
      checkYourself:
        "Do the upper voices glide smoothly downward in half steps during the planing section? Does the `Fm9 → Bb9 → Cmaj9` backdoor cadence feel noticeably softer and warmer than a standard `G7 → C`?",
    },
    {
      title: "Drill 4: Score a 4-Chord Cinematic Chromatic Mediant Cue",
      prompt:
        "Load this slow 4-chord chromatic mediant cycle (`C → Ab → Eb → G`) at 70 BPM. Give each chord 4–8 beats and improvise a soaring, sparse melody that leans on the shared common tones (`C`, `Eb`, `G`) across each chord change.",
      targetProgression: "C Ab Eb G",
      checkYourself:
        "Can you hold C across `C → Ab`, Eb across `Ab → Eb`, and G across `Eb → G` so the harmony morphs magically underneath a single sustained melodic note?",
    },
  ],
};
