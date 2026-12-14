import { path } from "./curriculum/course.ts";
import * as extra from "./curriculum/extra.ts";

// Preserve existing IDs and step order so local practice histories carry forward.
export const lessons = [
  ...path("Melody", [
    {
      id: "held",
      title: "One note, many harmonies",
      level: "Foundation",
      goal: "Hear tension change without changing pitch.",
      explanation: "The same A is the fifth of D, the ninth of G and the seventh of Bm7. A changing bass can turn one pitch into a whole story.",
      progression: "D G Bm7 A",
      video: "melody",
      chapter: "6:38",
      steps: [
        "Choose a comfortable held note and listen to each chord before naming any interval.",
        "Hum it over your own progression twice. Mark which chord feels settled, which feels suspended.",
        "Write a two-note answer to the held note. Change one chord and sing the same phrase again.",
        "Compare your versions and name the interval above each root only after listening. Which change altered the mood most?"
      ],
      deliverable: "Two sung versions and one written observation.",
      challenge: "Try singing F sharp over all four chords."
    },
    {
      id: "motif",
      title: "Write a memorable motif",
      level: "Foundation",
      goal: "Develop a short idea into a repeatable phrase.",
      explanation: "A motif is a small unit you recognize when it returns. Its rhythm can hold it together even when a note changes.",
      progression: "Am F C G",
      video: "motifs",
      chapter: "00:47",
      steps: [
        "Sing a two-beat phrase with only two or three notes.",
        "Repeat it exactly, then change only its last note.",
        "Enter both phrases into the piano roll. Duplicate the clip and alter its rhythm.",
        "Sing without looking at the screen. Keep the version you remember most easily."
      ],
      deliverable: "An original four-bar A–A′ phrase.",
      challenge: "Reverse the pitch order and keep the rhythm."
    },
    {
      id: "contour",
      title: "Verse and chorus contour",
      level: "Intermediate",
      goal: "Make the chorus lift through pitch and space.",
      explanation: "Contour is the outline of a phrase. Saving the highest point for one key word helps the listener follow the arc.",
      progression: "C Em F G",
      video: "melody",
      chapter: "9:24",
      steps: [
        "Sing a conversational verse in a narrow range.",
        "Move the chorus opening higher or leave a rest before it. Try both.",
        "Create two MIDI clips with different pitch ranges and compare over identical harmony.",
        "Choose a version based on the lyric's emotional change, considering where the highest note falls."
      ],
      deliverable: "Two contrasting melodic sections.",
      challenge: "Make the chorus lower than the verse and still create lift."
    },
    {
      id: "rhythm",
      title: "Rhythm before pitch",
      level: "Intermediate",
      goal: "Make a hook identifiable by its rhythm alone.",
      explanation: "A displaced accent can pull against a steady pulse. Leave the drums unchanged to hear the effect of that displacement.",
      progression: "Em7 A7 Dmaj7",
      video: "melody",
      chapter: "14:11",
      steps: [
        "Clap a one-bar pattern against the metronome.",
        "Speak a line with that rhythm, then move one accent off the beat.",
        "Enter both rhythms on one pitch and add two more pitches only after the groove works.",
        "Listen with drums muted and then unmuted. Decide where the silence belongs."
      ],
      deliverable: "Two distinct rhythmic hooks.",
      challenge: "Move the hook an eighth note earlier."
    },
    {
      id: "target",
      title: "Chord tones and passing tones",
      level: "Intermediate",
      goal: "Control when a melody arrives or delays.",
      explanation: "A passing tone connects stable notes by step. Over A major, B can carry a line from A to C sharp.",
      progression: "Bm7 E A E/G# F#m7",
      video: "melody",
      chapter: "4:24",
      steps: [
        "Choose a chord tone for each change, by ear before checking notes.",
        "Connect target notes with steps. Sing through the changes slowly.",
        "Write a second take that delays one target until beat two. Listen to the tension.",
        "Explain which notes are structural and which are connective."
      ],
      deliverable: "A four- or five-chord melody with deliberate resolutions.",
      challenge: "Hold one passing tone over the next chord change."
    },
    ...extra.melody,
  ]),
  ...path("Harmony", [
    {
      id: "major",
      title: "Build your own progression",
      level: "Foundation",
      goal: "Create harmony in any key without copying the default loop.",
      explanation: "Diatonic chords use notes from one scale. Start on each degree and take alternate scale notes to form a triad.",
      progression: "C Dm Em G",
      video: "diatonic",
      chapter: "01:09",
      steps: [
        "Choose a tonic and listen to the seven diatonic chord options.",
        "Make progressions with two, three and five chords.",
        "Audition each at the same tempo. Change the order without changing its notes.",
        "Identify the one that best fits a title or feeling. Save that version."
      ],
      deliverable: "Three custom loops.",
      challenge: "Repeat your favorite order in a distant key."
    },
    {
      id: "minor",
      title: "Minor without the same four chords",
      level: "Foundation",
      goal: "Hear natural minor and a raised leading tone.",
      explanation: "Natural A minor contains G. Raising it to G sharp in E7 creates a leading tone only a half step below A.",
      progression: "Am Dm F E7",
      video: "diatonic",
      chapter: "02:40",
      steps: [
        "Play Am Dm F Em and then substitute E7 for Em.",
        "Sing G over Em and G# over E7. Compare the arrival to A.",
        "Make a three-chord loop in a new minor key and a longer version using its dominant.",
        "Write down how the tension changed. Keep the progression you prefer."
      ],
      deliverable: "Two original minor progressions.",
      challenge: "Avoid the raised note until the final cadence."
    },
    {
      id: "seventh",
      title: "Sevenths and ninths",
      level: "Intermediate",
      goal: "Add color without obscuring chord function.",
      explanation: "A seventh adds another third above a triad. Dm9 contains D, F, A, C and E, giving the singer a choice of colors.",
      progression: "Cmaj7 Am7 Dm9 G7",
      video: "seventh",
      chapter: "05:27",
      steps: [
        "Play C Am Dm G as triads and then the example.",
        "Sing a seventh or ninth over one chord. Listen to where it wants to move.",
        "Change only two chord qualities in your own loop. Compare with the original.",
        "Identify the chord whose color most supports the lyric."
      ],
      deliverable: "A triad version and a colored version.",
      challenge: "Leave the ninth entirely to the voice."
    },
    {
      id: "borrow",
      title: "Borrow from parallel minor",
      level: "Advanced",
      goal: "Use borrowed chords as intentional emotional changes.",
      explanation: "Parallel keys share a tonic. Borrowing F minor from C minor introduces A flat into C major, allowing a line A–A flat–G.",
      progression: "C F Fm C",
      video: "borrow",
      chapter: "00:55",
      steps: [
        "Compare F and Fm in C major and sing A then Ab.",
        "Try bVI or bVII in a second progression. Compare their bass movements.",
        "Write a new melody first, then test a borrowed chord beneath a sustained note.",
        "Keep the borrowed chord only if its change is audible and meaningful."
      ],
      deliverable: "An eight-bar section with a purposeful borrowed chord.",
      challenge: "Keep one high note fixed while borrowing two chords."
    },
    {
      id: "secondary",
      title: "Secondary dominants",
      level: "Advanced",
      goal: "Create a temporary destination inside a key.",
      explanation: "A secondary dominant briefly treats another chord as home. A7 contains C sharp, which points to D even when the song stays in C.",
      progression: "C A7 Dm G7 C",
      video: "dominant",
      chapter: "02:08",
      steps: [
        "Play C Am Dm G C, then replace Am with A7.",
        "Sing C# rising to D. Notice which chord temporarily feels like home.",
        "Try a different target chord and construct its dominant seventh a fifth above.",
        "Compare both versions. Label the target and its temporary dominant."
      ],
      deliverable: "A progression with two intentional dominant resolutions.",
      challenge: "Try E7 into Am and identify the altered note."
    },
    ...extra.harmony,
  ]),
  ...path("Guitar", [
    {
      id: "voicelead",
      title: "Voice leading on guitar",
      level: "Intermediate",
      goal: "Find smaller movements between chords.",
      explanation: "Voice leading follows each pitch across chords. Dmaj7 and Bm7 share D, F sharp and A, so three strings can stay put.",
      progression: "Dmaj7 Bm7 Em7 A7",
      video: "leading",
      chapter: "06:15",
      steps: [
        "Play the chords on your guitar in familiar shapes.",
        "Keep one common tone in the same register when possible.",
        "In the piano roll, make a second accompaniment with close-position voicings.",
        "Record a short guitar take. Which top line would you want to sing back?"
      ],
      deliverable: "Two voicing approaches and a clear top-line.",
      challenge: "Limit the highest voice to moves of two frets or less."
    },
    {
      id: "bass",
      title: "Bass movement and slash chords",
      level: "Intermediate",
      goal: "Use the bass as a second melody.",
      explanation: "A slash names a bass note. E/G# keeps the E major triad but places its third underneath, linking A to F sharp.",
      progression: "A E/G# F#m7 D",
      video: "triads",
      chapter: "02:09",
      steps: [
        "Play the root-position chords and sing their bass notes.",
        "Try E/G# and listen to the stepwise A–G#–F# descent.",
        "Create a separate bass MIDI track. Vary its rhythm while preserving the descent.",
        "Mute the bass, then bring it back. Decide how much movement the song needs."
      ],
      deliverable: "A bass line with one deliberate inversion.",
      challenge: "Try the opposite contour with an ascending bass."
    },
    ...extra.guitar,
  ]),
  ...path("Voice & ear", [
    {
      id: "ear",
      title: "Find the chord by ear",
      level: "Intermediate",
      goal: "Hear outer notes, then inner chord tones.",
      explanation: "Outer pitches frame the chord. The lowest note may be an inversion, so test it against the third and seventh before naming the root.",
      progression: "Cmaj7 Dm7 G7",
      video: "ear",
      steps: [
        "Listen to one chord and hum its lowest note without looking.",
        "Find that note on guitar, then sing the highest note you hear.",
        "Find the third and seventh on guitar. Write a short response using those notes, then verify against the chord display.",
        "Repeat using a progression you have not memorized. Note what you confused."
      ],
      deliverable: "Three written chord-tone identifications.",
      challenge: "Try the exercise with a slash chord."
    },
    {
      id: "pitch",
      title: "Sing a phrase comfortably in key",
      level: "Foundation",
      goal: "Match a pitch, then keep the same ease on a phrase.",
      explanation: "Echoing a reference gives your ear a target. Moving the entire accompaniment preserves the melody’s intervals while changing the vocal range.",
      progression: "G C D",
      video: "match",
      steps: [
        "Warm up gently with lip trills in a comfortable range. Stop if it hurts.",
        "Enter two nearby notes in the piano roll. Listen and echo them.",
        "Transpose the progression if needed and sing the motif over the loop.",
        "Repeat the phrase and listen back. Which transitions felt easiest?"
      ],
      deliverable: "A comfortable, repeatable two-bar sung phrase.",
      challenge: "Repeat the phrase from memory after a silent bar."
    },
    ...extra.voice,
  ]),
  ...path("Lyrics", [
    {
      id: "object",
      title: "Object writing and specificity",
      level: "Foundation",
      goal: "Move from abstraction to a vivid scene.",
      explanation: "Specific gestures and textures let listeners infer an emotion from the scene. Freewriting gives you details before rhyme narrows the choices.",
      progression: "",
      video: "song",
      chapter: "04:14",
      steps: [
        "Choose a physical object connected to a memory.",
        "Write sensory details for six minutes without rhyming.",
        "Underline the concrete actions and turn them into four short lines.",
        "Replace one generic feeling with something observable. Read the result aloud."
      ],
      deliverable: "Four specific lyric lines.",
      challenge: "Describe the object without ever naming it."
    },
    {
      id: "prosody",
      title: "Make words and melody agree",
      level: "Intermediate",
      goal: "Align linguistic stress with musical emphasis.",
      explanation: "Prosody connects musical choices to meaning. Long notes and strong beats can make an ordinary word carry surprising weight.",
      progression: "Dm G Cmaj7",
      video: "prosody",
      steps: [
        "Speak a line naturally and mark its stressed syllables.",
        "Sing it against the click twice, shifting the strong syllables.",
        "Try a melody that emphasizes meaning and another that intentionally contradicts it.",
        "Choose the more convincing delivery, and rewrite one awkward line."
      ],
      deliverable: "Two settings of the same lyric.",
      challenge: "Move emphasis to a pronoun and test the implication."
    },
    {
      id: "hook",
      title: "Find a chorus title",
      level: "Intermediate",
      goal: "Make the chorus answer the verse.",
      explanation: "A title can compress the central tension into a short phrase. Verse details give listeners a reason to believe it.",
      progression: "F C Am G",
      video: "song",
      chapter: "06:17",
      steps: [
        "Write five title ideas that express a specific desire or contradiction.",
        "Write two verse details for each of the best two titles.",
        "Set the strongest title to two different rhythmic hooks using the piano roll or guitar.",
        "Read verse and chorus aloud. Choose the title that feels earned."
      ],
      deliverable: "A verse fragment and a singable chorus title.",
      challenge: "Try the title as both the opening and closing line."
    },
    {
      id: "story",
      title: "Second verse and bridge",
      level: "Advanced",
      goal: "Advance the story instead of repeating it.",
      explanation: "A second verse can move time forward. A bridge can change the interpretation of facts the listener already knows.",
      progression: "Am F C G E7",
      video: "song",
      chapter: "08:30",
      steps: [
        "Read your first verse. Identify what the listener already knows.",
        "Write verse two from a different time, place or perspective.",
        "Write a bridge that changes the speaker's understanding. Use contrasting harmony.",
        "Cut any line that merely restates the chorus. What does your speaker know now?"
      ],
      deliverable: "A second verse and a bridge draft.",
      challenge: "Use the first verse’s opening image with a changed meaning."
    },
    ...extra.lyrics,
  ]),
  ...path("Production", [
    {
      id: "groove",
      title: "Build a pocket",
      level: "Foundation",
      goal: "Make drums and bass cooperate.",
      explanation: "The pocket comes from the relationship between attacks and spaces. Kick and bass can reinforce each other or alternate to suggest movement.",
      progression: "Dm7 G7",
      video: "drums",
      steps: [
        "Create a drum clip and put kick and snare on simple beats.",
        "Add eighth-note hats. Mute them to hear the groove without decoration.",
        "Add a bass track that responds to the kick. Try a sparser pattern.",
        "A/B the versions at the same volume and choose the most musical pocket."
      ],
      deliverable: "A playable two-bar drum and bass groove.",
      challenge: "Remove every second kick and keep the pulse clear."
    },
    {
      id: "arrange",
      title: "Turn a loop into an arrangement",
      level: "Intermediate",
      goal: "Create contrast through layering and negative space.",
      explanation: "Listeners hear form through contrast. Save a register, rhythm or instrument for the first chorus so it has a distinct identity.",
      progression: "Cmaj7 Em7 Am7 Fmaj7",
      video: "arrangement",
      steps: [
        "Create or duplicate chord clips into three sections.",
        "Build a sparse intro, verse with bass, and chorus with an extra melody or drum layer.",
        "Remove one element immediately before a transition and listen to the impact.",
        "Review the entire timeline, not just the loop. Save the arrangement. Where does your attention wander?"
      ],
      deliverable: "At least three distinct sections.",
      challenge: "Make the second chorus feel larger with fewer tracks."
    },
    {
      id: "mix",
      title: "Balance before effects",
      level: "Intermediate",
      goal: "Make each part audible with level and panning.",
      explanation: "A static mix uses level and stereo position to establish priorities. Choose a focal part and judge every layer against it.",
      progression: "",
      video: "mix",
      chapter: "1:00",
      steps: [
        "Start playback and mute everything except the core accompaniment.",
        "Bring tracks in one at a time. Lower competing parts instead of boosting all of them.",
        "Write a short answering part in the gaps. Pan two supporting tracks gently apart and compare at moderate volume.",
        "Compare a rough balance and the new mix at similar perceived loudness. Which part is clearer now?"
      ],
      deliverable: "A saved balanced mix.",
      challenge: "Center every track and listen for masking before restoring pan."
    },
    ...extra.production,
    {
      id: "finish",
      title: "Finish a small demo",
      level: "Advanced",
      goal: "Decide which changes your demo needs before sharing it.",
      explanation: "A finish line turns open-ended exploration into a testable draft. Decide which single feeling the listener should carry away.",
      progression: "",
      video: "song",
      chapter: "18:10",
      steps: [
        "Write one sentence describing the emotional point of the song.",
        "Choose your best progression, lyric and hook. Remove competing ideas.",
        "Build a beginning, middle and ending. Play all the way through once without editing.",
        "Write three specific revision notes for tomorrow, export the project JSON, and stop. Which idea held the song together?"
      ],
      deliverable: "A finished sketch plus a three-item revision list.",
      challenge: "Play the sketch for someone and ask what stayed with them."
    },
  ]),
];
