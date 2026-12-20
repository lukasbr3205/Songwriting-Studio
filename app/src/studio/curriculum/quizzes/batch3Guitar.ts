import type { QuizQuestion } from "./types.ts";

export const QUIZZES_GUITAR: Record<string, QuizQuestion[]> = {
  "caged": [
    {
      "id": "caged-q01",
      "page": 1,
      "question": "How does the CAGED system make separate regions of the guitar fretboard feel continuous?",
      "options": [
        "Link adjacent shapes through shared tones",
        "By tuning the guitar to an open major chord so every fret produces the same voicing",
        "By memorizing every chord as an isolated barre shape starting on the low E string",
        "By restricting rhythm guitar parts to the first three frets until a solo begins"
      ],
      "correctIndex": 0,
      "explanation": "Each open chord contributes a reusable pattern of roots, thirds, and fifths. Linking two neighboring patterns through a pitch you already know bridges the fretboard into one continuous map."
    },
    {
      "id": "caged-q02",
      "page": 2,
      "question": "What happens when you form an A-shaped C major chord up the neck?",
      "options": [
        "The open A string remains the lowest sounding root while the upper strings shift up five frets",
        "C is placed where an open A shape puts A as its root, with every pitch shifted up three frets",
        "The distances between the strings expand because the frets get narrower",
        "The third of the chord drops out so the grip works as a power chord"
      ],
      "correctIndex": 1,
      "explanation": "An A-shaped C puts C in the same root position as an open A chord. Moving every pitch up three frets changes the sounding chord to C while preserving the exact interval distances between strings."
    },
    {
      "id": "caged-q03",
      "page": 3,
      "question": "Why does the lesson ask you to play C on A-string fret 3, sing the next pitch, and then play B-string fret 1?",
      "options": [
        "To hear a dissonant major seventh interval before resolving it",
        "To practice a rapid string-skipping arpeggio for lead fills",
        "To hear how their octave relationship gives both fretboard locations a shared identity",
        "To verify whether the B string is tuned slightly sharp relative to the A string"
      ],
      "correctIndex": 2,
      "explanation": "Singing the upper C before striking B-string fret 1 trains your ear to recognize octave landmarks. That shared pitch identity is what helps you tie neighboring CAGED shapes together."
    },
    {
      "id": "caged-q04",
      "page": 4,
      "question": "When extending C major across two bars before moving to F and G, which fret positions contrast the lower and higher C shapes?",
      "options": [
        "Bar 1 holds A fret 3 and B fret 1; bar 2 shifts every finger down one fret",
        "Bar 1 strums all six strings open; bar 2 plays a full E-shape barre at fret 8",
        "Bar 1 picks low E fret 3 and open B; bar 2 plays frets 7 on D, G, and B",
        "Bar 1 picks A fret 3, D fret 2, and open G; bar 2 keeps A fret 3 and moves D, G, and B to fret 5"
      ],
      "correctIndex": 3,
      "explanation": "Keeping A-string fret 3 as the anchor while moving from D-2/open-G to fifth-fret D, G, and B lets one eight-beat C chord shift smoothly from a C-shape region into an A-shape region."
    },
    {
      "id": "caged-q05",
      "page": 5,
      "question": "Holding a common C on the G string at fret 5, how do you turn the upper C major grip (B fret 5, high E fret 3) into F major?",
      "options": [
        "Move B to fret 6 (F) and high E to fret 5 (A) while keeping G at fret 5",
        "Keep B at fret 5 and raise only high E to fret 5",
        "Slide all three fingers up two frets so G moves to fret 7",
        "Move B to fret 3 and high E to fret 1 while keeping G at fret 5"
      ],
      "correctIndex": 0,
      "explanation": "Keeping C stationary on G-string fret 5 and moving the top two strings to B-6 (F) and high E-5 (A) pivots cleanly from C major (C–E–G) to F major (C–F–A) with minimal motion."
    },
    {
      "id": "caged-q06",
      "page": 6,
      "question": "What fretting-hand pivot helps you shift cleanly from open C into the fifth-fret A-shaped C without losing the groove?",
      "options": [
        "Use a capo on fret 3 so no finger replacement is needed",
        "Replace the ring finger on A-string fret 3 silently with the index finger before reaching for fret 5",
        "Lift all fingers off the neck simultaneously and jump to fret 5 on the downbeat",
        "Slide the pinky from B-string fret 1 up to fret 5 and ignore the A string"
      ],
      "correctIndex": 1,
      "explanation": "Using A-string fret 3 as a physical reference—swapping ring finger to index finger silently—anchors the shift into the fifth-fret shape without breaking your time."
    },
    {
      "id": "caged-q07",
      "page": 6,
      "question": "If grabbing a full barre for the A-shaped C interrupts your rhythm, what alternative does the lesson recommend?",
      "options": [
        "Mute the guitar entirely for the second bar of C",
        "Switch the progression to the key of A so the chord stays open",
        "Play just the upper three strings as a compact fragment",
        "Play only the single A-string root until the chord changes to F"
      ],
      "correctIndex": 2,
      "explanation": "Using only the upper three strings removes the physical bottleneck of a full barre while preserving the brighter register shift in time."
    },
    {
      "id": "caged-q08",
      "page": 7,
      "question": "When alternating a recorded lower C shape and an upper C fragment across two bars, why start with the same guitar tone for both?",
      "options": [
        "Because recording two different guitar tones causes phase cancellation on the A string",
        "Because upper fragments only cut through a vocal when heavily distorted",
        "So both parts blend into the exact same frequency range",
        "So the register change itself is unmistakable rather than disguised by tone or effects"
      ],
      "correctIndex": 3,
      "explanation": "Using a single guitar sound lets you hear clearly how the lower shape supplies body while the upper fragment cuts through a sustained vocal purely through register contrast."
    },
    {
      "id": "caged-q09",
      "page": 8,
      "question": "Why can playing only the fifth-fret notes on D, G, and B (G, C, and E) feel hard to identify as C major in isolation?",
      "options": [
        "Because G sits at the bottom of the fragment, obscuring C as the root until you reference the A-string C",
        "Because G, C, and E spell a G suspended chord rather than a C triad",
        "Because the chord is missing its major third",
        "Because fifth-fret harmonics overpower the fretted pitches"
      ],
      "correctIndex": 0,
      "explanation": "With G as the lowest note in that three-string slice, the ear may hesitate to hear C as root; adding A-string fret 3, singing C, and then removing it trains you to hear the fragment as C."
    },
    {
      "id": "caged-q10",
      "page": 9,
      "question": "When building a one-chord question-and-answer riff using two CAGED registers, what makes the register change feel like the main event?",
      "options": [
        "Playing identical rhythms at the same volume in both registers with no rests",
        "Asking low with two widely spaced plucks, replying higher with three quick attacks and a rest, and keeping the root audible at each phrase start",
        "Changing to a completely different chord on every beat",
        "Removing the root from both phrases so the harmony stays ambiguous"
      ],
      "correctIndex": 1,
      "explanation": "Contrasting rhythmic density between the low question and high reply while anchoring each phrase with an audible root puts the spotlight squarely on the register shift."
    },
    {
      "id": "caged-q11",
      "page": 10,
      "question": "Which set of frets correctly locates the pitch C across all six strings from low E to high E?",
      "options": [
        "Low E fret 3, A fret 3, D fret 5, G fret 5, B fret 1, high E fret 3",
        "Low E fret 5, A fret 3, D fret 8, G fret 5, B fret 3, high E fret 5",
        "Low E fret 8, A fret 3, D fret 10, G fret 5, B fret 1, high E fret 8",
        "Low E fret 8, A fret 5, D fret 10, G fret 7, B fret 1, high E fret 8"
      ],
      "correctIndex": 2,
      "explanation": "Tracing C at low E-8, A-3, D-10, G-5, B-1, and high E-8 gives you the six-string landmark map needed to build small CAGED grips anywhere on the neck."
    },
    {
      "id": "caged-q12",
      "page": 10,
      "question": "When choosing between two neighboring C landmarks to build tiny grips in a song, what practical criterion does the lesson highlight?",
      "options": [
        "Consistently avoid the B string because its tuning interval breaks CAGED patterns",
        "Choose whichever grip uses the most open strings regardless of register",
        "Consistently pick the highest possible frets so the guitar stays out of the bass range",
        "Pick the route that leaves enough physical time to land your turnaround into G"
      ],
      "correctIndex": 3,
      "explanation": "Good fretboard navigation serves the arrangement: selecting neighboring landmarks whose transition leaves comfortable time for the turnaround into G keeps the groove relaxed."
    }
  ],
  "strum": [
    {
      "id": "strum-q01",
      "page": 1,
      "question": "How does a persuasive offbeat guitar groove let listeners feel downbeats that you do not actually strike?",
      "options": [
        "Keep the hand moving through skipped strokes",
        "By speeding up slightly before every silent beat",
        "By playing every chord louder than the kick and snare",
        "By stopping the strumming hand dead on every rest"
      ],
      "correctIndex": 0,
      "explanation": "Maintaining an unbroken arm motion while letting selected strokes pass silently over the strings creates crisp silences that lift the groove and imply the missing downbeats."
    },
    {
      "id": "strum-q02",
      "page": 2,
      "question": "In straight eighth-note strumming, what distinguishes an anticipation from general syncopation?",
      "options": [
        "An anticipation only uses downstrokes, while syncopation only uses upstrokes",
        "An anticipation places an upcoming harmonic or rhythmic event early, while syncopation weights an unexpected subdivision via accent, length, or surrounding silence",
        "An anticipation slows the tempo down, while syncopation doubles the tempo",
        "They are identical terms for strumming strictly on beats 1 and 3"
      ],
      "correctIndex": 1,
      "explanation": "In straight eighths (down on numbers, up on the 'and' midpoints), an anticipation brings the next event in early, whereas syncopation emphasizes an offbeat subdivision through accent, duration, or silence."
    },
    {
      "id": "strum-q03",
      "page": 3,
      "question": "When analyzing bright dance-rock guitar parts like Two Door Cinema Club's, what listening drill helps isolate their offbeat bounce?",
      "options": [
        "Mute the drums and count only whole notes",
        "Sing the bass line an octave higher while ignoring the guitar",
        "Tap the four main beats with one foot, clap only the short clipped guitar entries, and then restore the foot pulse",
        "Play a steady sixteenth-note drone underneath the recording"
      ],
      "correctIndex": 2,
      "explanation": "Separating the steady foot pulse from the clipped guitar attacks—and then reuniting them—reveals exactly how high, short chords bounce between the drum hits."
    },
    {
      "id": "strum-q04",
      "page": 4,
      "question": "In the Am–F–C–G core pattern (D, D-U, U, D-U), which two strokes pass silently through the air to keep the groove breathing?",
      "options": [
        "The downstroke on beat 2 and the downstroke on beat 4",
        "The upstroke after beat 2 and the upstroke after beat 3",
        "The downstroke on beat 1 and the upstroke on the 'and' of 4",
        "The upstroke after beat 1 and the downstroke on beat 3"
      ],
      "correctIndex": 3,
      "explanation": "Striking down on 1, down-up on 2-&, up on the 'and' of 3, and down-up on 4-& leaves the upstroke after 1 and the downstroke on 3 silent so the pattern breathes."
    },
    {
      "id": "strum-q05",
      "page": 5,
      "question": "How can you lift a chorus transition from that verse pattern without changing volume, tempo, or the drum part?",
      "options": [
        "Restore the downstroke on beat 3, or keep beat 3 silent and anticipate the next chord on the 'and' of 4",
        "Switch from straight eighths to slow whole-note arpeggios",
        "Mute the guitar completely on beats 1 and 4",
        "Double the tempo of the strumming hand to thirty-second notes"
      ],
      "correctIndex": 0,
      "explanation": "Filling in the downstroke on 3 adds solid forward weight, while changing chords early on the 'and' of 4 propels the progression forward even over an identical drum groove."
    },
    {
      "id": "strum-q06",
      "page": 6,
      "question": "What picking-hand adjustment keeps upstrokes light and smooth in an offbeat strumming groove?",
      "options": [
        "Anchor the wrist tightly on the bridge and pull upward with the thumb",
        "Brush only the top three or four strings using a shallow pick angle so the return motion clears easily",
        "Use only the low E and A strings for upstrokes so they match the bass",
        "Dig deeply into all six strings with the pick held strictly perpendicular to the body"
      ],
      "correctIndex": 1,
      "explanation": "Catching just the highest three or four strings at a shallow pick angle prevents the pick from snagging on the return stroke and keeps upbeats crisp."
    },
    {
      "id": "strum-q07",
      "page": 6,
      "question": "How does the lesson suggest isolating your strumming rhythm from chord changes to check its precision?",
      "options": [
        "Remove the strings from the guitar and tap on the pickguard",
        "Play the pattern with only the fretting hand using hammer-ons",
        "Rest your fretting fingers lightly across several strings and play the pattern as dry percussion",
        "Tune all six strings to the same pitch and strum full chords"
      ],
      "correctIndex": 2,
      "explanation": "Muting the strings lightly with the fretting hand turns the guitar into a dry percussion instrument so you can hear timing, accent, and ghosted strokes without harmonic distraction."
    },
    {
      "id": "strum-q08",
      "page": 7,
      "question": "When arranging guitar against programmed eighth-note closed hi-hats, what should you test after recording the guitar part?",
      "options": [
        "Delete the snare drum so only the hi-hat and guitar remain",
        "Pan the hi-hat and guitar to opposite extremes and add heavy reverb",
        "Double the hi-hat volume on every accented guitar upstroke",
        "Remove the hi-hat hits that coincide with accented guitar upstrokes and listen for newly exposed gaps around the snare"
      ],
      "correctIndex": 3,
      "explanation": "Clearing hi-hat hits where the guitar upstrokes already carry the accent opens space around the snare and lets the two parts share responsibility for communicating the eighth-note subdivision."
    },
    {
      "id": "strum-q09",
      "page": 8,
      "question": "Why do guitarists frequently rush right after a silent beat in a syncopated strumming pattern?",
      "options": [
        "Because the strumming hand turns around early when it meets no string resistance during the silent pass",
        "Because guitar picks lose flex after silent strokes",
        "Because fretting fingers consistently move faster than the picking hand",
        "Because upstrokes naturally take twice as long as downstrokes"
      ],
      "correctIndex": 0,
      "explanation": "Without the physical drag of brushing the strings, the hand tends to rebound early through a silent beat, pulling the next sounding stroke ahead of the grid."
    },
    {
      "id": "strum-q10",
      "page": 8,
      "question": "What practice fix corrects rushing through a silent beat?",
      "options": [
        "Stop moving your arm during silent beats and restart on the next attack",
        "Slow the pattern down and whisper every missing subdivision while tracing the exact same arc through the air",
        "Replace every silent beat with a muted slap on the guitar body",
        "Strum harder on beat 1 to force the tempo down"
      ],
      "correctIndex": 1,
      "explanation": "Whispering the silent subdivisions at a slower tempo while preserving the full air-stroke arc retrains your arm to spend the same duration on silent beats as on struck ones."
    },
    {
      "id": "strum-q11",
      "page": 9,
      "question": "How can you reshape the relationship between singer and band from verse to chorus using the exact same two vocal pitches?",
      "options": [
        "Drop the guitar out completely in the chorus so the vocal stands alone",
        "Have the guitar play in unison with every vocal syllable in both sections",
        "Tuck a short vocal pickup into a missing guitar stroke in the verse, then fill that gap with guitar and sustain the vocal across it in the chorus",
        "Move the vocal pickup down an octave while keeping the guitar part identical"
      ],
      "correctIndex": 2,
      "explanation": "Changing whether the vocal slips into a guitar silence (verse) or floats sustained over a filled-in strum (chorus) alters the band-to-vocal interplay without needing new pitches."
    },
    {
      "id": "strum-q12",
      "page": 10,
      "question": "If a singer groups eight straight-eighth syllables as 3 + 3 + 2 while your strumming hand stays in straight eighths, where do the vocal accents land?",
      "options": [
        "On the 'and' of 1, the 'and' of 3, and the 'and' of 4",
        "On beat 2, the 'and' of 3, and beat 4",
        "On beat 1, beat 2, and beat 3",
        "On beat 1, the 'and' of 2, and beat 4"
      ],
      "correctIndex": 3,
      "explanation": "Counting eight eighth notes as 1-2-3 | 1-2-3 | 1-2 places the group starts on beat 1, the 'and' of 2, and beat 4—giving you a clear choice to either double those accents or hold a steady pattern beneath them."
    }
  ],
  "triad": [
    {
      "id": "triad-q01",
      "page": 1,
      "question": "What musical benefit comes from playing a progression of triads strictly on the same set of three strings?",
      "options": [
        "You can follow each part as its own tune",
        "It eliminates the need to mute unused strings",
        "It automatically doubles the bass line an octave higher",
        "It guarantees every chord stays in root position"
      ],
      "correctIndex": 0,
      "explanation": "Keeping three-note voicings on one string set turns each string into a consistent voice lane, making the top string's horizontal contour emerge naturally as a melody."
    },
    {
      "id": "triad-q02",
      "page": 2,
      "question": "If your guitar holds a three-note C major triad unchanged while a separate bass instrument moves underneath it, what can change?",
      "options": [
        "The triad loses its fifth because the bass masks the top string",
        "The inversion of the overall ensemble harmony can change even though the guitar plays the exact same three notes",
        "The guitar's voicing becomes a minor triad",
        "Nothing changes unless the guitar shifts up the fretboard"
      ],
      "correctIndex": 1,
      "explanation": "Inversion is determined by the lowest sounding pitch in the whole ensemble, so a bass player moving beneath a stationary guitar triad redefines whether the chord is in root position, first inversion, or second inversion."
    },
    {
      "id": "triad-q03",
      "page": 3,
      "question": "Why does the lesson recommend arpeggiating each triad grip low-to-high and singing the last note, then high-to-low and singing the last note again?",
      "options": [
        "To check whether the middle string is out of tune",
        "To decide which string should be muted during strumming",
        "To isolate and hear two distinct horizontal lines—the top voice and the bottom voice—within the same grips",
        "To build alternate-picking speed across three adjacent strings"
      ],
      "correctIndex": 2,
      "explanation": "Ending on the highest note highlights the upper melody, while reversing direction highlights the lowest guitar voice, showing which inner line stays memorable on its own."
    },
    {
      "id": "triad-q04",
      "page": 4,
      "question": "On the G, B, and high E strings, when moving from C (5–5–3: C–E–G) to Am (5–5–5: C–E–A), how many strings actually change pitch?",
      "options": [
        "Only the G string changes, moving from fret 5 to fret 2",
        "All three strings move up two frets",
        "Both the G and B strings move down one fret while high E holds",
        "Only the high E string changes, moving from fret 3 (G) to fret 5 (A)"
      ],
      "correctIndex": 3,
      "explanation": "C major at 5–5–3 (C–E–G) and A minor at 5–5–5 (C–E–A) share C and E on the G and B strings, so only the top string steps from G to A at the chord boundary."
    },
    {
      "id": "triad-q05",
      "page": 4,
      "question": "On G, B, and high E strings, what pitches are spelled by the two C major grips 0–1–0 and 5–5–3?",
      "options": [
        "G–C–E (second inversion) and C–E–G (root position)",
        "G–B–E and C–F–G",
        "E–G–C and G–C–E",
        "C–E–G and E–G–C"
      ],
      "correctIndex": 0,
      "explanation": "Open G, B-1 (C), and open high E spell G–C–E, while G-5 (C), B-5 (E), and high E-3 (G) spell C–E–G, letting an eight-beat C chord climb cleanly up the top three strings."
    },
    {
      "id": "triad-q06",
      "page": 5,
      "question": "Starting from the first-inversion C major triad at 9–8–8 (E–G–C) on G, B, and high E, how do you convert it to C minor?",
      "options": [
        "Lower the high E string from fret 8 to fret 7",
        "Lower the G string from fret 9 to fret 8 to turn E into E flat (E flat–G–C)",
        "Raise the B string from fret 8 to fret 9",
        "Lower both B and high E strings by one fret"
      ],
      "correctIndex": 1,
      "explanation": "In 9–8–8, the major third (E) sits on the G string at fret 9; lowering just that string to fret 8 produces E flat–G–C, a first-inversion C minor triad comparable to 5–4–3."
    },
    {
      "id": "triad-q07",
      "page": 6,
      "question": "When cleaning up three-string triad grips, what fretting sequence and trouble spot should you focus on?",
      "options": [
        "Press behind the fret wire as lightly as possible to create a harmonic",
        "Place the highest string's finger last only after muting the G string",
        "Place each finger in the order the notes will sound, let the lowest note ring, and check that the B string isn't accidentally muted by a neighbor",
        "Flatten one finger across all six strings and check the low E string first"
      ],
      "correctIndex": 2,
      "explanation": "Setting fingers sequentially ensures each pitch speaks cleanly before you strike all three together, with special attention to keeping neighboring fingers from deadening the middle B string."
    },
    {
      "id": "triad-q08",
      "page": 7,
      "question": "How can sequencing a three-note guitar triad part onto three separate MIDI tracks spark a vocal arrangement?",
      "options": [
        "By deleting the bottom two tracks so only a single-note guitar riff remains",
        "By transposing the middle track up two octaves for a synth lead",
        "By quantizing all three tracks into a single monophonic bass line",
        "By soloing the top line, layering middle and bottom back in, and replacing the upper voice with a sung take"
      ],
      "correctIndex": 3,
      "explanation": "Splitting the triad into three individual lanes reveals each voice's melodic independence and lets you hand the top line to a singer while the lower two voices support it."
    },
    {
      "id": "triad-q09",
      "page": 8,
      "question": "Why can a triad grip positioned near the nut still be a second inversion rather than root position?",
      "options": [
        "Because inversion depends on the actual sounding pitch on the thickest played string, not how low the shape sits on the fretboard",
        "Because any three-string chord without the low E string is automatically inverted",
        "Because first and second inversions only exist above fret 5",
        "Because open strings are consistently treated as fifths"
      ],
      "correctIndex": 0,
      "explanation": "For example, 0–1–0 on G–B–e sits at the bottom of the neck yet puts G (the fifth) on the thickest played string. Consistently name the lowest sounding pitch—and watch for stray open D or A strings ringing underneath."
    },
    {
      "id": "triad-q10",
      "page": 9,
      "question": "In the four-bar hook over C and Am, how does the second half create an answer with its own character?",
      "options": [
        "It drops the rhythm completely and holds a single whole note",
        "It stays on one Am grip instead of switching shapes and shifts the final attack half a beat later",
        "It changes the time signature from 4/4 to 3/4",
        "It jumps an octave higher and plays twice as many chord shapes"
      ],
      "correctIndex": 1,
      "explanation": "Keeping a recognizable rhythm while contrasting two grips on C against one steady Am grip with a delayed final attack balances repetition with fresh timing."
    },
    {
      "id": "triad-q11",
      "page": 10,
      "question": "When transferring C major triads to the D, G, and B strings, which three fret grips map the triad up the neck?",
      "options": [
        "3–2–0, 5–5–5, and 8–7–5",
        "2–2–1, 5–4–3, and 10–10–8",
        "2–0–1, 5–5–5, and 10–9–8",
        "0–1–0, 5–5–3, and 9–8–8"
      ],
      "correctIndex": 2,
      "explanation": "On the D, G, and B strings, 2–0–1 (E–G–C), 5–5–5 (G–C–E), and 10–9–8 (C–E–G) give you all three inversions of C major on a warmer middle string set."
    },
    {
      "id": "triad-q12",
      "page": 10,
      "question": "On the D, G, and B strings, what changes when moving from C at 5–5–5 to Am at 7–5–5?",
      "options": [
        "Only the highest string moves while the bottom two hold",
        "All three strings shift up two frets in parallel",
        "The middle G string drops two frets while D and B stay put",
        "Only the lowest played string (D) moves from fret 5 to fret 7 while the upper pair on G and B holds steady"
      ],
      "correctIndex": 3,
      "explanation": "Moving from 5–5–5 (G–C–E) to 7–5–5 (A–C–E) keeps the top two notes fixed and puts all the harmonic motion in the lowest guitar voice—the exact mirror of the G–B–e top-voice move."
    }
  ],
  "voicelead": [
    {
      "id": "voicelead-q01",
      "page": 1,
      "question": "Why does treating each guitar string as an independent singer help you craft smoother chord changes?",
      "options": [
        "It reveals common tones and small shifts",
        "Because it guarantees you will not use open strings",
        "Because it prevents the bass note from ever leaping between chords",
        "Because every string must move by the exact same interval on every beat"
      ],
      "correctIndex": 0,
      "explanation": "Hearing a chord change as separate vocal lines lets you combine held tones, stepwise shifts, and bass leaps intentionally rather than dragging block grips blindly around the neck."
    },
    {
      "id": "voicelead-q02",
      "page": 2,
      "question": "When one voice holds a pitch steady while another voice moves, what type of voice-leading motion are you hearing?",
      "options": [
        "Chromatic inversion",
        "Oblique motion",
        "Parallel motion",
        "Contrary motion"
      ],
      "correctIndex": 1,
      "explanation": "Oblique motion occurs when one voice stays stationary (often on a common tone) while another moves; contrary motion sends two voices in opposite directions."
    },
    {
      "id": "voicelead-q03",
      "page": 3,
      "question": "What happens perceptually when you hold and sing A, D, or F sharp steadily while alternating between Dmaj7 and Bm7?",
      "options": [
        "Both chords collapse into an identical rootless triad",
        "The held note becomes dissonant on Bm7 and must resolve immediately",
        "The held pitch sounds like a fresh harmonic event as the bass and chord context shift underneath it",
        "The listener stops hearing the chord change altogether"
      ],
      "correctIndex": 2,
      "explanation": "Because D, F sharp, and A are common tones shared by Dmaj7 and Bm7, holding one while the low part shifts recolors the same pitch into a new emotional role without moving a fret."
    },
    {
      "id": "voicelead-q04",
      "page": 4,
      "question": "Over Dmaj7, Bm7, Em7, and A7, if the top voice plays F sharp, F sharp, G, G, how does the final G change its harmonic role?",
      "options": [
        "From the fifth of Em7 to the root of A7",
        "From the seventh of Em7 to the fifth of A7",
        "From the root of Em7 to the third of A7",
        "From the third of Em7 to the seventh of A7"
      ],
      "correctIndex": 3,
      "explanation": "Holding G across the Em7-to-A7 boundary keeps the top voice still while its function pivots from the minor third of Em7 to the dominant seventh of A7."
    },
    {
      "id": "voicelead-q05",
      "page": 5,
      "question": "Over the same Dmaj7–Bm7–Em7–A7 progression, what chord tones does the alternative top line A, A, B, A trace?",
      "options": [
        "Fifth of Dmaj7, seventh of Bm7, fifth of Em7, and root of A7",
        "Seventh of Dmaj7, root of Bm7, third of Em7, and fifth of A7",
        "Root of Dmaj7, third of Bm7, fifth of Em7, seventh of A7",
        "Third of Dmaj7, fifth of Bm7, root of Em7, and third of A7"
      ],
      "correctIndex": 0,
      "explanation": "Singing A–A–B–A walks through the 5th of Dmaj7, 7th of Bm7, 5th of Em7, and root of A7—letting you compare a settled root landing on A against the tension of holding G."
    },
    {
      "id": "voicelead-q06",
      "page": 6,
      "question": "Moving from Dmaj7 (`xx0222`) to Bm7 (`x20202`), which two pitches remain sounding in the exact same places?",
      "options": [
        "A on the G string and C sharp on the B string",
        "Open D and high F sharp",
        "Low B and C sharp",
        "C sharp and open B"
      ],
      "correctIndex": 1,
      "explanation": "Between `xx0222` and `x20202`, open D (D string), A (G string fret 2), and high F sharp (high E fret 2) anchor the change, specifically preserving D and high F sharp in place."
    },
    {
      "id": "voicelead-q07",
      "page": 6,
      "question": "How does the lesson preserve the full D–F sharp–A upper triad across Dmaj7 and Bm7 when recording with separate bass notes?",
      "options": [
        "Double the C sharp in both bars so Bm7 becomes Bm9",
        "Play `x20202` twice and tune the B string up a whole step",
        "Play `xx0232` twice over recorded D and B bass notes, adding C sharp separately over D and releasing it over B",
        "Drop the high E string out on Bm7 so only D and A remain"
      ],
      "correctIndex": 2,
      "explanation": "Playing `xx0232` over D and B bass notes keeps the entire D–F sharp–A upper triad intact, while layering C sharp only in bar 1 defines Dmaj7 before releasing it over B."
    },
    {
      "id": "voicelead-q08",
      "page": 7,
      "question": "In the piano roll exercise for Dmaj7 to Bm7, why is C sharp kept in bar 1 only while D, F sharp, and A stay in their original octaves?",
      "options": [
        "Because MIDI instruments distort when four notes sustain simultaneously",
        "Because C sharp cannot be played cleanly on a guitar in bar 2",
        "Because removing C sharp turns Bm7 into a D6 chord",
        "Because C sharp distinguishes Dmaj7 from a plain D major triad in bar 1 while the remaining upper notes stay locked as common tones over B"
      ],
      "correctIndex": 3,
      "explanation": "Holding D, F sharp, and A in the same octaves across both bars while sounding C sharp only over D isolates the exact seventh color of Dmaj7 and lets you compare sustained vs. lightly re-struck common tones."
    },
    {
      "id": "voicelead-q09",
      "page": 8,
      "question": "Why can a tiny one-fret hand shift on guitar still produce an awkward melodic jump in the top voice?",
      "options": [
        "Because the highest sounding voice can accidentally leap an octave onto a different string",
        "Because fret spacing changes abruptly above the fifth fret",
        "Because moving one fret consistently produces parallel fifths",
        "Because common tones only work when moving at least three frets"
      ],
      "correctIndex": 0,
      "explanation": "Visual proximity on the fretboard does not guarantee smooth pitch contour. Recording and singing just the highest note of each grip exposes unintended octave leaps so you can find a closer chord tone on a neighboring string."
    },
    {
      "id": "voicelead-q10",
      "page": 9,
      "question": "How can you make a mere semitone rise in the top guitar voice feel dramatic on a key lyric syllable?",
      "options": [
        "Play a rapid chromatic run leading into the syllable",
        "Keep the highest guitar pitch unchanged through the preceding bars, then let it step up on that word—especially while the singer moves in the opposite direction",
        "Cut the bass and drums out for two full bars beforehand",
        "Double the guitar part an octave lower on every bar before the word"
      ],
      "correctIndex": 1,
      "explanation": "Stillness primes the ear: after several bars of an unchanging top pitch, even a half-step climb stands out vividly, and contrary motion from the vocal sharpens the spotlight further."
    },
    {
      "id": "voicelead-q11",
      "page": 10,
      "question": "When restricting the top voice to two frets of travel per change back into Dmaj7, what creates contrary motion at the turnaround?",
      "options": [
        "The top voice climbs from G to A while the bass climbs from A to D",
        "Both the top voice and the bass drop down a whole step together",
        "The top voice resolves down from G (over A7) to F sharp (over Dmaj7) while the bass climbs from A to D",
        "The top voice holds A steady while the bass repeats A"
      ],
      "correctIndex": 2,
      "explanation": "Resolving the seventh (G) down a half step to the third (F sharp) while the bass rises from A to D moves the outer voices in opposite directions, creating a classic contrary-motion cadence."
    },
    {
      "id": "voicelead-q12",
      "page": 10,
      "question": "Why compare that G-to-F sharp contrary-motion turnaround against simply holding A on top?",
      "options": [
        "To verify whether the guitar stays in tune at fret 5",
        "Because contrary motion only works in minor keys",
        "Because holding A is technically incorrect over A7",
        "To hear which ending better invites the next verse—active resolution into F sharp versus a calmer common-tone hold on A"
      ],
      "correctIndex": 3,
      "explanation": "Both voice-leading paths are valid; comparing the pointed pull of G->F sharp against the steadiness of a held A lets you match the turnaround's energy to the start of the next verse."
    }
  ],
  "bass": [
    {
      "id": "bass-q01",
      "page": 1,
      "question": "How does the lesson advise approaching the lowest sounding pitch in a chord progression?",
      "options": [
        "Shape it as a second melody",
        "Hide it low in the mix so only the upper guitar voicings are audible",
        "Consistently mirror the vocal melody note-for-note an octave below",
        "Keep it locked strictly to root notes so the harmony does not feel unstable"
      ],
      "correctIndex": 0,
      "explanation": "Treating the bass as a melodic line with stepwise motion and rhythmic intent gives the listener a clear horizontal path through the progression."
    },
    {
      "id": "bass-q02",
      "page": 2,
      "question": "What does the slash chord symbol `E/G#` tell you about the chord and its inversion?",
      "options": [
        "Alternate between an E chord and a G sharp chord within the same bar",
        "Play an E major chord (E, G sharp, B) with G sharp—its third—as the lowest pitch (first inversion)",
        "Play a G sharp major chord with E in the bass (second inversion)",
        "Omit the third of E major and add a sharp seventh"
      ],
      "correctIndex": 1,
      "explanation": "The letter before the slash names the chord (E major) and the letter after names the bass note (G sharp). Because G sharp is the major third of E, `E/G#` is a first-inversion chord."
    },
    {
      "id": "bass-q03",
      "page": 3,
      "question": "In the progression A–E–F#m7–D, what happens when you replace the root-position bass note E with the G sharp just below A?",
      "options": [
        "The progression modulates from A major into E minor",
        "The bass line jumps a fifth upward and stalls before F#m7",
        "The bass descends stepwise from A to G sharp into F sharp, building momentum that makes you anticipate the third chord",
        "The second chord loses its dominant pull toward F#m7"
      ],
      "correctIndex": 2,
      "explanation": "Swapping the leap A->E for the half-step drop A->G sharp creates a smooth downward gravity that pulls the ear straight into F sharp."
    },
    {
      "id": "bass-q04",
      "page": 4,
      "question": "In the four-bar bass lane A2, G#2, F#2, D2 (over A, E/G#, F#m7, D), what exact semitone intervals shape the descent?",
      "options": [
        "Down 1 semitone, down 1 semitone, then down 5 semitones",
        "Down 3 semitones, down 1 semitone, then down 2 semitones",
        "Down 2 semitones, down 2 semitones, down 2 semitones",
        "Down 1 semitone (A2 to G#2), down 2 semitones (G#2 to F#2), then down 4 semitones (F#2 to D2)"
      ],
      "correctIndex": 3,
      "explanation": "The line begins with tight stepwise drops of 1 and 2 semitones before widening to a 4-semitone drop into D2, giving the phrase a clear, punctuated ending."
    },
    {
      "id": "bass-q05",
      "page": 5,
      "question": "How does the lesson add rhythmic propulsion to the A -> E/G# -> F#m7 bass line without changing its pitch destinations?",
      "options": [
        "Hold A through beat 3, play a short repeated A on beat 4, anticipate G sharp on the 'and' of 4, and land F sharp squarely on the next downbeat",
        "Delay G sharp until beat 2 of the second bar",
        "Play constant sixteenth notes on every beat",
        "Drop the bass out completely on beat 1 of every bar"
      ],
      "correctIndex": 0,
      "explanation": "Repeating A on beat 4 and anticipating G sharp on the 'and' of 4 pushes the line forward, while landing F sharp squarely on the downbeat contrasts that propulsion with grounded stability."
    },
    {
      "id": "bass-q06",
      "page": 6,
      "question": "What limitation occurs if you play the A–G#–F#–D bass descent on guitar using low E frets 5, 4, and 2 followed by the open D string?",
      "options": [
        "The open D string is out of key in A major",
        "The open D string actually jumps up into a higher octave instead of continuing downward below F sharp",
        "Fret 4 on the low E string clashes with the B string",
        "The open D string cannot sustain for four full beats"
      ],
      "correctIndex": 1,
      "explanation": "In standard tuning, open D (D3) sits above F#2 on low E fret 2. To preserve an unbroken downward contour, record the final low D2 below F#2 on a bass instrument."
    },
    {
      "id": "bass-q07",
      "page": 7,
      "question": "Why can an acoustic guitar accidentally erase an `E/G#` inversion in a full-band arrangement?",
      "options": [
        "Because capos cancel out slash-chord inversions",
        "Because acoustic guitars lack enough treble to project G sharp",
        "Because striking the open low E string underneath the bass's G sharp puts E back at the bottom of the chord",
        "Because acoustic guitar strings naturally emphasize the fifth over the third"
      ],
      "correctIndex": 2,
      "explanation": "If the guitar rings its open low E below G sharp, the listener hears a root-position E chord instead of `E/G#`. Omitting the guitar's bottom string lets the bass carry the inversion cleanly."
    },
    {
      "id": "bass-q08",
      "page": 8,
      "question": "If an `E/G#` inversion sounds right on beat 1 but seems to vanish in the second half of the bar, what is the likely cause and fix?",
      "options": [
        "The tempo is too slow for first-inversion chords; speed up the track by 10 BPM",
        "The drummer hit the snare too loudly on beat 3; lower the snare track",
        "G sharp needs to be doubled two octaves higher on the guitar",
        "The bass released G sharp early while a lower chord tone kept ringing"
      ],
      "correctIndex": 3,
      "explanation": "Once the bass stops sustaining G sharp, any lingering lower note in the chord takes over as the perceived bass. Checking the back half of the bar in isolation reveals whether to extend G sharp or trim competing low sustain."
    },
    {
      "id": "bass-q09",
      "page": 9,
      "question": "What songwriting contrast does the lesson explore by pairing an increasingly hopeful lyric with the descending `A–E/G#–F#m7–D` bass?",
      "options": [
        "Running the lyric's emotional trajectory opposite to the downward bass motion and pinpointing the exact syllable where the inversion diverges from root-position chords",
        "Replacing the vocal melody with spoken word on the slash chord",
        "Making the verse sound completely atonal",
        "Eliminating emotional tension by matching the melody to the bass notes"
      ],
      "correctIndex": 0,
      "explanation": "Setting an upward, hopeful lyric against a descending bass creates bittersweet tension; comparing it against root-position chords pinpoints the exact syllable where the inversion deepens the meaning."
    },
    {
      "id": "bass-q10",
      "page": 10,
      "question": "Which slash-chord progression reverses the bass contour into a stepwise climb from A up to D using the same upper harmonies?",
      "options": [
        "A, E/G#, F#m7/E, D",
        "A, E/B, F#m7/C#, D",
        "A, E, F#m7/A, D/F#",
        "A/C#, E/B, F#m7, D/A"
      ],
      "correctIndex": 1,
      "explanation": "Using `E/B` (second inversion) and `F#m7/C#` (second inversion) walks the bass steadily upward—A, B, C sharp, D—beneath the exact same four chords."
    },
    {
      "id": "bass-q11",
      "page": 10,
      "question": "Why compare both the descending (`A–G#–F#–D`) and ascending (`A–B–C#–D`) bass routes underneath one unchanged vocal melody?",
      "options": [
        "To prove that ascending bass lines are consistently better for choruses",
        "To check whether the vocal needs to be transposed up a step",
        "To hear how the same vocal feels like a continuation over one bass contour versus a fresh section arrival over the other",
        "To eliminate the need for any chord changes in the bridge"
      ],
      "correctIndex": 2,
      "explanation": "Keeping the vocal constant isolates the structural effect of bass direction, helping you hear which contour sustains momentum and which announces a new section."
    },
    {
      "id": "bass-q12",
      "page": 7,
      "question": "After removing the acoustic guitar's open low E string on the `E/G#` bar, why does the lesson tell you to check the mix on both headphones and a small speaker?",
      "options": [
        "Because small speakers automatically mute acoustic guitars",
        "Because headphones boost only treble frequencies",
        "Because slash chords only translate in mono on headphones",
        "Because small speakers reproduce low bass differently, revealing whether the intended G sharp bass line still reads clearly once the competing low E is gone"
      ],
      "correctIndex": 3,
      "explanation": "Testing on both headphones and a small speaker confirms that the G sharp inversion—and its stepwise motion into F sharp—remains legible across playback systems without a stray low E muddying the bottom."
    }
  ],
  "finger": [
    {
      "id": "finger-q01",
      "page": 1,
      "question": "What is the foundation of fingerstyle independence between thumb and fingers?",
      "options": [
        "A reliable thumb pulse beneath a separate finger melody",
        "Using a flatpick for the bass strings and fingers for the treble strings",
        "Speeding up the treble line until it blurs into a tremolo",
        "Playing every bass note and treble note strictly on the same beat"
      ],
      "correctIndex": 0,
      "explanation": "When the thumb's low pulse runs on autopilot, the fingers are free to phrase independently—and the most expressive tension happens in the tiny gaps just before and after each thumb strike."
    },
    {
      "id": "finger-q02",
      "page": 2,
      "question": "In fingerstyle playing, what is a bass ostinato and how does a syncopated treble note interact with it?",
      "options": [
        "A bass ostinato only uses one pitch for the entire song; treble notes must land on beat 1",
        "A bass ostinato is a repeating low rhythmic pattern whose pitches follow the chords",
        "A bass ostinato is played with the index finger while the thumb plays offbeat chords",
        "A bass ostinato is an improvised solo; a syncopated treble note copies it in unison"
      ],
      "correctIndex": 1,
      "explanation": "An ostinato keeps a recognizable rhythmic outline while tracking chord roots, and placing treble notes halfway between thumb beats—or tying them across a thumb beat—shifts emphasis away from the bass."
    },
    {
      "id": "finger-q03",
      "page": 3,
      "question": "If a fingerpicked pattern's bass and treble lines feel hard to hear separately, what listening exercise untangles them?",
      "options": [
        "Turn the metronome off and play rubato",
        "Mute the bass strings with foam so only the treble rings",
        "Tap only the lowest attacks on one pass, sing the highest moving line without copying the bass rhythm on the next, or play one string group while imagining the other",
        "Play all six strings simultaneously as block chords"
      ],
      "correctIndex": 2,
      "explanation": "Physically separating the bass pulse (tapping) from the top melody (singing)—or playing one layer while mentally hearing the other—builds genuine two-voice awareness."
    },
    {
      "id": "finger-q04",
      "page": 4,
      "question": "In the Em–C–G–D fingerpicking pattern, where do the thumb, B string, and high E string land within each bar?",
      "options": [
        "Thumb on all four beats; B string and high E string together on beat 4",
        "Thumb on 2 and 4; B string on 1; high E string on 3",
        "Thumb on 1 and 2; B string on 3; high E string on 4",
        "Thumb on beats 1 and 3; B string on beat 2; high E string halfway between 3 and 4 (the 'and' of 3)"
      ],
      "correctIndex": 3,
      "explanation": "Anchoring the thumb on 1 and 3 (open low E, A-3, low E-3, open D), placing the B string on 2, and tucking high E onto the 'and' of 3 creates an approachable syncopated two-part groove."
    },
    {
      "id": "finger-q05",
      "page": 5,
      "question": "Playing the upper high-E line E, E, G, F sharp (open, open, fret 3, fret 2) over Em, C, G, and D, how does the repeated open E change function?",
      "options": [
        "It moves from the root of Em to the major third of C",
        "It stays the root of both chords",
        "It moves from the third of Em to the seventh of C",
        "It moves from the fifth of Em to the root of C"
      ],
      "correctIndex": 0,
      "explanation": "Keeping the open high E unchanged across Em -> C lets the listener hear the same pitch pivot smoothly from the tonic root of E minor into the warm major third of C."
    },
    {
      "id": "finger-q06",
      "page": 6,
      "question": "With index on the B string and middle finger on high E, what picking-hand detail should you monitor between the beat-3 thumb stroke and the high-E note?",
      "options": [
        "Mute the high E string immediately before the thumb returns to the bass",
        "Practice that thumb-to-high-E pair together, let the treble ring while the thumb returns to the next bass string, and keep that thumb preparation quiet",
        "Lift the entire picking hand off the guitar after beat 3",
        "Use the thumb to strike the high E string so the volume matches"
      ],
      "correctIndex": 1,
      "explanation": "Allowing the syncopated high E to ring over the thumb's quiet return to the next bass string preserves the smooth, independent legato of the upper voice."
    },
    {
      "id": "finger-q07",
      "page": 7,
      "question": "How can recreating your dry four-bar fingerpicked recording as two separate MIDI lanes improve your live picking-hand dynamics?",
      "options": [
        "It quantizes the thumb to sixteenth notes",
        "It automatically fixes wrong fretting-hand notes",
        "Lowering the treble lane until the vocal sits clearly gives you an exact target bass-to-treble balance to replicate with your picking hand",
        "It replaces the need to record real acoustic guitar"
      ],
      "correctIndex": 2,
      "explanation": "Dialing in the ideal bass-versus-treble ratio in MIDI against a vocal teaches your ear how softly the treble fingers should touch the strings on the real guitar."
    },
    {
      "id": "finger-q08",
      "page": 8,
      "question": "What drill fixes the habit of your thumb rushing or chasing every syncopated high note?",
      "options": [
        "Play only the treble strings for ten minutes without using the thumb",
        "Switch to strumming with a pick until the melody is memorized",
        "Play faster until your thumb locks into muscle memory",
        "Remove the chord changes, play one open bass string on 1 and 3, add the upper attack after 3 only every second bar, and restore chords once both bars take the exact same time"
      ],
      "correctIndex": 3,
      "explanation": "Stripping away fretting changes and alternating plain bass bars with syncopated treble bars exposes any timing wobble immediately so you can equalize both bars before bringing chords back."
    },
    {
      "id": "finger-q09",
      "page": 9,
      "question": "When writing a vocal answer that borrows the last two pitches of your fingerpicked figure, how should the guitar adjust under the singer's first word?",
      "options": [
        "Leave the high guitar string silent under the first word while keeping the bass pulse continuing underneath",
        "Stop both the bass and treble strings completely",
        "Double the vocal's longer rhythm on the high E string",
        "Switch the thumb to beats 2 and 4 to contrast the vocal"
      ],
      "correctIndex": 0,
      "explanation": "Clearing the high string under the singer's entrance prevents treble clutter, while the unbroken bass ostinato stitches the instrumental phrase and vocal response into one continuous flow."
    },
    {
      "id": "finger-q10",
      "page": 10,
      "question": "Which root-and-fifth bass pairs replace the repeated roots on beats 1 and 3 across Em, C, G, and D?",
      "options": [
        "E–A for Em, C–F for C, G–C for G, D–G for D",
        "E–B for Em, C–G for C, G–D for G, and D–A for D",
        "B–E for Em, G–C for C, D–G for G, A–D for D",
        "E–G for Em, C–E for C, G–B for G, D–F sharp for D"
      ],
      "correctIndex": 1,
      "explanation": "Alternating root on beat 1 and fifth on beat 3 (E–B, C–G, G–D, D–A) adds forward bass movement to the ostinato, letting you test whether the vocal now reads better with a simpler ending."
    },
    {
      "id": "finger-q11",
      "page": 10,
      "question": "After switching the thumb from repeated roots to alternating roots and fifths on beats 1 and 3, what arrangement question should you ask about the vocal?",
      "options": [
        "Whether the vocal must sing the exact same root-and-fifth intervals",
        "Whether the vocal should drop out on beat 3 of every bar",
        "Whether the extra bass motion means the vocal now works better with a simpler ending",
        "Whether the vocal should jump an octave higher to match the fifths"
      ],
      "correctIndex": 2,
      "explanation": "Because alternating roots and fifths increases harmonic and rhythmic activity in the accompaniment, simplifying the vocal ending often keeps the overall texture balanced."
    },
    {
      "id": "finger-q12",
      "page": 4,
      "question": "In the original Em–C–G–D root-only thumb pattern on beats 1 and 3, which bass string locations anchor the four bars?",
      "options": [
        "Open low E, low E fret 8, low E fret 3, and low E fret 10",
        "Low E fret 12, A-string fret 3, D-string fret 5, and A-string fret 5",
        "Open A, A-string fret 3, open G, and open D",
        "Open low E, A-string fret 3, low E fret 3, and open D"
      ],
      "correctIndex": 3,
      "explanation": "Using open low E (Em), A-3 (C), low E-3 (G), and open D (D) keeps all four bass roots inside open position so your fingers can comfortably manage the upper B and high E strings."
    }
  ],
  "response": [
    {
      "id": "response-q01",
      "page": 1,
      "question": "Before writing lyrics to match a guitar fill, what should you decide about the original guitar gesture?",
      "options": [
        "Which two features give the fill its identity",
        "How to reproduce every single slide and fret ornament verbatim with your voice",
        "How many bars of silence to add before the chorus",
        "Which distortion pedal will make the fill match the vocal timbre"
      ],
      "correctIndex": 0,
      "explanation": "You don't need to imitate every guitar slide literally; identifying the two defining traits (like contour direction and timing) lets you translate the gesture's identity cleanly into words."
    },
    {
      "id": "response-q02",
      "page": 2,
      "question": "In vocal-and-guitar call-and-response phrasing, what role does a pickup leading into a downbeat target pitch play?",
      "options": [
        "It delays the chord change until beat 2",
        "It begins before a strong beat so landing the target pitch on the downbeat gives the preceding movement a clear destination",
        "It forces the voice to slide continuously without articulating separate syllables",
        "It hides where beat 1 is so the meter feels ambiguous"
      ],
      "correctIndex": 1,
      "explanation": "Starting an approach figure as a pickup before a strong beat gives the phrase forward momentum that resolves satisfyingly when the target note hits the downbeat."
    },
    {
      "id": "response-q03",
      "page": 3,
      "question": "When studying a voice-and-guitar exchange like John Mayer's, what should you keep after turning the recording off?",
      "options": [
        "Only the guitar tone and reverb decay length",
        "The exact tempo and key signature of the reference track",
        "Only the timing map—where the vocal ends, where the guitar enters, and how long the reply lasts—while inventing your own pitches",
        "The exact guitar licks and lyrics from the recording"
      ],
      "correctIndex": 2,
      "explanation": "Mapping the conversational spacing and then discarding the original pitches lets you borrow the rhythmic feel of a great call-and-response without copying the artist's melody."
    },
    {
      "id": "response-q04",
      "page": 4,
      "question": "Over A–D–A–E7, which B-string fill leads into the D chord on bar 2?",
      "options": [
        "Play E, D, and C sharp at frets 5, 3, and 2, landing on A as D arrives",
        "Play A, B, and D at frets 5, 7, and 10, landing on E as D arrives",
        "Play B, D, and F sharp at frets 0, 3, and 7, landing on G as D arrives",
        "Play B, C sharp, and E at frets 0, 2, and 5 during bar 1, landing on F sharp as D arrives"
      ],
      "correctIndex": 3,
      "explanation": "Climbing the B string through frets 0 (B), 2 (C sharp), and 5 (E) sets up a bright arrival on F sharp—the major third of D—right as the second bar lands."
    },
    {
      "id": "response-q05",
      "page": 5,
      "question": "In the second A bar, reversing the fill to E, C sharp, B and letting B ring into E7 transforms B from which chord tone to which?",
      "options": [
        "From a reaching ninth over A into a stable fifth over E7",
        "From a passing fourth over A into a root over E7",
        "From the third of A into the third of E7",
        "From a stable root over A into a tense seventh over E7"
      ],
      "correctIndex": 0,
      "explanation": "Over A, B floats as an expressive ninth; holding that exact same pitch as E7 enters settles it into the stable fifth of E7, making it a strong note on which to end a lyric."
    },
    {
      "id": "response-q06",
      "page": 6,
      "question": "When adapting the C-sharp-to-E slide (fret 2 to fret 5) for the voice, how should you decide between singing two distinct vowels versus joining them?",
      "options": [
        "Consistently scoop every sung interval so it matches the guitar slide",
        "Try both—replacing the glide with two distinct vowels and then joining them—and keep whichever version lets the words come through clearly",
        "Remove the slide from the guitar part so both instruments stay strictly detached",
        "Sing the slide an octave higher than the guitar regardless of lyrics"
      ],
      "correctIndex": 1,
      "explanation": "A continuous fretboard slide doesn't consistently translate cleanly to lyrics; testing detached versus connected vowels lets intelligibility and phrasing guide the choice."
    },
    {
      "id": "response-q07",
      "page": 7,
      "question": "Why does the lesson instruct you to check your vocal-and-guitar exchange with both parts panned dead center?",
      "options": [
        "Because mono playback automatically lowers the guitar's volume",
        "Because panning a guitar removes its midrange frequencies",
        "Because a truly convincing conversation should stay clear through timing and restraint even without stereo separation giving each part its own side",
        "Because call-and-response guitars should not be panned in a final mix"
      ],
      "correctIndex": 2,
      "explanation": "If the guitar answers in the gap after line 1 and touches only the final pitch on line 2, checking in mono/center proves the arrangement works structurally rather than relying on panning tricks."
    },
    {
      "id": "response-q08",
      "page": 8,
      "question": "What should you do when a quick guitar ornament swallows an entire syllable when you try to sing it literally?",
      "options": [
        "Add extra filler words so every ornament gets its own syllable",
        "Delete the ornament from both the vocal and the guitar",
        "Speed up the vocal delivery until all notes fit on one syllable",
        "Sing the phrase on one vowel without the shortest pitch"
      ],
      "correctIndex": 3,
      "explanation": "Trimming the quickest passing note from the vocal keeps the lyric natural while returning that detail to the guitar reply—giving voice and guitar distinct idioms within the same motif."
    },
    {
      "id": "response-q09",
      "page": 9,
      "question": "How does the spoken-couplet exercise help natural speech rhythm improve your original guitar fill?",
      "options": [
        "By underlining naturally stressed vowels, fitting the first guitar target to one, and varying the second line's syllable count while keeping the same target destination",
        "By moving every stressed vowel onto an offbeat sixteenth note",
        "By eliminating pitch from the vocal so only rhythm remains",
        "By forcing every line of the lyric to have the exact same syllable count"
      ],
      "correctIndex": 0,
      "explanation": "Aligning the fill's target pitch to stressed spoken vowels—then changing syllable counts on line two while preserving the destination—reshapes the phrasing around natural speech cadence."
    },
    {
      "id": "response-q10",
      "page": 10,
      "question": "How can recording yourself asking a short spoken question spark a guitar response motif?",
      "options": [
        "By counting the syllables and playing that number of open chords",
        "By tracing its pitch rise or fall with your hand, matching two guitar frets to that contour, and comparing a clean slide against a delayed final note",
        "By matching the guitar strictly to the lowest pitch of your speaking voice",
        "By running the voice recording through a guitar synthesizer plugin"
      ],
      "correctIndex": 1,
      "explanation": "Translating the intonation of a real question into two guitar frets—and testing a clean slide versus a delayed landing—captures the speaker's exact attitude in the instrument."
    },
    {
      "id": "response-q11",
      "page": 4,
      "question": "If landing on high F sharp over the D chord feels strained when singing the B–C#–E–F# fill, what simple adjustment does the lesson suggest?",
      "options": [
        "Replace F sharp with D on the downbeat",
        "Change the chord progression from A major to F major",
        "Sing the exact same contour an octave lower so the landing feels easy and centered",
        "Whisper the final note instead of pitching it"
      ],
      "correctIndex": 2,
      "explanation": "Dropping the sung contour an octave preserves the melodic shape and harmonic arrival on F sharp while placing the voice in a relaxed register."
    },
    {
      "id": "response-q12",
      "page": 7,
      "question": "In the two-line arrangement drill, how does the guitar vary its response between the singer's first and second lines?",
      "options": [
        "It doubles line 1 in thirds and plays power chords on line 2",
        "It plays continuously underneath line 1 and drops out completely on line 2",
        "It plays a full bar-long solo after both lines",
        "It places a guitar answer in the gap after line 1, then touches only the final pitch on line 2"
      ],
      "correctIndex": 3,
      "explanation": "Answering in the space after line 1 and then pulling back to just the landing note on line 2 keeps the exchange conversational instead of predictable."
    }
  ],
  "shell": [
    {
      "id": "shell-q01",
      "page": 1,
      "question": "How can just two carefully chosen guitar pitches imply a full, rich seventh-chord cadence?",
      "options": [
        "Play the third and seventh over a bass player's root",
        "By playing the root and fifth with heavy chorus",
        "By strumming two open strings loudly enough to generate upper overtones",
        "Because seventh chords only contain two unique pitch classes"
      ],
      "correctIndex": 0,
      "explanation": "With the bass handling the root, the third and seventh—the guide tones—carry all the essential harmonic quality and voice-leading momentum of a seventh-chord progression."
    },
    {
      "id": "shell-q02",
      "page": 2,
      "question": "Which two guide tones form the rootless dyad for a G7 chord when another instrument plays the G root?",
      "options": [
        "C and F",
        "B (major third) and F (minor seventh)",
        "B flat (minor third) and F sharp (major seventh)",
        "G and D"
      ],
      "correctIndex": 1,
      "explanation": "A shell voicing combines root, third, and seventh; once the bass takes G, the remaining major third (B) and minor seventh (F) completely define G7's dominant pull."
    },
    {
      "id": "shell-q03",
      "page": 3,
      "question": "After playing F–C over D (Dm7) and lowering C to B over G (F–B for G7), what pitch does F naturally want to resolve to as the bass moves to C?",
      "options": [
        "D, dropping a minor third",
        "G, jumping up a whole step",
        "E, stepping down a semitone to become the major third of Cmaj7",
        "F sharp, stepping up a semitone"
      ],
      "correctIndex": 2,
      "explanation": "Holding F into G7 turns it into the dominant seventh, creating strong downward gravity into E—which you can test by comparing that resolution against sustaining F over C."
    },
    {
      "id": "shell-q04",
      "page": 4,
      "question": "Across Dm7, G7, Cmaj7, and Cmaj7, what exact two-note guide-tone sequence does the guitar play above the bass notes D, G, C, C?",
      "options": [
        "A–E, B–F, G–D, G–D",
        "D–A, G–D, C–G, C–G",
        "F–A, F–B, E–G, E–G",
        "F–C, F–B, E–B, E–B"
      ],
      "correctIndex": 3,
      "explanation": "Moving F–C -> F–B -> E–B -> E–B lowers just one upper pitch by a semitone at each change (C->B, then F->E), and the repeated second bar of Cmaj7 lets you feel the stillness after that motion."
    },
    {
      "id": "shell-q05",
      "page": 5,
      "question": "When singing the descending line E (over Dm7), D (over G7), and C (over Cmaj7), what harmonic roles do those three vocal pitches fill?",
      "options": [
        "Ninth of Dm7, fifth of G7, and tonic root of Cmaj7",
        "Seventh of Dm7, ninth of G7, fifth of Cmaj7",
        "Fifth of Dm7, seventh of G7, third of Cmaj7",
        "Third of Dm7, root of G7, fifth of Cmaj7"
      ],
      "correctIndex": 0,
      "explanation": "Singing E adds a lush ninth above Dm7's F–C dyad, D settles onto the fifth of G7, and C resolves onto the tonic—which you can even postpone into the second bar of Cmaj7 for extra suspension."
    },
    {
      "id": "shell-q06",
      "page": 6,
      "question": "On the D and G strings, which fret pairs play the F–C, F–B, and E–B guide-tone sequence with minimal finger movement?",
      "options": [
        "2–4, then 3–4, then 3–5",
        "3–5, then 3–4, then 2–4",
        "3–5, then 5–7, then 7–9",
        "5–3, then 4–3, then 4–2"
      ],
      "correctIndex": 1,
      "explanation": "At frets 3–5 (F–C), 3–4 (F–B), and 2–4 (E–B) on the D and G strings, your D-string finger stays anchored through the first change and your G-string finger stays anchored through the second."
    },
    {
      "id": "shell-q07",
      "page": 6,
      "question": "What targeted practice step helps you hear the voice leading inside the 3–5 -> 3–4 -> 2–4 dyads before playing them as double-stops?",
      "options": [
        "Strum all six strings to hear the full chords first",
        "Slide both fingers up twelve frets to check intonation",
        "Play just the two moving notes separately (C to B, then F to E) before reassembling the two-string grips",
        "Practice the shapes strictly with downstrokes on beats 1 and 2"
      ],
      "correctIndex": 2,
      "explanation": "Isolating the individual semitone shifts trains your ear and hand to feel which finger moves while the other stays planted as a pivot."
    },
    {
      "id": "shell-q08",
      "page": 7,
      "question": "In the sparse production setup for guide-tone dyads, how should you treat the guitar sound, spacing, and background pad?",
      "options": [
        "Double the guide tones with piano and strings from bar 1",
        "Pan the bass hard left and run the guitar through heavy delay on every beat",
        "Use a thick, distorted guitar sustaining every beat under a loud synth pad",
        "Center the bass, use a short, clean guitar sound leaving every other beat empty, and bring in a pad only where the texture truly feels incomplete"
      ],
      "correctIndex": 3,
      "explanation": "A short, clean guitar leaving every other beat open gives a quiet sung ninth room to ring distinctly, preventing unnecessary pads from crowding the harmony."
    },
    {
      "id": "shell-q09",
      "page": 8,
      "question": "Why can doubling the chord root across several octaves weaken a shell-voicing arrangement, and how do you diagnose it?",
      "options": [
        "Multiple root octaves can mask the two-note guide tones",
        "Root doubling causes the third to sound out of tune; remove the third from the guitar",
        "Root doubling makes the tempo drag; fix it by speeding up the drums",
        "Root doubling only works on dominant chords; delete all roots on minor chords"
      ],
      "correctIndex": 0,
      "explanation": "Excessive root weight drowns out the delicate third-and-seventh colors. Auditing from a single bass note upward shows you the exact layer that starts obscuring chord quality."
    },
    {
      "id": "shell-q10",
      "page": 9,
      "question": "Inspired by the space around a close vocal in a Daniel Caesar recording, what twist does the lesson suggest in bars 5–8 of an eight-bar two-note answer part?",
      "options": [
        "Double the guitar part an octave lower on every beat",
        "Leave one expected two-note guitar answer completely silent to see if the missing chord draws attention to the lyric",
        "Switch from two-note dyads to full six-string barre chords",
        "Repeat the exact same answer twice as loudly in bar 8"
      ],
      "correctIndex": 1,
      "explanation": "Once bars 1–4 establish a predictable pattern of intimate two-note replies, withholding one expected chord in bars 5–8 creates an immediate spotlight around the vocal line."
    },
    {
      "id": "shell-q11",
      "page": 10,
      "question": "Moving the exact same Dm7–G7–Cmaj7 guide tones up an octave onto the G and B strings puts them at which fret pairs?",
      "options": [
        "5–8, 5–7, and 4–7",
        "7–10, 7–9, and 6–9",
        "10–13, 10–12, and 9–12",
        "12–15, 12–14, and 11–14"
      ],
      "correctIndex": 2,
      "explanation": "On the G and B strings, frets 10–13 (F–C), 10–12 (F–B), and 9–12 (E–B) reproduce the exact same guide-tone dyads an octave higher."
    },
    {
      "id": "shell-q12",
      "page": 10,
      "question": "What should guide your choice between the lower D–G string dyads (3–5, 3–4, 2–4) and the higher G–B string dyads (10–13, 10–12, 9–12)?",
      "options": [
        "Play both registers simultaneously on every beat",
        "Consistently choose the lower register so the guitar stays below middle C",
        "Consistently choose the higher register because high frets sustain longer",
        "Compare how clearly the singer's ninth reads in each register and pick the pair that makes the vocal arrival feel most intentional"
      ],
      "correctIndex": 3,
      "explanation": "Because the vocal's ninth sits close to the guide tones, comparing both octaves lets you choose the register where the guitar frames—rather than masks—the singer's melody."
    }
  ],
  "counter": [
    {
      "id": "counter-q01",
      "page": 1,
      "question": "What is the core arrangement principle behind two interlocking guitar parts?",
      "options": [
        "Complementary accents create a shared rhythm",
        "Both guitars play the exact same strummed rhythm in different octaves",
        "One guitar plays chords while the other improvises nonstop sixteenth-note scales",
        "Both parts stay in the same low register so they blend into one thick sound"
      ],
      "correctIndex": 0,
      "explanation": "Contrasting sustained low notes (ground) against short high attacks (momentum) builds a unified groove from two sparse parts—and letting their roles trade mid-phrase keeps it alive."
    },
    {
      "id": "counter-q02",
      "page": 2,
      "question": "How can you separate two interlocking guitar parts without changing a single written rhythm?",
      "options": [
        "By doubling the tempo of the song",
        "By changing their register (pitch height) or their articulation (how notes start and end)",
        "By removing the bass guitar from the arrangement",
        "By making both guitars play the exact same open chords louder"
      ],
      "correctIndex": 1,
      "explanation": "Register and articulation shape how the ear groups musical events: placing one part low and sustained while the other is high and clipped separates them cleanly even before altering rhythms."
    },
    {
      "id": "counter-q03",
      "page": 3,
      "question": "In the two-hand tapping drill (left hand on beats 1–4, right hand answering between beats), what happens as you gradually make the right hand softer?",
      "options": [
        "The left hand disappears from the groove",
        "The tempo naturally doubles",
        "The composite stream stops sounding like eight equal eighth notes and begins to lean clearly on the numbered downbeats",
        "The pattern turns into a triplet shuffle"
      ],
      "correctIndex": 2,
      "explanation": "Controlling dynamic balance between alternating hands shows how subtle volume differences turn a flat eighth-note grid into a weighted groove with clear downbeats and offbeat replies."
    },
    {
      "id": "counter-q04",
      "page": 4,
      "question": "Over Bm, G, D, and A (one bar each), how do the low part, high triads, and snare divide the four beats?",
      "options": [
        "Low part on beat 1 only; high triads on beats 2, 3, and 4",
        "Both guitars strike together on beats 1, 2, 3, and 4 while the snare plays fills",
        "Low part on 2 and 4; high triads on 1 and 3; snare on the offbeats",
        "Low part on beats 1 and 3; high triads on the 'and' of 1 and the 'and' of 3; beats 2 and 4 left open for the snare"
      ],
      "correctIndex": 3,
      "explanation": "Placing low roots on 1 and 3, high triad stabs on the 'and' of 1 and 'and' of 3, and leaving 2 and 4 empty creates a clean pocket where the snare speaks without guitar clutter."
    },
    {
      "id": "counter-q05",
      "page": 5,
      "question": "How do the two guitars trade roles and set up the turnaround during the second four bars (bars 5–8)?",
      "options": [
        "The upper guitar claims beat 3 while the low attack there drops out and the first bass note shortens",
        "Both guitars sustain whole notes across all four bars",
        "The low guitar plays every eighth note while the upper guitar drops out completely",
        "The upper guitar moves down an octave to double the bass on beats 1 and 3"
      ],
      "correctIndex": 0,
      "explanation": "Letting the high guitar take beat 3 shifts momentum upward, and cutting both guitars before beat 4 on the final A chord creates a dramatic pocket of silence so returning Bm reopens the full texture."
    },
    {
      "id": "counter-q06",
      "page": 6,
      "question": "Which high triad shapes on the G, B, and high E strings voice the Bm–G–D–A progression?",
      "options": [
        "4–4–2 for Bm, 4–3–2 for G, 2–2–2 for D, and 2–3–0 for A",
        "4–3–2 for Bm, 4–3–3 for G, 2–3–2 for D, and 2–2–0 for A",
        "7–7–7 for Bm, 4–3–3 for G, 7–7–5 for D, and 6–5–5 for A",
        "0–0–0 for Bm, 3–3–3 for G, 5–5–5 for D, and 7–7–7 for A"
      ],
      "correctIndex": 1,
      "explanation": "Staying compactly between frets 0 and 4 on G–B–e—4–3–2 (Bm), 4–3–3 (G), 2–3–2 (D), and 2–2–0 (A)—keeps the high stabs tight and consistent in register."
    },
    {
      "id": "counter-q07",
      "page": 6,
      "question": "Why does the A triad at 2–2–0 require a different muting technique than the other three shapes?",
      "options": [
        "Because open strings must consistently ring into the next bar",
        "Because the A triad uses the low E string as its root",
        "Because simply relaxing fretting pressure won't silence the open high E string—you must stop it with your picking hand",
        "Because fret 2 cannot be released cleanly without buzz"
      ],
      "correctIndex": 2,
      "explanation": "Fretted notes stop immediately when you lift left-hand pressure, but the open high E string in 2–2–0 keeps ringing unless you damp it cleanly with the picking hand."
    },
    {
      "id": "counter-q08",
      "page": 7,
      "question": "Why keep a dry reference while mixing interlocking guitars, even after modest stereo spreading?",
      "options": [
        "So you can quantize the dry tracks to the snare drum",
        "Because interlocking parts should not use any EQ or compression",
        "Because stereo spreading removes the bass frequencies from the low guitar",
        "So you can hear whether delay repeats or reverb tails are accidentally spilling into the empty beats you intentionally left open"
      ],
      "correctIndex": 3,
      "explanation": "First checking the parts centered verifies rhythmic clarity, and comparing against a dry reference ensures time-based effects don't fill the snare pockets on beats 2 and 4."
    },
    {
      "id": "counter-q09",
      "page": 8,
      "question": "When two guitar parts interlock cleanly on paper yet still sound crowded in playback, what should you try before changing any pitches?",
      "options": [
        "Shorten the low guitar's note durations by half so they stop ringing through every high attack, then restore sustain only where phrases are sparser",
        "Transpose the high guitar up an octave",
        "Delete the beat-3 attack from both guitars",
        "Turn the high guitar up 6 dB so it cuts through"
      ],
      "correctIndex": 0,
      "explanation": "Overlapping decay is often the real culprit behind rhythmic mud; trimming low-note sustain by half clears the gaps for the high stabs without rewriting the notes."
    },
    {
      "id": "counter-q10",
      "page": 9,
      "question": "How does singing the composite guitar rhythm on nonsense syllables help you place the real vocal entrance?",
      "options": [
        "It tells you which key signature fits the singer's range",
        "It reveals which attack feels like the start of a new thought so you can bring the vocal in just after it, letting the guitars introduce the groove first",
        "It guarantees the vocal melody will double every high triad note",
        "It eliminates the need for lyrics in the intro"
      ],
      "correctIndex": 1,
      "explanation": "Hearing the combined two-guitar rhythm as a single spoken phrase highlights its natural pivot point, letting the singer enter in dialogue with the established groove."
    },
    {
      "id": "counter-q11",
      "page": 10,
      "question": "What rhythmic effect occurs when you swap registers between the two parts while keeping their exact attack patterns?",
      "options": [
        "The chords invert into minor sevenths",
        "The snare drum on beats 2 and 4 is forced onto beats 1 and 3",
        "Low offbeat notes create a surprising tug against the kick, while high downbeats make the meter explicit",
        "Both versions sound identical because the composite rhythm didn't change"
      ],
      "correctIndex": 2,
      "explanation": "Putting the bass register on offbeats creates syncopated pull against the kick drum, whereas moving the bright triads onto beats 1 and 3 spotlights the downbeat grid."
    },
    {
      "id": "counter-q12",
      "page": 2,
      "question": "In the lesson's terminology, what is the 'composite rhythm' of a two-guitar arrangement?",
      "options": [
        "A rhythm that changes time signature every bar",
        "The drum pattern programmed beneath the guitars",
        "The slower rhythm played by the low guitar alone",
        "The single combined rhythmic pattern the listener hears when the two interlocking parts are played together"
      ],
      "correctIndex": 3,
      "explanation": "When two guitars interlock by fitting into each other's gaps, the listener perceives their merged attacks as one unified composite rhythm."
    }
  ]
};
