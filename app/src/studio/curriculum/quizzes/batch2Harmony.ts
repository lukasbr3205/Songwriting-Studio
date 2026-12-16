// Wave 11 Lesson Quizzes — Batch 2: Harmony (Lessons 11–22, 12 questions each = 144 total).

import type { QuizQuestion } from "./types";

export const QUIZZES_HARMONY: Record<string, QuizQuestion[]> = {
  major: [
    {
      id: "major-q01",
      page: 1,
      question:
        "Beyond which chord symbol you write first, what actually establishes a major key's sense of home for the listener?",
      options: [
        "Using all seven diatonic chords before repeating the first bar",
        "Repetition, phrase endings, duration, and bass emphasis",
        "Starting the melody strictly on the root note of the scale",
        "Keeping every chord to the exact same two-beat length",
      ],
      correctIndex: 1,
      explanation:
        "A major key's home emerges through repetition, phrase endings, duration, and bass emphasis just as much as the opening chord symbol.",
    },
    {
      id: "major-q02",
      page: 2,
      question:
        "How do you build the diatonic triads of a major key, and what is the resulting chord family in C major?",
      options: [
        "Stack adjacent scale notes; C, D, E, F, G, A, B",
        "Take a scale note, skip one, take the next, and repeat; C, Dm, Em, F, G, Am, Bdim",
        "Alternate major and minor thirds randomly; C, D, Em, F, G, Am, Bm",
        "Build major triads on every degree except the seventh; C, D, E, F, G, A, Bdim",
      ],
      correctIndex: 1,
      explanation:
        "Skipping every other note in the C major scale produces C, Dm, Em, F, G, Am, and B diminished, labeled with uppercase Roman numerals for major and lowercase for minor.",
    },
    {
      id: "major-q03",
      page: 3,
      question:
        "When testing each diatonic chord against C by ear before assigning Roman numerals, what should you sort them by?",
      options: [
        "How many open guitar strings each chord uses",
        "Whether the chord is higher or lower in pitch than C",
        "How urgently each chord seems to want to move back to C",
        "How many shared notes each chord has with B diminished",
      ],
      correctIndex: 2,
      explanation:
        "Returning to C after testing each chord individually lets you hear and rank how urgently each harmony wants to move before you label it functionally.",
    },
    {
      id: "major-q04",
      page: 4,
      question:
        "Over the progression C–Dm–Em–G, what chord-tone melody emerges if you follow the thirds of the first three chords and then hold B over G?",
      options: [
        "E–F–G–B, resolving up to C when the loop turns",
        "C–D–E–G, dropping down to F when the loop turns",
        "G–A–B–D, resolving down to A when the loop turns",
        "E–D–C–B, landing on G when the loop turns",
      ],
      correctIndex: 0,
      explanation:
        "Tracking the thirds of C, Dm, and Em produces E–F–G, and continuing to B over G sets up a clean semitone resolution back to C on the repeat.",
    },
    {
      id: "major-q05",
      page: 5,
      question:
        "Why do C and Em work smoothly together as a minimal two-chord verse before you expand to C–Dm–G?",
      options: [
        "They share the root note C in the bass",
        "They share two common tones, E and G, keeping motion gentle",
        "Em contains the leading tone B that forces an immediate cadence",
        "They are a perfect fifth apart in the circle of fifths",
      ],
      correctIndex: 1,
      explanation:
        "C (C–E–G) and Em (E–G–B) share E and G, so alternating them preserves harmonic stillness until adding Dm and G creates a clearer approach home.",
    },
    {
      id: "major-q06",
      page: 5,
      question:
        "When comparing a two-chord verse (C–Em), a three-chord loop (C–Dm–G), and a five-event phrase (C–Em–Dm–G–C), how do you isolate the effect of harmonic pacing?",
      options: [
        "Change the tempo by 10 BPM for each version",
        "Keep the exact same sung pickup across all three versions",
        "Transpose each version to a different key",
        "Switch from strumming to fingerpicking on the longest version",
      ],
      correctIndex: 1,
      explanation:
        "Keeping the same vocal pickup constant across all three chord layouts lets you hear how the chord pacing itself changes the phrase.",
    },
    {
      id: "major-q07",
      page: 6,
      question:
        "On the G, B, and high E strings, which partial triad grips spell C, Dm, and Em moving up the neck?",
      options: [
        "3–3–3 for C, 5–5–5 for Dm, and 7–7–7 for Em",
        "5–5–3 for C, 7–6–5 for Dm, and 9–8–7 for Em",
        "0–1–0 for C, 2–3–1 for Dm, and 4–5–3 for Em",
        "5–6–5 for C, 7–8–7 for Dm, and 9–10–9 for Em",
      ],
      correctIndex: 1,
      explanation:
        "Frets 5–5–3 (C), 7–6–5 (Dm), and 9–8–7 (Em) on the top three strings let you feel the major-to-minor grip change after C and track the bottom or top voice cleanly.",
    },
    {
      id: "major-q08",
      page: 7,
      question:
        "How can you establish C as home more firmly in a simple bass-and-piano arrangement without adding another instrument?",
      options: [
        "Mute the bass on C and bring it in only on Dm and G",
        "Hold C for two full measures before moving more quickly through the other chords",
        "Play all seven diatonic chords in rapid eighth notes",
        "Double the piano's top note two octaves higher on every bar",
      ],
      correctIndex: 1,
      explanation:
        "Extending C for two measures while passing through the remaining chords more quickly gives the tonic extra durational weight without adding tracks.",
    },
    {
      id: "major-q09",
      page: 8,
      question:
        "What is the best safeguard against cramming all seven chords of a major key into a song just because they are available?",
      options: [
        "Limit every song to I, IV, and V permanently",
        "Start with two chords that recolor your favorite melodic note, adding a third only when the phrase needs to turn",
        "Pick chords strictly by rolling dice so you avoid habits",
        "Never repeat any chord twice in the same verse",
      ],
      correctIndex: 1,
      explanation:
        "Starting with two chords that shift the meaning of a favorite melodic pitch—and testing each new chord against that same note—keeps the progression purposeful.",
    },
    {
      id: "major-q10",
      page: 9,
      question:
        "To hear what harmony alone contributes to a title's ending—conclusive versus inviting continuation—what should you keep constant while landing the final word on C versus G?",
      options: [
        "Keep the vocal pitch on G across both versions",
        "Move the vocal pitch from C down to B on the G chord",
        "Switch the drum groove from half-time to double-time",
        "Change the final word to a different vowel sound",
      ],
      correctIndex: 0,
      explanation:
        "Holding the vocal pitch G over both C (where it is the fifth of tonic) and G (where it is the root of dominant) isolates how the chord alone shifts closure versus continuation.",
    },
    {
      id: "major-q11",
      page: 10,
      question:
        "When you transpose the I–ii–iii–V pattern from C major into E-flat major, what are the four chords?",
      options: [
        "Eb, Fm, Gm, and Bb",
        "Eb, F, G, and Bb",
        "Eb, Fm, Gdim, and Bb7",
        "Eb, Ab, Bb, and Cm",
      ],
      correctIndex: 0,
      explanation:
        "In E-flat major, scale degrees I, ii, iii, and V spell Eb, Fm, Gm, and Bb.",
    },
    {
      id: "major-q12",
      page: 10,
      question:
        "After transposing I–ii–iii–V and your vocal melody up to E-flat major, what practical factor should guide whether you keep the new key?",
      options: [
        "Whether the key signature has fewer flats than sharps",
        "Whether the new vocal register and available guitar voicings/open strings improve the line's character",
        "Whether every chord can be played as an open cowboy chord without a capo",
        "Whether the bass line stays below the low E string",
      ],
      correctIndex: 1,
      explanation:
        "Transposing changes both vocal register and guitar string resonances, so you should judge whether the new key's register and voicings genuinely improve the line.",
    },
  ],

  minor: [
    {
      id: "minor-q01",
      page: 1,
      question:
        "What fundamental melodic and harmonic choice sits right below the tonic in minor-key songwriting?",
      options: [
        "Choosing between a major third and a minor third in the tonic triad",
        "Choosing between a whole step below home for a gentler return and a half step below for a sharper pull",
        "Choosing between 3/4 and 4/4 time at every cadence",
        "Choosing whether to omit the fifth of every minor chord",
      ],
      correctIndex: 1,
      explanation:
        "Minor keys let you use either the subtonic a whole step below home or the raised leading tone a half step below, and both colors can coexist in one song.",
    },
    {
      id: "minor-q02",
      page: 2,
      question:
        "In A natural minor, how does raising G to G# transform the fifth-degree chord and its voice leading?",
      options: [
        "It turns Em into E major (and with D, E7), creating a leading tone whose third and seventh resolve to A and C",
        "It turns Em into Edim, removing any pull back to A minor",
        "It turns Am into A major so the song modulates permanently",
        "It replaces the fifth of E minor with F#, making it a suspended chord",
      ],
      correctIndex: 0,
      explanation:
        "Raising G to G# turns the natural-minor v chord (E–G–B) into major V (E–G#–B), and adding D creates E7 whose G# and D resolve cleanly to A and C.",
    },
    {
      id: "minor-q03",
      page: 3,
      question:
        "When testing G versus G# below A without chords, what listening cue shows the difference in pull?",
      options: [
        "Which note is louder when sung on the same vowel",
        "Which lower pitch feels harder to leave hanging in silence before returning to A",
        "Which pitch matches the open B string on guitar",
        "Which pitch makes the tempo feel slower",
      ],
      correctIndex: 1,
      explanation:
        "Singing A–G–A and A–G#–A unaccompanied with equal pauses reveals that G# feels far more urgent and harder to leave hanging in silence.",
    },
    {
      id: "minor-q04",
      page: 4,
      question:
        "Over Am–Dm–F–E7, how does the vocal line A–A–A–G# work across the four bars?",
      options: [
        "A acts as root, fifth, and third across the first three chords, then steps down one semitone to G# on E7 to drive back to A",
        "A stays a non-chord tone until E7 finally makes it a root",
        "G# acts as the seventh of E7 and leaps down to E on Am",
        "A acts as the third of Am, root of Dm, and fifth of F",
      ],
      correctIndex: 0,
      explanation:
        "Holding A reinterprets it as root of Am, fifth of Dm, and third of F before a single half-step dip to G# on E7 supplies clear directional pull back to A.",
    },
    {
      id: "minor-q05",
      page: 5,
      question:
        "How can you combine the gentler minor dominant (Em) and the urgent major dominant (E7) inside the final bar of an A minor loop?",
      options: [
        "Play Em and E7 simultaneously on two guitars",
        "Play Em for the first half of the bar and E7 for the second half, singing G then G# in succession",
        "Replace Am with A major on beat one and keep Em for the whole bar",
        "Drop the bass out completely during E7",
      ],
      correctIndex: 1,
      explanation:
        "Splitting the final bar between Em and E7 lets the melody step G to G#, moving smoothly from a relaxed subtonic color into a sharp leading-tone turnaround.",
    },
    {
      id: "minor-q06",
      page: 5,
      question:
        "Why does replacing E7 with Em and singing G natural feel gentler even though the vocal drops a whole step instead of a half step?",
      options: [
        "Em has fewer notes than E7",
        "G natural lacks the half-step leading-tone pull of G# toward A",
        "A whole step is always quieter than a half step",
        "Em is a tonic-function chord in A minor",
      ],
      correctIndex: 1,
      explanation:
        "Even though A down to G is a wider interval than A down to G#, G natural sits a whole step below A and removes the sharp semitone tension of the leading tone.",
    },
    {
      id: "minor-q07",
      page: 6,
      question:
        "Starting from an open Em chord on guitar, what two small left-hand moves turn it into an open E7 while keeping the low E ringing?",
      options: [
        "Fret the G string at fret 1 (G#) and release the D string to open D",
        "Fret the B string at fret 3 and mute the low E string",
        "Move the entire shape up two frets to F#m",
        "Fret the high E string at fret 1 and keep the G string open",
      ],
      correctIndex: 0,
      explanation:
        "Adding the index finger on G-string fret 1 raises G to G#, and lifting to open D adds the minor seventh, letting you hear and sing the shifting third directly.",
    },
    {
      id: "minor-q08",
      page: 7,
      question:
        "In a dense arrangement, how can you make the shift to G# on the dominant easier to hear?",
      options: [
        "Double G# loudly in every instrument including the bass",
        "Let a single guitar or piano voice introduce G# over a restrained pad while the bass stays on E",
        "Remove the bass E so G# becomes the lowest sounding note",
        "Pan the entire mix hard left during the dominant bar",
      ],
      correctIndex: 1,
      explanation:
        "Introducing G# in a single exposed instrument voice over a steady E bass makes the chromatic inflection stand out more cleanly than doubling it everywhere.",
    },
    {
      id: "minor-q09",
      page: 8,
      question:
        "You wrote a melody that holds G natural over Em, and now you swap Em for E7, causing a strong rub against G#. What are the three practical ways to handle it?",
      options: [
        "Transpose the entire song to C major, delete the vocal, or mute the bass",
        "Shift the vocal to G#, delay the chord's G#, or let the clash resolve quickly if you want bluesy tension",
        "Change E7 to F major, double the tempo, or add reverb",
        "Always erase G natural because cross-relations are forbidden in minor",
      ],
      correctIndex: 1,
      explanation:
        "After isolating the G/G# rub, you can adapt the vocal, delay the chord's altered third, or intentionally keep a brief clash that resolves quickly for bluesy bite.",
    },
    {
      id: "minor-q10",
      page: 9,
      question:
        "How can you pair Em and E7 with lyric structure to sharpen storytelling across a minor-key verse?",
      options: [
        "Use E7 on every line so the urgency never drops",
        "Keep the gentler Em beneath lines that circle an unresolved memory, and save E7 for the moment the narrator makes a choice",
        "Use Em only in the chorus and E7 only in the intro",
        "Change the opening words every time so the listener cannot compare the endings",
      ],
      correctIndex: 1,
      explanation:
        "Contrasting Em under circular, unresolved lines with E7 at a moment of decision—especially with matching opening words—lets harmony mirror the narrator's turn.",
    },
    {
      id: "minor-q11",
      page: 10,
      question:
        "When you move the minor-key concept to D minor using Dm–Bb–C followed by Gm–A7, which pitch creates the leading-tone pull back to D?",
      options: [
        "C natural in the C chord",
        "C# in the A7 chord",
        "Bb in the Gm chord",
        "F# in the Dm chord",
      ],
      correctIndex: 1,
      explanation:
        "In D minor, C natural is the whole-step subtonic, while A7 introduces C#—the raised leading tone a semitone below D.",
    },
    {
      id: "minor-q12",
      page: 10,
      question:
        "In the D minor extension (Dm–Bb–C, then Gm–A7), what melodic comparison reveals how strongly C# prepares the cadence?",
      options: [
        "Comparing a melody that uses C natural earlier with one that avoids both C and C# until the A7 cadence",
        "Comparing a melody in 4/4 with one in 7/8",
        "Comparing a vocal take with heavy distortion against an acoustic take",
        "Comparing a melody that starts on D with one that never sings D at all",
      ],
      correctIndex: 0,
      explanation:
        "Hearing C natural earlier versus withholding both versions of C until A7 arrives shows how strongly reserving the leading tone focuses the cadence.",
    },
  ],

  function: [
    {
      id: "function-q01",
      page: 1,
      question:
        "What do the three functional labels—tonic, preparation (predominant), and dominant—actually describe?",
      options: [
        "Whether a chord is major, minor, or diminished",
        "What harmonies do in a phrase: establishing rest, directing attention away from rest, and making return feel expected",
        "How many notes are stacked in each voicing",
        "Which instrument should play each bar of the arrangement",
      ],
      correctIndex: 1,
      explanation:
        "Functional labels describe a chord's job in context—rest, departure/preparation, and directional pull—which becomes clearest from what precedes and follows it.",
    },
    {
      id: "function-q02",
      page: 2,
      question:
        "In C major's I–ii–V7–I (C–Dm–G7–C), which two notes inside G7 form the tritone, and how do they resolve by half step?",
      options: [
        "G and D resolve outward to F and E",
        "B and F form the tritone, resolving by half step to C and E",
        "D and A form the tritone, resolving to C and G",
        "B and G form the tritone, resolving to C and F",
      ],
      correctIndex: 1,
      explanation:
        "Within G7 (G–B–D–F), B and F form a tritone whose voices converge by semitone—B up to C and F down to E—into the tonic C triad.",
    },
    {
      id: "function-q03",
      page: 2,
      question:
        "Which two pitches carry over as common tones from Dm (ii) into G7 (V7) in C major?",
      options: [
        "A and C",
        "D and F",
        "E and G",
        "B and D",
      ],
      correctIndex: 1,
      explanation:
        "Dm contains D, F, and A; G7 retains both D and F while adding G and B, making the handoff from preparation to dominant seamless.",
    },
    {
      id: "function-q04",
      page: 3,
      question:
        "When comparing G7–C alone against Dm–G7–C, what ear-training check reveals the role of the preparation chord?",
      options: [
        "Measuring whether G7 sounds louder after Dm",
        "Noticing how much earlier your ear begins to anticipate C, and singing C softly against G7 before letting it resolve",
        "Checking whether Dm can be replaced by B diminished without changing the bass",
        "Counting how many strums fit into the final C bar",
      ],
      correctIndex: 1,
      explanation:
        "Adding Dm makes the ear anticipate C earlier in the phrase, and softly singing C against G7 before releasing sharpens your awareness of the dominant's tension.",
    },
    {
      id: "function-q05",
      page: 4,
      question:
        "Over C–Dm–G7–C, if you sing E on C, move up to F on Dm, hold F across G7, and drop back to E on C, how does F change function?",
      options: [
        "It moves from the root of Dm to the fifth of G7",
        "It moves from the third of Dm to the seventh of G7 before resolving down to the third of C",
        "It stays a non-chord tone until the final C chord",
        "It acts as the leading tone of C major",
      ],
      correctIndex: 1,
      explanation:
        "Holding F ties the preparation to the dominant, reinterpreting the same pitch from the minor third of Dm into the unstable seventh of G7 that resolves down to E.",
    },
    {
      id: "function-q06",
      page: 5,
      question:
        "If you keep that E–F–F–E vocal line and replace Dm with F major, how does the vocal's relationship to the preparation change?",
      options: [
        "The vocal F becomes the root of the preparation chord instead of its third",
        "The vocal F clashes with F major and must move to E",
        "The progression loses its dominant function",
        "The vocal F becomes the seventh of the preparation chord",
      ],
      correctIndex: 0,
      explanation:
        "Swapping Dm for F places the sustained vocal F directly on the root of the predominant rather than its third, while holding C for two bars removes the early warning altogether.",
    },
    {
      id: "function-q07",
      page: 6,
      question:
        "On an open guitar G7 moving to C, which two strings let you isolate the converging tritone resolution directly?",
      options: [
        "Low E fret 3 to A fret 3, and open D to D fret 2",
        "High E fret 1 (F) releasing to open E, and open B pressing up to B fret 1 (C)",
        "Open G to G fret 2, and open D to open A",
        "High E fret 3 to high E fret 0, and B fret 3 to B fret 1",
      ],
      correctIndex: 1,
      explanation:
        "Picking high E fret 1 (F) and open B on G7, then moving them to open E and B fret 1 (C) on C, lets you hear the two voices converge by half step.",
    },
    {
      id: "function-q08",
      page: 7,
      question:
        "In a C–Dm–G7–C arrangement with D–G–C in the bass, what happens if you move a short drum pickup from the last beat of G7 to one bar earlier?",
      options: [
        "The dominant disappears from the harmonic progression",
        "The preparation chord (Dm) can start sounding like the main event instead of a lead-in to G7",
        "The bass notes automatically invert",
        "The final C chord becomes a deceptive cadence",
      ],
      correctIndex: 1,
      explanation:
        "Rhythmic pickups direct attention; placing the drum pickup a bar early can spotlight the predominant as if it were the main arrival rather than the preparation.",
    },
    {
      id: "function-q09",
      page: 8,
      question:
        "When a four-chord loop restarts immediately and every chord gets identical emphasis, the tonic can lose its sense of arrival. What fix restores C as a real destination?",
      options: [
        "Add a second dominant chord after C",
        "Stop on the final C to let it decay, then shorten G7 by a beat and give that extra beat to C",
        "Shorten C to one beat so the loop turns faster",
        "Remove Dm and double the length of G7",
      ],
      correctIndex: 1,
      explanation:
        "Letting the final C ring out and borrowing a beat from G7 to lengthen C gives the tonic the durational weight it needs to feel like a destination.",
    },
    {
      id: "function-q10",
      page: 9,
      question:
        "How can you test how harmonic punctuation changes a lyric's meaning across two lines?",
      options: [
        "End the first line on G7 for an unfinished action and the second on C for its consequence, singing the same repeated final word over both",
        "Sing different melodies in different keys for each line",
        "End both lines on Dm so neither feels resolved",
        "Whisper the first line and shout the second line",
      ],
      correctIndex: 0,
      explanation:
        "Singing a repeated final word over G7 first and C second demonstrates how the harmony alone turns the same word from an open question into a settled consequence.",
    },
    {
      id: "function-q11",
      page: 10,
      question:
        "In a deceptive cadence from G7 to Am, why does the move still feel connected even though the bass lands on A instead of C?",
      options: [
        "Because Am contains G and D from G7",
        "Because the inner tritone voices still resolve by half step—B up to C and F down to E—into Am",
        "Because A is a half step below G",
        "Because deceptive cadences omit the third of Am",
      ],
      correctIndex: 1,
      explanation:
        "Am contains both C and E, so G7's B–F tritone still resolves cleanly to C and E while the bass sidesteps to A, opening space for an extra line of doubt.",
    },
    {
      id: "function-q12",
      page: 10,
      question:
        "How can a songwriter use the G7-to-Am deceptive cadence structurally in a lyric?",
      options: [
        "As a mandatory rule to end every chorus",
        "As an opening to add one more line of doubt before deciding whether the song ever needs the expected C",
        "As a substitute for the predominant chord before G7",
        "As a way to eliminate all half-step motion in the melody",
      ],
      correctIndex: 1,
      explanation:
        "Sidestepping the expected C to Am buys emotional space for a line of hesitation or doubt, leaving it up to you whether to resolve to C afterward or leave it unresolved.",
    },
  ],

  "harmonic-clock": [
    {
      id: "harmonic-clock-q01",
      page: 1,
      question:
        "What does harmonic rhythm measure, and why can it make a song feel like it speeds up even when the drummer holds a steady tempo?",
      options: [
        "The BPM of the kick drum; doubling the snare hits speeds up the song",
        "The spacing between chord changes; quickening the changes makes the harmonic ground move faster under the same tempo",
        "The number of syllables per bar; faster lyrics always speed up the harmony",
        "The speed of a guitar strumming pattern; sixteenth notes double the harmonic rhythm",
      ],
      correctIndex: 1,
      explanation:
        "Harmonic rhythm tracks how often the harmony changes—not tempo or strum density—so a pair of quick changes after a long opening chord creates forward momentum without touching BPM.",
    },
    {
      id: "harmonic-clock-q02",
      page: 2,
      question:
        "In 4/4 time, if you strum the same G chord four times in a row during a measure, how many harmonic events have you created?",
      options: [
        "Four separate harmonic events, one per strum",
        "Two harmonic events, one per half-bar",
        "One harmonic event, because repeating the same chord adds rhythmic attacks without changing the harmony",
        "Eight harmonic events if strummed in eighth notes",
      ],
      correctIndex: 2,
      explanation:
        "Repeated strums of the same chord add rhythmic attacks without creating a new harmonic event; harmonic rhythm counts only actual changes of harmony.",
    },
    {
      id: "harmonic-clock-q03",
      page: 3,
      question:
        "What two-part physical listening check helps you feel harmonic rhythm independently of vocal phrasing?",
      options: [
        "Tap quarter notes with your foot and tap your hand only on chord changes, counting foot taps between hand taps, then notice whether the vocal feels busier where changes quicken",
        "Clap on every vocal syllable and ignore the bass completely",
        "Tap only on bar one of each four-bar phrase",
        "Play the melody on a muted string while turning off the chords",
      ],
      correctIndex: 0,
      explanation:
        "Separating the steady foot pulse from hand taps on chord changes reveals exact chord durations and shows how busier changes make nearby lyrics feel accelerated.",
    },
    {
      id: "harmonic-clock-q04",
      page: 4,
      question:
        "In the four-bar progression G (8 beats), C (4 beats), Am (2 beats), D (2 beats), where do Am and D fall inside bar four?",
      options: [
        "Am enters on beat 1 and D enters on beat 3",
        "Am enters on beat 2 and D enters on beat 4",
        "Am enters on beat 1 and D enters on beat 4",
        "Both chords split beat 4 into quarter notes",
      ],
      correctIndex: 0,
      explanation:
        "Giving Am and D two beats each splits the fourth bar cleanly in half, with Am on beat 1 and D on beat 3.",
    },
    {
      id: "harmonic-clock-q05",
      page: 4,
      question:
        "Over G (8 beats), C (4 beats), Am (2 beats), and D (2 beats), what simple vocal pitch plan tracks the accelerating harmonic clock?",
      options: [
        "Sing B through the first two bars, C through bar three, then C and A across the final two quick changes",
        "Sing G on every beat of all four bars without moving",
        "Sing a different chromatic note on every eighth note",
        "Rest for the first three bars and sing only on D",
      ],
      correctIndex: 0,
      explanation:
        "Sustaining B for two bars and C for one bar, then moving C to A across the two-beat Am and D chords, mirrors the accelerating chord spacing.",
    },
    {
      id: "harmonic-clock-q06",
      page: 5,
      question:
        "What happens to the feel of the same four roots when you reverse the pacing to G (2 beats), C (2 beats), Am (4 beats), and D (8 beats)?",
      options: [
        "The phrase becomes shorter than 16 beats",
        "The progression reaches a long, suspended dominant halfway through the phrase, leaving room for a sustained A or vocal silence",
        "G becomes the dominant chord instead of D",
        "The progression loses its tonic chord entirely",
      ],
      correctIndex: 1,
      explanation:
        "Front-loading the quick changes lands you on an eight-beat D chord halfway through, creating a long dominant plateau where the voice can sustain A or drop out.",
    },
    {
      id: "harmonic-clock-q07",
      page: 6,
      question:
        "When practicing uneven chord durations on guitar, what is the most reliable way to lock in the quick Am-to-D switch?",
      options: [
        "Slow down only during bar four so your fingers have extra time",
        "Strum straight eighths on muted strings while speaking the chord names on their exact entrances, and drill Am-to-D two beats each separately",
        "Skip the Am chord until you can play the song at double tempo",
        "Stop strumming during beat 2 of Am to prepare D",
      ],
      correctIndex: 1,
      explanation:
        "Locking the right-hand eighth-note count on muted strings first—and isolating the two-beat Am/D alternation—keeps the clock steady when you add fretted shapes.",
    },
    {
      id: "harmonic-clock-q08",
      page: 7,
      question:
        "In a 16-beat arrangement comparison, what happens if the bass plays only on bar starts while the chord track changes from Am to D halfway through bar four?",
      options: [
        "It creates a brief moment of harmonic disagreement between the held bass and the early upper chord",
        "It forces the drum pattern to drop two beats",
        "It turns the entire progression into a 12-bar blues",
        "It makes the progression sound identical to four beats per chord",
      ],
      correctIndex: 0,
      explanation:
        "Letting the bass anchor only bar downbeats while upper chords change mid-bar introduces a subtle, brief tension between bass stability and upper-chord motion.",
    },
    {
      id: "harmonic-clock-q09",
      page: 8,
      question:
        "You shorten two chords in a 16-beat G–C–D section (originally 8 + 4 + 4 beats) and accidentally shift the next lyric entrance early. How do you preserve the 16-beat total?",
      options: [
        "Change the time signature to 3/4 on the last bar",
        "Add all durations before auditioning—for example, 12 + 2 + 2 still totals 16 beats so the next downbeat meets the original vocal",
        "Leave a random uncounted pause after D until the singer feels ready",
        "Duplicate the last two beats of the chorus to compensate",
      ],
      correctIndex: 1,
      explanation:
        "Summing chord durations (such as redistributing 8 + 4 + 4 into 12 + 2 + 2 = 16 beats) ensures that quickening the ending never shrinks the section or displaces the next vocal entry.",
    },
    {
      id: "harmonic-clock-q10",
      page: 9,
      question:
        "When two adjacent words carry a twist—the second changing the meaning of the first—what experiment tests how quick chord changes frame that reveal?",
      options: [
        "Place the quick Am and D beneath those two words, then slide the words one beat later while keeping the chords fixed",
        "Remove the chords entirely under both words",
        "Hold G through both words and change only during the rest",
        "Repeat the two words four times in a row",
      ],
      correctIndex: 0,
      explanation:
        "Comparing chords aligned directly under the turning words versus shifting the words one beat later lets you choose whether harmony underlines the reveal or foreshadows it.",
    },
    {
      id: "harmonic-clock-q11",
      page: 10,
      question:
        "In the last bar of G–C–Am–D, what are the exact beat lengths if you anticipate D on the 'and' of beat 2?",
      options: [
        "Am gets 2.5 beats and D gets 1.5 beats",
        "Am gets 1.5 beats and D gets 2.5 beats",
        "Am gets 1 beat and D gets 3 beats",
        "Both chords get 2 beats, shifted an eighth late",
      ],
      correctIndex: 1,
      explanation:
        "Moving D's arrival from beat 3 earlier to the 'and' of beat 2 shortens Am to 1.5 beats and extends D to 2.5 beats.",
    },
    {
      id: "harmonic-clock-q12",
      page: 10,
      question:
        "When testing that early D push on the 'and' of beat 2, what criterion tells you whether to keep it?",
      options: [
        "Whether the early chord adds welcome momentum or blurs the lyric's strongest accent",
        "Whether the anticipation uses more notes than beat 3",
        "Whether every instrument avoids beat 3 completely",
        "Whether the song's key is major or minor",
      ],
      correctIndex: 0,
      explanation:
        "Comparing the early push against a bass that waits until beat 3 lets you judge whether the syncopation energizes the turnaround or smears your key lyric accent.",
    },
  ],

  seventh: [
    {
      id: "seventh-q01",
      page: 1,
      question:
        "Before deciding whether the singer, guitar, or keyboard should carry an added chord extension, what should you do first?",
      options: [
        "Double the added note in all three parts simultaneously",
        "Listen for the individual added pitch and sing it separately",
        "Transpose the chord up an octave to avoid muddiness",
        "Remove the third of the chord so only root and seventh remain",
      ],
      correctIndex: 1,
      explanation:
        "Hearing and singing the added color tone on its own lets you intentionally assign it to the voice or a specific instrument instead of burying it.",
    },
    {
      id: "seventh-q02",
      page: 2,
      question:
        "How do a major seventh, a minor seventh, a ninth chord (Dm9), and an add9 chord (Dm add9) differ structurally?",
      options: [
        "A major seventh is a whole step below the octave; Dm9 omits the seventh C",
        "A major seventh is a semitone below the root's octave (Cmaj7 has B), a minor seventh is a whole step below (C7 has Bb), Dm9 includes both C and E, and Dm add9 omits C",
        "Cmaj7 and C7 share B natural, while Dm9 adds D# above the octave",
        "Dm add9 includes the seventh C while Dm9 omits it",
      ],
      correctIndex: 1,
      explanation:
        "Major sevenths sit one semitone below the root's octave, minor sevenths sit a whole step below, and a full 9th chord (Dm9: D–F–A–C–E) includes the seventh C whereas add9 omits it.",
    },
    {
      id: "seventh-q03",
      page: 3,
      question:
        "When you sustain a plain C chord, sing upper C, and lower your voice a semitone to B—then repeat that same B over Am—what roles does B play?",
      options: [
        "Major seventh over C, and ninth over Am",
        "Minor seventh over C, and fifth over Am",
        "Sixth over C, and third over Am",
        "Ninth over C, and leading tone over Am",
      ],
      correctIndex: 0,
      explanation:
        "Against C, B sits a semitone below the octave as a major seventh; against Am, that exact same B functions as a colorful ninth.",
    },
    {
      id: "seventh-q04",
      page: 4,
      question:
        "Over Cmaj7–Am7–Dm9–G7, singing B–G–E–F highlights the seventh or extension of each chord. Why should you then sing the exact same melody over plain triads?",
      options: [
        "To prove that plain triads cannot support that melody",
        "To hear how much of that harmonic color your voice supplies all by itself",
        "To eliminate the resolution from F down to E",
        "To test whether B clashes with C major",
      ],
      correctIndex: 1,
      explanation:
        "Singing B–G–E–F over plain C–Am–Dm–G triads reveals that the vocal line itself can supply the seventh and ninth colors even when the accompaniment stays simple.",
    },
    {
      id: "seventh-q05",
      page: 5,
      question:
        "If you restore C and Am to plain triads while keeping Dm9 and G7, what roles does a sustained vocal E play across the first three bars?",
      options: [
        "Root of C, third of Am, and seventh of Dm9",
        "Third of C, fifth of Am, and ninth of Dm9",
        "Fifth of C, ninth of Am, and third of Dm9",
        "Major seventh of C, root of Am, and fifth of Dm9",
      ],
      correctIndex: 1,
      explanation:
        "Sustaining E across C, Am, and Dm9 transforms it from third to fifth to ninth, and stepping to D instead of F on G7 creates a softer, more intimate ending.",
    },
    {
      id: "seventh-q06",
      page: 6,
      question:
        "On guitar, what single-finger release turns an open C chord into Cmaj7, and an open Am chord into Am7?",
      options: [
        "Lift the B-string finger on C to expose open B; release G-string fret 2 on Am to expose open G",
        "Lift the A-string finger on C; lift the D-string finger on Am",
        "Add pinky on high E fret 3 for both chords",
        "Release the low E string on C and the B string on Am",
      ],
      correctIndex: 0,
      explanation:
        "Opening the B string turns C into Cmaj7 (adding B), and opening the G string turns Am into Am7 (adding G), making the single-pitch shift easy to isolate and sing.",
    },
    {
      id: "seventh-q07",
      page: 7,
      question:
        "When voicing Dm9 in an arrangement where the chord feels crowded, which note should you try removing first?",
      options: [
        "The root D",
        "The minor third F",
        "The fifth A",
        "The ninth E",
      ],
      correctIndex: 2,
      explanation:
        "Keeping the root low and placing C and E above the middle lets you drop the fifth (A) first to open up space without losing the chord's minor-ninth identity.",
    },
    {
      id: "seventh-q08",
      page: 7,
      question:
        "What arrangement contrast do you hear when a singer supplies the E over a guitar playing Dm7 versus a keyboard doubling that E continuously?",
      options: [
        "The guitar-only Dm7 leaves the ninth color exposed in the voice, whereas continuous keyboard doubling blends it into the backing",
        "The keyboard doubling removes the minor seventh C from the chord",
        "The singer cannot sing E unless the guitar also plays E",
        "The chord turns into D major when the keyboard doubles E",
      ],
      correctIndex: 0,
      explanation:
        "Letting the voice carry the ninth over Dm7 spotlights the vocal color, whereas doubling it continuously in the keyboard shifts that color into the accompaniment texture.",
    },
    {
      id: "seventh-q09",
      page: 8,
      question:
        "Why can misreading G7 as Gmaj7 cause a dramatic harmonic clash in the key of C major?",
      options: [
        "Gmaj7 omits the root G",
        "G7 contains F natural (which resolves cleanly to E on C), whereas Gmaj7 introduces F# outside the key",
        "G7 is a minor chord while Gmaj7 is major",
        "Gmaj7 adds an A flat that clashes with C",
      ],
      correctIndex: 1,
      explanation:
        "Although the symbols look similar, G7 has a minor seventh (F natural) that pulls toward E, whereas Gmaj7 has a major seventh (F#) that alters the key color completely.",
    },
    {
      id: "seventh-q10",
      page: 9,
      question:
        "If a lyric shifts from confidence to doubt, why should you compare putting extensions on every chord against leaving the opening triads plain?",
      options: [
        "Because plain triads are never allowed in bridges",
        "Because saving a seventh or ninth for the first doubtful word makes that emotional turn stand out more than coloring the entire passage",
        "Because extensions only work on minor chords",
        "Because every chord in a chorus must have the same number of notes",
      ],
      correctIndex: 1,
      explanation:
        "Contrast creates impact: leaving the confident opening in plain triads lets a single seventh or ninth on the doubtful word register as a clear emotional shift.",
    },
    {
      id: "seventh-q11",
      page: 10,
      question:
        "In the two-voice sketch over Cmaj7–Am7–Dm9–G7, the top line descends B–A–G–F while an inner E holds through the first three chords. Where should that inner E move on G7?",
      options: [
        "Up to F# to create a Gmaj7",
        "Down to D so it settles into the fifth of G7",
        "Down to C to create a suspension",
        "Up to G# for a chromatic turnaround",
      ],
      correctIndex: 1,
      explanation:
        "Holding inner E across Cmaj7, Am7, and Dm9 and stepping it to D on G7 gives clean inner voice leading beneath the descending B–A–G–F top line.",
    },
    {
      id: "seventh-q12",
      page: 10,
      question:
        "Why record that descending B–A–G–F line both with and without the sustained inner E?",
      options: [
        "To decide how much harmonic information the listener actually needs beneath the words",
        "To make the track louder without using a compressor",
        "To hide pitch inaccuracies in the top melody",
        "To change the progression from four bars to eight bars",
      ],
      correctIndex: 0,
      explanation:
        "A/B testing with and without the sustained inner voice helps you judge whether the extra harmonic richness supports the lyric or crowds it.",
    },
  ],

  suspension: [
    {
      id: "suspension-q01",
      page: 1,
      question:
        "Why does a suspension create the feeling of a 'second arrival' inside a bar that has already begun?",
      options: [
        "Because the drummer plays an extra crash cymbal on beat 3",
        "Because a pitch from the previous chord lingers over the new bass and then steps into its chord tone mid-bar",
        "Because the entire band switches to a new key halfway through the measure",
        "Because the bass drops out on beat 1 and enters on beat 3",
      ],
      correctIndex: 1,
      explanation:
        "When a held pitch from the prior harmony lags behind the new bass and finally resolves by step, the ear experiences a fresh point of arrival inside the same bar.",
    },
    {
      id: "suspension-q02",
      page: 2,
      question:
        "What are the three traditional stages of a suspension, and how does a chord symbol like Gsus4 differ from that full traditional definition?",
      options: [
        "Root, third, and fifth; Gsus4 always requires a minor seventh",
        "Preparation, held dissonance, and resolution; Gsus4 simply names G–C–D, leaving you free to decide how C enters or whether it resolves",
        "Anticipation, leap, and cadence; Gsus4 forbids resolving to B",
        "Attack, sustain, and release; Gsus4 always puts C in the bass",
      ],
      correctIndex: 1,
      explanation:
        "A classical suspension has preparation, held dissonance, and stepwise resolution (like 4–3: C to B over G), whereas the symbol Gsus4 only specifies G, C, and D without mandating preparation or resolution.",
    },
    {
      id: "suspension-q03",
      page: 3,
      question:
        "When you play C against a low G and hum C–B–C, what harmonic cue should you listen for?",
      options: [
        "The exact moment the major quality of G becomes clear when C drops to B",
        "Whether G sounds like the fifth of C major",
        "How fast the low G string fades out",
        "Whether C forms a tritone with G",
      ],
      correctIndex: 0,
      explanation:
        "Because Gsus4 lacks the third, hearing C step down to B against a low G is the exact moment G's major quality comes into focus.",
    },
    {
      id: "suspension-q04",
      page: 4,
      question:
        "Over F (4 beats), Gsus4 (2 beats), G (2 beats), and C (4 beats), how does the vocal line C–C–B–C interact with the bass?",
      options: [
        "The vocal moves ahead of the bass on beat 4 of F",
        "The bass moves from F to G while the vocal holds C, then the vocal resolves to B on beat 3 before returning to C on the tonic",
        "The vocal drops to A on Gsus4 and leaps to C on G",
        "The bass stays on F until the vocal sings B",
      ],
      correctIndex: 1,
      explanation:
        "Holding C across the F-to-G bass change turns C into a prepared fourth over G, which then resolves to B on beat 3 before stepping back up to C.",
    },
    {
      id: "suspension-q05",
      page: 5,
      question:
        "Inside a four-beat G bar, how does giving Gsus4 one beat (and G three) differ from giving Gsus4 three beats (and G one)?",
      options: [
        "A one-beat Gsus4 sounds like a quick ornament, whereas waiting until beat 4 turns B into a brief pickup into the final C",
        "A three-beat Gsus4 removes the need for a C chord afterward",
        "A one-beat Gsus4 changes the key from C major to G major",
        "Both timings sound identical if the tempo stays the same",
      ],
      correctIndex: 0,
      explanation:
        "Releasing after one beat makes the suspension feel decorative, while holding Gsus4 for three beats turns the late B on beat 4 into a tense pickup into C.",
    },
    {
      id: "suspension-q06",
      page: 6,
      question:
        "On the top three guitar strings (G–B–E), how do you voice F → Gsus4 → G so the inner C-to-B resolution stays clearly audible?",
      options: [
        "Play 2–1–1 for F, move to 0–1–3 over a low G, then release the B string to open (0) while keeping the high G (fret 3) ringing",
        "Play open F barre, then mute the B string completely on G",
        "Play 5–5–5 for F, then slide down to 3–3–3 for G",
        "Play 0–1–0 for F, then add fret 2 on the G string for Gsus4",
      ],
      correctIndex: 0,
      explanation:
        "Moving from 2–1–1 (F) to 0–1–3 over low G and lifting B fret 1 to open B—while high G rings on fret 3—frames the C-to-B inner motion cleanly.",
    },
    {
      id: "suspension-q07",
      page: 7,
      question:
        "In a MIDI/piano test of Gsus4 resolving to G, why should you compare a clean C-to-B handoff against an eighth-note overlap between C and B?",
      options: [
        "Because overlapping C and B creates a close semitone rub that may distract from the lyric if left too long",
        "Because MIDI pianos cannot play B right after C",
        "Because overlapping C and B turns the chord into G minor",
        "Because the overlap increases the bar length by an eighth note",
      ],
      correctIndex: 0,
      explanation:
        "Letting C and B overlap by an eighth exposes a sharp minor-second rub; if it competes with the vocal, shortening the piano release or isolating the line in one instrument cleans it up.",
    },
    {
      id: "suspension-q08",
      page: 8,
      question:
        "Your Gsus4-to-G move feels strangely flat and lacks impact in a full mix. What hidden accompaniment problem should you check for first?",
      options: [
        "The bass is playing G an octave too low",
        "Another guitar or keyboard layer is already playing B (the major third) throughout Gsus4",
        "The drums are playing straight eighths instead of triplets",
        "The vocal is singing C in the same octave as the guitar",
      ],
      correctIndex: 1,
      explanation:
        "If another instrument sounds B during Gsus4, the major third is already present, spoiling the surprise of the resolution; soloing layers exposes and fixes the early third.",
    },
    {
      id: "suspension-q09",
      page: 9,
      question:
        "How can you experiment with a two-syllable word over the C-to-B suspension to shift its emotional emphasis?",
      options: [
        "Place the strong syllable on C and the weak one on B, then compare holding one vowel across C–B and putting the second syllable on the final tonic",
        "Sing both syllables on B and skip the C altogether",
        "Split the word across two different verses",
        "Speak the first syllable and whisper the second",
      ],
      correctIndex: 0,
      explanation:
        "Aligning the second syllable with the B resolution versus holding the vowel through C–B and landing the second syllable on C shows how a single consonant's timing redirects emphasis.",
    },
    {
      id: "suspension-q10",
      page: 10,
      question:
        "When you transpose the F–Gsus4–G–C pattern into D major, what is the corresponding progression and suspended vocal pitch?",
      options: [
        "A–Bsus4–B–D with E held",
        "G–Asus4–A–D with D held",
        "C–Dsus4–D–G with G held",
        "Em–Asus4–A–D with A held",
      ],
      correctIndex: 1,
      explanation:
        "In D major, IV–Vsus4–V–I is G–Asus4–A–D, with D prepared as the fifth of G and suspended as the fourth over A.",
    },
    {
      id: "suspension-q11",
      page: 10,
      question:
        "In G–Asus4–A–D, what happens if you leave the vocal D unresolved straight through Asus4 and into D instead of stepping down to C#?",
      options: [
        "The melody becomes out of key because D is not in D major",
        "The unresolved D gains stability from the returning D bass while the vocal stays completely still",
        "The chord progression turns into A minor",
        "The phrase can no longer return to G",
      ],
      correctIndex: 1,
      explanation:
        "Holding D straight into the tonic D chord skips the melodic C# resolution and lets the returning bass supply stability under a motionless vocal.",
    },
    {
      id: "suspension-q12",
      page: 8,
      question:
        "Before deciding whether you prefer a pure suspension or a texture with an early third, what disciplined step should you take?",
      options: [
        "Delete the keyboard track permanently",
        "Solo each accompaniment layer, remove the early third for one clean pass, and compare both textures by ear",
        "Add a minor seventh to cover up the third",
        "Raise the vocal volume by 6 dB",
      ],
      correctIndex: 1,
      explanation:
        "Isolating and muting the early third for a comparison pass ensures you hear the true suspension effect before choosing which texture serves the song.",
    },
  ],

  pedal: [
    {
      id: "pedal-q01",
      page: 1,
      question:
        "Beyond the changing chords on top, what separate source of musical movement does a pedal point create?",
      options: [
        "A constantly shifting tempo between verse and chorus",
        "The changing interval distance between the stationary pedal pitch and the moving chord roots above it",
        "A modulation to a new key on every bar",
        "The gradual removal of all bass frequencies",
      ],
      correctIndex: 1,
      explanation:
        "Keeping one pitch anchored while upper harmonies travel creates a shifting relationship between the static pedal and each new chord root.",
    },
    {
      id: "pedal-q02",
      page: 2,
      question:
        "In slash-chord notation, how does C/E differ harmonically from D/E?",
      options: [
        "C/E is a first-inversion C triad (E belongs to C–E–G), whereas D/E puts a non-chord bass E beneath D–F#–A",
        "C/E means play C then E; D/E means play D then E",
        "D/E is a first-inversion D triad, whereas C/E puts a non-chord bass beneath C",
        "Both chords put the fifth of the triad in the bass",
      ],
      correctIndex: 0,
      explanation:
        "The note after the slash is the bass: E is the third of C major (making C/E first inversion), while E lies outside the D triad (D–F#–A), making D/E a true bass pedal clash.",
    },
    {
      id: "pedal-q03",
      page: 3,
      question:
        "When testing C and D triads over a steady recorded low E, what ear check reveals where the pedal feels most tense?",
      options: [
        "Singing the lowest note after each change and noticing which upper chord makes it hardest to hear E as the anchor",
        "Turning the bass off during D to see if D sounds major",
        "Speeding up the recording until the chords blur together",
        "Counting how many beats each triad lasts",
      ],
      correctIndex: 0,
      explanation:
        "Re-anchoring your voice on low E after each upper chord lets you feel how much harder D pulls against E than C does.",
    },
    {
      id: "pedal-q04",
      page: 4,
      question:
        "In the four-bar pedal loop Em–C/E–D/E–Em, how does low E's role shift, and what simple vocal line sharpens the final return?",
      options: [
        "E moves from root to third to outside the D triad and back to root; singing G–G–F#–G creates a clear semitone return",
        "E stays the root of all four chords; singing E–D–C–B resolves downward",
        "E acts as fifth, root, third, and fifth; singing B–C–D–E climbs continuously",
        "E is outside every chord except D/E; singing A–G–F#–E resolves to the bass",
      ],
      correctIndex: 0,
      explanation:
        "Low E shifts from root (Em) to third (C/E) to non-chord bass (D/E) and back to root, while a G–G–F#–G melody uses one semitone dip to spotlight the return to Em.",
    },
    {
      id: "pedal-q05",
      page: 5,
      question:
        "Between a full low-E pedal (Em–C/E–D/E–Em) and a fully root-position version (Em–C–D–Em), what middle-ground variation works well as a short pre-chorus?",
      options: [
        "Holding low E on Em, C/E, and Em, while letting only D take its own D bass",
        "Removing the bass completely on C and D",
        "Putting G in the bass for all four bars",
        "Reversing the chord order to D–C–Em–Em",
      ],
      correctIndex: 0,
      explanation:
        "Keeping the E pedal intact until D briefly takes its own root bass creates a focused single departure that builds pre-chorus lift.",
    },
    {
      id: "pedal-q06",
      page: 6,
      question:
        "When playing Em, C/E, and D/E on guitar over the open low E string using G–B–E string frets 0–0–0, 0–1–0, and 2–3–2, what picking detail keeps D/E clean?",
      options: [
        "Strum all six strings hard on every downbeat",
        "Pick the open low E separately with your thumb and avoid the middle two strings (A and D) during the D shape",
        "Mute the open low E string during the D shape",
        "Use a capo on fret 2 so all three shapes are open",
      ],
      correctIndex: 1,
      explanation:
        "Avoiding the middle A and D strings during the 2–3–2 D grip prevents muddy low-mid clutter above the thumb-plucked open low E.",
    },
    {
      id: "pedal-q07",
      page: 7,
      question:
        "How does a repeated eighth-note low E bass with small gaps compare to a continuous held low E under longer upper chords?",
      options: [
        "The repeated eighth-note pedal articulates the groove, while the sustained pedal exposes the changing harmonic intervals more starkly",
        "The sustained bass makes the tempo feel faster than repeated eighths",
        "The repeated eighth-note pedal eliminates the dissonance of D/E",
        "Both sound identical once drums are added",
      ],
      correctIndex: 0,
      explanation:
        "Articulated eighth notes turn the pedal into a rhythmic driver, whereas a continuous held bass strips away pulse and spotlights the shifting intervals above it.",
    },
    {
      id: "pedal-q08",
      page: 8,
      question:
        "Your low E pedal and upper D triad are blurring together in the low register. What should you adjust before turning up the bass volume?",
      options: [
        "Add distortion to the bass track",
        "Move the upper D triad up an octave while keeping low E where it is to create register separation",
        "Double the D triad an octave lower",
        "Replace D/E with another bar of Em",
      ],
      correctIndex: 1,
      explanation:
        "Crowded low-register voicings blur harmonies; lifting the D triad an octave clears the space around the low E pedal far better than boosting bass gain.",
    },
    {
      id: "pedal-q09",
      page: 9,
      question:
        "How can you align a bass pedal's release with a lyric's narrative turning point?",
      options: [
        "Keep the pedal under a verse where the speaker stays in one place as details shift, then let the bass move on the first line of decision—or delay that move to the second word of the chorus",
        "Release the pedal on every single bar so the bass never repeats",
        "Keep the pedal locked through the entire song so nothing ever changes",
        "Use a pedal only in instrumental intros with no lyrics",
      ],
      correctIndex: 0,
      explanation:
        "A static bass mirrors a stationary speaker, so letting the bass finally step away right at a decision—or slightly into the chorus—marks the turning point physically.",
    },
    {
      id: "pedal-q10",
      page: 10,
      question:
        "When you invert the pedal by placing E in the highest voice while roots move E–C–D–E below it, what specific interval stands out over the D chord?",
      options: [
        "An exposed major seventh over D",
        "An exposed ninth over D",
        "A unison with the bass D",
        "A diminished fifth over D",
      ],
      correctIndex: 1,
      explanation:
        "With D in the bass and E sustained on top, the high pedal creates an exposed ninth above D, shifting the feel from a grounded riff to a persistent high shimmer.",
    },
    {
      id: "pedal-q11",
      page: 10,
      question:
        "How does choosing a high inverted pedal versus a low bass pedal change the emotional framing under the same vocal?",
      options: [
        "A low pedal creates a grounded riff underneath, whereas a high pedal acts like a persistent note hovering above the narrator",
        "A high pedal always makes the song sound major instead of minor",
        "A low pedal prevents the vocal from singing G or F#",
        "A high pedal removes all chord changes below it",
      ],
      correctIndex: 0,
      explanation:
        "Comparing both under the same vocal reveals whether the song wants a rooted rhythmic anchor below or a lingering high tension floating above the story.",
    },
    {
      id: "pedal-q12",
      page: 2,
      question:
        "Why is a slash chord like D/E not considered a standard inversion of D major?",
      options: [
        "Because D major has four notes and cannot be inverted",
        "Because E is not a member of the D major triad (D–F#–A), so it functions as an external bass note rather than an inverted chord tone",
        "Because slash chords only apply to minor keys",
        "Because E is lower than D on the guitar fretboard",
      ],
      correctIndex: 1,
      explanation:
        "An inversion places one of the triad's own tones (third or fifth) in the bass; since E is outside D–F#–A, D/E is a pedal/non-chord bass slash chord rather than an inversion.",
    },
  ],

  borrow: [
    {
      id: "borrow-q01",
      page: 1,
      question:
        "Why can a single borrowed chord from a parallel mode make such a strong impression without disorienting the listener?",
      options: [
        "Because it changes the tonic to a completely unrelated key",
        "Because the tonic stays familiar, so even one altered scale degree stands out vividly against the surrounding diatonic chords",
        "Because borrowed chords always use four-part chromatic voice leading",
        "Because modal interchange removes the need for a cadence",
      ],
      correctIndex: 1,
      explanation:
        "Modal interchange preserves the established tonic while altering one or two pitches, making the color shift immediate and expressive without losing home.",
    },
    {
      id: "borrow-q02",
      page: 2,
      question:
        "What is the difference between a parallel minor and a relative minor of C major, and which scale degree does borrowing iv (Fm) alter?",
      options: [
        "A minor is parallel and C minor is relative; Fm lowers the third degree",
        "C minor is parallel (same tonic C) and A minor is relative (same key signature); borrowing Fm (F–Ab–C) lowers the sixth degree of C major",
        "Both C minor and A minor are parallel modes; Fm raises the fourth degree",
        "C minor shares the same key signature as C major; Fm lowers the seventh degree",
      ],
      correctIndex: 1,
      explanation:
        "Parallel keys share the same tonic (C major / C minor), whereas relative keys share a key signature (C major / A minor); borrowing iv (Fm) lowers scale degree 6 from A to Ab.",
    },
    {
      id: "borrow-q03",
      page: 3,
      question:
        "When you alternate F and Fm over a low F, sing A falling to Ab, and pause before returning to C, what internal pull should you listen for?",
      options: [
        "An upward leap from Ab to D",
        "A further half-step descent from Ab down to G, compared with holding Ab",
        "A pull from F down to Eb",
        "A return from Ab back up to B natural",
      ],
      correctIndex: 1,
      explanation:
        "Stopping on Ab after A lets you hear how strongly the lowered sixth wants to continue down another semitone to G (the fifth of C).",
    },
    {
      id: "borrow-q04",
      page: 4,
      question:
        "Over C–F–Fm–C, how does the vocal line G–A–Ab–G work, especially when a second part holds C throughout?",
      options: [
        "G steps up a whole step to A and returns home through two half steps (A–Ab–G), while the steady C provides a stable reference",
        "G leaps to C and resolves downward through F and E",
        "The held C clashes with Fm and must drop to B",
        "G–A–Ab–G outlines a C minor triad",
      ],
      correctIndex: 0,
      explanation:
        "Keeping C steady across all four chords anchors the ear so the tiny chromatic arch G–A–Ab–G registers with maximum clarity.",
    },
    {
      id: "borrow-q05",
      page: 5,
      question:
        "In the borrowed progression C–Ab–Bb–C, what Roman numerals are Ab and Bb, and how does this ending feel compared with F–Fm–C?",
      options: [
        "vi and vii° from A minor; it feels quieter and more inward than F–Fm–C",
        "bVI and bVII from C minor; it creates a broad rising bass into C rather than the quieter inward shift of F to Fm",
        "IV and V from Eb major; it modulates away from C",
        "bIII and bVI from C minor; it resolves deceptively to Am",
      ],
      correctIndex: 1,
      explanation:
        "Ab (bVI) and Bb (bVII) come from parallel C minor and climb boldly by whole steps into C—singing C–C–D–E over them highlights that broad upward lift.",
    },
    {
      id: "borrow-q06",
      page: 6,
      question:
        "On the top three guitar strings (G–B–E), how do you voice F → Fm → C so the chromatic A–Ab–G motion sits on a single string?",
      options: [
        "Fret 2–1–1 (F), lower the G string to 1–1–1 (Fm), then play 0–1–0 (C), tracking the G string alone",
        "Fret 5–5–5 (F), 4–4–4 (Fm), and 3–3–3 (C)",
        "Fret 0–1–0 (F), 0–0–0 (Fm), and 2–1–1 (C)",
        "Fret 2–3–2 (F), 1–3–1 (Fm), and 0–1–0 (C)",
      ],
      correctIndex: 0,
      explanation:
        "Playing 2–1–1 → 1–1–1 → 0–1–0 keeps the B string anchored on C (fret 1) while the G string walks A–Ab–G fret by fret.",
    },
    {
      id: "borrow-q07",
      page: 7,
      question:
        "In an arrangement where you introduce Fm on the second pass of a four-bar section, how can you test whether the borrowed color needs to be doubled everywhere?",
      options: [
        "Change the drum groove and double the vocal volume at the same time",
        "Keep drums, bass rhythm, and vocal level fixed, and give the altered third (Ab) to just one instrument while other layers hold shared notes",
        "Remove the bass root F so only Ab sounds",
        "Replace C with Cm on the second pass as well",
      ],
      correctIndex: 1,
      explanation:
        "Assigning Ab to a single instrument while keeping rhythm and shared tones (F and C) steady reveals how subtly one voice can convey the entire modal shift.",
    },
    {
      id: "borrow-q08",
      page: 8,
      question:
        "A pre-existing vocal melody sustains A natural right where you want to substitute Fm (which contains Ab). What are your best troubleshooting options after hearing the clash in isolation?",
      options: [
        "Abandon modal interchange permanently in major keys",
        "Move Fm to a spot where the singer holds C, let the vocal A descend early to Ab, or compare a brief overlap that resolves immediately",
        "Raise Fm's Ab back to A natural while still calling it Fm",
        "Mute the vocal during the Fm bar",
      ],
      correctIndex: 1,
      explanation:
        "Relocating the borrowed chord under a shared tone (C), adapting A to Ab, or testing a quick resolving rub solves the A/Ab collision intentionally.",
    },
    {
      id: "borrow-q09",
      page: 9,
      question:
        "How can you use F major versus F minor to show a narrator revisiting an earlier memory with a changed understanding?",
      options: [
        "Change the melody completely and speed up the second verse",
        "Present the first version over F major and the second over F minor while keeping the same vocal C, noting which word's meaning shifts most",
        "Drop the vocal out during F minor so only the guitar speaks",
        "Rewrite the lyric so no words repeat between the two sections",
      ],
      correctIndex: 1,
      explanation:
        "Holding the exact same vocal C across both settings isolates the harmonic darken from F to Fm, letting the accompaniment reinterpret the revisited memory.",
    },
    {
      id: "borrow-q10",
      page: 10,
      question:
        "What happens if you let the borrowed Ab linger into the following C chord for a beat before resolving to G?",
      options: [
        "It creates a brief lingering shadow over the returning tonic, which you can compare with the bass returning to C immediately versus waiting for G",
        "It forces the song to modulate permanently to Ab major",
        "It turns C major into C7",
        "It erases the connection to the preceding Fm chord",
      ],
      correctIndex: 0,
      explanation:
        "Suspending Ab across the barline into C lets the borrowed emotion spill past the chord boundary before settling to G, offering a choice between lingering shadow and clean reset.",
    },
    {
      id: "borrow-q11",
      page: 5,
      question:
        "Over the borrowed progression C–Ab–Bb–C, what simple four-note vocal line highlights the rising harmonic arc?",
      options: [
        "C over C, C over Ab, D over Bb, and E over the final C",
        "G over C, F over Ab, E over Bb, and D over C",
        "E over C, Eb over Ab, D over Bb, and Db over C",
        "A over C, Ab over Ab, G over Bb, and F over C",
      ],
      correctIndex: 0,
      explanation:
        "Holding C across C and Ab (root, then major third) before climbing to D over Bb and E over the final C reinforces the broad rising momentum of bVI–bVII–I.",
    },
    {
      id: "borrow-q12",
      page: 1,
      question:
        "Before deciding how long to sustain a borrowed chord in a progression, what voice-leading detail should you listen for?",
      options: [
        "How the borrowed pitch moves into and out of the surrounding diatonic chords",
        "Whether the borrowed chord has the same number of sharps as the dominant",
        "Whether the borrowed chord can be played with open strings only",
        "How many beats separate the verse from the bridge",
      ],
      correctIndex: 0,
      explanation:
        "Tracking how the single altered note enters from the previous chord and exits into the next tells you how much time the borrowed color earns.",
    },
  ],

  secondary: [
    {
      id: "secondary-q01",
      page: 1,
      question:
        "What does a secondary dominant accomplish in a song without forcing you to modulate to a new key?",
      options: [
        "It replaces the tonic chord with a minor chord permanently",
        "It gives another chord inside your key a brief, familiar dominant pull and sense of arrival before the progression resumes its original path",
        "It removes all accidentals from the melody",
        "It extends the chorus by four bars automatically",
      ],
      correctIndex: 1,
      explanation:
        "A secondary dominant borrows the directional pull of V7 for a non-tonic target chord, spotlighting a line momentarily while keeping the home key intact.",
    },
    {
      id: "secondary-q02",
      page: 2,
      question:
        "How do you construct the secondary dominant of a target chord, and what is V7/ii in C major?",
      options: [
        "Go down a half step from the target and build a minor seventh; C#m7",
        "Go up a perfect fifth from the target's root, build a major triad, and add a minor seventh; for Dm (ii), that gives A7 (A–C#–E–G)",
        "Go up a major third from the target and build a major seventh; Fmaj7",
        "Lower the third of the target chord and add a sixth; Dm6",
      ],
      correctIndex: 1,
      explanation:
        "A perfect fifth above D is A; building a dominant seventh on A produces A–C#–E–G (A7), labeled V7/ii in C major.",
    },
    {
      id: "secondary-q03",
      page: 3,
      question:
        "When comparing Am → Dm against A7 → Dm by ear, which single pitch change makes you anticipate D sooner?",
      options: [
        "Raising C natural in Am to C# in A7 for a half-step approach into D",
        "Lowering E in Am to Eb in A7",
        "Raising A in the bass to Bb",
        "Removing the root A during the dominant",
      ],
      correctIndex: 0,
      explanation:
        "Replacing Am's C natural with A7's C# creates a leading-tone semitone right below D, pulling the ear toward Dm even at identical volume.",
    },
    {
      id: "secondary-q04",
      page: 4,
      question:
        "Over C–A7–Dm–G7–C, what five-note vocal line uses two separate semitone arrivals—first to Dm, then back to home?",
      options: [
        "G–E–F–D–C",
        "C–C#–D–B–C",
        "E–G–A–G–E",
        "C–B–A–G–C",
      ],
      correctIndex: 1,
      explanation:
        "C–C#–D aims a semitone leading tone into Dm, and B–C restores the home tonic's own leading-tone pull back into C.",
    },
    {
      id: "secondary-q05",
      page: 5,
      question:
        "If you target the dominant G instead of Dm in C major (C–D7–G7–C), what accidental does D7 introduce and where does it resolve?",
      options: [
        "Bb resolving down to A",
        "F# rising by half step to G",
        "C# rising to D",
        "G# rising to A",
      ],
      correctIndex: 1,
      explanation:
        "D7 (V7/V in C) introduces F#, which lifts brightly by semitone into G—a brighter approach to the main dominant than detouring through Dm.",
    },
    {
      id: "secondary-q06",
      page: 6,
      question:
        "Starting from open Am on guitar, how do you voice Am → A7 → Dm so an inner line climbs one fret at a time on the B string?",
      options: [
        "Move B-string fret 1 (C) up to fret 2 (C#) while opening the G string for A7, then move to B-string fret 3 (D) for Dm",
        "Move the high E string from open to fret 1 to fret 2",
        "Slide the entire Am barre chord up two frets at a time",
        "Keep the B string open throughout and walk the low E string",
      ],
      correctIndex: 0,
      explanation:
        "Walking the B string fret 1 → fret 2 → fret 3 (C → C# → D) while releasing G to open G on A7 puts the chromatic secondary leading tone right under your fingertips.",
    },
    {
      id: "secondary-q07",
      page: 7,
      question:
        "In a keyboard-and-vocal arrangement of A7 → Dm (with A–D in the bass), which two opposing voice-leading motions converge toward each other?",
      options: [
        "A rising to B, and E falling to D",
        "C# rising to D in the keyboard, while the singer's G descends to F",
        "E rising to F#, and G rising to A",
        "C# falling to B, and G rising to A",
      ],
      correctIndex: 1,
      explanation:
        "The tritone inside A7 (C# and G) resolves cleanly inward: C# steps up to D (root of Dm) while G steps down to F (third of Dm).",
    },
    {
      id: "secondary-q08",
      page: 8,
      question:
        "A borrowed chord and a secondary dominant can share the same accidental. If A7 in your draft moves to F instead of Dm, how do you test whether it is functioning as a secondary dominant?",
      options: [
        "Check only the chord symbol without listening to the next bar",
        "Try resolving A7 to Dm once and compare—hearing whether the missing expected destination (Dm) is part of the effect",
        "Assume any major chord with a sharp is automatically modal interchange",
        "Remove the seventh from A7 so it becomes an open fifth",
      ],
      correctIndex: 1,
      explanation:
        "Function depends on where a chord leads; A/B testing A7 → F against A7 → Dm clarifies whether you want a fulfilled dominant arrival or a deceptive sidestep.",
    },
    {
      id: "secondary-q09",
      page: 9,
      question:
        "If you use A7 → Dm to spotlight an interior word before the title lands on C, what should you do if A7 steals too much attention from the word it prepares?",
      options: [
        "Extend A7 to two full bars",
        "Shorten A7 to two beats so the spotlight lands on the target Dm word rather than the approach",
        "Move the title onto A7 instead of C",
        "Replace Dm with G7",
      ],
      correctIndex: 1,
      explanation:
        "Trimming an oversized secondary dominant down to two beats keeps it acting as a quick springboard into the spotlighted word on Dm.",
    },
    {
      id: "secondary-q10",
      page: 10,
      question:
        "In the extended secondary-dominant chain E7–A7–Dm–G7–C, what pair of chromatic leading tones drives the escalating pull?",
      options: [
        "F# reaching G, then Bb reaching A",
        "G# reaching A, then C# reaching D",
        "D# reaching E, then F# reaching G",
        "G natural reaching F, then C natural reaching B",
      ],
      correctIndex: 1,
      explanation:
        "E7 (V7/vi, or chaining into A7) introduces G# pulling toward A, and A7 introduces C# pulling toward D before Dm–G7–C brings the chain home.",
    },
    {
      id: "secondary-q11",
      page: 10,
      question:
        "When experimenting with the E7–A7–Dm–G7–C chain, what rhythmic comparison helps you decide whether to keep the chain?",
      options: [
        "Giving E7 and A7 equal time versus making them a faster pair, and keeping the chain only if the escalating direction makes the final title more satisfying",
        "Playing E7 and A7 strictly as whole notes regardless of tempo",
        "Removing G7 so Dm goes straight to C",
        "Reversing the chain to C–G7–Dm–A7–E7",
      ],
      correctIndex: 0,
      explanation:
        "Testing equal durations against a quicker pair shows whether the chain builds satisfying momentum toward your title or delays it too long.",
    },
    {
      id: "secondary-q12",
      page: 7,
      question:
        "When arranging A7 → Dm, why should you strip away extra chord tones temporarily while auditioning C# → D and G → F?",
      options: [
        "Because extra chord tones make A7 out of tune",
        "So you can follow both converging resolutions purely by ear without relying on the screen",
        "Because Dm should never contain the note A",
        "So the bass can play C# instead of A",
      ],
      correctIndex: 1,
      explanation:
        "Thinning the texture lets your ear track the converging C#→D and G→F guide-tone resolutions directly before you rebuild the full arrangement.",
    },
  ],

  pivot: [
    {
      id: "pivot-q01",
      page: 1,
      question:
        "Why does the music *after* a pivot chord matter just as much as the crossing itself when modulating to a new key?",
      options: [
        "Because a pivot chord can only last one beat",
        "Because a cadence and a period of stability in the new key are what teach the listener's ear where to settle as the new home",
        "Because the old tonic chord must never appear in the new key",
        "Because modulation only works if the tempo increases afterward",
      ],
      correctIndex: 1,
      explanation:
        "A shared chord carries you smoothly across the boundary, but it takes a convincing cadence and stable confirmation afterward to make the listener predict the new tonic.",
    },
    {
      id: "pivot-q02",
      page: 2,
      question:
        "How does Am function as a pivot chord between C major and G major, and which single note separates those two scales?",
      options: [
        "Am is iii in C and vi in G; B versus Bb separates the keys",
        "Am is vi in C major and ii in G major; F natural belongs to C major while F# belongs to G major as its leading tone",
        "Am is ii in C major and vi in G major; C natural versus C# separates the keys",
        "Am is IV in C major and V in G major; G versus G# separates the keys",
      ],
      correctIndex: 1,
      explanation:
        "C major and G major share six pitches—differing only by F natural vs. F#—and Am bridges them cleanly as vi in C and predominant ii in G.",
    },
    {
      id: "pivot-q03",
      page: 3,
      question:
        "What simple ear-training test reveals whether your tonal center actually shifted across a modulation?",
      options: [
        "Pause after the first cadence and hum home (marking it on guitar), then pause after the second cadence and hum home again before checking the strings",
        "Check whether the chord chart contains at least one sharp",
        "Count how many times the bass plays G",
        "See whether the melody climbs higher in the second section",
      ],
      correctIndex: 0,
      explanation:
        "Stopping playback and humming the pitch that feels complete after each cadence—without looking at the instrument first—gives an honest readout of where your ear hears home.",
    },
    {
      id: "pivot-q04",
      page: 4,
      question:
        "In the modulation C–F–G7–C → Am–D7–G–G, what happens to a vocal C held from Am into D7?",
      options: [
        "It becomes the third of D7 and leaps up to G",
        "It shifts from the third of Am to the minor seventh of D7, then drops to B on G before settling to G",
        "It stays the tonic of the song all the way through G",
        "It clashes with D7 and must resolve upward to C#",
      ],
      correctIndex: 1,
      explanation:
        "Holding C from Am into D7 reinterprets the old tonic as D7's unstable seventh, which smoothly steps down to B (the third of G) and settles onto the new tonic G.",
    },
    {
      id: "pivot-q05",
      page: 5,
      question:
        "After reaching G via Am–D7–G, how do you confirm G major beyond the initial arrival—and how does replacing D7 with Dm change the approach?",
      options: [
        "Confirm with C–D7–G; replacing D7 with Dm brings back F natural, weakening the leading-tone pull that F# creates into G",
        "Confirm with F–G7–C; replacing D7 with Dm strengthens the pull into G",
        "Confirm by repeating Am four times; Dm and D7 have identical leading tones",
        "Confirm by holding C in the bass; Dm introduces F# earlier",
      ],
      correctIndex: 0,
      explanation:
        "D7's F# pulls tightly into G, whereas Dm's F natural blurs the key change; following up with a second cadence (C–D7–G) locks in G as the new home.",
    },
    {
      id: "pivot-q06",
      page: 6,
      question:
        "On the high E string, which three adjacent frets trace the key-defining shift from C major through D7 into G major?",
      options: [
        "Fret 0 (E), fret 1 (F), and fret 2 (F#)",
        "Fret 1 (F in C major), fret 2 (F# during D7), and fret 3 (G on arrival)",
        "Fret 3 (G), fret 5 (A), and fret 7 (B)",
        "Fret 5 (A), fret 6 (Bb), and fret 7 (B)",
      ],
      correctIndex: 1,
      explanation:
        "Stepping F → F# → G across frets 1, 2, and 3 on the high E string lets you hear the exact chromatic pivot from C's fourth degree into G's leading tone and tonic.",
    },
    {
      id: "pivot-q07",
      page: 7,
      question:
        "How does changing the drum pattern *on* the pivot chord (Am) differ from changing it one bar *after* arriving on G?",
      options: [
        "Changing drums on Am announces the transition before the harmony confirms it; waiting until after G lets the tonal shift speak on its own first",
        "Changing drums on Am prevents D7 from resolving to G",
        "Waiting until after G makes the modulation sound like a mistake",
        "Drum changes have no effect on how listeners perceive a pivot",
      ],
      correctIndex: 0,
      explanation:
        "Holding groove and instrumentation steady through Am–D7–G isolates the harmonic pivot, whereas shifting drums on Am signals a section change early before G is confirmed.",
    },
    {
      id: "pivot-q08",
      page: 8,
      question:
        "Why can looping immediately from the final G back to C make your modulation feel like it failed?",
      options: [
        "Because G and C share no notes",
        "Because jumping straight back to C tricks the ear into hearing G as the old dominant (V of C) rather than a new tonic",
        "Because looping removes the F# from D7",
        "Because G major cannot be looped in 4/4 time",
      ],
      correctIndex: 1,
      explanation:
        "Without stopping at G or adding a short confirming line ending on D7–G, an instant return to C recasts G as a mere half cadence in C.",
    },
    {
      id: "pivot-q09",
      page: 9,
      question:
        "When aligning a modulation with a shift in the narrator's perspective, what rhythmic contrast can you test?",
      options: [
        "Keep the old title rhythm through the pivot and introduce a new rhythm once G feels secure, then compare reversing that order",
        "Remove all vocal rhythm and speak freely through the pivot",
        "Keep both the exact same words and the exact same rhythm forever",
        "Double the tempo on the pivot chord and cut it in half on G",
      ],
      correctIndex: 0,
      explanation:
        "Changing rhythm after G lands makes the new rhythm feel like a consequence of the key shift, whereas changing it early makes it feel like the cause.",
    },
    {
      id: "pivot-q10",
      page: 10,
      question:
        "To modulate onward from G major to D major using the exact same vi = ii pivot strategy, which chord bridges the two keys and what cadence confirms D?",
      options: [
        "Am as ii in G and vi in D, followed by E7–D",
        "Em as vi in G and ii in D, followed by A7–D and confirmed with G–A7–D (singing C# into D)",
        "C as IV in G and bVII in D, followed by D7–G",
        "Bm as iii in G and i in D, followed by F#7–Bm",
      ],
      correctIndex: 1,
      explanation:
        "Em is vi in G major and ii in D major; following it with A7–D and confirming with G–A7–D establishes D cleanly with C# as the new leading tone.",
    },
    {
      id: "pivot-q11",
      page: 10,
      question:
        "If you have modulated up to D major and want to pivot back toward a final chorus, which chord is suggested as a bridge out of D?",
      options: [
        "B minor",
        "F minor",
        "Ab major",
        "C diminished",
      ],
      correctIndex: 0,
      explanation:
        "B minor (vi in D major) offers a smooth diatonic pivot if you decide to step back down rather than staying in the higher D-major region for the final chorus.",
    },
    {
      id: "pivot-q12",
      page: 4,
      question:
        "Why does C–F–G7–C precede Am–D7–G–G in the lesson's modulation sketch?",
      options: [
        "To establish C major firmly as the first home so the ear actually registers the shift to G",
        "Because Am cannot be played unless F comes before it",
        "To introduce F# as early as bar 2",
        "Because every modulation must begin with four bars of tonic",
      ],
      correctIndex: 0,
      explanation:
        "You can only feel a key change if the first key is clearly anchored first; C–F–G7–C sets up C as home before Am–D7–G redirects the tonal center.",
    },
  ],

  "line-cliche": [
    {
      id: "line-cliche-q01",
      page: 1,
      question:
        "How can a static bass note still make a four-bar progression feel as though the entire band is traveling toward a destination?",
      options: [
        "By increasing the master volume on every beat",
        "By giving one instrument four neighboring stepwise pitches while everyone else sustains steady tones",
        "By changing the time signature on every bar",
        "By removing the third and fifth from the chord",
      ],
      correctIndex: 1,
      explanation:
        "Holding a fixed bass and upper sustain while one voice walks step by step creates clear directional pull without changing the root.",
    },
    {
      id: "line-cliche-q02",
      page: 2,
      question:
        "In a descending line cliché over a single root (C, Cmaj7, C7, C6), what interval sequence explains the changing chord suffixes?",
      options: [
        "Octave (C), major seventh (B), minor seventh (Bb), and sixth (A)—tracing three consecutive half steps",
        "Fifth (G), fourth (F), major third (E), and second (D)",
        "Root (C), ninth (D), third (E), and fourth (F)",
        "Octave (C), flat sixth (Ab), fifth (G), and fourth (F)",
      ],
      correctIndex: 0,
      explanation:
        "Each chord suffix simply documents where the descending chromatic line sits relative to the stationary root C: 8 → maj7 → b7 → 6.",
    },
    {
      id: "line-cliche-q03",
      page: 3,
      question:
        "When you hum a steady E while playing C–B–Bb–A underneath—and then swap roles by humming the descent against a sustained E—what perceptual shift do you notice?",
      options: [
        "The interval between the two voices stays constant throughout",
        "The distance expands as the lower line descends, and whichever part moves tends to pull the ear as the active melody",
        "E becomes out of key as soon as Bb enters",
        "The sustained E always sounds lower than C",
      ],
      correctIndex: 1,
      explanation:
        "Holding E while walking C–B–Bb–A steadily widens the interval between them, and swapping which part you sing reveals how motion competes for melodic focus.",
    },
    {
      id: "line-cliche-q04",
      page: 4,
      question:
        "In C–Cmaj7–C7–C6–F, with C in the bass and E and G held above the moving C–B–Bb–A line, how do E and G resolve when bar five lands on F?",
      options: [
        "E drops to D and G drops to F",
        "E climbs a half step to F and G climbs a whole step to A as the bass moves to F",
        "Both E and G stay frozen over F to create Fmaj9",
        "E leaps to C and G leaps to D",
      ],
      correctIndex: 1,
      explanation:
        "After C–B–Bb–A arrives on A (already the third of F), lifting E to F and G to A locks smoothly into a full F major triad on bar five.",
    },
    {
      id: "line-cliche-q05",
      page: 5,
      question:
        "When you move the line cliché to G (G–Gmaj7–G7–G6 → C), why does sustaining the final moving note E across the change into C make the arrival feel heard twice?",
      options: [
        "Because G, F#, F, E reaches E (the third of C) one chord early on G6, then holds as a common tone when C arrives",
        "Because E is the root of G6 and the fifth of C",
        "Because G6 contains C in the bass",
        "Because F# resolves downward to E",
      ],
      correctIndex: 0,
      explanation:
        "On G6, the descending line lands on E—which is already the major third of the upcoming C chord—so holding E across the barline lets you hear it first as color over G and again as stability over C.",
    },
    {
      id: "line-cliche-q06",
      page: 6,
      question:
        "On guitar, how do you play the C–Cmaj7–C7–C6 descent while keeping high G ringing on the high E string (fret 3)?",
      options: [
        "Walk down the G string from fret 5 through 4, 3, and 2 (C–B–Bb–A) over a recorded C drone, avoiding open low E unless you want a different bass",
        "Walk up the B string from fret 1 to fret 4 while strumming all six strings",
        "Play open C, then barre chords at frets 7, 6, and 5",
        "Walk down the low E string from fret 8 to fret 5 while muting the G string",
      ],
      correctIndex: 0,
      explanation:
        "Holding high E fret 3 (G) while stepping G-string frets 5–4–3–2 produces C–B–Bb–A cleanly; skipping open low E prevents an unintended E bass unless you want first inversion.",
    },
    {
      id: "line-cliche-q07",
      page: 7,
      question:
        "How can you prevent a moving middle voice in a line cliché from vanishing underneath a busy keyboard texture?",
      options: [
        "Give the chromatic line a distinct timbre and attack (like a picked electric guitar) against a sustained pad, and check the blend at low volume",
        "Play all four chromatic pitches in staccato chords on the same piano",
        "Boost the bass track until it masks the middle register",
        "Pan the pad hard left and mute the moving voice on beat 1",
      ],
      correctIndex: 0,
      explanation:
        "Contrasting a crisp, distinct attack for the moving voice against a steady sustained pad—and testing at low volume—keeps the four connected pitches legible.",
    },
    {
      id: "line-cliche-q08",
      page: 8,
      question:
        "Your chromatic descent suddenly sounds like a series of awkward, unrelated jumps instead of a smooth line. What MIDI/voicing mistake should you inspect first?",
      options: [
        "The tempo is too slow for chromatic motion",
        "An octave jump in one note—such as placing B above the starting C (an 11-semitone leap) instead of a half step below it",
        "Using a major sixth instead of a minor sixth on the fourth bar",
        "Holding the bass note for four full bars",
      ],
      correctIndex: 1,
      explanation:
        "A single voice displaced by an octave turns a one-semitone drop (C down to B) into an 11-semitone upward jump; soloing the chromatic part reveals octave errors immediately.",
    },
    {
      id: "line-cliche-q09",
      page: 9,
      question:
        "How can you pair a descending line cliché with a lyric in which the speaker gradually admits something?",
      options: [
        "Place one chromatic step beneath each increasingly specific detail, and delay the sung reply until the moving voice stops",
        "Sing the entire confession on bar one and leave bars two through four instrumental",
        "Use a different random chord root under every word",
        "Rush the sung reply on top of the second chromatic step so there is no gap",
      ],
      correctIndex: 0,
      explanation:
        "Stepping the line cliché under escalating details and pausing before the vocal reply lets the accumulating chromatic pressure sink in before the speaker responds.",
    },
    {
      id: "line-cliche-q10",
      page: 10,
      question:
        "When you reverse the line cliché over G—climbing E → F → F# → G—what two contrasting destinations can you try next while keeping G sustained?",
      options: [
        "Am (where sustained G becomes the minor seventh, leaving a question hanging) or C (where G settles as the fifth)",
        "Dm (where G is the fourth) or Bdim (where G is outside the chord)",
        "F#m (where G is a flat ninth) or Eb (where G is the third)",
        "G7 (which repeats the line) or D7 (which drops G to F#)",
      ],
      correctIndex: 0,
      explanation:
        "Continuing the rising G line into Am keeps G floating as a seventh for an open ending, while landing on C turns G into a settled fifth.",
    },
    {
      id: "line-cliche-q11",
      page: 2,
      question:
        "What defines chromatic motion in a line cliché?",
      options: [
        "Leaping by perfect fourths around the circle of fifths",
        "Passing through adjacent semitones step by step",
        "Alternating whole steps and minor thirds",
        "Repeating the same pitch in different octaves",
      ],
      correctIndex: 1,
      explanation:
        "Chromatic motion moves through adjacent half steps (semitones), giving line clichés their tight, magnetic pull inside a single chord.",
    },
    {
      id: "line-cliche-q12",
      page: 7,
      question:
        "When checking the balance of a line cliché at low playback volume, what are you listening to confirm?",
      options: [
        "That the four chromatic pitches read as one connected line rather than four isolated accents",
        "That the sustained pad completely disappears",
        "That the kick drum is louder than the vocal",
        "That every bar sounds like a brand-new key",
      ],
      correctIndex: 0,
      explanation:
        "Low-volume listening strips away loudness illusions and reveals whether the moving voice connects smoothly across all four bars.",
    },
  ],

  reharm: [
    {
      id: "reharm-q01",
      page: 1,
      question:
        "When testing a reharmonization of a vocal melody, why should you keep the exact same recorded vocal track intact?",
      options: [
        "Because singers cannot re-record melodies over new chords",
        "So that differences in vocal attack, timing, or expression cannot be mistaken for the effect of the new harmony",
        "Because reharmonization only works on sustained single-note melodies",
        "So you can quantize the vocal to sixteenth notes",
      ],
      correctIndex: 1,
      explanation:
        "Locking the vocal performance ensures that every perceived shift in mood or tension comes genuinely from the new chords underneath.",
    },
    {
      id: "reharm-q02",
      page: 2,
      question:
        "How do you identify structural melody notes before reharmonizing, and what goes wrong if you assign a new chord to every passing tone?",
      options: [
        "Structural notes are always the highest notes; harmonizing passing tones slows the tempo",
        "Structural notes stand out through length, stress, repetition, or phrase-ending placement; putting fresh chords under short passing tones obscures the larger phrase",
        "Structural notes are strictly on beats 2 and 4; passing tones should always be deleted",
        "Every eighth note is structural and deserves its own chord change",
      ],
      correctIndex: 1,
      explanation:
        "Circling long, stressed, repeated, or phrase-ending anchors keeps your reharmonization serving the big shape instead of cluttering the phrase with busy chord changes.",
    },
    {
      id: "reharm-q03",
      page: 3,
      question:
        "What minimalist ear-training step should you try under a recorded sustained vocal note *before* building full chords?",
      options: [
        "Try several isolated bass pitches beneath it and sort them by whether they make the voice want to stay, climb, or fall",
        "Stack random four-note jazz voicings until one looks interesting",
        "Harmonize the note exclusively with its own root triad",
        "Mute the vocal and write a chord progression on paper first",
      ],
      correctIndex: 0,
      explanation:
        "Testing bare bass notes first reveals the raw two-voice gravity—stay, climb, or fall—before full chord voicings complicate the picture.",
    },
    {
      id: "reharm-q04",
      page: 4,
      question:
        "In the baseline harmonization C–Am–Dm9–G7 under the melody E–E–E–D, what chord role does E play in each of the first three bars?",
      options: [
        "Root of C, third of Am, and fifth of Dm9",
        "Third of C, fifth of Am, and ninth of Dm9, before stepping down to D as the fifth of G7",
        "Fifth of C, ninth of Am, and seventh of Dm9",
        "Major seventh of C, root of Am, and third of Dm9",
      ],
      correctIndex: 1,
      explanation:
        "The sustained E shifts gradually from stable third (C) to fifth (Am) to colorful ninth (Dm9), then resolves to D (fifth of G7) before looping back to C.",
    },
    {
      id: "reharm-q05",
      page: 5,
      question:
        "When you reharmonize that same E–E–E–D melody with C–C/B–Am–G, what connects the four bars, and how does bar three's setting of E change?",
      options: [
        "A descending bass line (C–B–A–G) links the bars, and E over Am sits as a calmer fifth instead of the exposed ninth it was over Dm9",
        "An ascending bass line links the bars, and E becomes a dissonant seventh over Am",
        "The bass holds a C pedal, and E becomes a root over Am",
        "The progression modulates to G minor on bar three",
      ],
      correctIndex: 0,
      explanation:
        "Swapping to C–C/B–Am–G creates a smooth stepwise bass descent (C–B–A–G) and replaces the exposed ninth tension of Dm9 with E sitting as the fifth of Am.",
    },
    {
      id: "reharm-q06",
      page: 6,
      question:
        "How can you audition reharmonizations on guitar by yourself using the open high E string as a vocal stand-in?",
      options: [
        "Let the open high E ring while trying shapes like C and Am—picking the bass first, waiting half a beat, adding middle strings, and finally singing E while omitting that string",
        "Strum all six strings as fast as possible so the melody blends in",
        "Tune the high E string down to D so it matches every chord",
        "Mute the high E string and only play bass notes",
      ],
      correctIndex: 0,
      explanation:
        "Staggering the bass attack ahead of the middle strings under a ringing open high E lets you hear the two-voice bass-to-melody frame clearly before singing E yourself.",
    },
    {
      id: "reharm-q07",
      page: 7,
      question:
        "When A/B comparing two harmonizations on separate DAW tracks (matching sounds, durations, and gain), why should you start playback one bar *before* the changed chord?",
      options: [
        "To give plugins time to load",
        "Because the preceding harmony shapes the listener's expectation of the chord in question",
        "Because the vocal track always drifts out of sync on beat 1",
        "To hide the difference between the two tracks",
      ],
      correctIndex: 1,
      explanation:
        "Chords are heard in context, not isolation—starting a bar early preserves the harmonic setup that governs how the new chord lands.",
    },
    {
      id: "reharm-q08",
      page: 8,
      question:
        "Every alternative chord you try under your melody sounds muddy. What voicing fix should you test before rejecting the chords themselves?",
      options: [
        "Add more reverb to smooth out the low end",
        "Move crowded inner voices (like a low ninth) up an octave while keeping the lowest bass pitch isolated, then re-compare at equal loudness",
        "Delete the bass note from every chord",
        "Switch all chords back to plain root-position triads permanently",
      ],
      correctIndex: 1,
      explanation:
        "Close low-register intervals easily mask a melody; lifting inner voices an octave while isolating the bass clears up muddiness so you can judge the actual harmony fairly.",
    },
    {
      id: "reharm-q09",
      page: 9,
      question:
        "When a lyric line returns later in a song with a changed meaning, how does reharmonization preserve recognition while delivering the twist?",
      options: [
        "Rewrite both the melody and rhythm completely",
        "Give the first pass a settled setting, and on the repeat change just the chord beneath the most loaded word while preserving the singer's rhythm",
        "Change every chord in the entire verse except the loaded word",
        "Drop the chorus key down a whole step",
      ],
      correctIndex: 1,
      explanation:
        "Keeping the vocal rhythm intact ensures the listener recognizes the returning line, while reharmonizing just its most loaded word flips its emotional meaning.",
    },
    {
      id: "reharm-q10",
      page: 10,
      question:
        "If you borrow F minor (F–Ab–C) from C minor underneath the held vocal E, what interval does E form against the chord?",
      options: [
        "A minor seventh above F",
        "A major seventh above F (creating an Fm(maj7) color)",
        "A perfect fifth above F",
        "A minor third above F",
      ],
      correctIndex: 1,
      explanation:
        "F minor contains F, Ab, and C, leaving the held vocal E a semitone below F's octave—an expressive, poignant major seventh above the borrowed minor root.",
    },
    {
      id: "reharm-q11",
      page: 10,
      question:
        "Over that borrowed Fm under a held vocal E, what two melodic treatments should you compare to match the speaker's confidence?",
      options: [
        "Moving E up to F briefly versus keeping E suspended all the way until C returns",
        "Dropping E down to C immediately versus resting for two bars",
        "Singing Eb instead of E versus changing Fm back to F major",
        "Jumping up an octave to high E versus whispering the note",
      ],
      correctIndex: 0,
      explanation:
        "Resolving E briefly to F eases the major-seventh friction, while holding E suspended until C returns sustains an edgy, bittersweet poise.",
    },
    {
      id: "reharm-q12",
      page: 4,
      question:
        "In the baseline progression C–Am–Dm9–G7 under E–E–E–D, why should you let the loop return to C before judging the ending?",
      options: [
        "Because G7 is unstable until you hear how D and G7 resolve back into C",
        "Because Dm9 cannot be evaluated without a drum fill",
        "Because the vocal E only sounds in tune on the second repeat",
        "Because four-bar loops always require eight bars to establish tempo",
      ],
      correctIndex: 0,
      explanation:
        "Judging a dominant ending (D over G7) requires hearing its turnaround back into the tonic C so you feel whether the cadence closes the way you intended.",
    },
  ],
};
