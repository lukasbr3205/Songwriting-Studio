// Chapter 10: Advanced Melody, Non-Chord Tones & Counterpoint
// Complete Music Theory Runthrough for Songwriting Studio

import type { TheoryChapter } from "../types.ts";

export const chapter10: TheoryChapter = {
  id: "ch10-melody-counterpoint",
  number: 10,
  title: "Advanced Melody, Non-Chord Tones & Counterpoint",
  subtitle:
    "Turning chord skeletons into unforgettable vocal hooks, expressive dissonances, and multi-layered countermelodies.",
  levelRange: "Hooktheory I & II → Masterclass",
  estimatedMinutes: 45,
  accentColor: "#db2777",
  hooktheoryScope: "Hooktheory I & II Melody Craft + Counterpoint",
  overview:
    "Chords supply the emotional weather, but melody is what listeners actually sing in the shower—and counterpoint is what turns a flat demo into a three-dimensional record. In this chapter, you'll master the complete taxonomy of non-chord tones (the dissonances that give melodies ache, urgency, and lift), engineer melodic contours around a single unforgettable focal point, develop 3-note motifs into full AABC pop choruses, weave 3rd-and-7th guide-tone backbones, and translate classical species counterpoint into modern DAW and band arrangements.",
  keyTakeaways: [
    "Non-chord tones (NCTs) create emotional gravity: weak-beat NCTs (passing, neighbor, escape, anticipation) smooth motion, while strong-beat NCTs (appoggiaturas, suspensions, retardations) deliver maximum expressive friction.",
    "Great choruses obey the Single Focal Point rule—reserving their highest pitch for one decisive climax—and use Gap-Fill psychology (following a wide leap with stepwise motion in the opposite direction) to stay effortlessly singable.",
    "Hit hooks rely on motivic economy: take one 3–5 note cell and evolve it through tonal/real sequences, rhythmic displacement, and fragmentation across an AABC (2+2+2+2) bar architecture.",
    "Guide-tone lines (connecting 3rds and 7ths across chord changes) act as an invisible harmonic glue, while rhythmic complementarity ('when the lead rests, the countermelody speaks') keeps arrangements clean and conversational.",
    "Auditioning your lead melody soloed against only your bassline—aiming for contrary and oblique motion while reserving parallel 5ths/octaves for intentional timbral thickening—unlocks huge, spacious productions.",
  ],
  sections: [
    // =========================================================================
    // SECTION 1: COMPLETE NCT TAXONOMY & EMOTIONAL PAYOFF
    // =========================================================================
    {
      id: "ch10-s1-nct-taxonomy",
      title: "Complete Non-Chord Tone (NCT) Taxonomy & Emotional Payoff",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory I Ch. 6 & Hooktheory II Ch. 4 — Embellishing Tones",
      summary:
        "A melody built exclusively from chord tones sounds like an arpeggio exercise. Non-chord tones introduce calibrated dissonance against the harmony, creating the yearning, sparkle, and release that make a vocal line feel human.",
      deepDive: [
        "Every melodic note over a chord falls into one of two camps: a chord tone (root, 3rd, 5th, or 7th of the active harmony) or a non-chord tone (NCT). Chord tones provide stability and harmonic clarity—they tell the listener's ear where home is. Non-chord tones provide kinetic energy: because they clash slightly against the underlying chord, they generate an acoustic pull toward an adjacent chord tone. The entire art of expressive melody writing lies in deciding *which* dissonance to use, *how* to approach and leave it, and *where* on the rhythmic grid it lands.",
        "Beat placement is the volume knob for melodic emotion. An unaccented NCT landing on a weak beat or offbeat (such as a passing tone on the 'and' of beat 2, or an upper neighbor on beat 4) acts as connective tissue: it smooths out angular jumps and adds grace without drawing attention to the clash. An accented NCT landing directly on a strong beat (beat 1 or beat 3) forces the listener to sit inside the dissonance at the exact moment the bass and kick drum reinforce the chord. That momentary friction followed by a stepwise release is the core mechanism behind almost every goosebump-inducing pop ballad.",
        "Among strong-beat NCTs, the difference between a suspension and an appoggiatura is a difference in narrative tension. A suspension prepares the dissonance beforehand: the note starts as a consonant chord tone in the previous bar, stays held (or re-articulated) across the barline as the chord shifts underneath it, and then sighs downward by step (4–3, 9–8, or 7–6)—evoking lingering nostalgia or bittersweet reluctance to let go. An appoggiatura skips preparation entirely: the melody leaps boldly straight onto an accented dissonance on the downbeat and resolves down by step. Because the dissonance arrives without warning, the appoggiatura is songwriting's quintessential 'tearjerker' move.",
        "Two remaining NCTs operate on a rhythmic or structural axis rather than simple melodic ornamentation. An anticipation steals the next chord's tone early—typically on the 'and' of beat 4—creating the syncopated forward lean that defines modern pop, R&B, and funk hooks. A pedal tone flips the script completely: instead of the melody clashing against a static chord, the bass (or a high drone) holds a single pitch—usually the tonic (1) or dominant (5)—while entire chords shift above it, turning whole triads into macro-level non-chord tones that supercharge pre-chorus tension.",
      ],
      concepts: [
        {
          term: "Appoggiatura (Accented Incomplete Neighbor)",
          formula: "Leap → Strong-beat NCT → Step (usually down) to Chord Tone",
          explanation:
            "Approached by leap (often upward) onto a strong beat and resolved by step in the opposite direction. Because it hits a dissonance without preparation right on the harmonic impact, it delivers an immediate surge of vulnerability and longing.",
          emotionalColor: "Tearjerking, raw, dramatic, yearning",
          example:
            "Over G major (G–B–D), leaping from D4 up to C5 (4th) on beat 1 and resolving immediately down to B4 (3rd), or leaping to A4 (9th) and sighing down to G4.",
        },
        {
          term: "Suspension (4–3, 9–8, 7–6) & Retardation",
          formula: "Preparation (CT) → Suspension (Strong-beat NCT) → Resolution (Step down; up for Retardation)",
          explanation:
            "A chord tone from the previous harmony is held over a chord change, becoming dissonant on the strong beat before resolving down by step. A retardation is the upward-resolving cousin (most often scale degree 7 held into a tonic chord before resolving up to 1).",
          emotionalColor: "Bittersweet, aching, hymn-like, noble (Retardation: uplifting, hopeful)",
          example:
            "Holding F from an F chord into a C chord on beat 1 (Csus4) before resolving F → E (4–3), or holding B from G7 over C before resolving B → C (7–8 retardation).",
        },
        {
          term: "Passing Tone (PT) & Neighbor Tone (NT)",
          formula: "PT: CT → step → NCT → same-dir step → CT | NT: CT → step → NCT → step back → same CT",
          explanation:
            "Passing tones bridge a 3rd (or 4th) between two different chord tones in the same direction; neighbor tones step away from a chord tone and immediately return. Chromatic passing and neighbor tones (half-step outside the key) add bluesy or jazzy sophistication.",
          emotionalColor: "Fluid, conversational, lyrical, effortless",
          example:
            "Over C major, singing C–D–E (D is a passing tone) or E–F–E (F is an upper neighbor tone).",
        },
        {
          term: "Escape Tone (Échappée)",
          formula: "CT → Step (usually up) → Weak-beat NCT → Leap (usually down) to next CT",
          explanation:
            "The mirror image of an appoggiatura: approached by step on a weak beat and left by leap in the opposite direction. Frequently used at phrase endings to add a delicate, wistful flick before landing on the cadential note.",
          emotionalColor: "Delicate, wistful, sighing, folk-inflected",
          example:
            "Over G7 moving to C, stepping from D up to E on the 'and' of beat 4, then leaping down a 3rd to C on beat 1.",
        },
        {
          term: "Anticipation & Pedal Tone",
          formula: "ANT: Early arrival of next CT on weak beat | PED: Held bass/soprano pitch under changing chords",
          explanation:
            "Anticipation creates rhythmic urgency by arriving at the target chord tone an eighth-note early across the barline. A pedal tone anchors one pitch (tonic or dominant) while chords shift above it, building hypnotic stasis or explosive pre-chorus pressure.",
          emotionalColor: "Anticipation: urgent, catchy, syncopated | Pedal: hypnotic, suspenseful, cinematic",
          example:
            "Singing E on the 'and' of beat 4 over G7 just before C major lands; or holding an E bass pedal beneath A/E → D/E → Bm7/E → E7.",
        },
      ],
      tables: [
        {
          caption: "Complete Non-Chord Tone (NCT) Taxonomy — Mechanics & Emotional Payoff",
          headers: ["NCT Type", "Approach", "Departure", "Beat Stress", "Emotional Effect"],
          rows: [
            ["Passing Tone (PT)", "By step", "By step (same direction)", "Usually weak (can be strong)", "Smooth, flowing, connects leaps into singable lines"],
            ["Neighbor Tone (NT)", "By step", "By step (opposite direction)", "Usually weak", "Playful, decorative, gently orbits a focal pitch"],
            ["Appoggiatura (APP)", "By leap", "By step (opposite direction)", "Strong beat (accented)", "Tearjerker ache, sudden emotional surge, dramatic sigh"],
            ["Escape Tone (ET)", "By step", "By leap (opposite direction)", "Weak beat", "Wistful flick, delicate folk/ballad cadence ornament"],
            ["Suspension (SUS: 4–3, 9–8, 7–6)", "Same note (tied/held)", "By step down", "Strong beat (accented)", "Bittersweet reluctance, warm tension, rich release"],
            ["Retardation (RET: 7–8, 2–3)", "Same note (tied/held)", "By step up", "Strong beat (accented)", "Hopeful lift, soaring gospel/anthem resolution"],
            ["Anticipation (ANT)", "By step or leap", "Same note (becomes CT)", "Weak beat (syncopated)", "Modern pop urgency, rhythmic hookiness, forward lean"],
            ["Pedal Tone (PED)", "Same note (sustained)", "Same note (sustained)", "Spans strong & weak beats", "Hypnotic grounding (tonic) or mounting pressure (dominant)"],
          ],
        },
      ],
      examples: [
        {
          id: "ch10-ex1-appoggiatura-tearjerker",
          title: "The Tearjerker Appoggiatura Over a Ballad Bed",
          key: "G",
          mode: "major",
          tempoBpm: 74,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 4, note: "Leap to A4 (9th appoggiatura) on beat 1 → G4" },
            { roman: "V6", symbol: "D/F#", degree: "5", functionTag: "Passing Bass", beats: 4, note: "Leap to G4 (4th appoggiatura) → F#4" },
            { roman: "vi7", symbol: "Em7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Leap up to F#5 (9th appoggiatura) → E5" },
            { roman: "IVmaj7", symbol: "Cmaj7", degree: "4", functionTag: "Predominant", beats: 4, note: "Leap to D5 (9th appoggiatura) → C5 → B4" },
            { roman: "V7", symbol: "D7", degree: "5", functionTag: "Dominant", beats: 4, note: "Appoggiatura G4 → F#4 resolving to G4 on repeat" },
          ],
          hookTheoryInsight:
            "Every single bar places a non-chord tone directly on beat 1 after an upward leap. Because the listener's ear hears the clash on the strongest metric pulse and immediately receives a downward stepwise sigh, the melody feels deeply confessional even over a standard diatonic progression.",
          voiceLeading:
            "Target melody sketch: D4→[A4]→G4 over G (9–8 appoggiatura); B3→[G4]→F#4 over D/F# (4–3 appoggiatura); B4→[F#5]→E5 over Em7 (9–8 climax); G4→[D5]→C5→B4 over Cmaj7 (9–8–7). Notice how the bass glides stepwise G → F# → E → C → D while the vocal sighs downward against every bass change.",
          realSongs: [
            "The Beatles — 'Yesterday' (opens with an iconic G–F–F appoggiatura over F major, 2nd resolving down to 1st)",
            "Adele — 'Someone Like You' (repeated strong-beat 9th and 4th appoggiaturas in the chorus)",
            "Elton John — 'Your Song' (gentle leaps onto 9ths resolving down into 3rds and roots)",
          ],
          guitarTip:
            "Let the top B and high E strings ring with open voicings (320003 → 200232 → 022030 → x32000) so the vocalist's strong-beat 9ths rub warmly against the acoustic overtones.",
          pianoTip:
            "Keep the right-hand chord voicing below middle C (or drop the doubled root/3rd that the melody is resolving to) so the appoggiatura never collides harshly in the same octave.",
        },
        {
          id: "ch10-ex2-suspension-chain",
          title: "Suspended Chain (4–3 & 9–8) in Modern Pop",
          key: "C",
          mode: "major",
          tempoBpm: 86,
          chords: [
            { roman: "Isus4", symbol: "Csus4", degree: "1", functionTag: "4–3 Prep", beats: 2, note: "F held on beat 1" },
            { roman: "I", symbol: "C", degree: "1", functionTag: "Resolution", beats: 2, note: "F → E (4–3 sigh)" },
            { roman: "IVadd9", symbol: "Fadd9", degree: "4", functionTag: "9–8 Prep", beats: 2, note: "G held from C chord" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "Resolution", beats: 2, note: "G → F (9–8 sigh)" },
            { roman: "Vsus4", symbol: "Gsus4", degree: "5", functionTag: "4–3 Prep", beats: 2, note: "C held on beat 1" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "Resolution", beats: 2, note: "C → B (4–3 pull)" },
            { roman: "vi9", symbol: "Am9", degree: "6", functionTag: "9–8 Prep", beats: 2, note: "B held from G chord!" },
            { roman: "vi", symbol: "Am", degree: "6", functionTag: "Resolution", beats: 2, note: "B → A (9–8 sigh)" },
          ],
          hookTheoryInsight:
            "Suspensions turn a simple I–IV–V–vi loop into a breathing, weeping cascade. By preparing each dissonance in the chord right before it (G is the 5th of C, held as the 9th of F; B is the 3rd of G, held as the 9th of Am), the melody feels completely inevitable.",
          voiceLeading:
            "Follow the top suspension chain: F → E (4–3 over C), then G (common tone from C) → F (9–8 over F), then C → B (4–3 over G), then B (common tone from G) → A (9–8 over Am). Every resolution happens on beat 3, giving the track a swaying half-time emotional pulse.",
          realSongs: [
            "Coldplay — 'Fix You' (organ 4–3 suspensions across the entire opening verse)",
            "Tom Petty — 'Free Fallin'' (iconic F → Fsus4 → F → Csus4 suspension engine)",
            "Sia — 'Chandelier' (strong-beat suspensions and retardations driving chorus ache)",
          ],
          guitarTip:
            "Use your pinky to toggle the 4th on and off (C: x32010 ↔ Csus4: x33010; G: 320003 ↔ Gsus4: 330013) while strumming steadily so the inner suspension rings clearly.",
          pianoTip:
            "Tie the suspended note in your right hand across the barline without re-striking it on beat 1—hearing the chord shift beneath a still note makes the 4–3 and 9–8 tension unmistakable.",
        },
        {
          id: "ch10-ex3-dominant-pedal",
          title: "Dominant Pedal Tension Builder with Syncopated Anticipation",
          key: "A",
          mode: "major",
          tempoBpm: 118,
          chords: [
            { roman: "I6/4", symbol: "A/E", degree: "1", functionTag: "Dom. Pedal", beats: 4, note: "Tonic triad suspended over E bass" },
            { roman: "IV/5", symbol: "D/E", degree: "4", functionTag: "Dom. Pedal", beats: 4, note: "Bright E11 color over held E" },
            { roman: "ii7/5", symbol: "Bm7/E", degree: "2", functionTag: "Dom. Pedal", beats: 4, note: "E9sus4 tension peaks" },
            { roman: "V7", symbol: "E7", degree: "5", functionTag: "Dominant", beats: 4, note: "Melody anticipates A5 on 'and' of beat 4" },
          ],
          hookTheoryInsight:
            "Refusing to let the bass move off E (scale degree 5) for four straight bars creates unbearable forward pressure—like holding a beach ball underwater. When the melody hits the tonic A5 an eighth-note early on the 'and' of beat 4 over E7, the chorus drop feels twice as explosive.",
          voiceLeading:
            "Bass remains locked on E2 across all four bars. Upper harmony rises: (A–C#–E) → (A–D–F#) → (B–D–F#–A) → (G#–B–D–E). Melody climbs stepwise C#5 → D5 → E5 → F#5 → G#5, then jumps onto an anticipated A5 on beat 4.5 right before the chorus tonic lands.",
          realSongs: [
            "Van Halen — 'Jump' (classic dominant pedal pre-chorus synth chords)",
            "Taylor Swift — 'Style' (pulsing pedal bass holding tension under shifting upper chords)",
            "The Weeknd — 'Blinding Lights' (syncopated melodic anticipations on the 'and' of beat 4)",
          ],
          guitarTip:
            "Let the open low E string throb in palm-muted eighth notes while moving compact triads on the D, G, and B strings (A: x-x-7-6-5-x → D: x-x-7-7-7-x → Bm: x-x-9-7-7-x → E: x-x-9-9-9-x).",
          pianoTip:
            "Pulse octave E's in the left hand on every eighth note while gradually opening the filter or velocity on the right-hand inversions to amplify the pre-chorus crescendo.",
        },
      ],
      commonTraps: [
        "Resolving an appoggiatura by leap instead of step—leaving a strong-beat dissonance unresolved sounds like a wrong note rather than intentional ache.",
        "Doubling the resolution tone in the accompaniment during a suspension (e.g., playing E in the synth pad right while the vocal holds F on a Csus4), which creates a muddy minor-9th clash instead of a clean 4–3 release.",
        "Over-decorating every beat with passing and neighbor tones until the underlying chord tones disappear and the hook loses its rhythmic anchor.",
        "Using anticipations on every single barline—when everything is syncopated, nothing feels syncopated. Contrast on-beat phrases with anticipated hook entries.",
      ],
      songwritingMoves: [
        "The Appoggiatura Upgrade: Take any flat, chord-tone-only chorus downbeat and shift it up one scale step (turning a root into a 9th, or a 3rd into a 4th), then resolve it down on beat 2.",
        "Suspension Pre-Chorus Glue: Hold the last note of your verse melody straight across the barline into the first chord of your pre-chorus so it becomes a natural 4–3 or 9–8 suspension.",
        "Anticipated Title Drop: Place the first syllable of your song's title on the 'and' of beat 4 just before the chorus downbeat so the vocal pulls the band into the drop.",
        "Dominant Pedal Bridge: Lock your bass on scale degree 5 for 4–8 bars while cycling IV, ii7, and I triads above it, then release onto I for the final chorus.",
      ],
    },

    // =========================================================================
    // SECTION 2: MELODIC CONTOUR, FOCAL POINTS & GAP-FILL PSYCHOLOGY
    // =========================================================================
    {
      id: "ch10-s2-contour-focal-points",
      title: "Melodic Contour, Focal Points & Gap-Fill Psychology",
      level: "Hooktheory II",
      hooktheoryRef: "Hooktheory I Ch. 7 — Melodic Shape, Range & Climax",
      summary:
        "Listeners remember the silhouette of a melody before they remember a single pitch name. Mastering contour shapes, single-climax focal points, gap-fill recovery, and verse-to-chorus tessitura contrast makes melodies feel both inevitable and thrilling.",
      deepDive: [
        "Human auditory memory encodes melodies primarily as contour—the pattern of ups, downs, and plateaus over time—rather than exact intervals. If you trace a great pop hook on a piano roll, you will almost always recognize one of four archetypal silhouettes: an arch (rising to a peak and curving home), an ascending ramp (climbing steadily to build anticipation), a plateau (hovering conversationally around one pitch before breaking out), or an inverted arch (dipping down to create gravity before springing back up). Aimless melodies zigzag randomly without committing to a directional trajectory.",
        "The single most important architectural rule in chorus writing is the Single Focal Point (Apex) Rule: hit your melody's absolute highest note only ONCE (or in one tightly grouped climax phrase) per chorus. If a chorus peaks on high C5 in bar 1, bar 3, bar 5, and bar 7, the listener adapts to the ceiling within four seconds and the chorus loses its sense of arrival. By saving the apex for the emotional centerpiece—typically around bar 5 or bar 6 of an 8-bar chorus, aligned with the most charged lyric—you give the entire section a gravitational center.",
        "Why do huge vocal leaps like the octave jump in 'Somewhere Over the Rainbow' or the major 6th leap in 'My Bonnie Lies Over the Ocean' feel so natural to sing? Music theorist Leonard Meyer identified this as the Gap-Fill Principle: a wide melodic leap (a 5th, 6th, or octave) opens an acoustic vacuum that the listener's brain actively expects to be filled in by stepwise motion in the opposite direction. Leap up a 6th, then cascade back down by step through the notes you skipped. Skipping recovery—stacking two wide leaps in the same direction—forces the voice into unnatural acrobatics and breaks lyrical flow.",
        "Finally, great songwriters treat tessitura (the average comfortable pitch neighborhood of a section, not just its extreme notes) as a macro-level arrangement tool. Keep your verse in a lower, narrower tessitura—often a 4th or 5th wide, hugging speech-like plateau contours—so the lyric feels intimate and grounded. Use the pre-chorus as an ascending ramp that bridges the register gap, and then unlock a higher tessitura (a 3rd to a 5th above the verse) for the chorus. Even if the instrumental volume never changes, lifting the vocal tessitura makes the chorus feel physically larger.",
      ],
      concepts: [
        {
          term: "Single Focal Point (Melodic Apex)",
          formula: "One highest pitch per section, placed at the lyrical/emotional climax (~60–75% through)",
          explanation:
            "Reserving the highest note of a chorus for a single decisive moment ensures maximum emotional payoff. Approaching it via a leap or ascending ramp and departing via stepwise motion makes the climax feel earned.",
          emotionalColor: "Triumphant, cathartic, memorable, focused",
          example:
            "In an 8-bar chorus in F major, hovering between F4 and C5 for bars 1–4, then soaring once to F5 (or A5) on bar 5's title phrase before descending to F4.",
        },
        {
          term: "Gap-Fill Principle (Leap + Step Recovery)",
          formula: "Wide Leap (≥ 5th) ↑ → Immediate Stepwise Descent ↓ (or vice versa)",
          explanation:
            "Based on Meyer's Implication-Realization model: a large leap creates directional tension and an open pitch 'gap.' Stepping back into that gap in the opposite direction satisfies the ear's expectation and makes wide-range hooks effortless to sing.",
          emotionalColor: "Soaring, natural, classic, deeply satisfying",
          example:
            "Leaping up a minor 6th from E4 to C5, then stepping smoothly down B4 → A4 → G4 → F4 → E4.",
        },
        {
          term: "Primary Contour Archetypes",
          formula: "Arch (↗↘) | Ascending Ramp (↗) | Plateau (→) | Inverted Arch (↘↗)",
          explanation:
            "Assigning a clear contour archetype to each phrase prevents meandering melodies. Verses thrive on plateaus and gentle arches; pre-choruses thrive on ascending ramps; choruses thrive on dramatic arches with a clear apex.",
          emotionalColor: "Arch: complete | Ramp: urgent | Plateau: intimate/hypnotic | Inverted Arch: grounded/spring-loaded",
          example:
            "A verse repeating G4–G4–A4–G4 (plateau), a pre-chorus climbing G4–A4–B4–C5–D5 (ramp), and a chorus peaking on G5 and arching home.",
        },
        {
          term: "Sectional Tessitura Architecture",
          formula: "Verse (Low/Narrow) → Pre-Chorus (Rising Bridge) → Chorus (High/Open)",
          explanation:
            "Separating the average pitch center of each section creates effortless song-level lift. Listeners perceive higher vocal tessitura as higher emotional intensity, even in stripped-back acoustic songs.",
          emotionalColor: "Expansive, dynamic, anthemic lift",
          example:
            "Verse centered around D4–G4 (fourth span), pre-chorus climbing G4–B4, chorus centered around B4–D5 with a single F#5 apex.",
        },
      ],
      tables: [
        {
          caption: "Melodic Contour Archetypes & Song-Section Roles",
          headers: ["Contour Shape", "Pitch Trajectory", "Emotional Signal", "Best Song Section"],
          rows: [
            ["Arch", "Rises to a single apex, then descends home", "Complete emotional arc, catharsis, classic satisfaction", "Chorus hook, ballad A-section"],
            ["Ascending Ramp", "Climbs steadily step-by-step or via sequence", "Mounting anticipation, urgency, lift-off", "Pre-chorus, bridge build-up"],
            ["Plateau (Speech-Like)", "Hovers around 2–3 adjacent pitches", "Intimate storytelling, coolness, rhythmic groove", "Verse, rap-sung phrasing, minimalist post-chorus"],
            ["Inverted Arch", "Dips below starting pitch, then springs upward", "Gravity, introspection, coiled energy", "Introspective verse, dramatic bridge pivot"],
            ["Terraced Descent", "Starts high at the climax and cascades down in steps", "Exhale, release, bittersweet resignation", "Chorus opening ('power drop') or outro hook"],
          ],
        },
      ],
      examples: [
        {
          id: "ch10-ex4-arch-gap-fill",
          title: "The Classic Arch & Gap-Fill Chorus Hook",
          key: "F",
          mode: "major",
          tempoBpm: 96,
          chords: [
            { roman: "I", symbol: "F", degree: "1", functionTag: "Tonic", beats: 4, note: "Starts grounded on A4 → C5" },
            { roman: "V6", symbol: "C/E", degree: "5", functionTag: "Passing Bass", beats: 4, note: "Steps smoothly C5 → D5 → C5" },
            { roman: "vi7", symbol: "Dm7", degree: "6", functionTag: "Apex Target", beats: 4, note: "Gap leap: C5 ↑ F5 (or A5) single focal point!" },
            { roman: "IV", symbol: "Bb", degree: "4", functionTag: "Gap-Fill", beats: 4, note: "Stepwise descent: E5 → D5 → C5 → Bb4" },
            { roman: "I6/4", symbol: "F/C", degree: "1", functionTag: "Cadential", beats: 2, note: "Continues descent: A4 → G4" },
            { roman: "V7", symbol: "C7", degree: "5", functionTag: "Dominant", beats: 2, note: "Settles on G4 (or E4)" },
            { roman: "I", symbol: "F", degree: "1", functionTag: "Tonic", beats: 4, note: "Warm landing on F4" },
          ],
          hookTheoryInsight:
            "Notice how the chorus holds back for two full bars before launching its single wide leap on Dm7. Because the bass drops down to D while the vocal rockets up to F5, the widening distance between voice and bass makes the emotional peak feel cinema-wide—and the immediate stepwise cascade over Bb → F/C → C7 makes it effortless to sing.",
          voiceLeading:
            "Melody contour: A4–C5 (bar 1, F) → C5–D5–C5 (bar 2, C/E) → leap C5 ↑ F5 (bar 3, Dm7 apex) → stepwise gap-fill E5–D5–C5–Bb4 (bar 4, Bb) → A4–G4 (bar 5, F/C → C7) → F4 (bar 6, F). Bass walks smoothly down F → E → D → Bb → C → F.",
          realSongs: [
            "Harold Arlen — 'Over the Rainbow' (octave leap C4 → C5 followed by immediate stepwise B4–G4–A4–B4–C5 recovery)",
            "Whitney Houston / Dolly Parton — 'I Will Always Love You' (huge upward leap on 'I' followed by cascading stepwise fill)",
            "Lady Gaga & Bradley Cooper — 'Shallow' (single unforgettable upper apex in the final chorus arch)",
          ],
          guitarTip:
            "Capo 5 and play C-shape forms (C → G/B → Am7 → F → C/G → G7 → C) to let the descending bass walk ring naturally under your strumming hand.",
          pianoTip:
            "Play the melody in octaves on bar 3's apex (Dm7) only, then return to a single voice during the stepwise descent to highlight the focal point dynamically.",
        },
        {
          id: "ch10-ex5-tessitura-lift",
          title: "Plateau Verse to Ascending-Ramp Chorus Lift",
          key: "D",
          mode: "major",
          tempoBpm: 112,
          chords: [
            { roman: "vi7", symbol: "Bm7", degree: "6", functionTag: "Verse Plateau", beats: 4, note: "Low vocal plateau: D4–E4–F#4" },
            { roman: "IV", symbol: "G", degree: "4", functionTag: "Verse Plateau", beats: 4, note: "Stays conversational: D4–E4–D4" },
            { roman: "IV", symbol: "G", degree: "4", functionTag: "Pre-Ch Ramp", beats: 2, note: "Ramp begins: G4 → A4" },
            { roman: "V", symbol: "A", degree: "5", functionTag: "Pre-Ch Ramp", beats: 2, note: "Climbs to B4 → C#5" },
            { roman: "I", symbol: "D", degree: "1", functionTag: "Chorus Lift", beats: 4, note: "Unlocks upper tessitura: D5–C#5–B4" },
            { roman: "V/7", symbol: "A/C#", degree: "5", functionTag: "Chorus Drive", beats: 4, note: "Sustains high register: C#5–E5 (apex!) → D5" },
            { roman: "vi7", symbol: "Bm7", degree: "6", functionTag: "Chorus Warmth", beats: 4, note: "Stepwise recovery: D5–C#5–B4–A4" },
            { roman: "IV", symbol: "G", degree: "4", functionTag: "Chorus Resolve", beats: 4, note: "Rests warmly on B4 → A4" },
          ],
          hookTheoryInsight:
            "This progression uses the exact same diatonic chords in the verse and chorus, yet the chorus feels twice as explosive purely through tessitura management. Keeping the verse locked below F#4 makes the jump into the D5–E5 zone feel like stepping out of a tunnel into daylight.",
          voiceLeading:
            "Verse sits on a tight 3-note plateau (D4–E4–F#4) over Bm7–G. The 1-bar pre-chorus ramp (G–A) steps rapidly up G4–A4–B4–C#5 directly into the chorus downbeat D5 over D major, hitting one single apex on E5 over A/C# before gliding down D5–C#5–B4–A4.",
          realSongs: [
            "The Killers — 'Mr. Brightside' (single-pitch plateau verse exploding into an upper-register chorus)",
            "Dua Lipa — 'Don't Start Now' (low, punchy conversational verse jumping a 5th higher in tessitura for the chorus)",
            "Olivia Rodrigo — 'drivers license' (intimate low-register verses contrasting with a soaring high-tessitura bridge)",
          ],
          guitarTip:
            "Palm-mute the verse chords (Bm7–G) on the lower strings to match the tight vocal plateau, then open up into full-neck strumming as the ramp hits G → A → D.",
          pianoTip:
            "Voice the verse chords in a closed, warm midrange (D3–B3) and expand to wide 10th spreads in the left hand when the chorus lifts to D major.",
        },
      ],
      commonTraps: [
        "Hitting the highest note on bar 1 of the verse—blowing your vocal ceiling early leaves the chorus nowhere higher to climb.",
        "Stacking two wide leaps in the same direction (e.g., jumping up a 5th and immediately jumping up another 5th), which breaks gap-fill psychology and sounds disjointed.",
        "Writing 'flatline' choruses whose average pitch is identical to the verse—if the chorus doesn't change tessitura or contour shape, listeners won't feel the arrival.",
        "Meandering pitch contours that drift up and down randomly without a clear arch, ramp, or plateau silhouette.",
      ],
      songwritingMoves: [
        "The Piano-Roll Silhouette Test: Mute the audio and look at your melody's MIDI notes zoomed out. Can you trace one clear highest apex per chorus and a distinct register jump from verse to chorus?",
        "The 6th-Leap + Step-Down Formula: When stuck on a chorus hook, pick a strong lyric syllable, leap up a major or minor 6th onto a chord tone (or 9th appoggiatura), and walk straight back down the scale by step.",
        "Verse Ceiling Lock: Put a strict invisible ceiling on your verse melody (e.g., never cross scale degree 5). Save scale degrees 6, 7, and high 8 exclusively for the pre-chorus and chorus.",
        "Peak-Lyric Alignment: Move your chorus's single highest note so it lands directly on the most emotionally charged word or the song title itself.",
      ],
    },

    // =========================================================================
    // SECTION 3: MOTIVIC DEVELOPMENT & HOOK ARCHITECTURE
    // =========================================================================
    {
      id: "ch10-s3-motivic-development",
      title: "Motivic Development & Hook Architecture",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II Ch. 5 — Repetition, Sequences & Phrase Architecture",
      summary:
        "Pop hits rarely contain more than one or two 3–5 note musical ideas. The secret to turning a tiny melodic cell into a stadium-sized chorus is disciplined motivic development inside a balanced AABC phrase architecture.",
      deepDive: [
        "Amateur melodies often suffer from 'too many ideas'—every two bars introduces a brand-new rhythm and pitch shape, leaving the listener with nothing to grab onto. Master songwriters practice radical economy: they invent one sticky 3-to-5-note cell (a motif) with a distinct rhythmic fingerprint and then spin an entire 8-bar chorus out of it. The brain craves the sweet spot between predictability (recognizing the motif) and novelty (hearing it evolve).",
        "The single most powerful tool for evolving a motif is the melodic sequence—repeating the same melodic shape starting on a higher or lower pitch. In a tonal sequence, the motif shifts diatonically inside the current key, so intervals adjust slightly (a major 3rd may become a minor 3rd) to keep everything smooth and singable over diatonic chords. In a real sequence, every interval is preserved with chromatic exactness, which automatically pulls the harmony into secondary dominants, borrowed chords, or sudden modulations—giving the music a cinematic surge.",
        "Beyond sequencing, four classical development moves translate directly to modern hook writing. Rhythmic displacement keeps the exact same pitches of your motif but shifts them by an eighth or quarter note, turning strong-beat notes into syncopated offbeats for instant groove. Truncation (fragmentation) chops the motif in half and repeats the shorter piece rapidly to accelerate energy toward a cadence. Melodic inversion flips every upward interval downward (and vice versa) for a fresh B-section response, while augmentation/diminution stretches or doubles the speed of the motif's rhythm for dramatic bridge or post-chorus payoffs.",
        "When you assemble these tools across an 8-bar pop chorus, they naturally crystallize into the AABC ('Sentence') architecture—the same 2+2+2+2 blueprint used from Mozart to Max Martin. Bars 1–2 state the primary hook motif (A). Bars 3–4 repeat or sequence it to lock it into memory (A'). Bars 5–6 fragment or sequence the motif upward to hit the emotional climax (B). Bars 7–8 break the pattern completely to deliver the lyrical punchline and cadential resolution (C).",
      ],
      concepts: [
        {
          term: "Tonal vs. Real Melodic Sequence",
          formula: "Tonal: shift by scale steps (stays in key) | Real: shift by exact semitones (modulates/chromatic)",
          explanation:
            "Repeating a motif at a new pitch level creates instant momentum. Tonal sequences feel warm, folk-like, and effortless; real sequences inject dramatic harmonic lift and unexpected key colors.",
          emotionalColor: "Tonal: cohesive, soaring, natural | Real: dramatic, intensifying, cinematic",
          example:
            "Singing E–D–C over C major, then D–C–B over G major (tonal sequence); vs. singing E–D–C over C, then D–C–Bb over Bb (real sequence down a whole step).",
        },
        {
          term: "AABC ('Sentence') Chorus Architecture",
          formula: "Bars 1–2: Idea (A) → Bars 3–4: Repeat/Sequence (A') → Bars 5–6: Escalate/Fragment (B) → Bars 7–8: Payoff (C)",
          explanation:
            "The gold-standard 8-bar hook blueprint. It satisfies the listener's brain with two hearings of the hook, builds urgent momentum in bars 5–6, and closes with a memorable lyrical and melodic cadence.",
          emotionalColor: "Catchy, balanced, inevitable, radio-ready",
          example:
            "Bar 1–2: state 4-note hook over I–V; Bar 3–4: sequence it over vi–IV; Bar 5–6: chop into 2-note ascending fragments over ii–iii–IV; Bar 7–8: title resolution over V7–I.",
        },
        {
          term: "Rhythmic Displacement",
          formula: "Same pitches + shifted metric start (e.g., beat 1 → 'and' of beat 1 or beat 2)",
          explanation:
            "Moving a familiar melodic motif earlier or later on the grid keeps pitch familiarity 100% intact while completely transforming its rhythmic feel and accent pattern.",
          emotionalColor: "Groovy, surprising, playful, modern",
          example:
            "Stating C–D–E–G on beats 1–2–3–4 in bar 1, then repeating C–D–E–G starting on the 'and' of beat 1 in bar 3.",
        },
        {
          term: "Truncation & Fragmentation",
          formula: "Full Motif (4–5 notes) → Shortened Cell (2–3 notes repeated tightly)",
          explanation:
            "Cutting a motif down to its catchiest 2-note kernel and repeating it in tight succession compresses the perceived harmonic rhythm and drives adrenaline straight into the climax.",
          emotionalColor: "Urgent, accelerating, breathless, climactic",
          example:
            "Turning a 2-bar hook 'G–A–C–A–G' into rapid 2-beat fragments 'A–C, B–D, C–E!' climbing into bar 7.",
        },
        {
          term: "Inversion, Augmentation & Diminution",
          formula: "Inversion: flip ↑/↓ intervals | Augmentation: 2× slower | Diminution: 2× faster",
          explanation:
            "Inversion turns a rising verse motif into a cascading chorus answer while preserving rhythmic identity. Augmentation stretches a fast hook into a massive half-time bridge anthem; diminution turns a slow ballad theme into a sparkly synth arpeggio.",
          emotionalColor: "Inversion: reflective | Augmentation: monumental | Diminution: energetic, sparkling",
          example:
            "Inverting a rising C–E–G motif into a falling G–E–C answer, or stretching eighth-note hook cells into half-note bridge chants.",
        },
      ],
      tables: [
        {
          caption: "Motivic Development Toolkit for Hook & Chorus Writing",
          headers: ["Technique", "What Changes", "What Stays Identical", "Songwriting Effect"],
          rows: [
            ["Exact Repetition", "Underlying chord or lyric", "Pitches & rhythm", "Instant earworm lock-in; recontextualizes melody via new harmony"],
            ["Tonal Sequence", "Pitch height (diatonic shift)", "Contour & rhythm", "Smooth, singable momentum across diatonic progressions"],
            ["Real Sequence", "Key center / chromatic color", "Exact semitone intervals & rhythm", "Dramatic lift, cinematic tension, effortless modulation"],
            ["Rhythmic Displacement", "Beat placement / syncopation", "Pitch sequence & intervals", "Modern R&B/pop groove without losing melodic recognition"],
            ["Truncation / Fragmentation", "Phrase length (shortened)", "Core 2–3 note kernel", "Accelerates energy into the chorus climax or pre-chorus drop"],
            ["Melodic Inversion", "Interval direction (up ↔ down)", "Rhythm & interval sizes", "Organic B-section or counter-phrase that still feels related"],
            ["Augmentation / Diminution", "Note durations (slower / faster)", "Pitch order & contour", "Half-time stadium bridge (aug.) or double-time riff (dim.)"],
          ],
        },
      ],
      examples: [
        {
          id: "ch10-ex6-tonal-sequence-aabc",
          title: "AABC Sentence Structure with Tonal Sequence & Fragmentation",
          key: "C",
          mode: "major",
          tempoBpm: 120,
          chords: [
            { roman: "I", symbol: "C", degree: "1", functionTag: "A: Statement", beats: 4, note: "Motif A: E5–G5–E5–D5" },
            { roman: "V", symbol: "G", degree: "5", functionTag: "A: Answer", beats: 4, note: "Tail lands on D5 → B4" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "A': Sequence", beats: 4, note: "Tonal seq down a 3rd: C5–E5–C5–B4" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "A': Answer", beats: 4, note: "Tail lands on A4" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "B: Fragment 1", beats: 2, note: "Truncated climb: D5–F5!" },
            { roman: "iii7", symbol: "Em7", degree: "3", functionTag: "B: Fragment 2", beats: 2, note: "Climbs a step: E5–G5!" },
            { roman: "IV", symbol: "F", degree: "4", functionTag: "B: Apex", beats: 4, note: "Climax: F5–A5 (single focal point) → G5" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "C: Payoff", beats: 4, note: "Resolves hook title down F5–D5 → C5" },
          ],
          hookTheoryInsight:
            "Every note in this 8-bar chorus descends from one 4-note motif (up a 3rd, back down, step down). Bars 1–2 establish it, bars 3–4 shift it down a diatonic 3rd (tonal sequence), bars 5–6 chop it into rising 2-beat fragments over Dm7–Em7 to double the rhythmic urgency, and bars 7–8 deliver the apex and title cadence.",
          voiceLeading:
            "Motif A (E5–G5–E5–D5) fits C → G cleanly; tonal sequence A' (C5–E5–C5–B4 → A4) fits Am7 → F while keeping identical rhythm. Fragmentation B takes just the opening upward 3rd leap (D5–F5 over Dm7, E5–G5 over Em7, F5–A5 over F) before cascading stepwise G5–F5–D5 over G7 back to C5.",
          realSongs: [
            "Carly Rae Jepsen — 'Call Me Maybe' (textbook AABC chorus: 2-bar motif, sequenced 2-bar repeat, fragmented lift, title payoff)",
            "Katy Perry — 'Firework' (tonal sequences climbing through the pre-chorus and AABC chorus structure)",
            "ABBA — 'Dancing Queen' (masterclass in repeating and sequencing compact rhythmic cells)",
          ],
          guitarTip:
            "Accent the harmonic rhythm acceleration in bar 5 (Dm7 for 2 beats, Em7 for 2 beats) with punchy downstrokes so the fragmentation feels physically faster.",
          pianoTip:
            "Double the rising 2-note fragments in bars 5–6 (D–F, E–G, F–A) in the top voice of your right-hand triads to propel the listener toward the F-major apex.",
        },
        {
          id: "ch10-ex7-real-sequence-mod",
          title: "Real Sequence Driving Chromatic Lift",
          key: "E",
          mode: "minor",
          tempoBpm: 108,
          chords: [
            { roman: "i7", symbol: "Em7", degree: "1", functionTag: "Cell 1 (Home)", beats: 4, note: "Motif: B4–D5–E5–G5–F#5" },
            { roman: "IV7", symbol: "A7", degree: "4", functionTag: "Dorian Push", beats: 4, note: "Resolves F#5 → E5 → C#5" },
            { roman: "bvii7", symbol: "Dm7", degree: "chromatic", functionTag: "Real Seq (-2)", beats: 4, note: "Exact transposition: A4–C5–D5–F5–E5" },
            { roman: "bIII7", symbol: "G7", degree: "3", functionTag: "Real Seq (-2)", beats: 4, note: "Resolves E5 → D5 → B4" },
            { roman: "bVImaj7", symbol: "Cmaj7", degree: "6", functionTag: "Arrival", beats: 4, note: "Breaks sequence: G4–B4–E5" },
            { roman: "V7", symbol: "B7", degree: "5", functionTag: "Dom. Return", beats: 4, note: "Leading tone pull: D#5 → F#5 → E5" },
            { roman: "i7", symbol: "Em7", degree: "1", functionTag: "Tonic", beats: 4, note: "Lands home on E5" },
          ],
          hookTheoryInsight:
            "By shifting the entire Em7 → A7 melodic motif down an exact whole step onto Dm7 → G7, the real sequence temporarily drops the floor out from under the key of E minor—creating a lush, hypnotic floating sensation before Cmaj7 → B7 snaps you cleanly back home.",
          voiceLeading:
            "Compare the two identical chromatic cells: (B–D–E–G–F#–E–C#) over Em7–A7 shifts down exactly 2 semitones to (A–C–D–F–E–D–B) over Dm7–G7. Notice how the guide-tone 3rds and 7ths descend in parallel chromatic chains (D→C#, C→B, then B→A#→B on Cmaj7–B7).",
          realSongs: [
            "Radiohead — 'Paranoid Android' (real sequences shifting dark motifs across non-diatonic roots)",
            "Stevie Wonder — 'Golden Lady' (ascending real sequences ratcheting up emotional euphoria)",
            "The Beatles — 'Michelle' (chromatic descending sequences blending minor and major colors)",
          ],
          guitarTip:
            "Use movable barre shapes (Em7 at fret 7 → A7 at fret 5, then slide the exact same grip down 2 frets to Dm7 at fret 5 → G7 at fret 3) so your fretting hand literally feels the real sequence.",
          pianoTip:
            "Voice both ii7–V7 pairs with identical left-hand shells and right-hand shapes shifted down a whole step, then widen into an open Cmaj7 spread to signal the end of the sequence.",
        },
      ],
      commonTraps: [
        "Writing 'through-composed' choruses where every 2 bars invents an unrelated rhythm—if you can't clap the chorus rhythm and hear a clear repeating pattern, it needs tighter motivic economy.",
        "Repeating a motif three times identically without variation (AAA), which feels stagnant—the third hearing (bar 5) almost always wants fragmentation, a pitch jump, or rhythmic displacement.",
        "Forcing a real sequence too far outside the key without a smooth dominant pivot (like B7 or G7) to bring the listener back home.",
        "Confusing lyric repetition with melodic repetition—even when the words change every line, repeating the rhythmic and intervallic motif glues the chorus together.",
      ],
      songwritingMoves: [
        "The 4-Note Challenge: Write an entire 8-bar chorus using ONLY one 4-note motif. State it in bars 1–2, sequence it in bars 3–4, chop it to 2 notes in bars 5–6, and resolve it in bars 7–8.",
        "Rhythmic Shift Remix: Take a chorus line that feels slightly square, copy it to bar 3, and nudge the entire phrase one eighth-note earlier (or later) to inject instant syncopation.",
        "Real-Sequence Bridge Lift: Borrow your chorus's 2-bar motif for the bridge, shift it up a minor 3rd or whole step literally (real sequence) over matching chords, then drop back into the home key's V7.",
        "Half-Time Augmentation Outro: Take your main synth or vocal hook and stretch every note duration to twice its length over the final chords for an anthemic, slow-motion closer.",
      ],
    },

    // =========================================================================
    // SECTION 4: GUIDE-TONE VOICE LEADING & COUNTERMELODY CRAFT
    // =========================================================================
    {
      id: "ch10-s4-guide-tones-countermelody",
      title: "Guide-Tone Voice Leading & Countermelody Craft",
      level: "Advanced",
      hooktheoryRef: "Hooktheory II Ch. 6 & Jazz/Pop Arranging — Inner Voices & Countermelodies",
      summary:
        "Guide tones (3rds and 7ths) form the invisible melodic skeleton inside every great chord progression. Once you see how they connect by half-step and whole-step, you can write backing vocals, synth leads, and guitar countermelodies that converse effortlessly with your lead vocal.",
      deepDive: [
        "Inside any 7th chord, not all four notes carry equal harmonic weight. The root gives the chord its gravitational floor (and is usually already covered by the bass), while the 5th is acoustically neutral—it blends so seamlessly into the root's overtone series that you can delete it without changing the chord's identity. The 3rd and the 7th are the guide tones: the 3rd defines whether the chord is happy or sad (major vs. minor), and the 7th defines whether the chord is stable or begging to resolve (maj7 vs. dominant 7).",
        "When chords move in circle-of-fifths motion (such as ii7 → V7 → Imaj7 → vi7), the guide tones weave together with astonishing economy: the 7th of each chord drops smoothly by half-step or whole-step to become the 3rd of the next chord, while the 3rd stays as a common tone (becoming the 7th of the next chord). Tracing these two intertwined guide-tone threads reveals a built-in inner melody that is already lurking inside your progression—ideal for string pads, Rhodes voicings, or lush backing vocal oohs.",
        "When you graduate from inner-voice pads to an active countermelody—a secondary vocal line, electric guitar riff, horn answer, or synth lead—the single golden rule is Rhythmic Complementarity. Two melodies fighting for attention on the exact same syllables cancel each other out into clutter. Instead, treat the lead and countermelody like two witty conversationalists: when the lead vocal is singing fast lyrics or moving actively, the countermelody holds a long guide tone or rests completely. The instant the lead holds a sustained note or breathes at the end of a phrase, the countermelody steps into the gap and speaks.",
        "To make a countermelody pop out of the mix without turning up the fader, separate it from the lead in both register and timbre. If your lead vocal sits in the warm C4–C5 midrange, tuck a cello or baritone backing vocal a 3rd to a 6th below it, or float a bell-like guitar/synth countermelody an octave above it. Combine that frequency pocket with rhythmic call-and-response and smooth guide-tone targets, and your arrangement will sound effortlessly rich and uncrowded.",
      ],
      concepts: [
        {
          term: "Guide-Tone Line (3rds & 7ths)",
          formula: "Connect 3rd ↔ 7th across each chord change by step or common tone",
          explanation:
            "Every chord's 3rd and 7th carry its full harmonic color. Threading them together with minimal pitch movement creates silky voice leading and an instant secondary melody for keys, strings, or backing vocals.",
          emotionalColor: "Smooth, sophisticated, cohesive, lush",
          example:
            "In Dm7 → G7 → Cmaj7: Thread A goes F (3rd) → F (7th) → E (3rd); Thread B goes C (7th) → B (3rd) → B (7th).",
        },
        {
          term: "Rhythmic Complementarity (Call-and-Response)",
          formula: "Lead Active = Countermelody Holds/Rests | Lead Holds/Rests = Countermelody Moves",
          explanation:
            "The golden rule of polyphonic arranging. Interlocking rhythmic windows ensures the listener's ear can track both lines simultaneously without cognitive overload or frequency masking.",
          emotionalColor: "Conversational, alive, wide, uncluttered",
          example:
            "Lead sings beats 1–2.5 and sustains through beat 4; clean electric guitar plays a crisp 3-note answer on beats 3–4.5.",
        },
        {
          term: "Inner-Voice Line Cliché Counterpoint",
          formula: "Static Chord Root + Chromatic Descending/Ascending Inner Voice (8 → 7 → b7 → 6)",
          explanation:
            "Holding a chord's harmonic anchor while a single inner voice crawls chromatically creates hypnotic counterpoint inside a single harmony—bridging harmony and countermelody into one signature hook.",
          emotionalColor: "Nostalgic, cinematic, bittersweet, timeless",
          example:
            "Am → Am/G# → Am/G → D7/F# (chromatic descent A → G# → G → F# moving against a soaring vocal melody).",
        },
        {
          term: "Register & Timbral Separation",
          formula: "Distinct Pitch Band (below or above lead) + Contrasting Attack/Tone",
          explanation:
            "Countermelodies succeed when they occupy their own sonic lane. Pairing a breathy midrange vocal with a plucked high guitar or warm low cello prevents masking even during overlapping phrases.",
          emotionalColor: "Spacious, transparent, three-dimensional",
          example:
            "Vocal lead in C4–G4 paired with a bright muted-pluck synth countermelody in G5–E6 answering on beats 3 and 4.",
        },
      ],
      tables: [
        {
          caption: "Guide-Tone Resolution Map in C Major (Dm7 → G7 → Cmaj7 → Am7)",
          headers: ["Chord", "3rd (Color)", "7th (Tension)", "Resolution to Next Chord"],
          rows: [
            ["Dm7 (ii7)", "F", "C", "7th (C) drops half-step → B (3rd of G7); 3rd (F) holds → F (7th of G7)"],
            ["G7 (V7)", "B", "F", "7th (F) drops half-step → E (3rd of Cmaj7); 3rd (B) holds → B (7th of Cmaj7)"],
            ["Cmaj7 (Imaj7)", "E", "B", "7th (B) drops whole-step → A (root) or G (7th of Am7); 3rd (E) holds → E (5th of Am7)"],
            ["Am7 (vi7)", "C", "G", "7th (G) drops whole-step → F (3rd of Dm7); 3rd (C) holds → C (7th of Dm7)"],
          ],
        },
      ],
      examples: [
        {
          id: "ch10-ex8-guide-tone-chain",
          title: "Smooth 7th-to-3rd Guide-Tone Backbone",
          key: "C",
          mode: "major",
          tempoBpm: 92,
          chords: [
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "Guide tones: F (3rd) & C (7th)" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "C → B (3rd); F holds (7th)" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "F → E (3rd); B holds (7th)" },
            { roman: "vi7", symbol: "Am7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "G (7th) & C (3rd) prepare Dm7" },
            { roman: "ii7", symbol: "Dm7", degree: "2", functionTag: "Predominant", beats: 4, note: "G → F (3rd); C holds (7th)" },
            { roman: "V7", symbol: "G7", degree: "5", functionTag: "Dominant", beats: 4, note: "C → B (3rd); F holds (7th)" },
            { roman: "Imaj7", symbol: "Cmaj7", degree: "1", functionTag: "Tonic", beats: 4, note: "F → E (3rd); B holds → resolves" },
          ],
          hookTheoryInsight:
            "Notice how little the inner voices move: over seven bars of shifting bass roots, the two guide-tone threads never jump more than a whole step. That silky inner motion gives R&B, neo-soul, and sophisticated pop their expensive, floating feel.",
          voiceLeading:
            "Voice 1 (upper guide): F4 (Dm7) → F4 (G7) → E4 (Cmaj7) → G4 (Am7) → F4 (Dm7) → F4 (G7) → E4 (Cmaj7). Voice 2 (lower guide): C4 (Dm7) → B3 (G7) → B3 (Cmaj7) → C4 (Am7) → C4 (Dm7) → B3 (G7) → B3 (Cmaj7). Sing a free lead melody above this bed and it will sound instantly glued to the chords.",
          realSongs: [
            "Frank Ocean — 'Pink + White' (floating maj7/m7 guide-tone voicings carrying the entire groove)",
            "Bruno Mars / Silk Sonic — 'Leave the Door Open' (silky 7th-to-3rd voice leading in Rhodes and backing vocals)",
            "Bill Withers — 'Just the Two of Us' (classic guide-tone chains driving lush pop-soul harmony)",
          ],
          guitarTip:
            "Play three-note shell voicings on the A, D, and G strings (Dm7: x535xx → G7: 3x34xx → Cmaj7: x324xx → Am7: 5x55xx) so your fingertips literally trace the guide tones.",
          pianoTip:
            "Play only roots in the left hand and ONLY the two guide tones (3rd + 7th) in the right hand first—once you hear how complete the chords sound, add color tones (9ths/13ths) on top.",
        },
        {
          id: "ch10-ex9-line-cliche-inner",
          title: "Descending Inner-Voice Counterpoint (Line Cliché)",
          key: "A",
          mode: "minor",
          tempoBpm: 84,
          chords: [
            { roman: "i", symbol: "Am", degree: "1", functionTag: "Tonic", beats: 4, note: "Chromatic line starts on A" },
            { roman: "i/7", symbol: "Am/G#", degree: "chromatic", functionTag: "Inner Walk", beats: 4, note: "A → G# (minor-major 7 ache)" },
            { roman: "i/b7", symbol: "Am/G", degree: "7", functionTag: "Inner Walk", beats: 4, note: "G# → G (natural minor 7th)" },
            { roman: "IV6/5", symbol: "D7/F#", degree: "4", functionTag: "Dorian Pivot", beats: 4, note: "G → F# (brightens into D7!)" },
            { roman: "bVImaj7", symbol: "Fmaj7", degree: "6", functionTag: "Predominant", beats: 4, note: "F# → F natural (deep sigh)" },
            { roman: "V7", symbol: "E7", degree: "5", functionTag: "Dominant", beats: 4, note: "F → E (completes 6-note descent)" },
          ],
          hookTheoryInsight:
            "A single descending chromatic line (A → G# → G → F# → F → E) acts as a built-in countermelody against the lead vocal. Because the ear locks onto that inexorable half-step descent, the vocal above it can stay remarkably simple and still feel deeply tragic.",
          voiceLeading:
            "Moving voice: A → G# → G → F# → F → E (six consecutive half-steps!). Static upper tones C5 and E5 hover calmly above the first three chords before C5 shifts to D5/C5 on D7/F#, E5 holds on Fmaj7, and D5/G#4 resolve on E7.",
          realSongs: [
            "Led Zeppelin — 'Stairway to Heaven' (the iconic Am → Am/G# → Am/G → D/F# → Fmaj7 opening counterpoint)",
            "The Beatles — 'While My Guitar Gently Weeps' (descending bass line cliché under an expressive lead vocal)",
            "Eagles — 'Hotel California' (inner descending guide-tone line driving the entire verse)",
          ],
          guitarTip:
            "Fingerpick the classic Am shape while walking the D string (or low E string) down one fret per bar: x02210 → x01210 (or 4x2210) → 3x2210 → 2x0212 → 1x2210 → 020100.",
          pianoTip:
            "Keep the Am triad (A–C–E) steady in your right hand while your left-hand thumb walks chromatically downward A3 → G#3 → G3 → F#3 → F3 → E3.",
        },
        {
          id: "ch10-ex10-call-response-counter",
          title: "Rhythmic Complementarity in a Pop/Rock Arrangement",
          key: "Eb",
          mode: "major",
          tempoBpm: 104,
          chords: [
            { roman: "I", symbol: "Eb", degree: "1", functionTag: "Tonic", beats: 4, note: "Lead: beats 1–2.5 (Bb4–G4); Guitar answer: beats 3–4 (F5–G5–Bb5)" },
            { roman: "V6", symbol: "Bb/D", degree: "5", functionTag: "Passing Bass", beats: 4, note: "Lead holds F4; Guitar answers D5–F5–A5" },
            { roman: "vi7", symbol: "Cm7", degree: "6", functionTag: "Tonic Sub", beats: 4, note: "Lead: beats 1–2.5 (G4–Eb4); Guitar answers Bb4–C5–Eb5" },
            { roman: "IVadd9", symbol: "Abadd9", degree: "4", functionTag: "Predominant", beats: 4, note: "Lead holds Eb4; Guitar answers Bb5–Ab5–G5" },
            { roman: "I6", symbol: "Eb/G", degree: "1", functionTag: "Tonic Inv.", beats: 2, note: "Both voices converge in 3rds" },
            { roman: "ii7", symbol: "Fm7", degree: "2", functionTag: "Predominant", beats: 2, note: "Guitar steps down Ab5 → G5" },
            { roman: "V7", symbol: "Bb7", degree: "5", functionTag: "Dominant", beats: 4, note: "Lead rests; Guitar plays rising pickup F5–G5–Ab5 → G5" },
          ],
          hookTheoryInsight:
            "This arrangement sounds twice as rich as a standard chord strumming track, yet it never feels busy. Every time the singer finishes a lyrical phrase on beat 2.5, the clean guitar steps into the empty window on beats 3–4, targeting the 3rd or 9th of the chord before stepping back out of the way.",
          voiceLeading:
            "Lead vocal stays in the warm Eb4–Bb4 register on beats 1–2.5. The countermelody lives an octave higher (Bb4–Bb5) exclusively on beats 3–4.5, aiming for chord color tones: G5 (3rd of Eb), F5 (5th of Bb/D), Eb5 (3rd of Cm7), and Bb5 (9th of Abadd9) resolving down to Ab5.",
          realSongs: [
            "Fleetwood Mac — 'Dreams' & 'Go Your Own Way' (Lindsey Buckingham's guitar fills answering Stevie Nicks's vocal rests)",
            "The Police — 'Every Breath You Take' (guitar arpeggio countermelody interlocking with Sting's sparse vocal phrasing)",
            "Daft Punk — 'Instant Crush' (synth counter-lines blooming in the exact gaps between vocal lines)",
          ],
          guitarTip:
            "Use a bright bridge-pickup or neck-plus-middle clean tone with light slapback delay, and mute cleanly on beat 1 so the vocal attack owns the downbeat.",
          pianoTip:
            "Comp the chords softly in the midrange on beats 1 and 2, then play the crisp countermelody response an octave higher on beats 3 and 4.",
        },
      ],
      commonTraps: [
        "Writing a countermelody that moves in the exact same rhythm as the lead vocal—this turns counterpoint into mere harmony doubling and crowds the lyric.",
        "Placing the countermelody in the exact same octave and midrange timbre as the lead vocal, causing frequency masking where neither line reads clearly.",
        "Targeting roots and 5ths exclusively in your countermelody, which makes it sound hollow and static compared to targeting 3rds, 7ths, and 9ths.",
        "Forgetting to leave breathing room—a great countermelody often plays for only 30–40% of the bar, letting silence frame its entrances.",
      ],
      songwritingMoves: [
        "The Mute-and-Answer Method: Loop your vocal chorus with ONLY bass and drums. Mark every empty gap where the vocal holds a long note or breathes, and improvise a 2–4 note synth or guitar phrase strictly inside those gaps.",
        "Guide-Tone Pad Extraction: Before programming synth strings or backing vocals, write out just the 3rds and 7ths of your progression connected by the shortest possible steps—that 2-note thread is your instant arrangement glue.",
        "The Octaves-Apart Backing Vocal: Take a key counter-phrase from your pre-chorus, put it a 3rd below the lead in the first chorus, and flip it an octave above (or into call-and-response) in the final chorus.",
        "Turn a Line Cliché into a Riff: Hold a minor or major triad while walking one inner note down chromatically (8 → 7 → b7 → 6) on acoustic guitar or cello to create instant contrapuntal motion.",
      ],
    },

    // =========================================================================
    // SECTION 5: PRACTICAL SPECIES COUNTERPOINT FOR MODERN PRODUCERS
    // =========================================================================
    {
      id: "ch10-s5-species-counterpoint",
      title: "Practical Species Counterpoint for Modern Producers & Songwriters",
      level: "Masterclass",
      hooktheoryRef: "Masterclass — Fux's 5 Species Translated to DAW & Band Arranging",
      summary:
        "Species counterpoint isn't a dusty 18th-century museum exercise—it's the original blueprint for clean, three-dimensional mixing. By translating the five species and four types of voice motion into your DAW, you can make a two-part arrangement sound massive.",
      deepDive: [
        "In 1725, Johann Joseph Fux codified five progressive 'species' of counterpoint to train composers to write independent voices. Strip away the Latin terminology and you are looking at the exact rhythmic layers of a modern DAW session. First species (1:1 note-against-note) is a slow vocal duet or lush pad block. Second species (2:1) is a moving half-note bassline walking beneath a sustained vocal. Third species (4:1) is an eighth- or sixteenth-note arpeggiated guitar or synth pattern weaving against slower chords. Fourth species (syncopated ties across barlines) is the suspension engine that creates R&B and pop groove. Fifth species ('florid' counterpoint) blends all four freely—which is literally what a finished radio mix does.",
        "At the heart of counterpoint are four types of relative motion between any two voices: contrary motion (voices move in opposite directions), oblique motion (one voice holds still while the other moves), similar motion (both move the same direction by different intervals), and parallel motion (both move the same direction by the exact same interval). When you want a sparse arrangement—say, just a lead vocal and a bassline, or two singers in a quiet bridge—to sound wide and three-dimensional, contrary and oblique motion are your secret weapons. They give each voice unmistakable autonomy.",
        "This immediately demystifies classical theory's most infamous rule: 'avoid parallel 5ths and parallel octaves.' It was never an arbitrary ban on how 5ths sound—it's a law of psychoacoustics. Because octaves (2:1 frequency ratio) and perfect 5ths (3:2 ratio) share so many overtones, moving two voices together in parallel 5ths or octaves causes the human brain to fuse them into a single, thicker instrument. That fusion is *fantastic* when you want a rock guitar power chord or a unison-doubled EDM lead synth. It is *counterproductive* when you want two vocalists or a bass and lead melody to sound like two independent characters—because suddenly one voice seems to vanish into the other.",
        "The highest-leverage workflow hack in modern production is the Outer-Voice Audit: mute every pad, snare, percussion loop, and guitar strum in your DAW, leaving ONLY your lead vocal (top voice) and your bassline (bottom voice). Listen to just those two lines together. If they move mostly in contrary and oblique motion, landing frequently on warm imperfect consonances (3rds, 6ths, and 10ths) on strong beats and avoiding accidental parallel octaves, your song's structural frame is rock solid—every instrument you unmute afterward will lock effortlessly into place.",
      ],
      concepts: [
        {
          term: "The 5 Species in a Modern DAW",
          formula: "1st (1:1) → 2nd (2:1) → 3rd (4:1) → 4th (Syncopated Suspensions) → 5th (Florid Mix)",
          explanation:
            "Each species represents a rhythmic contrast ratio between two tracks. Assigning different species to different instruments (e.g., 1st-species pad, 2nd-species bass, 3rd-species arpeggio, 5th-species vocal) creates automatic mix clarity.",
          emotionalColor: "Architectural, balanced, crystal-clear, dynamic",
          example:
            "Vocal sings florid 5th-species phrasing while bass plays steady 2nd-species half-notes and a plucked synth runs 3rd-species eighth-note arpeggios.",
        },
        {
          term: "Contrary & Oblique Motion",
          formula: "Contrary: Voice A ↑ while Voice B ↓ | Oblique: Voice A holds while Voice B moves",
          explanation:
            "The two strongest generators of polyphonic independence. Contrary motion expands the stereo/pitch frame dramatically; oblique motion (like a pedal tone under a moving melody) creates hypnotic focus.",
          emotionalColor: "Expansive, dramatic, spacious, independent",
          example:
            "Bass descending G → F# → E → D while the chorus melody climbs B4 → C5 → D5 → F#5 in opposite directions.",
        },
        {
          term: "Parallel 5ths & Octaves: Fusion vs. Independence",
          formula: "Parallel 5th/8ve = Timbral Fusion | Parallel 3rd/6th = Sweet Harmony | Contrary = True Independence",
          explanation:
            "Use parallel 5ths/octaves intentionally when you want power and reinforcement (power chords, doubled hooks, gang vocals). Avoid them when writing independent basslines, string arrangements, or two-part vocal counterpoint.",
          emotionalColor: "Parallel 5th/8ve: heavy, unified, raw | 3rds/6ths: sweet, warm | Contrary: towering, orchestral",
          example:
            "Fixing an accidental bass/vocal parallel octave (G2→A2 under G4→A4) by keeping the bass on G2→F#2 (contrary) or B2 (3rd below).",
        },
        {
          term: "Outer-Voice Framing (Lead + Bass Audit)",
          formula: "Solo Lead + Bass → Aim for 3rds, 6ths, 10ths & Contrary Motion on Strong Beats",
          explanation:
            "The ear tracks the highest and lowest frequencies first. Engineering a strong two-part counterpoint between your vocal melody and bassline guarantees that the entire production feels cohesive and huge.",
          emotionalColor: "Grounded, towering, effortless clarity",
          example:
            "Soloing vocal and bass in a chorus and inverting a root-position chord (D → D/F#, or G → G/B) to turn a stagnant bassline into a contrary-motion melody.",
        },
      ],
      tables: [
        {
          caption: "Fux's Five Species of Counterpoint Translated to Modern DAW Arrangements",
          headers: ["Species", "Rhythmic Ratio", "Core Technique", "Modern Production Equivalent"],
          rows: [
            ["1st Species", "1:1 (Note vs. Note)", "Pure consonances (3rds, 6ths, 10ths) in contrary/oblique motion", "Tight 2-part vocal harmony duet, slow brass/pad block"],
            ["2nd Species", "2:1 (Two vs. One)", "Strong-beat consonances bridged by weak-beat passing tones", "Walking bassline or half-note cello moving under a vocal"],
            ["3rd Species", "4:1 (Four vs. One)", "Fluid stepwise runs, neighbor tones, and double neighbors", "Arpeggiated acoustic guitar, synth plucks, or disco bass"],
            ["4th Species", "Syncopated Ties", "Prepared dissonances tied across barlines resolving down (4–3, 7–6)", "R&B/pop syncopated keys, weeping string suspensions"],
            ["5th Species (Florid)", "Mixed Rhythms", "Freely blends 1st–4th species with rests and rhythmic curves", "Complete lead vocal + countermelody + bass production"],
          ],
        },
        {
          caption: "The Four Types of Contrapuntal Motion",
          headers: ["Motion Type", "Direction of Voices", "Perceived Independence", "Best Use in Songwriting"],
          rows: [
            ["Contrary", "Opposite (↑ vs. ↓)", "Highest — voices feel completely autonomous", "Chorus climaxes, bass vs. vocal outer framing, epic bridges"],
            ["Oblique", "One static, one moving", "High — moving line shines against a stable anchor", "Pre-chorus pedals, drone intros, atmospheric verses"],
            ["Similar", "Same direction, different intervals", "Moderate — natural energy without fusion", "Driving pre-choruses, smooth ensemble swells"],
            ["Parallel", "Same direction, identical interval", "Low (5ths/8ves fuse; 3rds/6ths blend sweetly)", "3rds/6ths: pop vocal harmonies | 5ths/8ves: rock power riffs & doubled leads"],
          ],
        },
      ],
      examples: [
        {
          id: "ch10-ex11-contrary-outer-voices",
          title: "Contrary Motion Outer-Voice Framework (Canon-Style Lift)",
          key: "G",
          mode: "major",
          tempoBpm: 98,
          chords: [
            { roman: "I", symbol: "G", degree: "1", functionTag: "Tonic", beats: 2, note: "Bass G2 | Melody B4 (10th)" },
            { roman: "V6", symbol: "D/F#", degree: "5", functionTag: "Contrary Step", beats: 2, note: "Bass ↓ F#2 | Melody ↑ C5→D5 (6th)" },
            { roman: "vi7", symbol: "Em7", degree: "6", functionTag: "Contrary Step", beats: 2, note: "Bass ↓ E2 | Melody ↑ E5 (8ve briefly, then G5)" },
            { roman: "V", symbol: "D", degree: "5", functionTag: "Contrary Step", beats: 2, note: "Bass ↓ D2 | Melody ↑ F#5 (10th)" },
            { roman: "IVmaj7", symbol: "Cmaj7", degree: "4", functionTag: "Widest Frame", beats: 2, note: "Bass ↓ C2 | Melody ↑ G5 (12th/5th) → E5 (10th)" },
            { roman: "I6", symbol: "G/B", degree: "1", functionTag: "Contrary Step", beats: 2, note: "Bass ↓ B1 | Melody holds G5 (oblique!)" },
            { roman: "ii7", symbol: "Am7", degree: "2", functionTag: "Predominant", beats: 2, note: "Bass ↓ A1 | Melody ↓ E5 (12th) → C5 (10th)" },
            { roman: "V7", symbol: "D7", degree: "5", functionTag: "Dominant", beats: 2, note: "Bass ↑ D2 | Melody ↑ F#5 → G5" },
          ],
          hookTheoryInsight:
            "By walking the bass steadily downward in first inversions (G → F# → E → D → C → B → A) while the melody climbs steadily upward (B4 → D5 → E5 → F#5 → G5), the pitch space opens like a camera zooming out to a widescreen landscape. Even played on just a single piano or guitar, it sounds symphonic.",
          voiceLeading:
            "Outer-voice intervals on strong beats: G2+B4 (major 10th), F#2+D5 (minor 6th), E2+G5 (minor 10th), D2+F#5 (major 10th), C2+E5 (major 10th), B1+G5 (minor 6th), A1+C5 (minor 10th), D2+F#5 (major 10th). Notice how 10ths and 6ths dominate almost every downbeat—zero parallel 5ths or 8ves, pure contrary-motion majesty.",
          realSongs: [
            "Procol Harum — 'A Whiter Shade of Pale' (Bach-inspired descending bassline against soaring contrary-motion organ melody)",
            "The Beatles — 'For No One' (Paul McCartney's stepwise descending bassline in textbook contrary motion against the vocal)",
            "Billy Joel — 'Piano Man' (descending slash-chord bass walk framing the chorus melody)",
          ],
          guitarTip:
            "Use your thumb or index finger to pick the descending bass notes crisply (3→2→0 on low E, then 5→3→2→0 on A string) while your ring finger plucks the ascending top melody on the B and high E strings.",
          pianoTip:
            "Practice playing ONLY the left-hand bass walk and the right-hand top melody first—notice how complete the harmony already feels before you add a single inner chord tone.",
        },
        {
          id: "ch10-ex12-oblique-florid-duet",
          title: "Oblique & Florid (5th Species) Vocal/Synth Duet",
          key: "D",
          mode: "minor",
          tempoBpm: 90,
          chords: [
            { roman: "i9", symbol: "Dm9", degree: "1", functionTag: "Oblique Pedal", beats: 4, note: "Bass holds D2; Lead weaves florid 5th-species line" },
            { roman: "bVI/1", symbol: "Bb/D", degree: "6", functionTag: "Oblique Pedal", beats: 4, note: "Bass holds D2; Counter-voice suspends E4 → D4" },
            { roman: "iv7/1", symbol: "Gm7/D", degree: "4", functionTag: "Oblique Pedal", beats: 4, note: "Bass holds D2; Lead climbs F4–G4–A4–Bb4" },
            { roman: "V7", symbol: "A7", degree: "5", functionTag: "Pivot", beats: 4, note: "Bass steps to A2; Counter-voice resolves Bb4 → A4" },
            { roman: "i", symbol: "Dm", degree: "1", functionTag: "Contrary Open", beats: 2, note: "Bass D2 | Counter-voice F4" },
            { roman: "bVII", symbol: "C", degree: "7", functionTag: "Contrary Open", beats: 2, note: "Bass ↓ C2 | Counter-voice ↑ G4 (12th/5th)" },
            { roman: "bVI", symbol: "Bb", degree: "6", functionTag: "Contrary Open", beats: 2, note: "Bass ↓ Bb1 | Counter-voice ↑ A4 (major 7th sigh) → G4" },
            { roman: "V7", symbol: "A7", degree: "5", functionTag: "Dominant", beats: 2, note: "Bass ↓ A1 | Counter-voice ↑ C#5 (10th)" },
          ],
          hookTheoryInsight:
            "This 8-bar progression pairs two contrasting contrapuntal textures back-to-back. Bars 1–4 lock into oblique motion (a hypnotic D pedal while a florid melody and 4th-species suspension weave above it); bars 5–8 break the anchor loose into an Andalusian descending bass (D → C → Bb → A) pushed against a rising countermelody for dramatic release.",
          voiceLeading:
            "Bars 1–4 (Oblique): D2 pedal anchors Dm9 → Bb/D → Gm7/D while Voice 1 moves freely in mixed rhythms (5th species) and Voice 2 ties suspensions across barlines (E4→D4 on Bb/D, C5→Bb4 on Gm7/D, Bb4→A4 on A7). Bars 5–8 (Contrary): Bass walks D2→C2→Bb1→A1 while upper voice climbs F4→G4→A4→C#5.",
          realSongs: [
            "Billie Eilish — 'when the party's over' (sparse, haunting multi-part vocal counterpoint using oblique holds and suspensions)",
            "Imogen Heap — 'Hide and Seek' (modern florid vocal counterpoint with suspended clusters and contrary swells)",
            "Fleet Foxes — 'Helplessness Blues' (lush folk choral counterpoint blending oblique drones with contrary-motion climbs)",
          ],
          guitarTip:
            "Tune to Drop D (D–A–D–G–B–E) so the open low D string drones effortlessly through bars 1–4, then walk down the 6th string (fret 0 → C on A string fret 3 → Bb fret 1 → A open) in bars 5–8.",
          pianoTip:
            "Sustain D2 with the damper pedal (or left-hand pinky) during bars 1–4 while playing two independent right-hand voices with slightly different touch velocities, then lift the pedal on bar 5 so the descending bass walk cuts through cleanly.",
        },
      ],
      commonTraps: [
        "Copying your vocal melody's exact contour in the bassline (accidental parallel octaves), which collapses the stereo height of your track and makes the bass feel sluggish.",
        "Stacking four instruments all playing 3rd-species (sixteenth-note) arpeggios at once—when every track shares the same rhythmic species, the mix turns to gray mud.",
        "Treating 'no parallel 5ths' as a rigid dogma in rock, hip-hop, or EDM—power chords and doubled synth leads rely on parallel 5ths/octaves for intentional punch.",
        "Forgetting to audition vocal + bass soloed—cluttered midrange chords often disguise weak outer-voice motion that makes a chorus feel curiously flat.",
      ],
      songwritingMoves: [
        "The 60-Second Outer-Voice Solo: Mute everything in your DAW except lead vocal and bass. Wherever both lines move in the same direction into an octave or 5th, re-voice the bass to a chord inversion (1st inversion /3rd) to create instant contrary motion.",
        "Species Layering Checklist: Assign each core track a distinct species—e.g., 1st-species warm pad, 2nd-species moving bass, 3rd-species rhythmic guitar/synth, and 5th-species lead vocal—so every instrument owns its own rhythmic lane.",
        "The Sparse Bridge Duet: Strip your bridge down to just two voices (lead vocal + cello or vocal + clean guitar) moving mostly in 3rds, 6ths, and contrary motion; the sudden intimacy makes the final chorus hit twice as hard.",
        "Intentional Fusion Switch: Use contrary motion and 3rds/6ths in your backing vocals during the verse for airy width, then switch to unison/octave doubling on the chorus title hook for maximum stadium impact.",
      ],
    },
  ],
  drills: [
    {
      title: "NCT Emotional Re-Sculpting (Skeleton to Appoggiatura Hook)",
      prompt:
        "Load the G-major ballad bed below. First, write a 4-bar melody using ONLY chord tones on beats 1 and 3. Next, transform at least three downbeats into strong-beat appoggiaturas (leaping up to a 9th or 4th on beat 1 and resolving down by step on beat 2) and add one syncopated anticipation on the 'and' of beat 4 leading back into G.",
      targetProgression: "G D/F# Em7 Cmaj7 D7",
      checkYourself:
        "Compare your chord-tone draft to your NCT version: does the appoggiatura version feel noticeably more vulnerable on beat 1, and does every accented dissonance resolve smoothly downward by step?",
    },
    {
      title: "Single-Climax Arch & Gap-Fill Chorus Draft",
      prompt:
        "Over this F-major chorus progression, write an 8-bar melody that stays below C5 for bars 1–2, launches a single wide upward leap (a 6th or octave) onto your chorus apex over Dm7, and immediately fills that gap with a stepwise downward cascade through Bb → F/C → C7 → F.",
      targetProgression: "F C/E Dm7 Bb F/C C7 F",
      checkYourself:
        "Look at your MIDI piano roll zoomed out: is there unmistakably ONE highest pitch focal point in the entire chorus, and does the line immediately step downward to recover from the big leap?",
    },
    {
      title: "AABC Sentence & Tonal Sequence Builder",
      prompt:
        "Invent one sticky 4-note rhythmic motif over C → G (bars 1–2). Sequence it down a diatonic 3rd over Am7 → F (bars 3–4), then truncate it to a rising 2-note fragment over Dm7 → Em7 → F (bars 5–6) before writing a fresh cadential title resolution over G7 (bar 7–8).",
      targetProgression: "C G Am7 F Dm7 Em7 F G7",
      checkYourself:
        "Can you clap the rhythm of bars 1–2 and immediately recognize it in bars 3–4, while feeling a clear surge of rhythmic acceleration in bars 5–6?",
    },
    {
      title: "Outer-Voice Contrary Motion & Call-and-Response Countermelody",
      prompt:
        "Over this descending-bass G-major progression, write a lead vocal melody that climbs upward in contrary motion against the falling bass (G → F# → E → D → C → B → A) on beats 1–2.5 of each phrase. Then add a second track (clean guitar or synth) that stays completely silent while the vocal moves and plays a 2–3 note countermelody answer on beats 3–4 targeting each chord's 3rd or 9th.",
      targetProgression: "G D/F# Em7 D Cmaj7 G/B Am7 D7",
      checkYourself:
        "Solo ONLY the lead vocal and bassline: do they move predominantly in contrary motion landing on 3rds, 6ths, and 10ths? Then unmute your countermelody: does it breathe exclusively in the vocal's resting windows?",
    },
  ],
};
