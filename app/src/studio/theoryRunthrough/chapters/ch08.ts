import type { TheoryChapter } from "../types.ts";

export const chapter08: TheoryChapter = {
  id: "ch08-modulation",
  number: 8,
  title: "Modulation, Key Changes & Pivot Mechanics",
  subtitle: "How to relocate tonal gravity—from invisible diatonic pivots and parallel mode flips to stadium lifts, chromatic mediants, and Coltrane symmetry.",
  levelRange: "Hooktheory II → Masterclass",
  estimatedMinutes: 45,
  accentColor: "#9333ea",
  hooktheoryScope: "Hooktheory II · Ch. 10 + Advanced Key Architecture",
  overview:
    "Staying in one key for an entire song works when your groove, lyric, or arrangement carries the arc—but changing keys is the harmonic equivalent of cutting to a new camera lens or stepping from a dim hallway into open daylight. Great modulations never feel like random detours; they obey simple mechanics of shared chords, voice-leading gravity, held melody notes, or symmetrical reinterpretation. Master these five engines and you can steer a listener anywhere on the Circle of Fifths—smoothly when you want intimacy, dramatically when you want chills.",
  keyTakeaways: [
    "Tonicization briefly illuminates another chord with a secondary dominant; true modulation erases the old tonic and confirms a new home with a cadential progression (ii–V–I or IV–V–I).",
    "Diatonic pivot chords wear two Roman numerals at once (e.g., Am7 is vi7 in C and ii7 in G), letting you cross into closely related keys before the listener even notices the floor moved.",
    "Relative modulations (Am ↔ C) keep the exact same pitch set while shifting gravitational weight; parallel modulations (Am ↔ A) freeze the tonic note while flipping the emotional weather via their shared V7 chord.",
    "Direct ('truck driver') half-step and whole-step lifts spike vocal brightness for a final chorus, and inserting a 2-beat Vsus4 or V7 launchpad turns a jarring cliff-jump into an aerodynamic takeoff.",
    "Common-tone and chromatic mediant shifts hold a single melody note constant while teleporting the harmony a major or minor 3rd away—maximizing harmonic awe with minimal voice-leading motion.",
    "Enharmonic portals (dim7 and Ger+6 / bII7) re-spell one chord into distant keys, while Coltrane Changes cycle symmetrically through three major-third tonics (B → G → Eb → B) for kaleidoscopic jazz-pop bridges.",
  ],
  sections: [
    // =========================================================================
    // SECTION 1: TONICIZATION VS. TRUE MODULATION & DIATONIC PIVOT CHORDS
    // =========================================================================
    {
      id: "ch08-sec1-pivot-modulations",
      title: "Tonicization vs. True Modulation & Diatonic Pivot Chords",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 10",
      summary:
        "Learn the exact threshold where a passing secondary dominant becomes a genuine key change, and use dual-function diatonic pivot chords to glide seamlessly into neighboring keys.",
      deepDive: [
        "Every key feels like home because one pitch—the tonic—acts as the floor of gravitational rest. When you drop a secondary dominant like D7 (V7/V) into the key of C major and resolve it to G, your ear feels a quick flash of G-major sunlight, yet C remains the floor. That brief visit is tonicization: you borrowed an accidental (F#) to spotlight a diatonic chord, then immediately canceled it with F natural (usually by turning G into G7) to pull straight back to C.",
        "True modulation crosses a perceptual threshold: the old tonic stops feeling like home, and a new pitch claims the floor. A single accidental almost never accomplishes this on its own. To convince the listener's brain that gravity has moved, you must confirm the new key with its own cadential grammar—typically a ii–V–I or IV–V–I landing cleanly on a strong metrical downbeat, reinforced by the new leading tone resolving up a half step into the new tonic.",
        "The smoothest way to execute a true modulation is the diatonic pivot chord—a chord that exists naturally in both the outgoing key and the incoming key. Think of it as an undercover agent wearing two Roman numerals simultaneously. Moving from C major to G major, Am7 is vi7 in C and ii7 in G. On the downbeat of Am7, the listener still hears it as C major's relative minor; the very next chord (D7) retroactively rewrites Am7's identity as ii7 of G, launching a textbook ii7–V7–Imaj7 cadence into Gmaj7.",
        "Closely related keys—those sitting within one sharp or flat on the Circle of Fifths (for C major: G major, F major, A minor, E minor, and D minor)—share three to four diatonic triads. That abundance of shared chords is why diatonic pivot modulations are the secret weapon of classic Tin Pan Alley, Beatles, and Carole King bridges: you can travel to a fresh tonal center without a single awkward seam.",
      ],
      concepts: [
        {
          term: "Tonicization",
          formula: "I → V7/X → X → V7 → I",
          explanation:
            "A temporary, local emphasis on a non-tonic chord using its own dominant (or ii–V) without abandoning the home key. The home key's tritone quickly cancels the borrowed accidental.",
          emotionalColor: "Focused spotlight, momentary lift, conversational color",
          example: "In C major: C → Am7 → D7 → G7 → C (D7 briefly highlights G, then G7 snaps back to C).",
        },
        {
          term: "True Modulation",
          formula: "Old Key → [Pivot / Bridge] → New (ii–V–I or IV–V–I)",
          explanation:
            "A structural relocation of the tonal center where the new tonic is confirmed by a cadence and sustained long enough that returning to the original key would itself sound like a change.",
          emotionalColor: "New chapter, expanded horizon, structural arrival",
          example: "In C → G: C → Fmaj7 → Am7 (vi=ii) → D7 → Gmaj7 → Cmaj7 → D7 → G.",
        },
        {
          term: "Diatonic Pivot Chord",
          formula: "Shared chord = [Old Roman] / [New Roman]",
          explanation:
            "A triad or seventh chord diatonic to both the starting key and target key. The listener hears its old function on entry and reinterprets its new function once the new dominant arrives.",
          emotionalColor: "Seamless, liquid, effortless transition",
          example: "Am7 acts as vi7 in C major and ii7 in G major; Em7 acts as iii7 in C and vi7 in G.",
        },
        {
          term: "Cadential Confirmation",
          formula: "New Predominant (ii or IV) → New V7 → New I (on downbeat)",
          explanation:
            "The harmonic signature that locks in a new key. Without a strong V7 → I (ideally preceded by ii or IV), the ear treats the passage as an extended tonicization rather than a new home.",
          emotionalColor: "Grounded, decisive, unmistakably settled",
          example: "After pivoting to G via Am7 → D7 → Gmaj7, adding Cmaj7 → D7 → G seals G as home.",
        },
      ],
      tables: [
        {
          caption: "Diatonic Pivot Chord Matrix Starting from C Major",
          headers: ["Target Key", "Distance", "Best Pivot Chord", "Dual Function", "Confirming Cadence"],
          rows: [
            ["G major", "+1 sharp (up 5th)", "Am7 or Em7", "vi7 = ii7  |  iii7 = vi7", "Am7 → D7 → Gmaj7"],
            ["F major", "+1 flat (up 4th)", "C or Am7 or Dm7", "I = V  |  vi7 = iii7  |  ii7 = vi7", "Dm7 → Gm7 → C7 → Fmaj7"],
            ["D minor", "+1 flat (ii key)", "Dm7 or Fmaj7", "ii7 = i7  |  IVmaj7 = bIIImaj7", "Dm7 → Gm7 → A7 → Dm"],
            ["E minor", "+1 sharp (iii key)", "Em7 or Am7", "iii7 = i7  |  vi7 = iv7", "Am7 → B7 → Em"],
            ["A minor", "Relative (0 diff)", "Am7 or Dm7", "vi7 = i7  |  ii7 = iv7", "Dm7 → E7 → Am"],
          ],
        },
      ],
      examples: [
        {
          id: "ch08-ex1-tonicization-vs-mod",
          title: "Tonicization: Visiting G While Staying Home in C",
          key: "C",
          mode: "major",
          tempoBpm: 98,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Establishes C as home" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Prolong.", beats: 4, note: "Smooth step into relative minor" },
            { roman: "V7/V", symbol: "D7", degree: "chromatic", functionTag: "Sec. Dom", beats: 4, note: "F# pulls urgently toward G" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "F natural cancels F#, pulling back to C" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic", beats: 4, note: "Home never actually moved" },
          ],
          hookTheoryInsight:
            "Hear how D7 brightens the room with F#, hinting at G major—only for G7 to immediately introduce F natural on the next bar, collapsing the detour right back into C major. That single F# → F → E chromatic descent is the textbook sound of tonicization.",
          voiceLeading:
            "Follow the chromatic line inside the upper voices: G (5th of C) → G (7th of Am7) → F# (3rd of D7) → F (7th of G7) → E (3rd of C). No new key is confirmed because G immediately becomes a dominant 7th rather than a resting tonic.",
          realSongs: [
            "The Beatles — 'Eight Days a Week' (V/V tonicization inside the verse)",
            "Otis Redding — '(Sittin' On) The Dock of the Bay' (V/V chromatic lift that resolves back home)",
            "Elton John — 'Goodbye Yellow Brick Road' (fleeting secondary dominants before returning to F)",
          ],
          guitarTip:
            "Play open C → Am7 → D7 → G7 → C and listen closely to the 1st string: open E → E → F# (fret 2) → F (fret 1) → open E. That single-string line tells the whole story.",
          pianoTip:
            "Keep your right hand anchored around C–E–G, shifting just one finger down a half step at a time: G → F# (in D7) → F (in G7) → E (in C).",
        },
        {
          id: "ch08-ex2-diatonic-pivot-c-to-g",
          title: "True Diatonic Pivot: C Major → G Major (vi7 = ii7)",
          key: "C",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic (C)", beats: 4, note: "Home in C major" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Subdominant (C)", beats: 4, note: "Confirms F natural (still in C)" },
            { roman: "vi7 = ii7", symbol: "Am7", degree: "6", functionTag: "Pivot Chord", beats: 4, note: "Enters as vi7 of C; exits as ii7 of G" },
            { roman: "V7 (of G)", symbol: "D7", degree: "chromatic", functionTag: "New Dominant", beats: 4, note: "F# + C tritone locks onto G" },
            { roman: "Imaj7 (G)", symbol: "Gmaj7", degree: "5", functionTag: "New Tonic", beats: 4, note: "F# stays—G is now home!" },
            { roman: "IVmaj7 (G)", symbol: "Cmaj7", degree: "1", functionTag: "New Subdom.", beats: 4, note: "C now sounds like IV of G, not I" },
            { roman: "V7 (G)", symbol: "D7", degree: "chromatic", functionTag: "New Dominant", beats: 4, note: "Reinforces the new leading tone F#" },
            { roman: "I (G)", symbol: "G", degree: "5", functionTag: "Confirmed Tonic", beats: 4, note: "Modulation fully sealed" },
          ],
          hookTheoryInsight:
            "Unlike the tonicization above, Gmaj7 keeps F# alive instead of dropping to F natural. The moment Cmaj7 arrives afterward, your ear no longer hears C as home—it hears C as a warm, floating IV chord in G major.",
          voiceLeading:
            "Am7 (A–C–E–G) slides smoothly into D7 (D–F#–A–C) by holding A and C as common tones while G steps down to F#. Then D7 resolves to Gmaj7 by holding F# as the gleaming major 7th while C resolves down to B.",
          realSongs: [
            "The Carpenters — 'We've Only Just Begun' (silky diatonic pivots across sections)",
            "Billy Joel — 'Just the Way You Are' (bridge pivots cleanly into neighboring key centers)",
            "The Beach Boys — 'God Only Knows' (fluid pivot chords that blur key boundaries)",
          ],
          guitarTip:
            "Voice Am7 (x02010) → D7 (xx0212) → Gmaj7 (3x443x) so the top voice moves G → F# → F#, making the arrival of the new key sparkle.",
          pianoTip:
            "Play rootless right-hand voicings: Am7 (G–C–E) → D7 (F#–C–D) → Gmaj7 (F#–B–D). Notice how almost nothing moves except one finger per chord.",
        },
        {
          id: "ch08-ex3-subdominant-pivot-c-to-f",
          title: "Warm Subdominant Pivot: C Major → F Major (Bridge Lift)",
          key: "C",
          mode: "major",
          tempoBpm: 104,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Tonic (C)", beats: 4, note: "Home in C major" },
            { roman: "vi7 = iii7", symbol: "Am7", degree: "6", functionTag: "Pivot Chord", beats: 4, note: "Shared bridge between C and F" },
            { roman: "ii7 (F)", symbol: "Gm7", degree: "chromatic", functionTag: "New Predom.", beats: 4, note: "Bb enters softly, replacing B natural" },
            { roman: "V7 (F)", symbol: "C7", degree: "1", functionTag: "New Dominant", beats: 4, note: "Old tonic C becomes V7 of F" },
            { roman: "Imaj7 (F)", symbol: "Fmaj7", degree: "4", functionTag: "New Tonic", beats: 4, note: "Warm landing a fourth higher" },
            { roman: "IVmaj7 (F)", symbol: "Bbmaj7", degree: "chromatic", functionTag: "New Subdom.", beats: 4, note: "Bb confirms F major as the new floor" },
            { roman: "V7 (F)", symbol: "C7", degree: "1", functionTag: "New Dominant", beats: 4, note: "Second dominant push" },
            { roman: "I (F)", symbol: "F", degree: "4", functionTag: "Confirmed Tonic", beats: 4, note: "F major fully established" },
          ],
          hookTheoryInsight:
            "Modulating to the IV key (up a 4th / down a 5th) is the classic bridge move in pop and rock. Turning your old tonic C into C7 (by adding Bb) feels like exhaling—relaxing the tension into a warmer, deeper pocket.",
          voiceLeading:
            "In Am7 → Gm7 → C7 → Fmaj7, the bass walks stepwise down (A → G) before cycling in fifths (G → C → F). Meanwhile, the guide-tone Bb in Gm7 holds as the 7th of C7 and resolves down a half step to A (the 3rd of Fmaj7).",
          realSongs: [
            "The Beatles — 'I Want to Hold Your Hand' (bridge pivots from G major to C major via Dm7 → G7 → C)",
            "Queen — 'Bohemian Rhapsody' (ballad section pivots smoothly from Bb major to Eb major)",
            "Fleetwood Mac — 'Songbird' (warm subdominant bridge modulation)",
          ],
          guitarTip:
            "Use barre voicings on frets 5 and 3: Am7 (5x555x) → Gm7 (3x333x) → C7 (x35353) → Fmaj7 (1x221x) for an effortless downward neck glide.",
          pianoTip:
            "Notice how C major's bright B natural disappears the moment Gm7 introduces Bb. Emphasize that Bb → A resolution in the middle register so the listener feels the warmth.",
        },
      ],
      commonTraps: [
        "Stopping after a single V/X → X and calling it a modulation: if you don't confirm the new key with its own ii–V–I or IV–V–I, the ear snaps right back to the original tonic.",
        "Leaving the old key's defining accidental lingering in the melody (e.g., singing F natural after moving to G major), which blurs the new tonal center.",
        "Modulating too early in Verse 1 before the listener has even memorized where 'home' is—without an established home, a key change loses all emotional contrast.",
      ],
      songwritingMoves: [
        "Use a IV-key pivot (C → F via Gm7 → C7 → F) to launch a warm, reflective bridge, then turn F back into IV of C via G7 to return cleanly to the final chorus.",
        "Place your pivot chord (like Am7) at the tail end of a pre-chorus so the new dominant (D7) hits on the last bar before the chorus explodes into the brighter V key (G major).",
        "Double-check your melody on the confirming cadence: let the vocal sing the new leading tone resolving up a half step (e.g., F# → G) to lock the listener's ear instantly.",
      ],
    },

    // =========================================================================
    // SECTION 2: RELATIVE & PARALLEL MODULATIONS
    // =========================================================================
    {
      id: "ch08-sec2-relative-parallel",
      title: "Relative & Parallel Modulations",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 10",
      summary:
        "Master the two most emotionally potent section-to-section modulations in songwriting: pivoting between Major and Relative Minor, and flipping Major ↔ Parallel Minor over a pinned tonic.",
      deepDive: [
        "Relative modulation moves between a major key and its relative minor—for example, A minor and C major. Both keys share the exact same seven natural pitches and the exact same key signature. Because zero accidentals have to change, relative modulation feels organic and unforced, like rotating a photograph to see a different subject in the same room. In modern pop and rock, this is the go-to engine for turning a brooding minor verse into an anthemic major chorus.",
        "Because relative keys share every diatonic chord, the danger is ambiguity—if you drift lazily between Am and C, the listener can't tell which one is home. To make a relative modulation decisive, lean on each key's signature gravity: use V/vi (E7 → Am) to nail down A minor with its raised leading tone G#, and use F → G7 → C (or a bright bVII-style G → C) to swing gravity decisively back to C major.",
        "Parallel modulation is the mirror image: instead of keeping the same pitches and moving the tonic, you keep the exact same tonic note and change the mode (e.g., A minor ↔ A major, or C major ↔ C minor). Three scale degrees flip simultaneously—b3 ↔ 3, b6 ↔ 6, and b7 ↔ 7—changing the key signature by three sharps or flats in a single stroke. Psychologically, parallel modulation hits like sudden sunlight breaking through storm clouds (minor → major) or a happy memory turning bittersweet (major → minor).",
        "The architectural secret that makes parallel modulation effortless is the shared dominant chord. Both A minor (harmonic) and A major use the exact same V7 chord: E7 (E–G#–B–D). That means E7 is a universal two-way hinge—you can approach it from dark A minor (Am → F → E7) and resolve it straight into radiant A major, just as George Harrison did in 'While My Guitar Gently Weeps' and The Turtles did in 'Happy Together.'",
      ],
      concepts: [
        {
          term: "Relative Modulation",
          formula: "Minor Verse (i–bVII–bVI–V7) → Major Chorus (IV–V7–I)",
          explanation:
            "Shifting the tonal center between a major key and its relative minor (3 semitones apart) while keeping the same diatonic note pool.",
          emotionalColor: "Cathartic release, hope emerging from tension (minor → major), or introspective turn (major → minor)",
          example: "A minor verse (Am → G → F → E7) opening into a C major chorus (C → G → Am → F).",
        },
        {
          term: "Parallel Modulation",
          formula: "Minor (i, bVI, bVII) ↔ Major (I, IV, V) on the SAME root",
          explanation:
            "Changing mode between major and minor without moving the tonic note. Shifts the key signature by 3 accidentals while keeping the vocal anchor intact.",
          emotionalColor: "Instant emotional weather flip—euphoric breakthrough or sudden shadow",
          example: "The Beatles 'While My Guitar Gently Weeps' (Am verse → A major bridge) and The Turtles 'Happy Together' (F#m verse → F# major chorus).",
        },
        {
          term: "Shared-Dominant Hinge (V7)",
          formula: "i → bVI → V7 → I  (or I → IV → V7 → i)",
          explanation:
            "Using the V7 chord shared by parallel major and harmonic minor keys as a seamless pivot point to flip mode on the very next downbeat.",
          emotionalColor: "Inevitably dramatic, poised, cinematic reveal",
          example: "In A: Am → F → E7 → A (E7's G# resolves up to A while the chorus reveals C# instead of C).",
        },
        {
          term: "Deceptive-to-Relative Bridge",
          formula: "I → V7 → vi (= new i) → iv → V7/vi → vi",
          explanation:
            "Landing on a deceptive cadence (V → vi) and staying there, turning a brief surprise into a full relative-minor bridge.",
          emotionalColor: "Wistful, cinematic plot twist, intimate confession",
          example: "In C major: C → F → G7 → Am → Dm7 → E7 → Am.",
        },
      ],
      tables: [
        {
          caption: "Relative vs. Parallel Modulation at a Glance",
          headers: ["Dimension", "Relative Modulation (Am ↔ C)", "Parallel Modulation (Am ↔ A)"],
          rows: [
            ["Tonic Note", "Moves by 3 semitones (A ↔ C)", "Stays identical (A = A)"],
            ["Key Signature Change", "0 accidentals (same pitch set)", "3 accidentals (b3/b6/b7 ↔ 3/6/7)"],
            ["Primary Hinge Chord", "Shared IV/bVI (F) or V7/vi (E7)", "Shared Dominant V7 (E7)"],
            ["Emotional Effect", "Natural elevation / perspective shift", "Dramatic lighting & weather flip"],
            ["Iconic Songs", "Adele 'Rolling in the Deep', R.E.M. 'Losing My Religion'", "The Beatles 'While My Guitar Gently Weeps', The Turtles 'Happy Together'"],
          ],
        },
      ],
      examples: [
        {
          id: "ch08-ex4-relative-minor-to-major",
          title: "Relative Minor Verse → Relative Major Chorus (Am → C)",
          key: "A",
          mode: "minor",
          tempoBpm: 112,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Minor Tonic", beats: 4, note: "Brooding verse home" },
            { roman: "bVII", symbol: "G", degree: "7", functionTag: "Subtonic", beats: 4, note: "Natural minor descent" },
            { roman: "bVImaj7", symbol: "Fmaj7", degree: "6", functionTag: "Predominant", beats: 4, note: "Shared with C as IVmaj7" },
            { roman: "V7", symbol: "E7", degree: "5", functionTag: "Minor Dom.", beats: 4, note: "G# cements A minor" },
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Minor Tonic", beats: 4, note: "Verse resolves home" },
            { roman: "bVImaj7 = IVmaj7", symbol: "Fmaj7", degree: "6", functionTag: "Pivot Chord", beats: 4, note: "Pre-chorus pivot into C" },
            { roman: "V7 (of C)", symbol: "G7", degree: "7", functionTag: "Major Dom.", beats: 4, note: "B + F tritone points straight to C" },
            { roman: "I (C)", symbol: "C", degree: "3", functionTag: "New Major Tonic", beats: 4, note: "Chorus bursts into C major" },
          ],
          hookTheoryInsight:
            "Notice how Fmaj7 appears twice with two totally different jobs: the first time it heads to E7 to reinforce A minor; the second time it pivots to G7, swinging the exact same white-key scale straight into a triumphant C major chorus.",
          voiceLeading:
            "In bar 4, E7 introduces G# (leading tone to A). In bar 7, G7 restores G natural and pairs B with F—that tritone resolves inward (B → C, F → E) to make C major feel completely inevitable.",
          realSongs: [
            "Adele — 'Rolling in the Deep' (Cm verse surging into Eb major pre-chorus/chorus lift)",
            "Bruno Mars — 'Grenade' (Dm verse lifting into F major chorus)",
            "Survivor — 'Eye of the Tiger' (Cm verses opening into Eb major triumph)",
          ],
          guitarTip:
            "Play the Am verse with palm-muted eighth notes, then open up into full ringing strums on Fmaj7 → G7 → C so the dynamic lift matches the harmonic brightening.",
          pianoTip:
            "Keep the verse voicings compact around middle C; on G7 → C, jump the right hand up an octave to C–E–G to let the relative major chorus soar.",
        },
        {
          id: "ch08-ex5-parallel-minor-to-major",
          title: "Parallel Breakthrough: A Minor → A Major (Shared E7 Hinge)",
          key: "A",
          mode: "minor",
          tempoBpm: 116,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Minor Tonic", beats: 4, note: "Dark A minor verse" },
            { roman: "i4/2", symbol: "Am/G", degree: "1", functionTag: "Line Cliché", beats: 4, note: "Descending bass line" },
            { roman: "IV6 (Dorian)", symbol: "D/F#", degree: "4", functionTag: "Dorian Color", beats: 4, note: "Bass continues down to F#" },
            { roman: "bVI", symbol: "F", degree: "6", functionTag: "Submediant", beats: 4, note: "Bass lands on F natural" },
            { roman: "V7 (Shared)", symbol: "E7", degree: "5", functionTag: "Parallel Hinge", beats: 4, note: "Shared dominant of Am AND A" },
            { roman: "I (A Maj)", symbol: "A", degree: "1", functionTag: "Parallel Major", beats: 4, note: "C# enters—clouds part instantly!" },
            { roman: "iii7 (A Maj)", symbol: "C#m7", degree: "3", functionTag: "Mediant", beats: 4, note: "Confirms C# and G# in A major" },
            { roman: "IV → V7", symbol: "D", degree: "4", functionTag: "Subdominant", beats: 2, note: "Bright major IV" },
            { roman: "V7 (A Maj)", symbol: "E7", degree: "5", functionTag: "Dominant", beats: 2, note: "Ready to loop A or drop back to Am" },
          ],
          hookTheoryInsight:
            "This is the exact harmonic miracle behind 'While My Guitar Gently Weeps' and 'Happy Together.' Because the bass stays on A and E7 belongs equally to both modes, switching C natural to C# on the downbeat feels like throwing open blackout curtains.",
          voiceLeading:
            "The descending bass (A → G → F# → F → E) creates unstoppable forward momentum into E7. On the resolution to A major, G# rises a half step to A while D drops a half step to C#—introducing the major third smoothly by step.",
          realSongs: [
            "The Beatles — 'While My Guitar Gently Weeps' (Am verse → A major bridge via shared E7)",
            "The Turtles — 'Happy Together' (F#m verse → F# major chorus via shared C#7)",
            "The Beatles — 'Things We Said Today' (Am verse → A major bridge)",
          ],
          guitarTip:
            "Voice Am → Am/G → D/F# → F → E7 in open position so the low bass walk (A–G–F#–F–E) rings clearly, then strum a bright open A major (x02220) to make the C# on the B string shine.",
          pianoTip:
            "Hold A in your melody across the barline from E7 into A major, and let an inner voice move D → C# so the parallel major color blooms right underneath the vocal.",
        },
        {
          id: "ch08-ex6-parallel-major-to-minor",
          title: "Parallel Shadow: C Major → C Minor (Bittersweet Turn)",
          key: "C",
          mode: "major",
          tempoBpm: 88,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Major Tonic", beats: 4, note: "Sunny C major verse" },
            { roman: "iii7", symbol: "Em7", degree: "3", functionTag: "Mediant", beats: 4, note: "Gentle warmth" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Subdominant", beats: 4, note: "Classic major lift" },
            { roman: "V7 (Shared)", symbol: "G7", degree: "5", functionTag: "Parallel Hinge", beats: 4, note: "Dominant of both C and Cm" },
            { roman: "i (Cm)", symbol: "Cm", degree: "1", functionTag: "Parallel Minor", beats: 4, note: "Eb drops in—sudden shadow" },
            { roman: "bVImaj7", symbol: "Abmaj7", degree: "chromatic", functionTag: "Minor bVI", beats: 4, note: "Ab and Eb confirm C minor" },
            { roman: "iv7", symbol: "Fm7", degree: "chromatic", functionTag: "Minor iv", beats: 4, note: "Deepens the melancholic pull" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "Can resolve back to Cm or brighten to C" },
          ],
          hookTheoryInsight:
            "Flipping from major into parallel minor flips the emotional temperature from nostalgic warmth to sudden ache—perfect for a lyric twist where a happy memory reveals a hidden regret.",
          voiceLeading:
            "In G7 → Cm, B still resolves up a half step to C, while F drops a whole step to Eb instead of a half step to E. That single half-step difference (Eb vs. E) carries the entire emotional gut-punch.",
          realSongs: [
            "The Beatles — 'The Fool on the Hill' (D major verse → D minor chorus)",
            "The Beatles — 'Norwegian Wood' (E major/Mixolydian verse → E minor bridge)",
            "Radiohead — 'Paranoid Android' (dramatic parallel major/minor contrasts)",
          ],
          guitarTip:
            "Try this with a capo on fret 3 using A/Am shapes or play C → Em7 → F → G7 → Cm (x35543) → Abmaj7 (4x554x) → Fm7 (1x111x) → G7.",
          pianoTip:
            "Keep G ringing on top from G7 into Cm (C–Eb–G) and Abmaj7 (Ab–C–Eb–G) so the top pedal note glues the sudden minor shift together.",
        },
      ],
      commonTraps: [
        "Drifting between relative major and minor without using V7/vi (E7) or V7 (G7)—the listener loses track of whether the chorus actually modulated or just started on a different chord.",
        "Forgetting to update the vocal melody's 3rd and 6th degrees after a parallel flip (singing an accidental E natural over Cm or C natural over A major creates harsh unintended clashes).",
        "Overusing parallel major/minor flips every 4 bars—save the mode flip for a genuine section boundary (verse → chorus or verse → bridge) so it hits like a real narrative turn.",
      ],
      songwritingMoves: [
        "Write a moody minor verse, then hold your pre-chorus on the shared V7 chord for two full bars—on beat 1 of the chorus, resolve to the parallel major I for an unforgettable 'Happy Together' breakthrough.",
        "For an introspective bridge inside an upbeat major song, drop into the parallel minor (I → V7 → i → bVI → iv → V7), then resolve that final V7 right back into your sunny major chorus.",
        "In a relative minor-to-major chorus lift (Am → C), keep the bass quiet on the pivot bar (Fmaj7 → G7) and bring in the full drums on C so the tonal lift feels physically huge.",
      ],
    },

    // =========================================================================
    // SECTION 3: DIRECT ("TRUCK DRIVER") MODULATION & DOMINANT-PREPARED LIFTS
    // =========================================================================
    {
      id: "ch08-sec3-direct-key-lifts",
      title: "Direct ('Truck Driver') Modulation & Dominant-Prepared Key Lifts",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 10",
      summary:
        "Understand why shifting up a half step or whole step supercharges final choruses, how to avoid the 'cheesy karaoke' trap, and how a 2-beat Vsus4 or V7 turns a cliff-jump into a smooth launchpad.",
      deepDive: [
        "A direct modulation—also called a phrase modulation or, playfully, the 'truck driver's gear change'—shifts the entire song up by a half step (+1 semitone) or whole step (+2 semitones) right at a section boundary with no shared pivot chord. You finish Chorus 2 in C major, and on beat 1 of Chorus 3 you are suddenly in Db major or D major.",
        "Why does this move hit listeners so viscerally? Psychoacoustics and vocal physiology. Raising a familiar hook by 1 or 2 semitones forces the singer into a slightly higher, tighter register with brighter upper harmonics. The listener already knows the melody by heart, so hearing it pushed physically higher creates an immediate rush of adrenaline, urgency, and emotional climax.",
        "So why do some key lifts sound transcendent (Whitney Houston's 'I Will Always Love You', Beyoncé's 'Love on Top', Bon Jovi's 'Livin' on a Prayer') while others feel cheesy? Context and earnings. A key lift sounds gimmicky when a song hasn't earned it—when the arrangement is flat and the writer bolts on a +1 semitone shift as a lazy substitute for a bridge. It sounds thrilling when the lyric reaches an emotional peak, the drums/dynamics break and explode, or the lift itself becomes the playful musical thesis of the outro.",
        "If a raw, unprepared jump feels too abrupt, use a dominant-prepared key lift: insert just 2 to 4 beats of the new key's Vsus4 → V7 (or ii7 → V7) right before the new downbeat. Going from C major to Db major, dropping Absus4 → Ab7 at the end of the bridge gives the ear a half-second of intense magnetic pull straight into Db. Better yet, a minor-3rd lift (like Em → Gm in 'Livin' on a Prayer') can sneak in via D7—which starts as bVII in Em and morphs effortlessly into V7 of Gm!",
      ],
      concepts: [
        {
          term: "Direct (Phrase) Modulation",
          formula: "Old Key (End of Phrase) || New Key (+1 or +2 semitones)",
          explanation:
            "An abrupt key change at a section boundary with zero pivot chord. Relies on rhythmic break, vocal power, and familiar melody to carry the listener across the seam.",
          emotionalColor: "Electric jolt, heroic climax, sudden adrenaline rush",
          example: "Whitney Houston 'I Will Always Love You' (drum-hit silence before jumping A major → B major).",
        },
        {
          term: "Dominant-Prepared Key Lift",
          formula: "Old Key → [New Vsus4 → New V7] → New I",
          explanation:
            "Inserting the target key's dominant chord (often suspended first via Vsus4) for 2–4 beats right before the downbeat to turn a cliff-jump into an aerodynamic ramp.",
          emotionalColor: "Anthemic, soaring, smooth yet explosive",
          example: "C major → Absus4 → Ab7 → Db major (Ab7 pulls straight into Db).",
        },
        {
          term: "Staircase Modulation",
          formula: "Key → +1 → +1 → +1 → +1",
          explanation:
            "Stacking multiple consecutive half-step key lifts across repeating choruses, turning vocal ascent itself into the song's joyful climax.",
          emotionalColor: "Euphoric, ecstatic, celebratory escalation",
          example: "Beyoncé 'Love on Top' (climbs C → Db → D → Eb → E across four final choruses).",
        },
        {
          term: "Minor-3rd Rocket Lift",
          formula: "Old Minor Key → bVII (becomes New V7) → New Minor Key (+3 semitones)",
          explanation:
            "Leaping up a minor third by turning the old minor key's bVII chord into the new key's V7—creating a massive 3-semitone stadium lift with a hidden pivot.",
          emotionalColor: "Massive stadium energy, unstoppable surge",
          example: "Bon Jovi 'Livin' on a Prayer' (Em → Gm via D / D7).",
        },
      ],
      tables: [
        {
          caption: "Key-Lift Toolkit: Choosing Distance & Preparation",
          headers: ["Lift Type", "Interval", "Prep Chord", "Vibe / Best Use", "Iconic Examples"],
          rows: [
            ["Unprepared Half-Step", "+1 semitone", "None (drum break/stop)", "Sudden, raw vocal lift", "Michael Jackson 'Man in the Mirror' (G → Ab)"],
            ["Prepared Half-Step", "+1 semitone", "New Vsus4 → V7", "Polished pop/R&B climax", "Beyoncé 'Love on Top' (C → Db → D → Eb → E)"],
            ["Prepared Whole-Step", "+2 semitones", "New V7 (or ii7–V7)", "Bright, open, triumphant", "Taylor Swift 'Love Story' (D → E), Whitney Houston 'I Will Always Love You' (A → B)"],
            ["Minor-3rd Rocket", "+3 semitones", "Old bVII → New V7", "Arena-rock finale", "Bon Jovi 'Livin' on a Prayer' (Em → Gm)"],
          ],
        },
      ],
      examples: [
        {
          id: "ch08-ex7-prepared-half-step-lift",
          title: "Dominant-Prepared Half-Step Lift (C → Db via Absus4 → Ab7)",
          key: "C",
          mode: "major",
          tempoBpm: 94,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Chorus 2 in C major" },
            { roman: "V6", symbol: "G/B", degree: "5", functionTag: "Passing Bass", beats: 4, note: "Stepwise bass descent" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Submediant", beats: 4, note: "Warm inner pull" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Subdominant", beats: 4, note: "Building energy" },
            { roman: "V7 (Old)", symbol: "G7", degree: "5", functionTag: "Old Dom.", beats: 4, note: "Listener expects C..." },
            { roman: "Vsus4 (Db)", symbol: "Absus4", degree: "chromatic", functionTag: "Lift Ramp", beats: 2, note: "Bass slides up half step G → Ab!" },
            { roman: "V7 (Db)", symbol: "Ab7", degree: "chromatic", functionTag: "New Dom.", beats: 2, note: "C (3rd) + Gb (7th) lock onto Db" },
            { roman: "I (Db)", symbol: "Db", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "Final chorus erupts in Db!" },
            { roman: "V6 (Db)", symbol: "Ab/C", degree: "chromatic", functionTag: "New Passing", beats: 4, note: "Same hook, 1 semitone higher" },
            { roman: "vi7 (Db)", symbol: "Bbm7", degree: "chromatic", functionTag: "New vi7", beats: 4, note: "Vocals soar in brighter register" },
          ],
          hookTheoryInsight:
            "Watch what happens in bars 5–6: instead of resolving G7 to C, the bass slides up a single semitone from G to Ab while Absus4 holds Db in the upper voice. That half-step bass climb (G → Ab) feels like shifting into overdrive.",
          voiceLeading:
            "G7 (G–B–D–F) to Absus4 (Ab–Db–Eb) moves every voice cleanly up by a half step (G → Ab, D → Eb, B → C in Ab7). Then Ab7's C rises a half step to Db while Gb resolves down a half step to F.",
          realSongs: [
            "Beyoncé — 'Love on Top' (classic V7-prepared half-step staircase: C → Db → D → Eb → E)",
            "Michael Jackson — 'Man in the Mirror' (G → Ab gospel-choir climax)",
            "Barry Manilow — 'Mandy' / 90s R&B power ballads (Vsus4 → V7 half-step ramps)",
          ],
          guitarTip:
            "On guitar, a half-step lift means barre chords or a sliding capo move—try playing the C section open, then locking into barre shapes at fret 4 (Absus4 466644 → Ab7 464544 → Db x46664) for maximum punch.",
          pianoTip:
            "Hit Absus4 with a crisp left-hand octave on Ab and swell a cymbal/snare roll into beat 1 of Db so the preparation feels intentional and exhilarating.",
        },
        {
          id: "ch08-ex8-whole-step-lift",
          title: "Anthemic Whole-Step Lift (G → A via E7)",
          key: "G",
          mode: "major",
          tempoBpm: 118,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Chorus 2 in G major" },
            { roman: "V6", symbol: "D/F#", degree: "5", functionTag: "Passing Bass", beats: 4, note: "Classic pop descent" },
            { roman: "vi7", symbol: "Em7", degree: "6", functionTag: "Submediant", beats: 4, note: "Emotional core" },
            { roman: "IV", symbol: "C", degree: "4", functionTag: "Subdominant", beats: 4, note: "Pre-lift swell" },
            { roman: "V7 (G)", symbol: "D7", degree: "5", functionTag: "Old Dom.", beats: 4, note: "Expects G major" },
            { roman: "V7 (of A)", symbol: "E7", degree: "chromatic", functionTag: "Lift Dom.", beats: 4, note: "Whole-step climb D → E launches A" },
            { roman: "I (A)", symbol: "A", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "Bright, open whole-step arrival" },
            { roman: "V6 (A)", symbol: "E/G#", degree: "chromatic", functionTag: "New Passing", beats: 4, note: "Higher vocal sparkle" },
            { roman: "vi7 (A)", symbol: "F#m7", degree: "chromatic", functionTag: "New vi7", beats: 4, note: "New key fully locked" },
            { roman: "IV (A)", symbol: "D", degree: "4", functionTag: "New Subdom.", beats: 4, note: "Old V becomes new IV!" },
          ],
          hookTheoryInsight:
            "A whole-step lift (+2 semitones) often sounds cleaner and less 'strained' than a half-step lift, especially in guitar-driven pop and country, because it opens up bright open strings and lifts the chorus into a noticeably fresher color.",
          voiceLeading:
            "D7 → E7 is a bold whole-step climb, and notice the hidden common tone: D (the root of D7) stays right in place as the 7th of E7 before resolving down a half step to C# (the 3rd of A major)!",
          realSongs: [
            "Taylor Swift — 'Love Story' (D major → E major final chorus via B7)",
            "Whitney Houston — 'I Will Always Love You' (A major → B major whole-step climax)",
            "Kelly Clarkson — 'Since U Been Gone' / pop-rock whole-step lifts",
          ],
          guitarTip:
            "G → A is a guitarist's dream lift: you move from open G/D/Em/C straight into bright open A/E/F#m/D with zero awkward flat keys.",
          pianoTip:
            "Keep D ringing on top of both D7 and E7 so the listener's ear hears D resolve smoothly down to C# on the downbeat of A major.",
        },
        {
          id: "ch08-ex9-minor-third-rocket",
          title: "Arena-Rock Minor-3rd Rocket (Em → Gm via Shared D7)",
          key: "E",
          mode: "minor",
          tempoBpm: 123,
          chords: [
            { roman: "i", symbol: "Em", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Driving E minor chorus" },
            { roman: "bVI", symbol: "C", degree: "6", functionTag: "Submediant", beats: 4, note: "Anthemic rock lift" },
            { roman: "bVII", symbol: "D", degree: "7", functionTag: "Subtonic", beats: 4, note: "Classic rock bVI–bVII–i" },
            { roman: "i", symbol: "Em", degree: "1", functionTag: "Old Tonic", beats: 4, note: "One more time in Em" },
            { roman: "bVI", symbol: "C", degree: "6", functionTag: "Submediant", beats: 4, note: "Guitar solo / drum build" },
            { roman: "bVII = V7/Gm", symbol: "D7", degree: "7", functionTag: "Rocket Pivot", beats: 4, note: "D morphs from bVII of Em to V7 of Gm!" },
            { roman: "i (Gm)", symbol: "Gm", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "Explosive +3 semitone launch!" },
            { roman: "bVI (Gm)", symbol: "Eb", degree: "chromatic", functionTag: "New bVI", beats: 4, note: "Same progression, 3 frets higher" },
            { roman: "bVII (Gm)", symbol: "F", degree: "chromatic", functionTag: "New bVII", beats: 4, note: "Maximum vocal tension" },
            { roman: "i (Gm)", symbol: "Gm", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "Stadium finale" },
          ],
          hookTheoryInsight:
            "Bon Jovi's 'Livin' on a Prayer' proves that even a massive 3-semitone jump can feel completely natural when disguised inside a hidden pivot: D is already the bVII chord of E minor, so holding it and leaning on its dominant tension (D7) rockets straight into G minor.",
          voiceLeading:
            "In D7 → Gm, F# (the 3rd of D7) pulls up a half step to G while C (the 7th of D7) resolves down a whole step to Bb (the minor 3rd of Gm), locking in the new key immediately.",
          realSongs: [
            "Bon Jovi — 'Livin' on a Prayer' (Em → Gm final chorus rocket)",
            "Queen — 'Who Wants to Live Forever' (sweeping minor-3rd dramatic shifts)",
            "Iron Maiden / classic arena rock anthems using bVII → V7 minor-3rd lifts",
          ],
          guitarTip:
            "Ride eighth-note palm mutes on a D5/D7 chord while crescendoing into the Gm barre chord at fret 3—the physical jump up the neck amplifies the harmonic lift.",
          pianoTip:
            "Play heavy fifths in the left hand on D while stacking F#–A–C in the right hand; snap cleanly to G–Bb–D on beat 1 with full sustain.",
        },
      ],
      commonTraps: [
        "Key-lifting a chorus that already sits at the very top of your vocal range—if you strain uncomfortably on the lift, transpose the whole song down 1–2 semitones first so the final chorus lands in your sweet spot.",
        "Dropping a half-step lift with zero dynamic or rhythmic setup (no drum fill, no breath, no V7 ramp), which can sound like an accidental pitch glitch.",
        "Using a truck-driver lift as a crutch for a weak bridge: make sure your song already has a strong structural arc before adding the final-chorus boost.",
      ],
      songwritingMoves: [
        "Arrange the song 1–2 semitones lower than your maximum comfortable belt during Verses 1–2 so the final-chorus lift lands right in your vocal power zone.",
        "Insert a 2-beat silence or drum-only bar right before a direct key lift—briefly clearing the harmonic memory makes the higher key hit twice as hard.",
        "Try a Vsus4 → V7 ramp (e.g., G7 → Absus4 → Ab7 → Db) when you want a sleek, R&B/pop sheen rather than a raw rock cut.",
      ],
    },

    // =========================================================================
    // SECTION 4: COMMON-TONE & CHROMATIC MEDIANT MODULATIONS
    // =========================================================================
    {
      id: "ch08-sec4-common-tone-chromatic-mediant",
      title: "Common-Tone & Chromatic Mediant Modulations",
      level: "Advanced",
      hooktheoryRef: "Advanced Key Architecture",
      summary:
        "Freeze a single vocal or upper note while teleporting the harmony a major or minor third away—unlocking the awe-inspiring, cinematic key shifts of film scores, The Beatles, and Radiohead.",
      deepDive: [
        "If diatonic pivots are gentle highways and direct lifts are steep ramps, common-tone modulation is teleportation. The principle is disarmingly simple: hold ONE pitch completely still—usually the singer's sustained note or a ringing piano/guitar top note—while swapping out the chord underneath it for a distant key that also contains that exact pitch. Because the ear clings to the unbroken anchor note, your listener accepts a leap across 3 or 4 accidentals on the Circle of Fifths as pure magic.",
        "The richest engine for common-tone modulation is the chromatic mediant relationship: two chords of the same quality (both major, or both minor) whose roots lie a major 3rd (±4 semitones) or minor 3rd (±3 semitones) apart. From C major, the four major chromatic mediants are E major (+4), Ab major (-4), Eb major (+3), and A major (-3). Every single one of them shares exactly ONE common tone with C major while shifting the other two notes by crisp half steps or whole steps.",
        "Look at why the voice-leading feels so otherworldly: when C major (C–E–G) shifts to E major (E–G#–B), E stays completely frozen, G rises a half step to G#, and C drops a half step to B. Two voices peel apart in contrary half-step motion around a motionless center! Shift C major (C–E–G) to Ab major (Ab–C–Eb) and C stays frozen while E drops a half step to Eb and G rises a half step to Ab. Maximum harmonic distance, minimum physical motion.",
        "This is why film composers (John Williams, Hans Zimmer, Joe Hisaishi) and visionary songwriters (The Beatles in 'Something' and 'Here, There and Everywhere', David Bowie, Radiohead, Sufjan Stevens) reach for chromatic mediants whenever a song needs wonder, cosmic scale, fantasy, or surreal emotional gravity. Once you land on the chromatic mediant chord, follow it with its own IV–V–I or ii–V–I to turn a breathtaking color flash into a full modulation.",
      ],
      concepts: [
        {
          term: "Common-Tone Modulation",
          formula: "Hold 1 pitch constant → Re-harmonize it as Root, 3rd, or 5th of New Key",
          explanation:
            "Modulating to a distant key by sustaining a single shared pitch across the boundary so the ear experiences continuity despite a radical shift in tonal center.",
          emotionalColor: "Weightless, hypnotic, magical teleportation",
          example: "Singing and holding E over C major, then dropping A major or E major directly beneath that same E.",
        },
        {
          term: "Upper Chromatic Mediant",
          formula: "I → III (C → E) or I → bIII (C → Eb)",
          explanation:
            "Modulating up a major 3rd (+4 semitones) or minor 3rd (+3 semitones) to a chord of the same quality. Brightens the harmonic space dramatically.",
          emotionalColor: "Radiant awe, heroic lift, sudden epiphany",
          example: "C major → E major (holding E) or C major → Eb major (holding G).",
        },
        {
          term: "Lower Chromatic Mediant",
          formula: "I → bVI (C → Ab) or I → VI (C → A)",
          explanation:
            "Modulating down a major 3rd (-4 semitones) or minor 3rd (-3 semitones) to a chord of the same quality. Creates lush, wide-screen depth or warm surprise.",
          emotionalColor: "Lush, widescreen wonder, nostalgic grandeur (bVI) or sunlit warmth (VI)",
          example: "C major → Ab major (holding C) or C major → A major (holding E, as in 'Something').",
        },
        {
          term: "Re-Contextualized Vocal Anchor",
          formula: "Held Melody Note = Old Scale Degree → New Scale Degree",
          explanation:
            "Turning a phrase-ending vocal pitch into a brand-new harmonic degree (e.g., 3rd of C becomes 5th of A, or root of C becomes 3rd of Ab) to give the lyric a sudden emotional reframing.",
          emotionalColor: "Cinematic reveal, intimate goosebumps",
          example: "Hold C (root of C) and swell Abmaj7 underneath—that same C now glows as the major 3rd of Ab.",
        },
      ],
      tables: [
        {
          caption: "Common-Tone Chromatic Mediant Map from C Major (C–E–G)",
          headers: ["Target Key", "Interval", "Frozen Note", "Half-Step Voice Motion", "Emotional Color"],
          rows: [
            ["E major", "Up Major 3rd (+4)", "E (3rd → Root)", "C → B (-1), G → G# (+1)", "Radiant, transcendent, sunlit shock"],
            ["Ab major", "Down Major 3rd (-4)", "C (Root → 3rd)", "E → Eb (-1), G → Ab (+1)", "Widescreen awe, lush cinematic swell"],
            ["Eb major", "Up Minor 3rd (+3)", "G (5th → 3rd)", "C → Bb (-2), E → Eb (-1)", "Heroic, sweeping, adventurous"],
            ["A major", "Down Minor 3rd (-3)", "E (3rd → 5th)", "C → C# (+1), G → A (+2)", "Warm, glowing, Beatlesque bridge"],
            ["C# minor", "Up Minor 2nd (rel. of E)", "E (3rd → b3rd)", "C → C# (+1), G → G# (+1)", "Haunting, mysterious, dreamlike"],
          ],
        },
      ],
      examples: [
        {
          id: "ch08-ex10-common-tone-c-to-e",
          title: "Holding E to Teleport C Major → E Major (Upper Major 3rd)",
          key: "C",
          mode: "major",
          tempoBpm: 84,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Melody rests on E (3rd)" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Subdominant", beats: 4, note: "E rings as the gleaming maj7" },
            { roman: "V6", symbol: "G6", degree: "5", functionTag: "Dominant", beats: 4, note: "E still floats on top as the 6th" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Anchor Chord", beats: 4, note: "Hold E across the barline..." },
            { roman: "III = New I", symbol: "E", degree: "chromatic", functionTag: "Chromatic Mediant", beats: 4, note: "E is now Root! G→G#, C→B" },
            { roman: "IV (E)", symbol: "A", degree: "chromatic", functionTag: "New Subdom.", beats: 4, note: "E stays on top as 5th of A" },
            { roman: "V7 (E)", symbol: "B7", degree: "chromatic", functionTag: "New Dominant", beats: 4, note: "D# leading tone locks E major" },
            { roman: "I (E)", symbol: "E", degree: "chromatic", functionTag: "Confirmed Tonic", beats: 4, note: "4 sharps away—totally seamless" },
          ],
          hookTheoryInsight:
            "Jumping from C major (0 sharps) to E major (4 sharps) should feel jarring—yet because E stays frozen on top across all eight bars, your listener feels like the camera zoomed out from a bedroom to a mountain range.",
          voiceLeading:
            "Between C (C–E–G) and E (B–E–G#), E never moves, C slides down a semitone to B, and G slides up a semitone to G#. That symmetrical outward half-step wedge is one of the most gorgeous voice-leading moves in all of music.",
          realSongs: [
            "The Beatles — 'Something' (C major verse → A major bridge via held E common tone)",
            "David Bowie — 'Space Oddity' (lush chromatic mediant shifts for cosmic scale)",
            "Joe Hisaishi & John Williams film scores (major-third lifts for wonder and flight)",
          ],
          guitarTip:
            "Keep your high open E string ringing through every chord: C (x32010) → Fmaj7 (xx3210) → G6 (320000) → C → E (022100) → A (x02220) → B7 (x21202) → E.",
          pianoTip:
            "Sustain E5 with your pinky in the right hand while your thumb and middle finger execute the silky contrary motion: (C, G) → (B, G#).",
        },
        {
          id: "ch08-ex11-common-tone-c-to-ab",
          title: "Holding C to Drop C Major → Ab Major (Widescreen bVI Swell)",
          key: "C",
          mode: "major",
          tempoBpm: 78,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Home in C major" },
            { roman: "V6", symbol: "G/B", degree: "5", functionTag: "Passing", beats: 4, note: "Gentle descent" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Submediant", beats: 4, note: "C stays warm inside" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Anchor Chord", beats: 4, note: "Vocal sustains C (root)" },
            { roman: "bVImaj7 = New I", symbol: "Abmaj7", degree: "chromatic", functionTag: "Chromatic Mediant", beats: 4, note: "C becomes 3rd; G stays as maj7!" },
            { roman: "IV (Ab)", symbol: "Db", degree: "chromatic", functionTag: "New Subdom.", beats: 4, note: "Confirms Ab major's lush 4-flat palette" },
            { roman: "V7 (Ab)", symbol: "Eb7", degree: "chromatic", functionTag: "New Dominant", beats: 4, note: "G + Db tritone pulls to Ab" },
            { roman: "I (Ab)", symbol: "Ab", degree: "chromatic", functionTag: "Confirmed Tonic", beats: 4, note: "Deep, cinematic arrival" },
          ],
          hookTheoryInsight:
            "Using Abmaj7 instead of a plain Ab triad gives you TWO common tones with C major (both C and G!). Only E drops a half step to Eb while the bass falls a major third to Ab—producing instant goosebumps.",
          voiceLeading:
            "Compare C (C–E–G) to Abmaj7 (Ab–C–Eb–G): C and G stay completely glued in place, E slips down one semitone to Eb, and the bass drops C → Ab. Then Db → Eb7 → Ab confirms the 4-flat key cleanly.",
          realSongs: [
            "The Beatles — 'Here, There and Everywhere' (G major verse → Bb/Eb mediant bridge)",
            "Radiohead — 'Everything In Its Right Place' (hypnotic chromatic mediant color)",
            "Coldplay — 'Fix You' / modern indie-cinematic bridges using bVImaj7 lifts",
          ],
          guitarTip:
            "Voice C (x35553) → Abmaj7 (4x554x) so your ring and pinky fingers barely move on the D and G strings while the bass shifts from C to Ab.",
          pianoTip:
            "Play C–E–G in your right hand over C in the left; on bar 5, move only ONE right-hand finger (E → Eb) while your left hand drops to Ab. Hear how effortless the 4-flat teleport feels.",
        },
        {
          id: "ch08-ex12-common-tone-c-to-eb",
          title: "Holding G to Lift C Major → Eb Major (Heroic Minor-3rd Shift)",
          key: "C",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Melody highlights G (5th)" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Submediant", beats: 4, note: "G rings as the 7th" },
            { roman: "IVadd9", symbol: "Fadd9", degree: "4", functionTag: "Subdominant", beats: 4, note: "G floats as the add9" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Anchor Chord", beats: 4, note: "Sustain G on top..." },
            { roman: "bIII = New I", symbol: "Eb", degree: "chromatic", functionTag: "Chromatic Mediant", beats: 4, note: "G becomes the bright 3rd of Eb!" },
            { roman: "IV (Eb)", symbol: "Ab", degree: "chromatic", functionTag: "New Subdom.", beats: 4, note: "Locks in Eb major's 3 flats" },
            { roman: "V7 (Eb)", symbol: "Bb7", degree: "chromatic", functionTag: "New Dominant", beats: 4, note: "D + Ab tritone seals Eb" },
            { roman: "I (Eb)", symbol: "Eb", degree: "chromatic", functionTag: "Confirmed Tonic", beats: 4, note: "Heroic new center confirmed" },
          ],
          hookTheoryInsight:
            "Holding the 5th of your home key (G) and re-harmonizing it as the 3rd of Eb major lifts the emotional altitude without changing a single vocal pitch—giving you a bold, theatrical key change.",
          voiceLeading:
            "In C (C–E–G) → Eb (Bb–Eb–G), G stays anchored on top, E drops a half step to Eb, and C steps down to Bb. Following with Ab → Bb7 → Eb confirms the 3-flat key cleanly.",
          realSongs: [
            "Queen — 'We Are the Champions' (sweeping minor-3rd shifts between Cm, Eb, and F)",
            "Elton John — 'Someone Saved My Life Tonight' (theatrical mediant key architecture)",
            "The Beatles — 'Penny Lane' (effortless mediant & step-wise tonal shifts)",
          ],
          guitarTip:
            "Keep G ringing on the 1st string fret 3 across C (x32013) → Am7 (x02013) → Fadd9 (xx3213) → C → Eb (xx1343) for a chime-like pedal-tone modulation.",
          pianoTip:
            "Hold G4 in your right hand across bars 1–5; let the inner voices glide smoothly from (C, E) down to (Bb, Eb) on bar 5.",
        },
      ],
      commonTraps: [
        "Jumping to a chromatic mediant without holding a clear common tone in the melody or top voicing—without that audible glue, the shift can sound disconnected rather than magical.",
        "Forgetting how to get back home! After modulating down a major 3rd (C → Ab), remember you can return seamlessly via G7 (since Ab → G7 is a half-step descent, or Abmaj7 → Fm7 → G7 → C).",
        "Over-complicating the rhythm on the teleport bar: let the chromatic mediant breathe for a full 4 beats so the listener's ear can savor the new harmonic light.",
      ],
      songwritingMoves: [
        "Take the final sustained note of your chorus melody, check which two distant major keys contain that exact pitch as their 3rd or 5th, and start your bridge directly on that chord.",
        "Use C → Abmaj7 (two common tones!) whenever you want a chorus or bridge to suddenly feel ten times wider and more cinematic.",
        "Pair a chromatic mediant bridge (e.g., C → E) with a lyric about memory, escape, or revelation—the harmony physically enacts stepping into another world.",
      ],
    },

    // =========================================================================
    // SECTION 5: ENHARMONIC MODULATIONS (dim7 & Ger+6 / bII7) & COLTRANE CHANGES
    // =========================================================================
    {
      id: "ch08-sec5-enharmonic-coltrane",
      title: "Enharmonic Modulations (dim7 & Ger+6 / bII7) & Coltrane Changes",
      level: "Masterclass",
      hooktheoryRef: "Masterclass · Symmetric & Enharmonic Architecture",
      summary:
        "Unlock masterclass harmonic portals: re-spell diminished 7th and German Augmented 6th chords to jump anywhere on the Circle of Fifths, and harness John Coltrane's three-tonic major-third cycle.",
      deepDive: [
        "Enharmonic modulation is harmony's ultimate magic trick: you play a chord whose pitches remain 100% identical in sound, yet you mentally re-spell one or more notes to completely hijack where the chord resolves. Two symmetrical/enharmonic chords act as universal wormholes across all twelve keys: the fully diminished 7th chord (dim7) and the German Augmented 6th / dominant 7th twin (Ger+6 ↔ V7 / bII7).",
        "First, the dim7 wormhole: a diminished 7th chord (like Bdim7 = B–D–F–Ab) divides the 12-semitone octave into four identical minor thirds. Because it is completely symmetrical, there are only THREE unique dim7 pitch collections in all of music, and every note inside Bdim7 can act as a leading tone resolving up a half step: B → C, D → Eb, F → Gb, or Ab (re-spelled as G#) → A! That means a single Bdim7 chord is simultaneously vii°7 in four completely distant keys (C, Eb, Gb, and A—major or minor). Even wilder: lower ANY one note of a dim7 chord by a half step and it instantly becomes a V7 chord pointing to one of four keys.",
        "Second, the Ger+6 ↔ V7 (bII7) half-step warp: a German Augmented 6th chord in C major (Ab–C–Eb–F#) sounds completely identical on piano or guitar to Ab7 (Ab–C–Eb–Gb). In classical harmony, Ab and F# push outward by half steps to G (landing on C/G → G7 → C); in jazz, we call that exact move a tritone substitution (bII7 → I). Flip the direction and you get an astonishing modulation: play G7 (V7 of C), re-spell its F as E#, and resolve G → F# and E# → F# straight into B/F# → F#7 → B major! One single dominant 7th chord warps you cleanly into the key a half step below.",
        "Finally, John Coltrane's 'Giant Steps' (1959) turned chromatic mediant symmetry into a perpetual-motion modulation machine. Coltrane divided the octave into three equidistant tonal centers separated by major thirds—B, G, and Eb (which together spell an augmented triad!)—and preceded every arrival with its own dominant 7th (or ii–V): Bmaj7 → D7 → Gmaj7 → Bb7 → Ebmaj7 → F#7 → Bmaj7. While 'Giant Steps' runs at blistering bebop tempo, slowing Coltrane's three-tonic cycle down to a lush ballad or neo-soul groove gives songwriters a kaleidoscopic bridge that feels like orbiting a star and returning seamlessly to Earth.",
      ],
      concepts: [
        {
          term: "dim7 Four-Way Wormhole",
          formula: "Bdim7 (B–D–F–Ab) → C / Eb / Gb / A (major or minor)",
          explanation:
            "Because dim7 splits the octave into four equal minor thirds, any of its four notes can be treated as a leading tone resolving up a semitone—unlocking 4 distant keys from one chord.",
          emotionalColor: "Mysterious, noir, suspenseful, sleight-of-hand pivot",
          example: "C → Fmaj7 → Bdim7 (re-heard as G#dim7) → A major.",
        },
        {
          term: "Ger+6 ↔ V7 (bII7) Half-Step Warp",
          formula: "Old V7 (G7) re-spelled as Ger+6 → New I6/4 (B/F#) → New V7 (F#7) → New I (B)",
          explanation:
            "A dominant 7th chord and a German Augmented 6th chord are enharmonically identical. Reinterpreting a V7 as a Ger+6 (or vice versa) teleports you cleanly a half step away.",
          emotionalColor: "Luxurious, dramatic, classical-cinema plot twist",
          example: "C → Dm7 → G7 (re-spelled as Ger+6 of B) → B/F# → F#7 → B.",
        },
        {
          term: "Coltrane Changes (Three-Tonic Cycle)",
          formula: "Imaj7 (B) → V7/bVI (D7) → bVImaj7 (G) → V7/III (Bb7) → IIImaj7 (Eb) → V7/I (F#7) → Imaj7 (B)",
          explanation:
            "A symmetrical modulation engine cycling through three keys spaced a major 3rd apart (an augmented triangle), each preceded by its own dominant 7th or ii–V.",
          emotionalColor: "Kaleidoscopic, exhilarating, modernist, endlessly forward-moving",
          example: "John Coltrane 'Giant Steps' (B → G → Eb → B) and 'Countdown'.",
        },
        {
          term: "Drop-One-Note dim7 → V7 Trick",
          formula: "Lower ANY single note of Bdim7 by 1 semitone → Bb7, Db7, E7, or G7",
          explanation:
            "Lowering B→Bb gives Bb7 (→Eb); lowering D→Db gives Db7 (→Gb); lowering F→E gives E7 (→A); lowering Ab→G gives G7 (→C). The fastest voice-leading portal in music.",
          emotionalColor: "Velvet jazz-ballad elegance, effortless sophistication",
          example: "Bdim7 → E7 → Amaj7 (just one note, F, drops a half step to E!).",
        },
      ],
      tables: [
        {
          caption: "Complete Modulation Toolkit: Choosing the Right Engine for Your Song",
          headers: ["Method", "Smoothness", "Key Distance", "Core Mechanism", "Iconic Songs"],
          rows: [
            ["Diatonic Pivot", "Very Smooth", "Close (±1 sharp/flat)", "1 shared chord wears two Roman numerals (vi = ii)", "The Beatles 'I Want to Hold Your Hand', The Carpenters 'We've Only Just Begun'"],
            ["Relative Modulation", "Effortless", "0 accidentals (±3 semitones)", "Same notes; V/vi or IV–V–I shifts gravity", "Adele 'Rolling in the Deep', Bruno Mars 'Grenade'"],
            ["Parallel Modulation", "Dramatic / Grounded", "3 accidentals (same root)", "Shared V7 flips mode (Am ↔ A)", "The Beatles 'While My Guitar Gently Weeps', The Turtles 'Happy Together'"],
            ["Direct / Prepared Lift", "High-Energy Jolt", "+1, +2, or +3 semitones", "Phrase jump or 2-beat Vsus4 → V7 ramp", "Beyoncé 'Love on Top', Whitney Houston 'I Will Always Love You', Bon Jovi 'Livin' on a Prayer'"],
            ["Common-Tone / Mediant", "Magical / Cinematic", "Distant (±3 or ±4 semitones)", "Freeze 1 melody note; shift other voices by half steps", "The Beatles 'Something', David Bowie 'Space Oddity'"],
            ["Enharmonic (dim7 / Ger+6)", "Sleight-of-Hand", "Any distant key (±1, ±3, ±6)", "Re-spell one chord to hijack its resolution", "Stevie Wonder 'Lately', Queen 'Bohemian Rhapsody', Beethoven Op. 13"],
            ["Coltrane 3-Tonic Cycle", "Kaleidoscopic", "3 keys (-4 semitones each)", "Symmetric major-3rd tonics linked by V7s", "John Coltrane 'Giant Steps', 'Countdown', '26-2'"],
          ],
        },
        {
          caption: "One Chord (Bdim7 = B–D–F–Ab), Four Instant Key Destinations",
          headers: ["Re-Spelling", "Leading Tone", "Resolves Up 1/2 Step To", "Target Key", "Drop-1-Note V7 Alternative"],
          rows: [
            ["Bdim7 (B–D–F–Ab)", "B", "C", "C major / C minor", "Ab → G gives G7 → C"],
            ["Ddim7 (D–F–Ab–Cb)", "D", "Eb", "Eb major / Eb minor", "B → Bb gives Bb7 → Eb"],
            ["Fdim7 (F–Ab–Cb–Ebb)", "F", "Gb", "Gb major / F# minor", "D → Db gives Db7 → Gb"],
            ["G#dim7 (G#–B–D–F)", "G# (= Ab)", "A", "A major / A minor", "F → E gives E7 → A"],
          ],
        },
      ],
      examples: [
        {
          id: "ch08-ex13-dim7-wormhole",
          title: "The dim7 Wormhole: C Major → A Major via Bdim7 (= G#dim7)",
          key: "C",
          mode: "major",
          tempoBpm: 82,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Home in C major" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Subdominant", beats: 4, note: "Warm ballad motion" },
            { roman: "vii°7 = vii°7/A", symbol: "Bdim7", degree: "7", functionTag: "Enharmonic Portal", beats: 4, note: "B–D–F–Ab re-spelled as G#–B–D–F" },
            { roman: "V7 (A)", symbol: "E7", degree: "chromatic", functionTag: "Drop-1-Note Dom.", beats: 4, note: "Just F drops to E—instant E7!" },
            { roman: "Imaj7 (A)", symbol: "Amaj7", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "Lush landing 3 sharps away" },
            { roman: "IVmaj7 (A)", symbol: "Dmaj7", degree: "chromatic", functionTag: "New Subdom.", beats: 4, note: "Confirms A major" },
            { roman: "V7 (A)", symbol: "E7", degree: "chromatic", functionTag: "New Dominant", beats: 4, note: "Seals the new key" },
            { roman: "I (A)", symbol: "A", degree: "chromatic", functionTag: "Confirmed Tonic", beats: 4, note: "A major completely settled" },
          ],
          hookTheoryInsight:
            "Bdim7 enters sounding like a soulful passing chord heading back to C—then a single voice (F) drops one half step to E, revealing E7 and gliding straight into a shimmering Amaj7.",
          voiceLeading:
            "Compare Bdim7 (B–D–F–G#) with E7 (E–G#–B–D): three of the four notes are literally identical! Only F steps down a semitone to E, making the transition from C major to A major feel like warm silk.",
          realSongs: [
            "Stevie Wonder — 'Lately' (masterful diminished-7th enharmonic turns into distant keys)",
            "The Beatles — 'Till There Was You' / 'Michelle' (diminished chromatic pivots)",
            "Chopin & Schubert romantic ballads (classic dim7 enharmonic modulations)",
          ],
          guitarTip:
            "Fret Bdim7 (x2313x) and move your middle finger down one fret on the D string while releasing the bass to open E: instant E7 (020130) → Amaj7 (x02120).",
          pianoTip:
            "Hold B–D–G# in your right hand across bars 3 and 4; drop only F → E as your left hand lands on E. That single-note drop is pure magic.",
        },
        {
          id: "ch08-ex14-ger6-half-step-warp",
          title: "The Ger+6 ↔ V7 Half-Step Warp (C Major → B Major)",
          key: "C",
          mode: "major",
          tempoBpm: 76,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "Old Tonic", beats: 4, note: "Home in C major" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Submediant", beats: 4, note: "Classic ballad turn" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Sets up normal V7" },
            { roman: "V7 = Ger+6", symbol: "G7", degree: "5", functionTag: "Enharmonic Portal", beats: 4, note: "G–B–D–F re-heard as G–B–D–E#!" },
            { roman: "I6/4 (B)", symbol: "B/F#", degree: "chromatic", functionTag: "Cadential 6/4", beats: 4, note: "G→F# and E#→F# squeeze onto F#!" },
            { roman: "V7 (B)", symbol: "F#7", degree: "chromatic", functionTag: "New Dominant", beats: 4, note: "A# leading tone locks B major" },
            { roman: "I (B)", symbol: "B", degree: "chromatic", functionTag: "New Tonic", beats: 4, note: "5 sharps away—down a half step!" },
          ],
          hookTheoryInsight:
            "Your listener's brain is 100% braced for G7 to resolve to C major. Instead, G7 acts as the German Augmented 6th of B major, squeezing outward onto B/F# → F#7 → B. It feels like the floor gracefully sinking into a velvet secret room.",
          voiceLeading:
            "In G7 (G–B–D–F) → B/F# (F#–B–D#–F#): B stays as a common tone, D rises a half step to D#, G drops a half step to F#, and F (re-spelled as E#) rises a half step to F#. Every single moving voice travels by one semitone!",
          realSongs: [
            "Beethoven — Piano Sonata No. 8 'Pathétique' (signature Ger+6 ↔ V7 enharmonic warps)",
            "Queen — 'Bohemian Rhapsody' (theatrical enharmonic half-step pivots)",
            "Jazz ballads using bII7 tritone-sub pivots to slip smoothly down a half step",
          ],
          guitarTip:
            "Play G7 (3x343x) → B/F# (2x444x) → F#7 (2x232x) → B (x24442) and hear how the low bass slides G → F# while the upper voices blossom into B major.",
          pianoTip:
            "Voice G7 with G in the bass and B–D–F in the right hand; resolve cleanly to F# in the bass and B–D#–F# in the right hand—a textbook augmented-sixth expansion.",
        },
        {
          id: "ch08-ex15-coltrane-changes",
          title: "Coltrane Changes: Three-Tonic Major-Third Cycle (B → G → Eb → B)",
          key: "B",
          mode: "major",
          tempoBpm: 132,
          chords: [
            { roman: "Imaj7 (B)", symbol: "Bmaj7", degree: "1", functionTag: "Tonic #1 (B)", beats: 2, note: "Corner 1 of the augmented triangle" },
            { roman: "V7/G", symbol: "D7", degree: "chromatic", functionTag: "Dom. → G", beats: 2, note: "Prepares -4 semitone jump" },
            { roman: "Imaj7 (G)", symbol: "Gmaj7", degree: "chromatic", functionTag: "Tonic #2 (G)", beats: 2, note: "Corner 2 (-4 semitones)" },
            { roman: "V7/Eb", symbol: "Bb7", degree: "chromatic", functionTag: "Dom. → Eb", beats: 2, note: "Prepares next -4 jump" },
            { roman: "Imaj7 (Eb)", symbol: "Ebmaj7", degree: "chromatic", functionTag: "Tonic #3 (Eb)", beats: 4, note: "Corner 3 (-4 semitones) breathes" },
            { roman: "ii7 (G)", symbol: "Am7", degree: "chromatic", functionTag: "ii → G", beats: 2, note: "Smooth ii–V launch back up" },
            { roman: "V7 (G)", symbol: "D7", degree: "chromatic", functionTag: "V → G", beats: 2, note: "Pulls into Gmaj7" },
            { roman: "Imaj7 (G)", symbol: "Gmaj7", degree: "chromatic", functionTag: "Tonic #2 (G)", beats: 2, note: "Returns to Corner 2" },
            { roman: "V7/Eb", symbol: "Bb7", degree: "chromatic", functionTag: "Dom. → Eb", beats: 2, note: "Cycles to Corner 3" },
            { roman: "Imaj7 (Eb)", symbol: "Ebmaj7", degree: "chromatic", functionTag: "Tonic #3 (Eb)", beats: 2, note: "Corner 3" },
            { roman: "V7/B", symbol: "F#7", degree: "chromatic", functionTag: "Dom. → B", beats: 2, note: "Completes the 3-tonic circle" },
            { roman: "Imaj7 (B)", symbol: "Bmaj7", degree: "1", functionTag: "Tonic #1 (B)", beats: 4, note: "Full octave symmetry closed!" },
          ],
          hookTheoryInsight:
            "Even though B, G, and Eb are harmonically miles apart on the Circle of Fifths, their symmetrical spacing (-4, -4, -4 = -12 semitones) plus crisp V7 resolutions make the cycle feel like a sleek rollercoaster on precision rails.",
          voiceLeading:
            "Follow the guide-tone thread: D# (3rd of Bmaj7) drops to D (root of D7) → stays D (5th of Gmaj7) → stays D (3rd of Bb7) → resolves up to Eb (root of Ebmaj7). Slow this progression down to 72 BPM for an instant neo-soul or R&B bridge!",
          realSongs: [
            "John Coltrane — 'Giant Steps' (the original 3-tonic major-third masterpiece)",
            "John Coltrane — 'Countdown' (Coltrane changes superimposed over 'Tune Up')",
            "John Coltrane — '26-2' & modern neo-soul/jazz-pop bridges (Jacob Collier, Robert Glasper)",
          ],
          guitarTip:
            "Practice this at 70 BPM first using tight 4-string shell voicings on the middle strings (D–G–B–e) so your hand stays between frets 4 and 8 instead of leaping wildly across the neck.",
          pianoTip:
            "Play root + 7th or root + 3rd shells in the left hand and outline simple 1–2–3–5 digital patterns (B–C#–D#–F# → G–A–B–D → Eb–F–G–Bb) in the right hand to hear the three key centers lock in.",
        },
      ],
      commonTraps: [
        "Treating enharmonic modulations like party tricks at fast tempos—if you rush past a Bdim7 or Ger+6 portal in one beat, the listener misses the delicious moment of reinterpretation.",
        "Writing a busy, chromatic melody over Coltrane Changes: because the harmony is already moving through three distant keys, simple pentatonic or 1–2–3–5 melodic shapes sound far more memorable.",
        "Forgetting to confirm the destination key after an enharmonic jump—always give the new tonic a clean ii–V–I or IV–V–I so the magic trick lands on solid ground.",
      ],
      songwritingMoves: [
        "Slow Coltrane's Bmaj7 → D7 → Gmaj7 → Bb7 → Ebmaj7 down to a 74 BPM neo-soul ballad tempo—instant Frank Ocean / Robert Glasper sophistication for a 4-bar bridge.",
        "When you're stuck on a predictable V7 chord at the end of a verse (e.g., G7 in C), test resolving it as a Ger+6 into B/F# → F#7 → B for an unforgettable dark-cinema bridge.",
        "Drop a single dim7 chord between two sections and try lowering each of its four notes by one semitone to audition four completely different V7 doorways in ten seconds.",
      ],
    },
  ],
  drills: [
    {
      title: "Drill 1: Seamless Diatonic Pivot Bridge (C → G via vi7 = ii7)",
      prompt:
        "Load this 8-bar progression and loop it at 92 BPM. Sing or play the melody note F natural during bars 1–2 (C → Fmaj7), hold E over Am7 (the pivot), then raise F to F# on D7 and keep F# ringing on Gmaj7. Notice the exact beat where C stops feeling like home and G takes over.",
      targetProgression: "C Fmaj7 Am7 D7 Gmaj7 Cmaj7 D7 G",
      checkYourself:
        "Does Cmaj7 in bar 6 sound like a warm IV chord of G rather than a return to C? If yes, your ear has locked onto the new tonic.",
    },
    {
      title: "Drill 2: Parallel Minor-to-Major Breakthrough (Am → A)",
      prompt:
        "Play bars 1–4 softly as a moody A minor verse ending on the shared dominant E7, then burst into bars 5–8 in A major with stronger dynamics. Sing a melody that hits C natural in bar 1 and lifts proudly to C# in bar 5.",
      targetProgression: "Am G Fmaj7 E7 A C#m7 D E7",
      checkYourself:
        "Did you feel the emotional 'curtains opening' when E7 resolved to A major instead of Am? Try looping E7 at bar 8 back to Am to hear the parallel hinge work in both directions.",
    },
    {
      title: "Drill 3: Dominant-Prepared Half-Step Lift (C → Db)",
      prompt:
        "Play a classic C-major chorus ending on G7, then use Absus4 → Ab7 as a two-beat ramp into Db major. Sing a simple 4-note hook over C (E–G–A–G), then sing the exact same hook one semitone higher (F–Ab–Bb–Ab) over Db.",
      targetProgression: "C G/B Am7 F G7 Absus4 Ab7 Db",
      checkYourself:
        "Does the bass climb G → Ab → Db feel aerodynamic rather than abrupt? Try muting the drums on Absus4 → Ab7 for maximum pop-climax impact.",
    },
    {
      title: "Drill 4: Common-Tone Chromatic Mediant Teleport (C → Ab)",
      prompt:
        "Hold the pitch C continuously on piano, guitar, or voice across bars 4 and 5 as the harmony drops from C major straight into Abmaj7. Then let Db → Eb7 → Ab confirm the new 4-flat key.",
      targetProgression: "C G/B Am7 C Abmaj7 Db Eb7 Ab",
      checkYourself:
        "Can you hear your held note C transform from a grounded root (in C major) into a glowing, emotional major 3rd (in Abmaj7) without changing pitch?",
    },
  ],
};
