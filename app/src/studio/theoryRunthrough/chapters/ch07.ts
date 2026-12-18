import type { TheoryChapter } from "../types.ts";

export const chapter07: TheoryChapter = {
  id: "ch07-modes-scales",
  number: 7,
  title: "Modes, Melodic/Harmonic Minor & Exotic Scales",
  subtitle: "Mastering modal gravity, the brightness spectrum, jazz minor colors, flamenco fire, and upper-structure superimposition",
  levelRange: "Hooktheory II → Masterclass",
  estimatedMinutes: 50,
  accentColor: "#7c3aed",
  hooktheoryScope: "Hooktheory II · Ch. 9 + Modal Composition",
  overview:
    "Major and natural minor are only two colors on a vast harmonic spectrum. By shifting a single scale degree—or altering the symmetry of the octave itself—you unlock weightless Lydian wonder, swaggering Mixolydian rock, hypnotic Dorian grooves, ominous Phrygian tension, noir Melodic Minor sophistication, and the searing augmented-second drama of Harmonic Minor and Phrygian Dominant. This chapter teaches you how to establish modal centers that never collapse back into relative major, and how to deploy exotic and symmetric scales directly inside real songs.",
  keyTakeaways: [
    "Think in parallel, not relative: define every mode by how it alters major or minor from the same root (e.g., Dorian = natural minor + ♮6), never as 'C major starting on D'.",
    "Order the 7 diatonic modes by the Circle-of-Fifths brightness spectrum (Lydian → Ionian → Mixolydian → Dorian → Aeolian → Phrygian → Locrian): each step darker flattens exactly one pitch.",
    "Anchor modal gravity with pedal drones, tonic downbeats, and 2-chord vamps featuring the mode's characteristic note—and avoid V7 → I of the relative major, which instantly hijacks the tonal center.",
    "Jazz Melodic Minor (1 2 b3 4 5 6 7) is a one-note alteration of major that yields Lydian Dominant (for tritone subs and backdoor dominants) and the Altered scale (for maximum V7 tension).",
    "Harmonic Minor and Phrygian Dominant derive their unmistakable cinematic, metal, and flamenco bite from the 3-semitone augmented 2nd gap (b6 → 7 and b2 → 3).",
    "Symmetric scales (Whole-Tone, Octatonic/Diminished) suspend tonal gravity, while Pentatonic Superimposition turns simple 5-note shapes into effortless upper-structure jazz and neo-soul colors.",
  ],
  sections: [
    {
      id: "ch07-s1-brightness-spectrum",
      title: "The Brightness Spectrum of the 7 Diatonic Modes",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 9 (Modal Color & Tonal Center)",
      summary:
        "All seven diatonic modes form a single, ordered gradient from radiant Lydian to unstable Locrian—and the secret to using them is controlling tonal gravity so your ear stays locked on the modal tonic.",
      deepDive: [
        "Most musicians first meet modes through the 'relative' method—memorizing that D Dorian uses the white keys of C major starting on D. While that explains where the notes come from, it is a trap for songwriters. When you compose, your ear does not hear D Dorian as 'C major shifted sideways'; it hears D as home and compares every other pitch against D. Thinking in parallel—seeing D Dorian as D natural minor with a raised natural 6th (B♮ instead of Bb)—immediately hands you the mode's emotional lever: its single characteristic note.",
        "When you compare all seven diatonic modes from the same tonic (parallel comparison) and sort them from brightest to darkest, an astonishing mathematical symmetry appears. Starting from Lydian (1 2 3 #4 5 6 7) and flattening one scale degree at a time in Circle-of-Fifths order (4 → 7 → 3 → 6 → 2 → 5) generates every single diatonic mode in sequence: Lydian (#4) → Ionian (natural) → Mixolydian (b7) → Dorian (b3, b7) → Aeolian (b3, b6, b7) → Phrygian (b2, b3, b6, b7) → Locrian (b2, b3, b5, b6, b7). Every step downward lowers one note by a semitone, incrementally increasing downward melodic gravity and darkening the emotional hue.",
        "Because all seven modes of a parent scale share the exact same seven pitch classes, modal music lives in a constant tug-of-war with 'relative-major gravity.' Our ears are conditioned by centuries of functional harmony to hear the parent Ionian's tritone (scale degrees 4 and 7 of the relative major) resolve to its tonic. If you try to write in D Dorian and accidentally wander into G7 → C, the listener's brain immediately snaps to C major and D Dorian evaporates. To keep a mode alive, you must deliberately starve the relative major of its V7 → I cadence.",
        "Three structural techniques lock in a modal tonal center: (1) Pedal drones or ostinato bass lines that keep the modal tonic ringing underneath changing upper triads (like D/C over a C bass for C Lydian); (2) Characteristic-note cadences that pair the tonic chord directly with the chord containing the mode's signature altered pitch; and (3) Metric and harmonic-rhythm weighting—placing the modal tonic on bar 1, strong downbeats, and giving it at least half the harmonic real estate. Even ultra-dark Locrian, whose flattened 5th (b5) denies it a consonant tonic fifth, can hold a hypnotic tonal center when anchored by an unrelenting tonic pedal and riff-based movement.",
      ],
      concepts: [
        {
          term: "Parallel Mode Thinking",
          formula: "Same tonic root, altered scale degrees",
          explanation:
            "Compare every mode to Major (Ionian) or Natural Minor (Aeolian) on the same root. Dorian is minor + ♮6; Mixolydian is major + b7; Lydian is major + #4; Phrygian is minor + b2.",
          emotionalColor: "Immediate melodic clarity—you hear the exact note that creates the mood.",
          example: "In C: C Lydian raises F → F#; C Mixolydian lowers B → Bb; C Dorian lowers E → Eb and B → Bb while keeping A♮.",
        },
        {
          term: "The Brightness Spectrum",
          formula: "Lydian → Ionian → Mixolydian → Dorian → Aeolian → Phrygian → Locrian",
          explanation:
            "Ordering the 7 modes by descending Circle-of-Fifths flats (lowering 4, then 7, 3, 6, 2, 5). The top three have a major 3rd; the bottom four have a minor 3rd.",
          emotionalColor: "A continuous dimmer switch from euphoric/ethereal (Lydian) to ominous/unsettled (Locrian).",
          example: "Moving a chorus from Aeolian to Dorian (raising b6 → ♮6) lifts the emotional ceiling without leaving minor.",
        },
        {
          term: "Characteristic Note (Color Tone)",
          formula: "Lyd: #4 · Mix: b7 · Dor: ♮6 · Phr: b2 · Loc: b2 & b5",
          explanation:
            "The single scale degree that distinguishes a mode from standard Ionian or Aeolian. Your melody and signature non-tonic chord must spotlight this pitch.",
          emotionalColor: "The harmonic fingerprint that makes a listener feel the mode within two bars.",
          example: "F# over a C pedal immediately announces C Lydian; Bb over a C major triad announces C Mixolydian.",
        },
        {
          term: "Modal Pedal Drone",
          formula: "Static tonic bass under moving upper chords",
          explanation:
            "Holding the modal root in the bass while upper-structure triads shift above it forces every interval to be heard relative to that tonic, eliminating relative-major drift.",
          emotionalColor: "Hypnotic, cinematic, and rock-solid tonal anchoring.",
          example: "Cmaj7 → D/C (C Lydian) or Bm7b5 → C/B (B Locrian).",
        },
        {
          term: "Relative-Major Gravity Trap",
          formula: "Avoiding parent V7 → I (e.g., G7 → C inside D Dorian)",
          explanation:
            "Because the parent major's dominant-to-tonic tritone resolution is so psychologically strong, pairing those two chords in a modal piece pulls the floor out from under your modal tonic.",
          emotionalColor: "Accidental collapse from exotic/modal back into ordinary pop major.",
          example: "In E Phrygian, playing G7 → C erases E as home; stay anchored on Em ↔ F instead.",
        },
      ],
      tables: [
        {
          caption: "The 7 Diatonic Modes: Brightness Spectrum & Songwriting Blueprint (All in Parallel C)",
          headers: [
            "Mode (Bright → Dark)",
            "Formula (vs. Major)",
            "Color Note",
            "Tonic Chord",
            "Signature Vamp",
            "Emotional Color",
          ],
          rows: [
            ["Lydian", "1 2 3 #4 5 6 7", "#4 (F#)", "Cmaj7", "Cmaj7 → D/C", "Wonder, weightless, sci-fi, cinematic lift"],
            ["Ionian (Major)", "1 2 3 4 5 6 7", "♮4 & ♮7", "Cmaj7", "C → F → G → C", "Resolved, bright, grounded, classic pop"],
            ["Mixolydian", "1 2 3 4 5 6 b7", "b7 (Bb)", "C7 / C", "C → Bb → F → C", "Anthemic, swaggering, bluesy, open-road rock"],
            ["Dorian", "1 2 b3 4 5 6 b7", "♮6 (A♮)", "Cm7", "Cm7 → F7", "Cool, soulful, groovy, bittersweet yet hopeful"],
            ["Aeolian (Minor)", "1 2 b3 4 5 b6 b7", "b6 (Ab)", "Cm7", "Cm → Ab → Bb → Cm", "Tragic, introspective, dramatic, epic"],
            ["Phrygian", "1 b2 b3 4 5 b6 b7", "b2 (Db)", "Cm7", "Cm → Db", "Ominous, hypnotic, dark trap, metal, Andalusian"],
            ["Locrian", "1 b2 b3 4 b5 b6 b7", "b2 & b5 (Db, Gb)", "Cm7b5", "Cm7b5 → Db/C", "Unsettled, claustrophobic, suspenseful, dissonant"],
          ],
        },
      ],
      examples: [
        {
          id: "ch07-ex1-lydian-pedal",
          title: "Pedal-Anchored Lydian Shimmer",
          key: "C",
          mode: "lydian",
          tempoBpm: 92,
          chords: [
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Modal Tonic", beats: 4, note: "Establishes C major color cleanly" },
            { roman: "II/I", symbol: "D/C", degree: "2", functionTag: "Lydian Color", beats: 4, note: "F# (#4) gleams over the static C bass" },
            { roman: "iii7/I", symbol: "Em7/C", degree: "3", functionTag: "Lydian Lift", beats: 4, note: "Spells Cmaj9 without a 4th" },
            { roman: "II/I", symbol: "D/C", degree: "2", functionTag: "Lydian Color", beats: 4, note: "Hovers weightlessly before returning to Cmaj7" },
          ],
          hookTheoryInsight:
            "Holding C in the bass while the upper triad climbs from Cmaj7 to D major creates an unmistakable feeling of floating above the ground. Because the bass never moves to G, the ear never hears D as V/V—it hears F# purely as a glowing #4 color tone over C.",
          voiceLeading:
            "C stays locked as a bass pedal while the upper voices lift stepwise: E → F# (#4) → G and G → A (6) → B (7), then glide back down into Cmaj7.",
          realSongs: [
            "Joe Satriani — 'Flying in a Blue Dream' (C Lydian pedal hover)",
            "John Williams — 'E.T. Flying Theme' (Lydian #4 soaring intervals)",
            "Fleetwood Mac — 'Dreams' (Fmaj7 ↔ G Lydian float)",
          ],
          guitarTip:
            "Fret a Cmaj7 shape on the A string (x-3-2-0-0-0), then slide your upper fingers up two frets to x-3-4-2-3-2 (or play an open D triad while thumbing/ringing the C bass on the 5th string).",
          pianoTip:
            "Hold octave C's in the left hand with the sustain pedal lightly engaged; alternate a Cmaj7 voicing (E–G–B) with a root-position D triad (D–F#–A) in the right hand.",
        },
        {
          id: "ch07-ex2-locrian-pedal",
          title: "Locrian Pedal Suspense (Taming the b5)",
          key: "B",
          mode: "locrian",
          tempoBpm: 84,
          chords: [
            { roman: "iø7", symbol: "Bm7b5", degree: "1", functionTag: "Locrian Tonic", beats: 4, note: "F♮ (b5) creates an unstable, dark home" },
            { roman: "bII/i", symbol: "C/B", degree: "2", functionTag: "Phrygian/Locrian b2", beats: 4, note: "C♮ (b2) grinds a half step above the B pedal" },
            { roman: "iø7", symbol: "Bm7b5", degree: "1", functionTag: "Locrian Tonic", beats: 4, note: "Re-asserts B as the gravitational floor" },
            { roman: "biii/i", symbol: "Dm/B", degree: "3", functionTag: "Dark Tension", beats: 4, note: "Spells Bm7b5(add b3) with F♮ exposed on top" },
          ],
          hookTheoryInsight:
            "Locrian usually collapses into its relative major (C) the moment you leave the tonic chord. By clamping a relentless B bass pedal underneath C major and D minor upper triads, you trap the listener in B Locrian's claustrophobic half-step and tritone aura.",
          voiceLeading:
            "B remains immovable in the bass; above it, D–F–A shifts by semitone to C–E–G (creating a pungent b2 rub against B) and snaps back to D–F–A.",
          realSongs: [
            "Björk — 'Army of Me' (Locrian bass riff anchoring the entire verse)",
            "The Strokes — 'Juicebox' (Locrian b2 and b5 bassline grit)",
            "Metallica — 'Sad But True' (Locrian-inflected heavy riffing)",
          ],
          guitarTip:
            "Drop your low E or play a steady palm-muted open B / 7th-fret low-E pedal while jabbing the F♮ (tritone) and C♮ (b2) dyads on the D and G strings.",
          pianoTip:
            "Pulse a low B octave in the left hand in eighth notes; play sparse, dry triads (C–E–G and D–F–A) in the middle register without lush sustain pedal.",
        },
      ],
      commonTraps: [
        "Treating a mode as a scale fingering from its relative major, which makes your melodies accidentally emphasize the relative major's tonic triad (1–3–5 of Ionian) instead of the modal tonic.",
        "Using too many diatonic chords in a single loop—once you string 5 or 6 chords together, functional gravity takes over and the ear snaps back to major or natural minor.",
        "Forgetting to include the characteristic note in the harmony (e.g., playing only Dm7 → Am7 and calling it Dorian—without B♮, the ear defaults to plain Aeolian minor).",
      ],
      songwritingMoves: [
        "Contrast sections by sliding one notch along the Brightness Spectrum: write your verse in Aeolian (b6) and lift the chorus into Dorian (♮6) on the exact same root.",
        "Start any modal sketch with a single drone note on a synth pad or open guitar string, then improvise a 2-bar melody that repeatedly lands on the characteristic note before resolving to the tonic.",
        "Keep chord loops to 2 or 3 chords when writing modally so the color tone stays front and center.",
      ],
    },
    {
      id: "ch07-s2-modal-songwriting",
      title: "Writing Real Songs in Dorian, Mixolydian, Lydian & Phrygian",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory II · Ch. 9 (Signature Modal Vamps & Cadences)",
      summary:
        "Four modes power 95% of modal songwriting across rock, funk, R&B, film scores, and hip-hop—each built around a signature 2- or 3-chord vamp that locks in its mood instantly.",
      deepDive: [
        "While functional major and minor songs love 4-chord journeys (I–V–vi–IV or ii–V–I), modal songs thrive on compact, hypnotic 2-chord and 3-chord vamps. Why? Because every modal vamp is a two-part conversation: Chord A establishes the tonic center, and Chord B introduces the mode's characteristic note and then immediately yields back to Chord A. The moment you insert a V7 chord belonging to the relative major, you break that spell.",
        "Dorian (i7 → IV7) is the undisputed king of funk, neo-soul, classic rock jams, and bittersweet pop. Raising the 6th degree of natural minor transforms the normally tragic minor iv chord into a bright, soulful major IV (or funky IV7). That single chord flip—say, Dm7 moving to G7 instead of Gm7—injects sunlight and forward swagger into a minor groove without ever losing its cool, grounded edge. Add the bIII or bVII as passing chords (Dm7 → F → G → Dm7, or Bm → D → A → E) and you have an instant, timeless Dorian hook.",
        "Mixolydian (I → bVII → IV → I) is the backbone of classic rock, Britpop, folk-rock, and festival anthems. By flattening the 7th degree, Mixolydian eliminates the tight, classical leading tone of V → I and replaces it with the swaggering 'double-plagal' cadence: bVII falls a fourth to IV, which falls a fourth to I (like C → G → D in D Mixolydian). Because the bVII chord sits a whole step below the tonic, it creates an open, defiant, road-trip warmth that feels both triumphant and relaxed.",
        "Lydian (I → II/I) and Phrygian (i → bII) sit at opposite poles of the emotional spectrum. Lydian's major II chord a whole step above the tonic sounds like weightless wonder, nostalgia, or cosmic awe; just beware of resolving II → V → I, which turns it into a standard secondary dominant (V/V) instead of modal Lydian. Phrygian's major bII chord a single half step above a minor tonic delivers instant menace, hypnotic dark-trap grit, and Spanish/metal tension—the b2 wants to fall straight down by semitone onto the tonic root like a guillotine.",
      ],
      concepts: [
        {
          term: "Dorian Vamp (i7 → IV7)",
          formula: "i7 → IV7 (highlights ♮6 as the 3rd of IV7)",
          explanation:
            "The signature two-chord oscillation of Dorian. The raised 6th sits right in the spotlight as the major 3rd of the IV chord, brightening a minor groove.",
          emotionalColor: "Cool, hypnotic, groovy, bittersweet optimism.",
          example: "Dm7 → G7 ('Oye Como Va', 'Breathe', 'Evil Ways').",
        },
        {
          term: "Mixolydian Double-Plagal Cadence",
          formula: "I → bVII → IV → I (or bVII → IV → I)",
          explanation:
            "Replaces the classical V → I authentic cadence with two consecutive fourth-falls (bVII → IV → I), spotlighting the b7 color tone without leading-tone urgency.",
          emotionalColor: "Anthemic, confident, earthy, stadium-ready rock.",
          example: "D → C → G → D ('Sweet Child o' Mine' verse/outro, 'Sweet Home Alabama' feel).",
        },
        {
          term: "Lydian Hover (I → II)",
          formula: "Imaj7 → II (or II/I)",
          explanation:
            "Alternating the tonic major chord with the major triad a whole step above it. The #4 appears as the bright major 3rd of the II chord.",
          emotionalColor: "Dreamy, cinematic, floating, nostalgic wonder.",
          example: "Fmaj7 → G ('Dreams' chorus lift, 'Freewill' intro).",
        },
        {
          term: "Phrygian Half-Step Cadence",
          formula: "i → bII (or i → bII → bIII → bII)",
          explanation:
            "Pits the minor tonic directly against the major triad a semitone above it. The b2 resolves downward by half step to 1.",
          emotionalColor: "Ominous, seductive, fierce, Andalusian or dark-trap tension.",
          example: "Em → F → G → F ('White Rabbit' vibe, heavy metal & dark hip-hop).",
        },
      ],
      examples: [
        {
          id: "ch07-ex3-dorian-vamp",
          title: "Signature Dorian Groove (i7 → IV7)",
          key: "D",
          mode: "dorian",
          tempoBpm: 108,
          chords: [
            { roman: "i7", symbol: "Dm7", degree: "1", functionTag: "Dorian Tonic", beats: 4, note: "Minor tonic establishes a dark, steady pocket" },
            { roman: "IV7", symbol: "G7", degree: "4", functionTag: "Dorian Lift (♮6)", beats: 4, note: "B♮ (the 3rd of G7) is D Dorian's raised 6th" },
            { roman: "i9", symbol: "Dm9", degree: "1", functionTag: "Dorian Tonic", beats: 4, note: "Adds E (9th) for sleek neo-soul sheen" },
            { roman: "IV9", symbol: "G9", degree: "4", functionTag: "Dorian Lift (♮6)", beats: 4, note: "A (9th of G9) shares a common tone with Dm9" },
          ],
          hookTheoryInsight:
            "Notice that G7 never resolves to C major! By sending G7 straight back to Dm7, we disarm its relative-major dominant pull and turn its major 3rd (B♮) into a recurring burst of warm Dorian sunlight inside a minor groove.",
          voiceLeading:
            "The guide tones glide by half step: C (b7 of Dm7) drops a semitone to B♮ (3rd of G7), while F (b3 of Dm7) stays glued as a common tone (b7 of G7) before B♮ lifts right back to C.",
          realSongs: [
            "Santana — 'Oye Como Va' (Am7 → D7 Dorian vamp)",
            "Pink Floyd — 'Breathe' (Em7 → A7 Dorian shimmer)",
            "Daft Punk — 'Get Lucky' (Bm7 → D → F#m7 → E Dorian loop)",
            "Chris Isaak — 'Wicked Game' (Bm → A → E Dorian melancholy)",
          ],
          guitarTip:
            "Play Dm7 at the 5th fret (x-5-7-5-6-5) and shift just two fingers to G9 (x-5-5-4-6-5 or 3-x-3-4-3-5) so the C → B♮ voice-leading line rings clearly on the G string.",
          pianoTip:
            "Voice Dm7 as D in the bass with F–A–C–E in the right hand; move only C → B (giving F–A–B–E, a lush rootless G13/G9 color) over a G bass.",
        },
        {
          id: "ch07-ex4-mixolydian-anthem",
          title: "Anthemic Mixolydian Double-Plagal",
          key: "D",
          mode: "mixolydian",
          tempoBpm: 118,
          chords: [
            { roman: "I", symbol: "D", degree: "1", functionTag: "Mixolydian Tonic", beats: 4, note: "Bright, open major home base" },
            { roman: "bVII", symbol: "C", degree: "7", functionTag: "Mixolydian Color (b7)", beats: 4, note: "C♮ replaces C# for instant rock swagger" },
            { roman: "IV", symbol: "G", degree: "4", functionTag: "Plagal Bridge", beats: 4, note: "Softens the return via a fourth-fall from C" },
            { roman: "I", symbol: "D", degree: "1", functionTag: "Mixolydian Tonic", beats: 4, note: "Plagal resolution (IV → I) without a leading tone" },
          ],
          hookTheoryInsight:
            "This progression feels unstoppable because it loops through two consecutive plagal falls (C → G and G → D). Because C♮ sits a full whole step below D, the cadence feels wide-open and defiant rather than tightly buttoned-up like A7 → D.",
          voiceLeading:
            "A crisp descending line moves through the inner voices: D (root) → C♮ (b7) → B (3rd of G) → A (5th of D), while D or G acts as a ringing pedal anchor.",
          realSongs: [
            "Guns N' Roses — 'Sweet Child o' Mine' (D → C → G → D)",
            "The Beatles — 'Hey Jude' outro (F → Eb → Bb → F Mixolydian anthem)",
            "The Rolling Stones — 'Sympathy for the Devil' (E → D → A → E)",
            "Coldplay — 'Clocks' (Eb → Bbm → Fm Mixolydian-tinged loop)",
          ],
          guitarTip:
            "Keep your ring finger planted on the D note (3rd fret of the B string) across all three chords—open D, Cadd9 (x-3-2-0-3-x), and G (3-2-0-0-3-3)—to glue the vamp with a ringing tonic drone.",
          pianoTip:
            "Play open fifths in the left hand (D–A, C–G, G–D) while keeping D on top of every right-hand inversion for arena-rock shimmer.",
        },
        {
          id: "ch07-ex5-phrygian-prowl",
          title: "Hypnotic Phrygian Half-Step Prowl",
          key: "E",
          mode: "phrygian",
          tempoBpm: 96,
          chords: [
            { roman: "i", symbol: "Em", degree: "1", functionTag: "Phrygian Tonic", beats: 4, note: "Dark, grounded minor home" },
            { roman: "bII", symbol: "F", degree: "2", functionTag: "Phrygian Color (b2)", beats: 4, note: "F♮ sits a razor-sharp semitone above E" },
            { roman: "bIII", symbol: "G", degree: "3", functionTag: "Peak Lift", beats: 4, note: "Brief melodic climb before falling back" },
            { roman: "bII", symbol: "F", degree: "2", functionTag: "Phrygian Cadence", beats: 4, note: "Pulls downward by half step straight into Em" },
          ],
          hookTheoryInsight:
            "Where major and minor keys resolve upward by half step (7 → 1), Phrygian flips gravity upside down and resolves downward by half step (b2 → 1). That F → Em drop feels menacing, seductive, and ancient all at once.",
          voiceLeading:
            "Every voice in F major slides down by a semitone or whole step into Em: F → E (half step), C → B (half step!), and A → G (whole step)—a double semitone resolution.",
          realSongs: [
            "Jefferson Airplane — 'White Rabbit' (F# → G Phrygian crawl)",
            "Metallica — 'Wherever I May Roam' (E Phrygian main riff)",
            "Pink Floyd — 'Set the Controls for the Heart of the Sun' (E Phrygian mystique)",
            "Kendrick Lamar — 'HUMBLE.' (F# Phrygian dark-trap bass/piano motif)",
          ],
          guitarTip:
            "Play an open Em chord (0-2-2-0-0-0), then slide the exact bar-less shape up one fret keeping the open high E and B strings ringing (0-3-3-2-0-0, an Fmaj7#11/E sound) for instant Spanish/cinematic Phrygian drama.",
          pianoTip:
            "Keep a low E pulsing in the left hand; move an E–G–B triad up one white key to F–A–C, then up to G–B–D and back to F–A–C before snapping down to E–G–B.",
        },
      ],
      commonTraps: [
        "Inserting a V7 of the relative major (like G7 → C in D Dorian, or G7 → C in E Phrygian)—one bar of that cadence resets the listener's ear to C major and ruins the modal vibe.",
        "Resolving Lydian's II chord to V (e.g., D → G → C in C Lydian): the moment D moves to G, the ear hears D as V/V in C major instead of a hovering Lydian II chord.",
        "Using a plain minor v chord in Mixolydian and then resolving it to I without featuring bVII—it can sound ambiguous or weakly functional unless bVII anchors the groove.",
      ],
      songwritingMoves: [
        "Borrow a single modal vamp for your bridge or pre-chorus: switching from a standard major verse into a 4-bar Dorian or Mixolydian vamp refreshes the track without changing keys.",
        "In Dorian, try a 3-chord turnaround (i7 → bIII → IV7 → i7, e.g. Dm7 → F → G7 → Dm7) to add melodic motion while keeping the relative major C chord completely absent.",
        "In Phrygian, reinforce the b2 → 1 cadence in the vocal melody (landing on F♮ on beat 1 of bar 2, then dragging it down to E on bar 1 of the repeat) for an unforgettable hook.",
      ],
    },
    {
      id: "ch07-s3-melodic-minor",
      title: "Melodic Minor & Its Powerhouse Modes",
      level: "Advanced",
      hooktheoryRef: "Masterclass · Jazz Minor, Lydian Dominant & Altered Harmony",
      summary:
        "Jazz Melodic Minor is just a major scale with a lowered 3rd—yet rotating its seven modes unlocks the sleekest modern chord colors in jazz, neo-soul, Steely Dan pop, and film scoring.",
      deepDive: [
        "In classical theory, melodic minor ascends with raised 6th and 7th degrees and descends as natural minor. Modern songwriters, jazz musicians, and film composers discard the descending rule and treat Jazz Melodic Minor (1 2 b3 4 5 6 7) as a single, self-contained parent scale. Think of it simply as a Major scale whose 3rd has been flattened by a semitone. That tiny edit fuses minor melancholy (b3) with major luminance (♮6 and ♮7), eliminating the 'avoid-note' half-step clash between 3 and 4 that Ionian has. The result is a velvety, nocturnal tonic sound—best heard in m6, m9, and m(maj7) voicings.",
        "Just as the major scale generates seven diatonic modes, Jazz Melodic Minor generates seven extraordinary derivative modes—and two of them are indispensable workhorses for modern harmony. First is Mode 4: Lydian Dominant (1 2 3 #4 5 6 b7), built on the 4th degree of melodic minor (e.g., F Lydian Dominant comes from C melodic minor). It combines the floating #4 of Lydian with the bluesy b7 of Mixolydian. Whenever you encounter a dominant 7th chord that does NOT resolve down a fifth—such as a tritone substitution (bII7 → I), a backdoor dominant (bVII7 → I), or a non-resolving IV7 or II7—Lydian Dominant is the exact scale your ear craves.",
        "Second is Mode 7: the Altered Scale, also called Super-Locrian (1 b2 #2 3 b5 #5 b7). Built on the 7th degree of melodic minor (e.g., G Altered = Ab melodic minor starting on G), it contains the essential dominant tritone (3 and b7) wrapped in every single chromatic alteration possible: b9, #9, #11 (b5), and b13 (#5). Because there are zero natural 5ths or natural 9ths inside it, every upper tension on an Altered V7 chord sits a half step away from a stable chord tone of the upcoming tonic—creating a magnetic, cinematic snap when V7alt resolves to I or i.",
        "The remaining Melodic Minor modes supply hyper-specific studio textures: Mode 2, Dorian b2 (1 b2 b3 4 5 6 b7), blends dark Phrygian b2 with bright Dorian ♮6 for hypnotic sus4/m7 grooves; Mode 3, Lydian Augmented (1 2 3 #4 #5 6 7), produces floating, sci-fi maj7#5 and augmented textures; and Mode 6, Locrian ♮2 (1 2 b3 4 b5 b6 b7), is the premier scale for half-diminished (m7b5) chords in minor iiø7–V7–i progressions because raising b2 to ♮2 removes the harsh rub against the root.",
      ],
      concepts: [
        {
          term: "Jazz Melodic Minor",
          formula: "1 2 b3 4 5 6 7 (Major with a b3)",
          explanation:
            "A bidirectional parent scale uniting a minor 3rd with a bright major 6th and major 7th. Produces sleek m6 and m9 tonic colors.",
          emotionalColor: "Noir, sophisticated, spy-thriller, velvety dusk.",
          example: "C D Eb F G A B over Cm6 or Cm9.",
        },
        {
          term: "Lydian Dominant (Mode 4)",
          formula: "1 2 3 #4 5 6 b7",
          explanation:
            "The 4th mode of Melodic Minor. The definitive chord-scale for tritone subs (bII7), backdoor dominants (bVII7), and quirky non-resolving 7th chords.",
          emotionalColor: "Quirky, glossy, buoyant jazz-fusion and Steely Dan sheen.",
          example: "Db Lydian Dominant (= Ab melodic minor) over Db9 resolving to Cmaj9.",
        },
        {
          term: "Altered / Super-Locrian (Mode 7)",
          formula: "1 b2 #2 3 b5 #5 b7 (1 b9 #9 3 #11 b13 b7)",
          explanation:
            "The 7th mode of Melodic Minor. Packs all four altered dominant tensions around the 3–b7 guide-tone tritone for maximum V7 → I resolution gravity.",
          emotionalColor: "Lush, tense, smoky jazz-club urgency that melts into home.",
          example: "G Altered (= Ab melodic minor) over G7 resolving to Cmaj7 or Cm6.",
        },
        {
          term: "Dorian b2 (Mode 2)",
          formula: "1 b2 b3 4 5 6 b7",
          explanation:
            "The 2nd mode of Melodic Minor. Pairs a dark Phrygian b2 with a bright Dorian ♮6, ideal over m7 or sus4 pedal vamps.",
          emotionalColor: "Mysterious, desert-night, modern modal jazz.",
          example: "D Dorian b2 (= C melodic minor) over Dm7 or Dsus4.",
        },
        {
          term: "Lydian Augmented (Mode 3)",
          formula: "1 2 3 #4 #5 6 7",
          explanation:
            "The 3rd mode of Melodic Minor. Raises both the 4th and 5th of major, yielding radiant augmented triads and shimmering sci-fi major-7th voicings.",
          emotionalColor: "Otherworldly, floating, impressionist, dream-sequence.",
          example: "Eb Lydian Augmented (= C melodic minor) over Ebaug or G/Eb.",
        },
      ],
      tables: [
        {
          caption: "Melodic & Harmonic Minor Powerhouse Chord-Scale Reference",
          headers: [
            "Scale / Mode",
            "Parent Scale & Degree",
            "Formula",
            "Target Chord",
            "Signature Songwriting Use",
          ],
          rows: [
            ["Jazz Melodic Minor", "Melodic Minor · I", "1 2 b3 4 5 6 7", "m6, m9", "Noir tonic minor, spy themes, sleek jazz-pop ballads"],
            ["Dorian b2", "Melodic Minor · II", "1 b2 b3 4 5 6 b7", "m7, sus4", "Exotic Phrygian-Dorian pedal vamps (susb9 color)"],
            ["Lydian Augmented", "Melodic Minor · III", "1 2 3 #4 #5 6 7", "aug, maj7", "Dreamy sci-fi upper structures and shimmering bridges"],
            ["Lydian Dominant", "Melodic Minor · IV", "1 2 3 #4 5 6 b7", "7, 9", "Tritone subs (bII7), backdoor bVII7, quirky IV7"],
            ["Locrian ♮2", "Melodic Minor · VI", "1 2 b3 4 b5 b6 b7", "m7b5", "Smooth half-diminished iiø7 in minor ii–V–i turnarounds"],
            ["Altered (Super-Locrian)", "Melodic Minor · VII", "1 b2 #2 3 b5 #5 b7", "7, aug", "Maximum chromatic V7 tension resolving to I or i"],
            ["Harmonic Minor", "Harmonic Minor · I", "1 2 b3 4 5 b6 7", "m, dim7, V7", "Dramatic minor V7 → i, neoclassical metal, tango"],
            ["Phrygian Dominant", "Harmonic Minor · V", "1 b2 3 4 5 b6 b7", "7, maj", "Flamenco, Middle Eastern Hijaz, heavy metal & V7 → i"],
          ],
        },
      ],
      examples: [
        {
          id: "ch07-ex6-jazz-minor-noir",
          title: "Noir Jazz Minor & Lydian Dominant Lift",
          key: "C",
          mode: "minor",
          tempoBpm: 88,
          chords: [
            { roman: "i6", symbol: "Cm6", degree: "1", functionTag: "Jazz Minor Tonic", beats: 4, note: "A♮ (6th) gives C melodic minor's noir sheen" },
            { roman: "IV9", symbol: "F9", degree: "4", functionTag: "Lydian Dominant", beats: 4, note: "Mode 4 of C melodic minor (B♮ = #11 in melody)" },
            { roman: "i9", symbol: "Cm9", degree: "1", functionTag: "Jazz Minor Tonic", beats: 4, note: "Velvety minor-9th extension" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Altered Dominant", beats: 4, note: "Play Ab melodic minor (G Altered) over G7" },
          ],
          hookTheoryInsight:
            "Cm6 and F9 both live inside C Melodic Minor, so the first three bars feel like a seamless, rainy-midnight pocket. Then shifting up a single semitone to Ab Melodic Minor over G7 injects smoky Altered tension that melts right back into Cm6.",
          voiceLeading:
            "Over Cm6 → F9, the A♮ (6th of Cm6) holds as the 3rd of F9 while C drops to Bb (or Eb stays common as b3 of Cm6 → b7 of F9). Over G7alt → Cm6, Ab (b9) drops a half step to G, and Eb (b13) stays glued as the b3 of Cm6.",
          realSongs: [
            "John Barry — 'James Bond Theme' (classic m6 / m(maj7) noir vamp)",
            "Steely Dan — 'Aja' & 'Black Cow' (Lydian Dominant & melodic minor voicings)",
            "Radiohead — 'Pyramid Song' / 'You and Whose Army?' (noir jazz-minor color)",
          ],
          guitarTip:
            "Voice Cm6 as 8-x-7-8-8-x and move your index finger down one fret to F9 (x-8-7-8-8-x)—literally one bass note changes while the upper chord stays frozen.",
          pianoTip:
            "Play C–G in the left hand with Eb–A–D in the right hand for Cm6/9; drop the left hand to F and keep Eb–A–D (add B♮ as a melody grace note) for instant F13#11 Lydian Dominant.",
        },
        {
          id: "ch07-ex7-tritone-sub-lydian-dom",
          title: "Tritone-Sub Lydian Dominant Turnaround",
          key: "C",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "ii9", symbol: "Dm9", degree: "2", functionTag: "Predominant", beats: 4, note: "D Dorian setup" },
            { roman: "bII9", symbol: "Db9", degree: "chromatic", functionTag: "Tritone Sub (Lyd. Dom.)", beats: 4, note: "Shares B/Cb & F tritone with G7; use Ab melodic minor" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Tonic Resolution", beats: 4, note: "Every voice slides smoothly into Cmaj9" },
            { roman: "V7/ii", symbol: "A7", degree: "6", functionTag: "Altered Turnaround", beats: 4, note: "Use Bb melodic minor (A Altered) back to Dm9" },
          ],
          hookTheoryInsight:
            "Here is the ultimate jazz-theory secret: G Altered and Db Lydian Dominant are the EXACT SAME 7 NOTES (Ab melodic minor)! Because Db9 shares the exact same guide-tone tritone (F and B/Cb) as G7, substituting Db9 lets your bass glide down chromatically (D → Db → C) while your melody plays Ab melodic minor.",
          voiceLeading:
            "Chromatic bassline D → Db → C; upper voices slide in parallel half steps: F–A–C–E (Dm9) → F–Ab–Cb–Eb (Db9) → E–G–B–D (Cmaj9).",
          realSongs: [
            "Antônio Carlos Jobim — 'The Girl from Ipanema' (bII7 Lydian Dominant resolution)",
            "Frank Ocean — 'Pink + White' / modern R&B (chromatic bII7 slides into Imaj9)",
            "Steely Dan — 'Peg' (Lydian Dominant chords over groove basslines)",
          ],
          guitarTip:
            "Play Dm9 (x-5-3-5-5-x), slide the entire shape down one fret to Db9 (x-4-3-4-4-x), and resolve to Cmaj9 (x-3-2-4-3-x)—effortless chromatic voice leading.",
          pianoTip:
            "Use rootless left-hand shells (Dm9: F–A–C–E; Db9: F–Ab–B–Eb; Cmaj9: E–G–B–D) while soloing with Ab melodic minor over Db9.",
        },
      ],
      commonTraps: [
        "Playing Lydian Dominant over a standard V7 that is heading straight to a dark minor i chord—Lydian Dominant's bright natural 9th and 13th clash with minor's b6 and b3; use Altered or Phrygian Dominant instead.",
        "Forgetting that Altered = Melodic Minor up a half step (e.g., over G7, play Ab melodic minor)—trying to memorize Altered from scratch leads to wrong intervals under pressure.",
        "Over-complicating melodies in Jazz Minor: landing cleanly on the ♮6 and ♮7 as lyrical passing tones sounds ten times more musical than running scales up and down.",
      ],
      songwritingMoves: [
        "Memorize the 'Up a Half Step' shortcut: over any V7 resolving to I or i, play the Melodic Minor scale a half step above the dominant root (over G7, play Ab melodic minor) for instant Altered brilliance.",
        "Swap a boring IV chord in a minor key for a Lydian Dominant IV9 (like Cm6 → F9) to give your verse an instant Steely Dan / neo-soul upgrade.",
        "Use a m6 chord (instead of plain m7) as your final song-ending tonic in a minor key for a haunting, unresolved-yet-cinematic fade-out.",
      ],
    },
    {
      id: "ch07-s4-harmonic-exotic",
      title: "Harmonic Minor, Phrygian Dominant & Double Harmonic Major",
      level: "Advanced",
      hooktheoryRef: "Masterclass · The Augmented 2nd & Exotic Modal Scales",
      summary:
        "Raising the 7th of natural minor opens a dramatic 3-semitone gap—the augmented 2nd—powering neoclassical metal, tango, flamenco Phrygian Dominant, and the hypnotic Byzantine scale.",
      deepDive: [
        "Natural minor (Aeolian) has a built-in functional weakness: its 7th degree is a whole step below the tonic (b7), so its v chord is minor and lacks the urgent leading-tone pull of V7 → i. Harmonic Minor (1 2 b3 4 5 b6 7) solves that by raising b7 to ♮7, restoring both the blazing V7 dominant and the razor-sharp vii°7 (diminished 7th) chord. In doing so, however, it opens a 3-semitone leap—an augmented 2nd—between b6 and ♮7 (F → G# in A harmonic minor). While classical textbooks treated that leap as awkward to sing, modern songwriters prize it as one of the most electrifying, unmistakable intervals in music.",
        "Harmonically, Harmonic Minor hands you a theatrical toolkit: a tragic minor i, a weeping minor iv, a dramatic major bVI, a searing V7, a symmetric vii°7 (whose four minor-3rd-stacked notes can resolve to four different keys), and an eerie augmented III+ triad on b3. From Bach toccatas and Argentine tango to Yngwie Malmsteen, Muse, and Billie Eilish's darker hooks, that b6 → 7 tension is pure theatrical adrenaline.",
        "Rotate Harmonic Minor to start on its 5th degree and you unlock Phrygian Dominant (1 b2 3 4 5 b6 b7)—also known as Spanish Phrygian, Freygish in Klezmer, and Maqam Hijaz in Middle Eastern music. Here, the augmented 2nd sits right at the bottom of the scale between b2 and the major 3rd (F → G# in E Phrygian Dominant). Pairing a menacing Phrygian b2 with a proud major tonic triad creates a fierce, sunlit drama that defines flamenco guitar cadences, desert-rock riffs, and heavy metal solos. Its signature move is the major I chord locked in combat with bII a half step above (E ↔ F).",
        "Push the concept one step further by raising Phrygian Dominant's b7 to ♮7, and you arrive at Double Harmonic Major—also called the Byzantine or Arabic scale (1 b2 3 4 5 b6 7). Now the scale contains TWO augmented 2nds (b2 → 3 and b6 → 7) and two semitone gravity wells hugging the tonic from both sides (b2 ↓ 1 and 7 ↑ 1). Because the tonic chord is a luminous Imaj7 pitted directly against a bIImaj7 a half step higher (Emaj7 ↔ Fmaj7), Double Harmonic Major delivers an unmistakable, shimmering surf-rock and cinema-epic aura immortalized in Dick Dale's 'Misirlou'.",
      ],
      concepts: [
        {
          term: "Harmonic Minor & The Augmented 2nd",
          formula: "1 2 b3 4 5 b6 7 (3-semitone leap from b6 → 7)",
          explanation:
            "Natural minor with a raised leading tone (♮7). Restores V7 → i gravity while creating an intensely dramatic b6 → 7 melodic signature.",
          emotionalColor: "Tragic, gothic, neoclassical, fiery tango passion.",
          example: "A B C D E F G# over Am → Dm → E7 → Am.",
        },
        {
          term: "Leading-Tone Diminished 7th (vii°7)",
          formula: "Built on ♮7 of Harmonic Minor (1 b3 b5 bb7)",
          explanation:
            "A stack of three minor 3rds (e.g., G#–B–D–F in A minor) containing two interlocking tritones. Acts as a rootless V7b9 with explosive pull into i.",
          emotionalColor: "Suspenseful, baroque, melodramatic tension.",
          example: "G#dim7 → Am (G# ↑ A and F ↓ E simultaneously).",
        },
        {
          term: "Phrygian Dominant (Hijaz / Freygish)",
          formula: "1 b2 3 4 5 b6 b7 (Mode 5 of Harmonic Minor)",
          explanation:
            "Combines a dark Phrygian b2 with a bright major 3rd, putting the augmented 2nd right between degrees 2 and 3. Works both as a standalone modal key and over V7 in minor.",
          emotionalColor: "Flamenco fire, desert heat, epic metal, Klezmer soul.",
          example: "E F G# A B C D over E → F → Dm → E.",
        },
        {
          term: "Double Harmonic Major (Byzantine)",
          formula: "1 b2 3 4 5 b6 7 (two augmented 2nds)",
          explanation:
            "Phrygian Dominant with a raised ♮7. Surrounds the tonic with semitones on both sides (b2 and 7), enabling hypnotic Imaj7 ↔ bIImaj7 oscillation.",
          emotionalColor: "Hypnotic, sun-scorched, vintage surf-rock & exotic cinema.",
          example: "E F G# A B C D# ('Misirlou' melody over E ↔ F).",
        },
      ],
      examples: [
        {
          id: "ch07-ex8-harmonic-minor-drama",
          title: "Neoclassical & Tango Harmonic Minor Cadence",
          key: "A",
          mode: "minor",
          tempoBpm: 112,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Minor Tonic", beats: 4, note: "Sets a taut, dramatic minor stage" },
            { roman: "iv", symbol: "Dm", degree: "4", functionTag: "Subdominant", beats: 4, note: "Exposes F♮ (b6), setting up the augmented 2nd" },
            { roman: "vii°7", symbol: "G#dim7", degree: "7", functionTag: "Harmonic Minor Pivot", beats: 4, note: "Contains both G# (♮7) and F♮ (b6) together" },
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic Resolution", beats: 4, note: "Double half-step snap: G# ↑ A and F ↓ E" },
          ],
          hookTheoryInsight:
            "G#dim7 is essentially an E7b9 chord without the E in the bass. Putting both F♮ (b6) and G# (♮7) inside the same chord creates a razor-tight pincer movement that snaps directly onto E and A of the Am tonic.",
          voiceLeading:
            "From Dm to G#dim7, D and F stay glued as common tones while A drops to G# and bass climbs to G#; then G# ↑ A, F ↓ E, and D ↓ C into Am.",
          realSongs: [
            "Muse — 'Plug In Baby' & 'Butterflies and Hurricanes' (harmonic minor neoclassical drama)",
            "Carlos Gardel / Astor Piazzolla — classic Argentine tango cadences (i → iv → V7/vii°7 → i)",
            "Billie Eilish — 'Bad Guy' (bridge/outro harmonic minor leading-tone tension)",
          ],
          guitarTip:
            "Arpeggiate G#dim7 (4-x-3-4-3-x) and slide that exact same shape up 3 frets (to B, D, or F) for a classic neoclassical sweep before resolving to Am at the 5th fret.",
          pianoTip:
            "Play a crisp staccato bass (A → D → G# → A) with a dramatic tango rhythm while the right hand highlights the F → G# → A melodic hook.",
        },
        {
          id: "ch07-ex9-phrygian-dominant-flamenco",
          title: "Flamenco Phrygian Dominant Cadence",
          key: "E",
          mode: "phrygian",
          tempoBpm: 104,
          chords: [
            { roman: "I", symbol: "E", degree: "1", functionTag: "Phrygian Dom. Tonic", beats: 4, note: "Bright major tonic with G# exposed" },
            { roman: "bII", symbol: "F", degree: "2", functionTag: "Andalusian b2", beats: 4, note: "F♮ slams a half step above E" },
            { roman: "bvii", symbol: "Dm", degree: "7", functionTag: "Dark Turn", beats: 4, note: "Bridges F back toward E via F and D" },
            { roman: "I", symbol: "E", degree: "1", functionTag: "Phrygian Dom. Tonic", beats: 4, note: "F ↓ E and D ↓ B/C# snap fiercely home" },
          ],
          hookTheoryInsight:
            "Unlike standard Phrygian (which uses a minor i chord), Phrygian Dominant makes the home chord a proud major E triad. Juxtaposing E major against F major—two major triads a single semitone apart—generates instant flamenco passion and cinematic grit.",
          voiceLeading:
            "E–G#–B shifts straight up by semitone to F–A–C, pivots to D–F–A, and then F drops a half step to E while A drops a half step to G#.",
          realSongs: [
            "Traditional Flamenco — Soleá & Malagueña cadences (E ↔ F ↔ G ↔ F ↔ E)",
            "The Doors — 'Spanish Caravan' (E Phrygian Dominant acoustic intro)",
            "Metallica — 'Wherever I May Roam' / System of a Down — 'Toxicity' (Phrygian Dominant riffs)",
          ],
          guitarTip:
            "Play an open E major (0-2-2-1-0-0), then slide your fretted fingers up one fret leaving the open E, B, and high E strings ringing (0-3-3-2-0-0) for the unmistakable flamenco Fmaj7#11/E chord.",
          pianoTip:
            "Roll the E major chord briskly from bottom to top like a guitar rasgueado, then strike F major sharply on beat 1 of bar 2 before sliding down a rapid G#–F–E scale flourish.",
        },
        {
          id: "ch07-ex10-double-harmonic-byzantine",
          title: "Byzantine Double Harmonic Shimmer",
          key: "E",
          mode: "modal",
          tempoBpm: 126,
          chords: [
            { roman: "Imaj7", symbol: "Emaj7", degree: "1", functionTag: "Byzantine Tonic", beats: 4, note: "Includes D# (♮7) alongside G# (3)" },
            { roman: "bIImaj7", symbol: "Fmaj7", degree: "2", functionTag: "Exotic bII Lift", beats: 4, note: "E♮ stays glued as the maj7 of Fmaj7!" },
            { roman: "Imaj7", symbol: "Emaj7", degree: "1", functionTag: "Byzantine Tonic", beats: 4, note: "Snaps down a half step with gleaming clarity" },
            { roman: "I", symbol: "E", degree: "1", functionTag: "Tonic Anchor", beats: 4, note: "Leaves space for the E–F–G#–A–B–C–D#–E run" },
          ],
          hookTheoryInsight:
            "Because Double Harmonic Major has both a major 7th (D#) and a b2 (F), you can alternate two luminous maj7 chords a single half step apart (Emaj7 ↔ Fmaj7). The root E even survives inside Fmaj7 as its gleaming major 7th!",
          voiceLeading:
            "E remains a ringing common tone across both chords, while G#–B–D# glides up a semitone to A–C–E and snaps right back down.",
          realSongs: [
            "Dick Dale — 'Misirlou' (iconic E Double Harmonic Major surf-guitar anthem)",
            "Black Eyed Peas — 'Pump It' (built directly on the 'Misirlou' Byzantine motif)",
            "A.R. Rahman — numerous Bollywood & orchestral scores using Raga Bhairav / Double Harmonic",
          ],
          guitarTip:
            "Use rapid tremolo picking on the low E or high E string: 0–1–4–5–7–8–11–12 (E–F–G#–A–B–C–D#–E) to feel both 3-fret augmented-2nd leaps under your fingers.",
          pianoTip:
            "Play sparse tremolos in the right hand on E–F–G# and B–C–D# while the left hand alternates crisp Emaj7 and Fmaj7 shells.",
        },
      ],
      commonTraps: [
        "Treating Harmonic Minor as a full-song scale for every chord—its augmented 2nd sounds glorious over V7 and vii°7, but can sound overly stiff if forced over every bIII or bVII chord.",
        "Confusing Phrygian (minor tonic: Em ↔ F) with Phrygian Dominant (major tonic: E ↔ F)—changing that single note from G♮ to G# completely transforms the mood from dark trap/goth to fiery flamenco.",
        "Running Double Harmonic Major without strong rhythmic phrasing—because it has two augmented 2nds, it needs bold, vocal-style leaps and dramatic pauses rather than aimless scalar noodling.",
      ],
      songwritingMoves: [
        "Use the 'Hybrid Minor' trick: write your verse melody in natural Aeolian minor (b7) for conversational warmth, then switch to Harmonic Minor (♮7) exclusively on the final V7 bar before the chorus to launch the hook with maximum tension.",
        "In a minor-key guitar or synth solo, switch to Phrygian Dominant on the V7 chord (e.g., E Phrygian Dominant over E7 in A minor) for an instant, searing neoclassical climax.",
        "Drop a 2-bar Double Harmonic Major riff into a heavy rock breakdown or cinematic intro over a static tonic pedal for immediate, unforgettable exotic character.",
      ],
    },
    {
      id: "ch07-s5-symmetric-pentatonic",
      title: "Symmetric Scales & Pentatonic Superimposition",
      level: "Masterclass",
      hooktheoryRef: "Masterclass · Whole-Tone, Octatonic & Upper-Structure Pentatonics",
      summary:
        "Break free from diatonic gravity with symmetric Whole-Tone and Diminished scales—then turn the humble 5-note minor pentatonic into an effortless upper-structure cheat code for jazz, Lydian, and Altered colors.",
      deepDive: [
        "Every diatonic scale (major, minor, and their modes) has an asymmetric layout of whole steps and half steps (W–W–H–W–W–W–H). That asymmetry is what lets your ear locate 'home'—only one pitch has a half step right below it and a major 3rd above it. Symmetric scales shatter that compass by dividing the 12-note octave into perfectly equal repeating cells. Because every note looks mathematically identical to its neighbors, symmetric scales suspend tonal gravity, creating dreamlike floating textures, suspenseful thriller tension, or dazzling kaleidoscopic transitions.",
        "The Whole-Tone scale (1 2 3 #4 #5 b7) consists of six notes separated exclusively by whole steps (W–W–W–W–W–W). Only two unique whole-tone collections exist in Western music (starting on C or Db). Every triad built inside it is an augmented triad (aug), and every dominant leans toward 7#5 shimmer. When you drop a Whole-Tone augmented chord (like Gaug) between two diatonic chords—think of Stevie Wonder's iconic intro to 'You Are the Sunshine of My Life' or Debussy's 'Voiles'—gravity momentarily vanishes before snapping warmly back into C major.",
        "The Octatonic (Diminished) scales pack 8 notes into the octave by strictly alternating half steps and whole steps, yielding only three unique transpositions in all of music. They come in two distinct flavors: (1) Half-Whole Diminished (1 b2 #2 3 #4 5 6 b7), built for dominant 7th chords—it supplies b9, #9, #11, and a bright natural 13, and internally contains four major triads a minor 3rd apart (over G7: G, Bb, Db, and E major triads!); and (2) Whole-Half Diminished (1 2 b3 4 b5 b6 6 7), built for diminished 7th chords (dim7), giving eerie Hitchcock-style suspense where every passing note sits a clean whole step above a chord tone.",
        "Finally, you do not need to memorize 8-note exotic fingerings to unlock Masterclass upper-structure harmony. Pentatonic Superimposition takes the 5-note minor pentatonic scale already wired into your muscle memory and shifts its root to a different scale degree of the chord underneath. Play E minor pentatonic (E G A B D) over Cmaj7 and you automatically nail the lush 3–5–13–7–9 extensions with zero avoid notes! Shift up to B minor pentatonic (B D E F# A) over Cmaj7 and you get crystalline Lydian #11 shimmer (7–9–3–#11–13). Even wilder: play Bb minor pentatonic (Bb Db Eb F Ab) over G7 and every single note is a textbook G7 Altered tension (#9, #11, b13, b7, b9).",
      ],
      concepts: [
        {
          term: "Whole-Tone Scale",
          formula: "1 2 3 #4 #5 b7 (W–W–W–W–W–W · 6 notes)",
          explanation:
            "Divides the octave into six equal whole steps. Every triad inside it is augmented (aug), erasing tonal gravity for dreamy transitions or 7#5 dominants.",
          emotionalColor: "Dream-sequence, floating, impressionist, shimmering suspense.",
          example: "C D E F# G# A# over Gaug → Cmaj9.",
        },
        {
          term: "Half-Whole Diminished (Dominant Octatonic)",
          formula: "1 b2 #2 3 #4 5 6 b7 (H–W repeating · 8 notes)",
          explanation:
            "Built for dominant 7th chords. Delivers jagged b9/#9/#11 bite paired with a bright natural 13, and unlocks polychordal triads a minor 3rd apart (G, Bb, Db, E over G7).",
          emotionalColor: "Angular, electric, jazz-fusion sophistication and cinematic tension.",
          example: "G Ab Bb B C# D E F over G7 (or E/G and Db/G polychords).",
        },
        {
          term: "Whole-Half Diminished (Passing Dim7)",
          formula: "1 2 b3 4 b5 b6 6 7 (W–H repeating · 8 notes)",
          explanation:
            "Built for diminished 7th chords (dim7). Every scale tone outside the chord sits a clean whole step above a chord tone.",
          emotionalColor: "Eerie, mysterious, noir thriller suspense.",
          example: "C# D# E F# G A Bb C over C#dim7 passing from C to Dm7.",
        },
        {
          term: "Pentatonic Superimposition",
          formula: "Play a shifted minor pentatonic over a stationary chord",
          explanation:
            "Maps familiar 5-note minor pentatonic shapes onto upper chord extensions (9, #11, 13, or altered tensions), eliminating avoid notes automatically.",
          emotionalColor: "Effortless neo-soul, modern jazz, and fusion polish.",
          example: "Em pentatonic over Cmaj7 = 3–5–13–7–9; Bm pentatonic over Cmaj7 = Lydian #11 shimmer.",
        },
      ],
      tables: [
        {
          caption: "Pentatonic Superimposition Cheat Sheet (Instant Upper-Structure Colors)",
          headers: [
            "Underlying Chord",
            "Minor Pentatonic to Play",
            "Notes Produced",
            "Intervals vs. Chord Root",
            "Resulting Harmonic Color",
          ],
          rows: [
            ["Cmaj7", "Em Pentatonic (from 3rd)", "E G A B D", "3, 5, 13, 7, 9", "Lush modern pop / neo-soul Ionian (zero avoid notes)"],
            ["Cmaj7", "Bm Pentatonic (from 7th)", "B D E F# A", "7, 9, 3, #11, 13", "Crystalline Lydian shimmer (#11 floating on top)"],
            ["Dm7", "Am Pentatonic (from 5th)", "A C D E G", "5, b7, 1, 9, 11", "Sleek modern minor 11th color (no b6 or ♮6 commit)"],
            ["Dm7", "Em Pentatonic (from 2nd)", "E G A B D", "9, 11, 5, 13, 1", "Pure, glossy Dorian groove (spotlights ♮6 / 13th)"],
            ["G7 (Altered)", "Bbm Pentatonic (from #9)", "Bb Db Eb F Ab", "#9, b5/#11, b13, b7, b9", "Full Altered dominant tension—zero natural 5th or 9th"],
          ],
        },
      ],
      examples: [
        {
          id: "ch07-ex11-whole-tone-lift",
          title: "Whole-Tone Augmented Shimmer",
          key: "C",
          mode: "major",
          tempoBpm: 94,
          chords: [
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Warm Tonic", beats: 4, note: "Grounded home base (play Em pentatonic)" },
            { roman: "V+", symbol: "Gaug", degree: "5", functionTag: "Whole-Tone Lift", beats: 4, note: "D# (#5) opens the G Whole-Tone dream portal" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Warm Tonic", beats: 4, note: "D# resolves smoothly up by half step to E" },
            { roman: "IVmaj7", symbol: "Fmaj7", degree: "4", functionTag: "Lydian Drift", beats: 4, note: "Play Em pentatonic over Fmaj7 for #11 (B) lift!" },
          ],
          hookTheoryInsight:
            "Dropping a single augmented triad (Gaug) between Cmaj9 chords suspends gravity for one glittering bar. Because Gaug is symmetric (G–B–D#), any whole-tone flourish above it feels like a warm sunbeam breaking through clouds before D# resolves cleanly up a half step to E.",
          voiceLeading:
            "D (9th of Cmaj9) rises a semitone to D# (#5 of Gaug), then rises another semitone to E (3rd of Cmaj9)—a classic ascending chromatic line (D → D# → E) inside a floating harmonic cushion.",
          realSongs: [
            "Stevie Wonder — 'You Are the Sunshine of My Life' (iconic whole-tone/augmented intro)",
            "Claude Debussy — 'Voiles' (the definitive impressionist whole-tone masterpiece)",
            "The Beatles — 'Oh! Darling' (punchy V+ augmented dominant lift into I)",
          ],
          guitarTip:
            "Play Cmaj9 (x-3-2-4-3-x), raise just the B-string note up one fret to D# while shifting the bass to G (3-x-x-4-4-3 for Gaug), then land back on Cmaj9 or solo using E minor pentatonic.",
          pianoTip:
            "Hold Cmaj9 warmly; on bar 2, roll a G–B–D#–F whole-tone cluster in the right hand with a gentle sustain pedal before resolving D# → E and B → C.",
        },
        {
          id: "ch07-ex12-octatonic-polychords",
          title: "Half-Whole Diminished Polychord Cadence",
          key: "C",
          mode: "major",
          tempoBpm: 98,
          chords: [
            { roman: "ii9", symbol: "Dm9", degree: "2", functionTag: "Dorian Setup", beats: 4, note: "Play Em pentatonic for glossy Dorian 9–11–13" },
            { roman: "VI/V", symbol: "E/G", degree: "chromatic", functionTag: "Octatonic Upper Triads", beats: 2, note: "E major triad over G bass = G13b9 (Half-Whole Dim!)" },
            { roman: "bII/V", symbol: "Db/G", degree: "chromatic", functionTag: "Octatonic Upper Triads", beats: 2, note: "Db major triad over G bass = G7b9#11 (Half-Whole Dim!)" },
            { roman: "Imaj9", symbol: "Cmaj9", degree: "1", functionTag: "Lydian Resolution", beats: 4, note: "Play Bm pentatonic for shimmering #11 landing" },
          ],
          hookTheoryInsight:
            "Because the G Half-Whole Diminished scale contains four major triads a minor 3rd apart (G, Bb, Db, and E), stacking E major and Db major right over a G bass produces jaw-dropping jazz-fusion and film-score dominant colors (G13b9 → G7b9#11) using simple triads you already know!",
          voiceLeading:
            "Over the static G bass, the upper triad drops by a minor 3rd from E–G#–B (13–b9–3) to Db–F–Ab (#11–b7–b9), and then every chromatic tension snaps by half step into C–E–G–B–D (Cmaj9).",
          realSongs: [
            "Herbie Hancock — 'Maiden Voyage' / modern jazz-fusion (upper-structure triads & pentatonics)",
            "Danny Elfman — 'Batman' & film scores (Half-Whole Diminished polychordal suspense)",
            "Snarky Puppy — 'Lingus' (pentatonic superimposition & octatonic dominant hits)",
          ],
          guitarTip:
            "Loop a Dm9 → G7 → Cmaj9 backing track and test three shapes over Cmaj9: C major pentatonic (safe), E minor pentatonic (lush 7–9–13), and B minor pentatonic (floating Lydian #11).",
          pianoTip:
            "Hold a low G octave in the left hand while dropping a root-position E major triad (E–G#–B) down a minor 3rd to Db major (Db–F–Ab), then melt into Cmaj9 (E–G–B–D).",
        },
      ],
      commonTraps: [
        "Staying in a Whole-Tone or Diminished scale for too many bars without a diatonic anchor—symmetric scales work best as high-impact tension or color bridges (1–2 bars) that release back into a grounded tonic.",
        "Mixing up Half-Whole Diminished (for dominant 7th chords) with Whole-Half Diminished (for dim7 chords)—if you play Whole-Half over G7, you hit a dissonant major 7th (F#) and miss the chord's b7 (F♮).",
        "Using Pentatonic Superimposition mechanically without listening to where the chord tones resolve—always hear how the #11 (in Bm pentatonic over Cmaj7) or b9/#9 (in Bbm pentatonic over G7) pulls toward a stable landing note.",
      ],
      songwritingMoves: [
        "Upgrade any chorus turnaround by inserting a 2-beat V+ (augmented) chord (like Gaug → Cmaj9) with a rising whole-tone vocal or synth fill.",
        "Write an unforgettable neo-soul vocal hook over Cmaj7 by composing the entire melody strictly from the E minor pentatonic scale (E G A B D)—it automatically avoids the harsh F♮ avoid note and lands on glowing 7ths and 9ths.",
        "Build cinematic, modern dominant hits by stacking a major triad a minor 3rd below or a tritone away from your V bass note (E/G or Db/G over G7) straight from the Half-Whole Diminished scale.",
      ],
    },
  ],
  drills: [
    {
      title: "Drill 1: Lock In Dorian Without Falling Into Relative Major",
      prompt:
        "Load this 4-bar D Dorian vamp into the Studio. Write a 4-bar melody that spotlights B♮ (the raised ♮6) over G7 and resolves firmly to D on bar 1—strictly avoiding any C major cadence.",
      targetProgression: "Dm7 G7 Dm9 G7",
      checkYourself:
        "Does D unmistakably feel like home at the end of bar 4? If you accidentally emphasize C and G together and the loop starts feeling like C major, anchor bar 1's downbeat on D or F and target B♮ → C → A over the G7 → Dm9 change.",
    },
    {
      title: "Drill 2: Contrast Bright Lydian Against Swaggering Mixolydian on One Pedal",
      prompt:
        "Keep C glued in the bass while alternating D/C (C Lydian, #4 = F#) and Bb/C (C Mixolydian, b7 = Bb). Feel how changing a single upper triad flips the mood from floating wonder to earthy rock swagger.",
      targetProgression: "Cmaj7 D/C Cmaj7 Bb/C",
      checkYourself:
        "Can you hear F# brightening bar 2 and Bb grounding bar 4 while C stays locked as the tonal center? Try improvising C Lydian over bars 1–2 and switching immediately to C Mixolydian on bars 3–4.",
    },
    {
      title: "Drill 3: Command the Phrygian Dominant Flamenco Cadence",
      prompt:
        "Load this classic E Phrygian Dominant vamp and compose a fierce vocal or lead-guitar motif that explicitly leaps across the augmented 2nd between F♮ (b2) and G# (3) before snapping down F♮ → E.",
      targetProgression: "E F G F E",
      checkYourself:
        "Did you keep the tonic chord major (E, with G#) rather than minor (Em)? Verify that your melody lands on G# over the E chord and highlights the razor-sharp F♮ → E half-step drop into the downbeat.",
    },
    {
      title: "Drill 4: Tritone-Sub Lydian Dominant & Whole-Tone Resolution",
      prompt:
        "Load this jazz-pop turnaround. Over Dm9, play Em pentatonic (Dorian sheen); over Db9, play Ab melodic minor (Db Lydian Dominant); over Cmaj9, play Bm pentatonic (Lydian #11); and over Gaug, play a rising G Whole-Tone flourish back to bar 1.",
      targetProgression: "Dm9 Db9 Cmaj9 Gaug",
      checkYourself:
        "Listen for the smooth chromatic bass slide (D → Db → C) and notice how Gaug's D# lifts naturally into E (the 9th of Dm9 or 3rd of Cmaj9). Every exotic color should feel like a seamless voice-leading bridge, not a random scale exercise.",
    },
  ],
};
