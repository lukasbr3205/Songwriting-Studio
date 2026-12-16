import type { QuizQuestion } from "./types";

export const QUIZZES_MELODY: Record<string, QuizQuestion[]> = {
  held: [
    {
      id: "held-q01",
      page: 1,
      question:
        "How can a single sustained vocal note carry an entire phrase without feeling static?",
      options: [
        "By adding heavy vibrato on every beat so the pitch never settles",
        "By letting each new bass attack and chord change shift the note's harmonic meaning",
        "By increasing vocal volume steadily until the final bar of the loop",
        "By changing vowels on every eighth note while holding the same chord",
      ],
      correctIndex: 1,
      explanation:
        "Even when the mouth barely moves, each new bass attack changes how firmly the sustained pitch belongs, allowing a later chord to answer a tension raised seconds earlier.",
    },
    {
      id: "held-q02",
      page: 2,
      question:
        "What distinguishes a common tone from a pedal note when sustaining a pitch across chord changes?",
      options: [
        "A common tone belongs to successive chords, while a pedal can persist through changes that exclude it",
        "A common tone must always be the root, while a pedal must always be the fifth",
        "A common tone is played only on guitar, while a pedal is sung only by the voice",
        "A common tone resolves downward by step, while a pedal always leaps by an octave",
      ],
      correctIndex: 0,
      explanation:
        "A common tone is shared by consecutive chords, whereas a note sustained through harmonies that sometimes exclude it functions as a pedal.",
    },
    {
      id: "held-q03",
      page: 2,
      question:
        "Within a major triad, what distinct role does each chord tone play?",
      options: [
        "The root gives quality, the third names the chord, and the fifth creates dissonance",
        "The third names the chord, the fifth gives quality, and the root acts only as a passing tone",
        "The root gives the chord its name, the third defines its quality, and the fifth offers a stable alternative to the root",
        "All three tones provide identical stability and interchangeable harmonic function",
      ],
      correctIndex: 2,
      explanation:
        "In a major triad, the root names the chord, the third establishes its major quality, and the fifth serves as a stable alternative to singing the root.",
    },
    {
      id: "held-q04",
      page: 3,
      question:
        "When practicing an unaccompanied hum and bringing the guitar in quietly, what should you mark before checking note names?",
      options: [
        "The exact BPM of your strumming hand",
        "The chord's position in the loop where you first feel pulled to bend toward a nearby pitch",
        "The highest fret your guitar hand reaches during the progression",
        "The exact number of seconds you can hold your breath without inhaling",
      ],
      correctIndex: 1,
      explanation:
        "Noticing the exact instant you want to bend toward a nearby pitch and marking that chord's position in the loop trains your ear to hear harmonic pull before labeling theory terms.",
    },
    {
      id: "held-q05",
      page: 4,
      question:
        "When you hold A across the progression D, G, Bm7, and A, what harmonic roles does A pass through in order?",
      options: [
        "Root of D, third of G, fifth of Bm7, ninth of A",
        "Third of D, seventh of G, root of Bm7, fifth of A",
        "Fifth of D, root of G, third of Bm7, seventh of A",
        "Fifth of D, ninth above G, minor seventh of Bm7, and root of A",
      ],
      correctIndex: 3,
      explanation:
        "Holding A over D–G–Bm7–A turns one fixed pitch into D's fifth, G's ninth, Bm7's minor seventh, and finally its own root on A.",
    },
    {
      id: "held-q06",
      page: 4,
      question:
        "Why is it helpful to keep your vocal volume even while holding A across D, G, Bm7, and A?",
      options: [
        "So the changing harmony itself supplies the sense of tension and arrival",
        "So the guitar voicings are completely masked by the vocal",
        "Because dynamic contrast prevents a sustained note from acting as a root",
        "To make every chord in the loop sound equally resolved",
      ],
      correctIndex: 0,
      explanation:
        "Keeping volume steady removes dynamic cues so you can clearly hear the underlying harmony create the feeling of departure and arrival.",
    },
    {
      id: "held-q07",
      page: 5,
      question:
        "If you sustain F# over D, G, Bm7, and A, where does it sit a semitone below the root's octave?",
      options: [
        "Over D",
        "Over G",
        "Over Bm7",
        "Over A",
      ],
      correctIndex: 1,
      explanation:
        "Over G, F# acts as the major seventh—sitting one semitone below G's octave—whereas it is the major third of D, the fifth of Bm7, and the sixth of A.",
    },
    {
      id: "held-q08",
      page: 6,
      question:
        "Using the high E string at fret 5 as an A reference on guitar, what should you do if your breath runs short while sustaining across the loop?",
      options: [
        "Speed up the strumming tempo until the progression fits one breath",
        "Drop out for two full bars and re-enter on a different pitch",
        "Repeat A on each downbeat using the same vowel",
        "Switch immediately to an instrumental guitar solo",
      ],
      correctIndex: 2,
      explanation:
        "Re-articulating A on each downbeat with the same vowel preserves the harmonic comparison across chords without straining your breath or distorting the tempo.",
    },
    {
      id: "held-q09",
      page: 7,
      question:
        "In the MIDI experiment with a single held A across the progression, what does replacing G with Gmaj7 in a copied chord track let you hear?",
      options: [
        "How removing the bass note eliminates harmonic movement",
        "How changing the melody note to F# alters the rhythm",
        "How doubling the vocal melody in octaves increases loudness",
        "How the added F# in Gmaj7 introduces a new harmonic color beneath the fixed A",
      ],
      correctIndex: 3,
      explanation:
        "Alternating mutes between the G and Gmaj7 chord tracks while the held A stays fixed isolates the color added by Gmaj7's F# beneath the same melody note.",
    },
    {
      id: "held-q10",
      page: 8,
      question:
        "If holding A feels equally stable over every chord and you can't hear the harmonic shift clearly, what troubleshooting step is recommended?",
      options: [
        "Reduce the guitar to bass and third, or pause after each chord and sing one step down to test the nearest resolution",
        "Double the vocal A loudly on multiple guitar strings so the pitch stands out more",
        "Add reverb and delay to the vocal track so the chords blend together",
        "Transpose the progression up a half step after every bar",
      ],
      correctIndex: 0,
      explanation:
        "Loudly doubling the vocal in every guitar voicing can mask the color change; stripping the guitar to bass and third—and testing a one-step-down resolution after each chord—exposes each chord's pull.",
    },
    {
      id: "held-q11",
      page: 9,
      question:
        "When sustaining a word's vowel across two chord changes and closing its consonant before a two-note reply, how does placement of that reply affect the lyric?",
      options: [
        "It makes the consonant inaudible regardless of which chord is playing",
        "Placing the reply after the most tense chord versus the most settled chord changes who seems to have the last word",
        "It forces both chords to sound like tonic resolutions",
        "It prevents the word's meaning from shifting across the scene",
      ],
      correctIndex: 1,
      explanation:
        "Comparing the two-note reply after the most tense chord versus after the most settled chord shifts the dramatic weight and changes who seems to have the final say.",
    },
    {
      id: "held-q12",
      page: 10,
      question:
        "When you keep A steady and change the second chord from G to G minor, what specific pitch-class friction occurs?",
      options: [
        "The guitar's G rises to G#, creating an octave with the vocal A",
        "The guitar's D drops to C#, turning A into a major third",
        "The guitar's B descends to Bb, sitting just a semitone above A in pitch class",
        "All tension disappears because A is the root of G minor",
      ],
      correctIndex: 2,
      explanation:
        "Changing G to G minor lowers B to Bb, placing a pitch class only a semitone above your held A so you can decide whether that friction earns a longer hold or a quick release.",
    },
  ],

  motif: [
    {
      id: "motif-q01",
      page: 1,
      question:
        "Why does a small, audible fingerprint like two short attacks leaning into one longer note make melodic variations effective?",
      options: [
        "Because listeners only remember melodies that stay on a single chord",
        "Because the listener learns the pattern on its first return and then hears any variation as a deliberate choice",
        "Because short motifs eliminate the need for a chorus section",
        "Because variations only work when every pitch is changed at once",
      ],
      correctIndex: 1,
      explanation:
        "Once a concise motif establishes its identity on its first return, the listener recognizes subsequent changes as intentional craft rather than random drift.",
    },
    {
      id: "motif-q02",
      page: 2,
      question:
        "What are the three separable properties you can identify when comparing statement A with its variation A prime?",
      options: [
        "Tempo, key signature, and vocal microphone distance",
        "Chord quality, strumming volume, and lyric rhyme scheme",
        "Attack pattern, pitch direction, and the span from lowest to highest note",
        "Time signature, bar count, and instrument timbre",
      ],
      correctIndex: 2,
      explanation:
        "You can separate a motif into its attack pattern (rhythm), pitch direction (contour), and pitch span; a variation can preserve two of those while altering the third.",
    },
    {
      id: "motif-q03",
      page: 2,
      question:
        "How does an effective A prime variation typically balance familiarity and novelty across those three properties?",
      options: [
        "It preserves two properties so the motif stays recognizable while the third supplies fresh information",
        "It changes all three properties simultaneously on the very first repeat",
        "It preserves all three properties identically so nothing changes",
        "It discards the attack pattern and keeps only the chord progression",
      ],
      correctIndex: 0,
      explanation:
        "Whereas exact repetition keeps all three properties fixed, a clear variation preserves two to anchor recognition while changing the third to move the phrase forward.",
    },
    {
      id: "motif-q04",
      page: 3,
      question:
        "When you sing a motif into a recorder, leave a full bar of silence, and answer it from memory, what do unintentional changes like a lengthened syllable or omitted note reveal?",
      options: [
        "That the motif is too short to be used in a real song",
        "That you should abandon vocal improvisation and program everything in MIDI",
        "That the silence between statements was too long",
        "Which features of the motif your ear naturally treats as essential",
      ],
      correctIndex: 3,
      explanation:
        "Comparing the original recording with your memory-based return without judging your tone shows which rhythmic or melodic details your ear instinctively prioritizes.",
    },
    {
      id: "motif-q05",
      page: 4,
      question:
        "In the Am–F–C–G motif exercise (E–G as two eighths into A for one beat), what happens on the C and G bars?",
      options: [
        "On C the motif is transposed up an octave, and on G it is removed entirely",
        "On C only the final A changes to G, and on G the A returns to create an open ending",
        "On C the rhythm doubles in speed, and on G the motif ends on C",
        "Both C and G repeat E–G–A identically so A stays the root",
      ],
      correctIndex: 1,
      explanation:
        "Changing only the landing pitch from A to G over C adapts the motif to the chord, and bringing A back over G leaves an open, expectant ending.",
    },
    {
      id: "motif-q06",
      page: 5,
      question:
        "Keeping E–G–A in the same pitch order over two beats, how does changing two eighths + one quarter into one quarter (E) + two eighths (G–A) alter the phrase's feel?",
      options: [
        "It makes A ring out longer with extra space to resonate",
        "It expands the motif from two beats to four beats",
        "It rushes through A toward whatever begins the next phrase instead of letting A resonate",
        "It turns the ascending shape into a descending contour",
      ],
      correctIndex: 2,
      explanation:
        "Both versions occupy two beats, but putting the quarter note on E and squeezing G–A into eighths propels the line through A rather than letting A settle.",
    },
    {
      id: "motif-q07",
      page: 6,
      question:
        "After finding E, G, and A on the high E string (frets 0, 3, and 5), why should you play only the first note and sing the remaining two?",
      options: [
        "To separate the melodic idea you truly recall from a guitar fingering your hand happens to know",
        "To avoid wearing out the high E string during practice",
        "Because singing fret 5 is impossible while holding a guitar",
        "To force the motif into a lower octave automatically",
      ],
      correctIndex: 0,
      explanation:
        "Supplying G and A vocally after only a starting reference proves that the motif lives in your ear rather than merely in finger muscle memory.",
    },
    {
      id: "motif-q08",
      page: 7,
      question:
        "When handing a motif from a low instrument in the intro to the singer in the verse, what should stay intact across the handoff, and how can you test a chorus guitar answer?",
      options: [
        "Change the attack spacing completely, and add louder drums during the chorus",
        "Keep the exact same octave, and double every lyric word on guitar",
        "Swap the pitch order in the verse, and pan the guitar hard left",
        "Preserve the attack spacing across the handoff, and mute the guitar's two-note chorus answer once to verify it adds recognition",
      ],
      correctIndex: 3,
      explanation:
        "Preserving the attack spacing links the intro and verse seamlessly, while muting the guitar's two-note vocal-gap answer tests whether it genuinely reinforces recognition.",
    },
    {
      id: "motif-q09",
      page: 8,
      question:
        "What should you do first if a motif variation loses its recognizable identity because chord, rhythm, pitch order, and sound all changed together?",
      options: [
        "Write an unrelated new melody to replace the variation",
        "Restore the original rhythm first, and insert an exact repeat between statements if the link is still unclear",
        "Change the time signature so the variation stands out more",
        "Raise the volume of the variation by several decibels",
      ],
      correctIndex: 1,
      explanation:
        "Rhythm is the fastest anchor for motif recognition; restoring it—and giving the listener an exact repeat before transforming it—re-establishes the thread.",
    },
    {
      id: "motif-q10",
      page: 8,
      question:
        "Why does placing an exact repeat between the original motif and a bold variation help the listener?",
      options: [
        "It fills out extra bars so you have to write fewer lyrics",
        "It hides harmonic clashes in the chord progression",
        "It gives the ear another chance to learn the pattern before following its transformation",
        "It guarantees the song will stay in a minor key",
      ],
      correctIndex: 2,
      explanation:
        "Repeating the motif once intact cements the pattern in memory, making the subsequent variation immediately audible as a transformation of that idea.",
    },
    {
      id: "motif-q11",
      page: 9,
      question:
        "When building a motif from everyday speech accents, how can you make the same lyric sound either hesitant or resolved on its return?",
      options: [
        "Keep the meaning-changing syllable on the longest note and alter only the final pitch",
        "Move the longest note onto the weakest preposition in the sentence",
        "Sing the return twice as fast so the words blur together",
        "Remove the final word completely on the return",
      ],
      correctIndex: 0,
      explanation:
        "Anchoring the key syllable on the longest note preserves natural speech emphasis while a single changed final pitch flips the emotional landing between hesitation and resolution.",
    },
    {
      id: "motif-q12",
      page: 10,
      question:
        "When testing rhythmic augmentation at a chorus title after compressing the motif into one beat for the pre-chorus, what two title treatments should you compare?",
      options: [
        "Singing the title a cappella versus playing it only on bass",
        "Reversing the pitch order versus repeating the pre-chorus unchanged",
        "Dropping the title down an octave versus removing all vowels",
        "Stretching the entire cell over four beats versus expanding only the final note",
      ],
      correctIndex: 3,
      explanation:
        "Comparing a full four-beat stretch against expanding only the final note helps you pick the setting that stays recognizable on entry while giving the title's key vowel enough room.",
    },
  ],

  breath: [
    {
      id: "breath-q01",
      page: 1,
      question:
        "How does the emotional effect of silence change depending on where a gap sits inside a vocal phrase?",
      options: [
        "A gap before the first word builds expectation, after a key word lets it sink in, and mid-phrase implies hesitation",
        "Silence always signals the end of a section regardless of where it falls",
        "A gap mid-phrase builds expectation, while a gap before the first word always sounds like an error",
        "Silence only affects the groove when the accompaniment stops playing too",
      ],
      correctIndex: 0,
      explanation:
        "Silence carries a specific dramatic job by position: opening expectation, post-word absorption, or mid-phrase hesitation—especially when the accompaniment keeps the pulse moving.",
    },
    {
      id: "breath-q02",
      page: 2,
      question:
        "How do a rest, a breath mark, and a pickup differ in phrasing notation and timing?",
      options: [
        "A rest and a breath mark are identical, while a pickup always starts on beat one",
        "A rest specifies silence in a part, a breath mark shows an inhale opportunity (often using only part of a rest), and a pickup starts before the next strong beat",
        "A breath mark stops the entire band, while a rest applies only to guitars",
        "A pickup specifies silence between vowels, while a rest marks a consonant release",
      ],
      correctIndex: 1,
      explanation:
        "Counting the silent subdivision between vowel end and next consonant clarifies how rests define exact silence, breath marks show inhale spots, and pickups lead into strong beats.",
    },
    {
      id: "breath-q03",
      page: 3,
      question:
        "During the active listening exercise where you tap quarter notes and raise a finger whenever the voice stops, what should you track on the second pass?",
      options: [
        "The exact chord extensions played by the bass",
        "Whether the singer uses vibrato on sustained notes",
        "Whether the singer re-enters with the chord change, just before it, or slightly after its arrival",
        "How many total words appear in the verse",
      ],
      correctIndex: 2,
      explanation:
        "Tracking vocal re-entry relative to the chord change reveals how skilled singers place silences and pickups around harmonic arrivals for clarity.",
    },
    {
      id: "breath-q04",
      page: 4,
      question:
        "In the G–Em–C–D phrasing exercise (B on beats 1–2, A on 3, beat 4 clear over G), how are the Em and C bars structured?",
      options: [
        "Em holds a single note for four beats, and C starts immediately on beat one",
        "Em stays completely silent, and the guitar stops playing on beat four",
        "Both Em and C repeat B and A on beats one through four without rests",
        "Em mirrors the timing with G and E while guitar fills beat 4, and C opens with silence before E–G leads to F# over D",
      ],
      correctIndex: 3,
      explanation:
        "Keeping beat four open over G, letting guitar answer only beat four of Em, and starting C with silence creates deliberate space that frames the arrival on F# over D.",
    },
    {
      id: "breath-q05",
      page: 5,
      question:
        "What changes musically when you move the empty beat four of the G bar to beat one of the Em bar by holding A through the original gap?",
      options: [
        "The harmony changes in the open so the new chord speaks while the vocal is silent, rather than the last word lingering in space",
        "The chord progression loses one beat and shifts into 3/4 time",
        "The guitar fill on beat four becomes twice as long",
        "The Em chord is eliminated from the progression",
      ],
      correctIndex: 0,
      explanation:
        "Shifting the rest across the barline lets you compare a lingering final word before Em against letting the new Em chord arrive uncovered in the silence.",
    },
    {
      id: "breath-q06",
      page: 6,
      question:
        "When practicing conversational phrasing with steady strumming, what should you adjust if taking a breath causes you to rush the next vocal entrance?",
      options: [
        "Slow the tempo of the entire song by 10 BPM",
        "Shorten the previous vowel by an eighth note while leaving the tempo alone",
        "Stop strumming during every breath so you don't feel the pulse",
        "Skip inhaling until the end of the four-bar loop",
      ],
      correctIndex: 1,
      explanation:
        "Trimming the preceding vowel by an eighth note buys quiet breathing room while keeping the strumming hand and groove completely steady.",
    },
    {
      id: "breath-q07",
      page: 6,
      question:
        "Why is speaking a phrase at a conversational pace before singing it useful for placing breaths?",
      options: [
        "It helps you pick the highest possible key for the chorus",
        "It replaces the need to count subdivisions",
        "It shows where you naturally release a final consonant so you can place an easy, quiet breath there",
        "It guarantees every phrase will end on beat four",
      ],
      correctIndex: 2,
      explanation:
        "Marking your natural spoken consonant releases reveals organic breathing spots that keep sung phrasing relaxed and intelligible.",
    },
    {
      id: "breath-q08",
      page: 7,
      question:
        "In the MIDI phrasing test, what contrast do you hear when you keep a pad sustaining under a shortened vocal guide versus shortening the pad as well?",
      options: [
        "Shortening the pad changes the key of the progression",
        "Both versions sound identical as long as the vocal note is shortened",
        "Sustaining the pad exposes the bare drum pulse more starkly",
        "A sustained pad leaves a harmonic bed under the pause, whereas shortening the pad exposes the underlying pulse",
      ],
      correctIndex: 3,
      explanation:
        "Testing a sustained pad against a shortened pad lets you decide whether the rest should feel cushioned by harmony or starkly open to the groove.",
    },
    {
      id: "breath-q09",
      page: 8,
      question:
        "A rest looks clear on your DAW screen, yet the gap disappears during playback. What is the recommended troubleshooting process?",
      options: [
        "Listen to the voice in isolation, restore layers one at a time, and dampen the string or shorten the note obscuring the release",
        "Delete the vocal track and re-record the melody an octave higher",
        "Turn down the master volume during the rest",
        "Add more vocal echo so the transition sounds smoother",
      ],
      correctIndex: 0,
      explanation:
        "Ringing guitar strings, sustained chords, or vocal echo often bleed across written rests; soloing the voice and restoring layers one by one pinpoints the exact overlap to trim or dampen.",
    },
    {
      id: "breath-q10",
      page: 9,
      question:
        "How can you test whether a key noun carries more weight at the end of a phrase or with a small connecting word after it?",
      options: [
        "Replace the noun with an adjective and sing it louder",
        "Make the noun the last sound before a rest, then try placing a small connecting word after it using the same beat count and read both aloud",
        "Remove all rests from the verse so every word connects continuously",
        "Put the noun on beat one of every bar",
      ],
      correctIndex: 1,
      explanation:
        "Comparing the noun right before silence against adding a connecting word under the same beat count shows which phrasing better carries the thought into the next line.",
    },
    {
      id: "breath-q11",
      page: 10,
      question:
        "After establishing three identical pauses across a verse, what dramatic difference separates entering an eighth early on line four versus leaving a longer final gap?",
      options: [
        "Both choices communicate the exact same emotional urgency",
        "Entering early sounds hesitant, while a longer gap sounds impatient",
        "Entering early suits a narrator who can no longer wait, while a longer gap fits one who hesitates at a confession",
        "Entering early is only appropriate in instrumental intros",
      ],
      correctIndex: 2,
      explanation:
        "Breaking an established pause pattern an eighth early injects urgency and interruption, whereas stretching the silence amplifies hesitation before a vulnerable line.",
    },
    {
      id: "breath-q12",
      page: 7,
      question:
        "When working with exposed pauses in an arrangement, when should you add a two-note instrumental answer?",
      options: [
        "In every single rest throughout the entire song",
        "Only when the vocal melody has no lyrics",
        "Whenever you want to disguise the tempo of the track",
        "Only where it genuinely helps lead into the next vocal entrance",
      ],
      correctIndex: 3,
      explanation:
        "Reserving a two-note answer for spots that guide the ear into the next vocal entrance keeps silences purposeful instead of cluttering every gap.",
    },
  ],

  contour: [
    {
      id: "contour-q01",
      page: 1,
      question:
        "Besides jumping to a higher peak, what other contour choices allow a chorus to open out from a narrow-centered verse?",
      options: [
        "A wider descent, a longer sustained peak, or a clearly exposed starting note",
        "Repeating the exact verse melody with heavier distortion",
        "Limiting the chorus to a single pitch on every bar",
        "Removing all sustained vowels from the chorus",
      ],
      correctIndex: 0,
      explanation:
        "While a narrow verse makes even a modest rise stand out, a chorus can also open up through a broader downward sweep, a longer held peak, or an exposed starting pitch.",
    },
    {
      id: "contour-q02",
      page: 2,
      question:
        "How do range, tessitura, and contour differ when analyzing a vocal melody?",
      options: [
        "Range is tempo, tessitura is chord progression, and contour is vocal loudness",
        "Range is the distance between extremes, tessitura is where the line spends most of its time, and contour is the route between points",
        "Range and tessitura both measure rhythm, while contour measures lyric length",
        "Tessitura is the highest single note, while contour is the lowest single note",
      ],
      correctIndex: 1,
      explanation:
        "Two melodies can share the exact same range (lowest to highest pitch) yet feel completely different because of their tessitura (usual register) and contour (path between pitches).",
    },
    {
      id: "contour-q03",
      page: 3,
      question:
        "When tracing a vocal line in the air to study its contour, why should you keep your hand still on repeated pitches and repeat the exercise at low volume?",
      options: [
        "To practice conducting in 3/4 time",
        "Because repeated pitches are always sung out of tune",
        "So loudness swells don't trick you into mistaking volume increases for upward pitch movement",
        "To memorize the exact lyric syllables faster",
      ],
      correctIndex: 2,
      explanation:
        "Singers often grow louder on repeated notes, which can masquerade as a melodic rise; keeping your hand still and lowering playback volume isolates true pitch contour.",
    },
    {
      id: "contour-q04",
      page: 4,
      question:
        "In the C–Em–F–G exercise where the verse moves E–D, E–G, F–E, D–G, how does the chorus immediately announce the new section?",
      options: [
        "By switching to a completely different chord progression",
        "By repeating E–D an octave lower",
        "By holding G for all four bars without moving",
        "By starting on the C above that G and descending through B, A, and G before the chords even change",
      ],
      correctIndex: 3,
      explanation:
        "Launching directly onto the high C over the same C–Em–F–G loop and descending through B, A, and G marks the chorus unmistakably on beat one.",
    },
    {
      id: "contour-q05",
      page: 5,
      question:
        "How does starting that same chorus with a half-bar rest over C, entering on G, climbing to B over Em, and reaching high C over F reshape the phrase?",
      options: [
        "It moves the high point into the third bar, creating room to build toward a later word",
        "It lowers the overall vocal range by a fifth",
        "It removes all contrast between the verse and chorus",
        "It places the peak on the very first beat of the chorus",
      ],
      correctIndex: 0,
      explanation:
        "Delaying the chorus entry and climbing gradually shifts the climax from bar one to bar three, letting the melody build toward a key lyric word.",
    },
    {
      id: "contour-q06",
      page: 6,
      question:
        "If the chorus peak feels difficult to repeat comfortably after testing low, middle, and high reference notes on one guitar string, what should you do?",
      options: [
        "Lower only the chorus peak by a half step while leaving the verse unchanged",
        "Move both sections down together and check whether the quietest verse words still carry at the lower pitch",
        "Switch to shouting the peak note so it projects",
        "Delete the chorus peak and stay on the middle reference note",
      ],
      correctIndex: 1,
      explanation:
        "Transposing verse and chorus down together preserves their contour relationship while letting you verify that the lowest, quietest verse lines still speak clearly.",
    },
    {
      id: "contour-q07",
      page: 7,
      question:
        "In the MIDI clip comparison of verse and chorus guides, what arrangement test helps you check whether you can keep a smaller vocal range without losing chorus impact?",
      options: [
        "Raising the chorus MIDI velocity to maximum while muting the verse",
        "Adding a distorted synth doubled two octaves above the chorus",
        "Dropping the accompaniment for a beat before one chorus entry to see if that gap creates enough contrast",
        "Quantizing every note to sixteenth notes",
      ],
      correctIndex: 2,
      explanation:
        "A one-beat accompaniment dropout before the chorus entry can supply strong structural contrast, reducing the need to push the vocal range higher.",
    },
    {
      id: "contour-q08",
      page: 8,
      question:
        "What is a common contour trap in verse writing, and how should you fix it?",
      options: [
        "Keeping the verse too low; fix it by moving every verse line up an octave",
        "Using too many rests; fix it by singing continuously on every beat",
        "Changing chords too slowly; fix it by doubling the harmonic rhythm",
        "Spending the entire verse near the intended chorus peak; fix it by measuring beats spent there and moving a repeated phrase down a third or reshaping it as a descent",
      ],
      correctIndex: 3,
      explanation:
        "If the verse hovers near the chorus peak, the chorus loses lift; pulling a repeated verse phrase down a third or into a descent restores headroom while allowing an optional brief early hint.",
    },
    {
      id: "contour-q09",
      page: 8,
      question:
        "When pulling a high-sitting verse down to protect the chorus peak, why might you still keep one brief early hint of the high note?",
      options: [
        "It can make the eventual full arrival on that high note in the chorus feel more satisfying",
        "It hides the transition into the chorus completely",
        "It ensures the verse and chorus have identical tessituras",
        "It prevents the singer from needing to breathe",
      ],
      correctIndex: 0,
      explanation:
        "A single restrained glimpse of the upper pitch plants an expectation that makes the chorus's committed return to that peak more rewarding.",
    },
    {
      id: "contour-q10",
      page: 9,
      question:
        "When your narrator shifts from describing events to admitting what they want, what is the expressive difference between putting a melodic leap on the admission itself versus on the breathless word right before it?",
      options: [
        "Both placements create an identical emotional impression",
        "Leaping on the admission states the feeling directly, whereas leaping on the word before can make the confession sound as though it escaped",
        "Leaping on the admission hides the lyric, while leaping earlier clarifies the chord",
        "Leaping earlier always sounds robotic and unnatural",
      ],
      correctIndex: 1,
      explanation:
        "Placing the leap directly on the confession makes it deliberate and bold, while placing it on the breathless lead-in word makes the feeling seem to spill out involuntarily.",
    },
    {
      id: "contour-q11",
      page: 10,
      question:
        "How can a chorus whose highest pitch sits below the verse peak still feel like a decisive lift?",
      options: [
        "By using faster, more crowded sixteenth-note syllables",
        "By repeating the exact verse contour quietly",
        "By using wider intervals between attacks, longer vowels, and a more definite rhythmic return",
        "By avoiding all chord tones in the chorus melody",
      ],
      correctIndex: 2,
      explanation:
        "Register is not the only lever for chorus contrast; wider intervals, longer open vowels, and a stronger rhythmic landing can carry a shift in perspective even below the verse peak.",
    },
    {
      id: "contour-q12",
      page: 10,
      question:
        "How should you evaluate a lower-peaking chorus against a higher-peaking version over the same backing?",
      options: [
        "Pick whichever version looks taller on the MIDI piano roll",
        "Always choose the higher version regardless of the lyric",
        "Listen only to the instrumental backing without vocals",
        "Sing each version twice in succession over the same backing and decide which register best carries the change in perspective",
      ],
      correctIndex: 3,
      explanation:
        "Auditioning both choruses back-to-back twice in a row tests both vocal sustainability and which register genuinely sells the lyric's shift in perspective.",
    },
  ],

  rhythm: [
    {
      id: "rhythm-q01",
      page: 1,
      question:
        "Why is clapping the spaces between vocal attacks a strong test of a melodic line's identity?",
      options: [
        "Because words acquire a recognizable rhythm before pitches, and a clear rhythmic pattern can survive a complete melodic rewrite",
        "Because clapping replaces the need to choose chord tones",
        "Because pitches are less audible than consonants in a full mix",
        "Because every lyric must use the exact same rhythm in every verse",
      ],
      correctIndex: 0,
      explanation:
        "A distinctive rhythmic profile—such as a short pickup, two crowded syllables, and a long landing—gives a line a fingerprint another musician can recognize even without pitches or vowels.",
    },
    {
      id: "rhythm-q02",
      page: 2,
      question:
        "In 4/4 time, what do onset, duration, and syncopation each describe?",
      options: [
        "Onset is tempo, duration is pitch height, and syncopation is playing faster than the beat",
        "Onset is when a note begins, duration determines whether the next subdivision has sound or silence, and syncopation emphasizes a weaker position—often by sustaining through a strong beat",
        "Onset is volume, duration is chord length, and syncopation is resting on beats two and four",
        "Onset and duration both refer to silence, while syncopation means landing only on beat one",
      ],
      correctIndex: 1,
      explanation:
        "Separating when a note starts (onset) from how long it lasts (duration) explains how syncopation highlights a weak subdivision by tying across an expected strong attack.",
    },
    {
      id: "rhythm-q03",
      page: 3,
      question:
        "What does tapping a steady foot while speaking a sentence twice—first marking every syllable, then marking only meaning-carrying syllables—reveal?",
      options: [
        "Which chords should be played on beats two and four",
        "How many bars the chorus needs to last",
        "Which light syllables can shift earlier or later without changing the core identity of the line",
        "Whether the sentence should be sung in a minor key",
      ],
      correctIndex: 2,
      explanation:
        "Comparing all syllables against only the meaning-bearing ones shows which anchors must stay fixed and which unstressed syllables can flex rhythmically.",
    },
    {
      id: "rhythm-q04",
      page: 4,
      question:
        "When you repeat A on beat 1, the 'and' of 2 (held across 3), and beat 4 over Em7, A7, and Dmaj7, what harmonic roles does A play across the three chords?",
      options: [
        "Root of Em7, fifth of A7, and third of Dmaj7",
        "Third of Em7, seventh of A7, and root of Dmaj7",
        "Ninth of Em7, third of A7, and major seventh of Dmaj7",
        "Added fourth over Em7, root of A7, and fifth of Dmaj7",
      ],
      correctIndex: 3,
      explanation:
        "Holding the exact same syncopated rhythm on A across Em7, A7, and Dmaj7 lets one rhythmic hook cycle through added fourth, root, and fifth colors.",
    },
    {
      id: "rhythm-q05",
      page: 5,
      question:
        "If you move the middle A from the 'and' of beat 2 to beat 3 (shortened to end before beat 4), how does the rhythm change?",
      options: [
        "It removes the syncopation so the phrase meets the pulse directly, letting you test whether a three-syllable phrase feels more conversational",
        "It makes the phrase more syncopated by tying across beat four",
        "It adds a fourth attack to the bar",
        "It changes the harmonic role of A over Em7",
      ],
      correctIndex: 0,
      explanation:
        "Straightening the middle attack onto beat 3 removes the tie across the beat so you can directly compare straight vs. syncopated delivery for natural speech feel.",
    },
    {
      id: "rhythm-q06",
      page: 6,
      question:
        "In the muted-guitar rhythm drill, why do you eventually switch your strumming hand to plain quarter notes after practicing the syncopated attacks?",
      options: [
        "Because muted guitar strings cannot play eighth notes accurately",
        "So the voice learns to carry the syncopation independently against a steady pulse",
        "To force the vocal line onto beats one, two, three, and four",
        "Because quarter-note strumming makes the tempo faster",
      ],
      correctIndex: 1,
      explanation:
        "Internalizing the syncopation with a continuous down-up hand first, then stripping the hand back to plain quarters, ensures the voice owns the syncopation without leaning on guitar cues.",
    },
    {
      id: "rhythm-q07",
      page: 7,
      question:
        "When you add a snare drum on beats 2 and 4 to your programmed rhythmic hook and the consonant on beat 4 disappears, what two fixes are suggested?",
      options: [
        "Remove the snare track completely or change the chord progression",
        "Raise the tempo or double the melody in a lower octave",
        "Soften that snare hit or move the vocal attack slightly earlier",
        "Delete the consonant from the lyric or move the snare to beat one",
      ],
      correctIndex: 2,
      explanation:
        "A loud snare hit on beat 4 can mask a simultaneous vocal consonant; lowering that snare's level or anticipating the vocal slightly restores lyric clarity.",
    },
    {
      id: "rhythm-q08",
      page: 8,
      question:
        "Why can MIDI velocity mislead you when editing a rhythmic hook, and how do you audit the underlying timing?",
      options: [
        "Equal velocities always sound more musical than dynamic ones",
        "Velocity changes pitch, so you should mute all chords while editing",
        "High velocity slows down playback latency in a DAW",
        "Velocity can make a misplaced accent seem right; set all notes to equal velocity temporarily, fix spacing or vowel length until the timing works, then restore dynamics",
      ],
      correctIndex: 3,
      explanation:
        "Flattening all MIDI velocities strips away loudness crutches so you can verify that onset spacing and duration carry the hook's shape on their own before restoring dynamics.",
    },
    {
      id: "rhythm-q09",
      page: 8,
      question:
        "If a hook loses its shape once you equalize all MIDI velocities, what rhythmic adjustments should you make before restoring dynamics?",
      options: [
        "Adjust the space before the important onset or lengthen its vowel",
        "Add extra filler notes on every empty sixteenth subdivision",
        "Randomize the note velocities until the groove returns",
        "Shift the entire track into a different key",
      ],
      correctIndex: 0,
      explanation:
        "Creating breathing room before a key onset or giving its vowel more duration builds natural rhythmic weight that doesn't rely on artificial loudness.",
    },
    {
      id: "rhythm-q10",
      page: 9,
      question:
        "What two placements should you compare for a lyric phrase that starts with a naturally weak first syllable?",
      options: [
        "Singing the weak syllable on beat two versus omitting it completely",
        "Placing the weak syllable as a pickup so the stressed syllable hits beat 1 versus placing the weak syllable on beat 1 so the stress lands offbeat",
        "Putting every syllable on a downbeat versus holding the weak syllable for a whole bar",
        "Singing the phrase in double time versus half time",
      ],
      correctIndex: 1,
      explanation:
        "Testing pickup-to-downbeat alignment against downbeat-weak/offbeat-stress lets you choose whichever groove sounds closest to your character's everyday speech.",
    },
    {
      id: "rhythm-q11",
      page: 10,
      question:
        "How do you build the displaced two-bar answer in the final exercise, and what trade-off should you listen for?",
      options: [
        "Reverse the note order in bar 2 and check whether the chords still match",
        "Shorten bar 2 to three beats and see if the bass player keeps up",
        "Shift the entire pattern one eighth note later in bar 2 (crossing the barline if needed) and decide whether the surprise is worth any weakening of the title's return",
        "Double the number of syllables in bar 2 to fill the gap",
      ],
      correctIndex: 2,
      explanation:
        "Displacing the second bar by an eighth creates rhythmic surprise, but you must judge whether it energizes the phrase or blurs the landing of your returning title.",
    },
    {
      id: "rhythm-q12",
      page: 7,
      question:
        "In the DAW pitch-variation step, why do you duplicate a one-pitch rhythmic clip and change only the pitches of the second and third attacks while keeping note starts fixed?",
      options: [
        "To erase the original rhythm and start over",
        "To test whether changing harmony changes the tempo",
        "To make the piano louder than the vocal",
        "To verify how melodic intervals interact with the exact same rhythmic skeleton without losing the groove",
      ],
      correctIndex: 3,
      explanation:
        "Locking note starts while altering only the second and third pitches proves that melodic contour can evolve on top of an intact rhythmic fingerprint.",
    },
  ],

  target: [
    {
      id: "target-q01",
      page: 1,
      question:
        "Which musical factors draw the listener's attention so strongly to a pitch that even a non-chord tone can feel like a central event?",
      options: [
        "Long duration, strong metric placement, and a change of melodic direction",
        "Quiet dynamics, weak-beat placement, and fast stepwise motion",
        "Playing the note only on bass while the voice rests",
        "Repeating the same chord for eight consecutive bars",
      ],
      correctIndex: 0,
      explanation:
        "Duration, strong placement, and a turn in direction all spotlight a note, which is why the route between targets can intentionally highlight pitches outside the chord.",
    },
    {
      id: "target-q02",
      page: 2,
      question:
        "How do a passing tone, a neighbor tone, and an anticipation differ in how they connect to surrounding pitches?",
      options: [
        "A passing tone leaps by a fifth, a neighbor tone stays on one pitch, and an anticipation arrives late",
        "A passing tone links two different pitches by step in one direction, a neighbor steps away and returns, and an anticipation reaches a tone of the next chord early",
        "A passing tone always resolves upward, a neighbor tone always resolves downward, and an anticipation only occurs on beat one",
        "All three terms describe chord tones sustained across barlines",
      ],
      correctIndex: 1,
      explanation:
        "The exact same scale degree can act as a passing tone, neighbor, or anticipation depending entirely on its immediate neighboring pitches and timing relative to the chord change.",
    },
    {
      id: "target-q03",
      page: 3,
      question:
        "When ear-training for melodic targets by singing one pitch per chord, what guiding question helps you pick strong anchors?",
      options: [
        "Which note is the highest I can possibly sing in falsetto?",
        "Which note matches the lowest guitar string on every bar?",
        "Which single pitch would I keep if the phrase could have only one syllable in that bar?",
        "Which note avoids every chord tone in the progression?",
      ],
      correctIndex: 2,
      explanation:
        "Choosing the one indispensable pitch per bar builds a skeletal target line first, so you can fill the connecting spaces quietly and confirm the anchors remain easy to hear.",
    },
    {
      id: "target-q04",
      page: 4,
      question:
        "In the Bm7–E–A–E/G#–F#m7 exercise with targets D, E, C#, B, and A, what does inserting D between E and C# before the A chord accomplish?",
      options: [
        "It turns E into a minor chord and delays the arrival on B",
        "It creates an octave leap into A's root",
        "It removes the need for the E/G# inversion",
        "It adds a dominant-seventh color to E before dropping smoothly to C#, the third of A",
      ],
      correctIndex: 3,
      explanation:
        "Passing through D at the end of the E chord gives E a momentary E7 pull that resolves directly down by step to A's major third (C#).",
    },
    {
      id: "target-q05",
      page: 5,
      question:
        "What changes when you hold that D from the end of E across the barline into beat 1 of A and resolve to C# on beat 2?",
      options: [
        "The accented D on beat 1 demands attention as a delayed resolution, whereas the earlier D slips by lightly",
        "D becomes a stable chord tone of A major so no resolution is needed",
        "The progression loses its dominant-to-tonic pull",
        "C# becomes a non-chord tone against A major",
      ],
      correctIndex: 0,
      explanation:
        "Holding D onto the downbeat of A turns a quiet passing tone into an accented dissonance that draws focus before releasing to C# on beat two.",
    },
    {
      id: "target-q06",
      page: 6,
      question:
        "On guitar, where do the targets D, E, C#, B, and A lie in the fretboard drill, and what technique is suggested for exploring vocal inflections between them?",
      options: [
        "All five notes on the low E string, played strictly with staccato mutes",
        "B string frets 3, 5, 2, open, then G string fret 2; repeat with slides between nearby frets after singing each destination first",
        "High E string frets 1, 2, 3, 4, 5; played with a capo on fret 7",
        "Open strings only, without singing before plucking",
      ],
      correctIndex: 1,
      explanation:
        "Singing each destination before fretting B-string 3–5–2–0 and G-string 2 locks in the targets, while adding slides between nearby frets explores expressive vocal inflections.",
    },
    {
      id: "target-q07",
      page: 7,
      question:
        "In the MIDI target-and-connection experiment, how should you set velocities on connecting notes at first, and what variation tests the power of a late arrival?",
      options: [
        "Make all connecting notes louder than the targets from the start",
        "Mute the chord track completely while adding connecting notes",
        "Give connecting notes lower velocities first, then deliberately emphasize one late arrival to hear its importance",
        "Delete the targets once the connecting notes are added",
      ],
      correctIndex: 2,
      explanation:
        "Keeping connectors softer preserves the target skeleton; then spotlighting one delayed arrival shows how emphasis transforms a connector into an emotional centerpiece.",
    },
    {
      id: "target-q08",
      page: 8,
      question:
        "Why can identifying chords solely by the lowest guitar note mislead you on E/G#, and how do you hear the true stability of the vocal note B?",
      options: [
        "Because E/G# is actually a G# minor chord where B is a passing tone",
        "Because slash chords have no defined chord tones",
        "Because B is never stable over an E major triad",
        "Because G# is only the bass of an inversion—E, G#, and B remain the chord tones, so sustaining B over E with either bass shows the vocal stays stable",
      ],
      correctIndex: 3,
      explanation:
        "E/G# is still an E triad in first inversion; playing the E shape with either E or G# in the bass while holding B proves B stays a stable fifth through the bass move.",
    },
    {
      id: "target-q09",
      page: 9,
      question:
        "How can you use a target note versus an accented neighbor to shift the emotional tone of a key verb in your lyric?",
      options: [
        "Put a steady chord tone on the verb for certainty, or start its vowel on an accented neighbor and resolve before the closing consonant to create brief hesitation",
        "Sing the verb a full bar early so it misses the chord change",
        "Remove the verb's closing consonant on both takes",
        "Hold a chord tone only on unimportant articles and prepositions",
      ],
      correctIndex: 0,
      explanation:
        "Leaning onto an accented neighboring pitch at the start of a pivotal verb's vowel and resolving before its final consonant turns flat certainty into a subtle moment of doubt.",
    },
    {
      id: "target-q10",
      page: 10,
      question:
        "In the final reversal exercise, how do you invert the usual target-and-connector hierarchy in a single bar?",
      options: [
        "Play only chord tones loudly and omit all non-chord tones",
        "Sustain a non-chord tone loudly and let its chord-tone resolution pass quietly on an eighth note",
        "Mute the vocal on beat one and sing only on beat four",
        "Use the reversed effect on every single word in the verse",
      ],
      correctIndex: 1,
      explanation:
        "Holding a non-chord tone loudly while letting its resolution brush past on a quiet eighth note spotlights exposed dissonance—best reserved for one telling word.",
    },
    {
      id: "target-q11",
      page: 10,
      question:
        "Why should you try the reversed loud-dissonance / quiet-resolution gesture on several words before reserving it for just one?",
      options: [
        "Because non-chord tones are illegal to use more than once per song",
        "So you can check which word is easiest to spell",
        "So you can hear where the exposed dissonance reveals something specific about the speaker instead of dulling the effect through overuse",
        "Because repeating it twice automatically modulates the song",
      ],
      correctIndex: 2,
      explanation:
        "Auditioning the gesture across several lyrics and keeping it on just one ensures the exposed dissonance serves a specific psychological moment.",
    },
    {
      id: "target-q12",
      page: 5,
      question:
        "Comparing an on-time arrival on C# over A with a delayed arrival (D held onto beat 1, C# on beat 2), what does the timing shift demonstrate about the exact same pitch D?",
      options: [
        "A pitch's harmonic name changes depending on tempo",
        "D works only as a vocal note and cannot be played on guitar",
        "Delaying C# eliminates the need for an A major chord",
        "The same note can slip by unnoticed as a weak-beat connector or command focus as a downbeat dissonance",
      ],
      correctIndex: 3,
      explanation:
        "Metric placement transforms D's function: weak-beat D glides past smoothly, whereas downbeat D over A creates expressive tension demanding resolution to C#.",
    },
  ],

  answer: [
    {
      id: "answer-q01",
      page: 1,
      question:
        "Why does reusing the opening of a question phrase and changing only its landing give the answering phrase such a clear job?",
      options: [
        "Because the listener already heard the first version stop short, so the changed ending immediately reads as a deliberate reply",
        "Because listeners cannot follow two phrases that share any pitches",
        "Because changing only the ending keeps the song on one chord",
        "Because repeating the opening guarantees the melody stays below middle C",
      ],
      correctIndex: 0,
      explanation:
        "The opening phrase teaches the listener how long to wait and where the first version paused, so keeping the head intact makes the altered landing unmistakable.",
    },
    {
      id: "answer-q02",
      page: 2,
      question:
        "In question-and-answer phrasing, what are an antecedent, a half cadence, and an authentic cadence?",
      options: [
        "An antecedent is the chorus, a half cadence ends on tonic, and an authentic cadence ends on the subdominant",
        "An antecedent is an opening idea inviting a consequent, a half cadence ends on the dominant, and an authentic cadence moves from dominant to tonic",
        "An antecedent is a bass fill, a half cadence lasts two beats, and an authentic cadence avoids the root",
        "An antecedent and consequent are both half cadences",
      ],
      correctIndex: 1,
      explanation:
        "An antecedent poses an opening musical question (often closing on a dominant half cadence), inviting a consequent answer that resolves via an authentic dominant-to-tonic cadence.",
    },
    {
      id: "answer-q03",
      page: 2,
      question:
        "What makes an authentic cadence sound especially definite at the end of an answering phrase?",
      options: [
        "Ending the vocal on the fifth while the bass plays the third",
        "Stopping the bass two beats before the vocal finishes",
        "Having the melody reach the tonic pitch over the final root-position tonic chord",
        "Adding a loud cymbal crash on the dominant chord",
      ],
      correctIndex: 2,
      explanation:
        "When the melody lands on the tonic pitch at the same time the harmony reaches a root-position tonic chord, both voice and bass reinforce complete closure.",
    },
    {
      id: "answer-q04",
      page: 3,
      question:
        "When you play the first two bars, leave a full measure empty, and sing what you expect next (step up, step down, repeated pitch), how does the fastest instinct help your writing?",
      options: [
        "It tells you the only legally valid note you are allowed to sing",
        "It proves you should eliminate the empty measure",
        "It shows which chord progression to delete",
        "It establishes the expected reference point so you can make an alternative ending feel deliberately surprising",
      ],
      correctIndex: 3,
      explanation:
        "Knowing the answer your ear expects most effortlessly gives you a clear baseline whenever you want to either fulfill or playfully subvert that expectation.",
    },
    {
      id: "answer-q05",
      page: 4,
      question:
        "In the C (4 beats) – G7 (4 beats) / F (2) – G7 (2) – C (4) exercise, how does the final melodic move close the phrase?",
      options: [
        "B over G7 moves up a semitone to C as the bass returns to C",
        "D over G7 leaps down a fifth to G over C",
        "E over C drops a whole step to D over C",
        "A over F holds unchanged through G7 and C",
      ],
      correctIndex: 0,
      explanation:
        "After the question ends on D–B over G7, the answer climbs A–B over F–G7 and resolves B up a semitone to C right as the harmony returns home.",
    },
    {
      id: "answer-q06",
      page: 5,
      question:
        "When you keep the same opening question but change the answer to A over F, D over G7, and E over C, how does ending on E (followed by two beats of silence) compare with ending on C?",
      options: [
        "E is outside the C major chord, so it sounds like a wrong note",
        "E is still inside C major as its major third, creating a softer close that makes another following line easier to imagine",
        "E makes the cadence more final and closed than landing on C",
        "E turns the C chord into an A minor chord",
      ],
      correctIndex: 1,
      explanation:
        "Landing on the major third (E) rather than the root (C) still belongs comfortably to home harmony while leaving the door slightly open for the next line.",
    },
    {
      id: "answer-q07",
      page: 6,
      question:
        "In the guitar exercise where the open B string rings at the end of the question before fret 1 (C) arrives on the answer, why might you release the open B slightly early?",
      options: [
        "To mute the C chord so it sounds percussive",
        "Because the open B string is out of tune with G7",
        "To give the answering phrase a clear intake of breath before the semitone resolution",
        "To eliminate the semitone pull from B to C",
      ],
      correctIndex: 2,
      explanation:
        "Letting the open B ring connects the harmony, while releasing it a fraction early carves out breathing space that clarifies the start of the response.",
    },
    {
      id: "answer-q08",
      page: 7,
      question:
        "In the bass-length arrangement test (keeping two-bar drums identical), what happens when you swap a short bass note at the question's end with a sustained root on the answer?",
      options: [
        "Bass note length has no audible effect as long as drums stay identical",
        "The vocal melody automatically changes pitch",
        "Both endings become half cadences",
        "You hear how the arrangement can either reinforce vocal punctuation or make the open question ending sound unexpectedly conclusive",
      ],
      correctIndex: 3,
      explanation:
        "Swapping short and sustained bass endings shows that rhythmic sustain in the rhythm section can strengthen—or contradict—the melodic openness of a question and answer.",
    },
    {
      id: "answer-q09",
      page: 8,
      question:
        "If both your question and answer phrases sound equally final, what troubleshooting fix restores the contrast between them?",
      options: [
        "Check if a long silence and full-band hard stop are overpowering the dominant; let one accompaniment voice keep moving through the question and save the full stop for the answer",
        "Add a hard stop from every instrument at the end of both phrases",
        "Change the question's chord from dominant to tonic",
        "Double the vocal volume at the end of the question",
      ],
      correctIndex: 0,
      explanation:
        "A full-band dead stop can make even a dominant chord feel final; keeping one accompaniment part moving across the question preserves forward pull until the answer earns the full stop.",
    },
    {
      id: "answer-q10",
      page: 9,
      question:
        "How can lyric structure mirror a musical question and answer even when the first line isn't phrased with a literal question mark?",
      options: [
        "By using completely unrelated rhythms and topics in the two lines",
        "By borrowing the opening speech rhythm for both lines while the second line reveals a consequence on the changed ending—treating the first as unfinished emotional business",
        "By repeating the exact same words on both lines without changing anything",
        "By ending both lines with the same rhyme and same chord",
      ],
      correctIndex: 1,
      explanation:
        "Parallel speech rhythm links the pair, while revealing a consequence on the altered ending shows that a musical question can begin as a statement with unfinished emotional business.",
    },
    {
      id: "answer-q11",
      page: 10,
      question:
        "In the delayed-answer variation, how do you stretch the suspense before the tonic arrives?",
      options: [
        "Remove the dominant chord altogether and hold C for eight bars",
        "Jump straight to the chorus without an answering phrase",
        "Insert a second, shorter question over the dominant retaining B, then let the answering phrase begin on C over F before the eventual tonic arrives",
        "End the song permanently on the first half cadence",
      ],
      correctIndex: 2,
      explanation:
        "Adding a brief second question on B over G7 and letting the melody touch C early over F lets you judge whether early melodic resolution makes the eventual tonic more poignant or less necessary.",
    },
    {
      id: "answer-q12",
      page: 8,
      question:
        "Why can a long silence paired with every instrument stopping hard undermine a half cadence on the dominant?",
      options: [
        "Because dominant chords cannot be played loudly",
        "Because silence makes the melody go flat",
        "Because hard stops only work in minor keys",
        "Because the total rhythmic halt can overpower the harmonic pull of the dominant, making the question feel just as closed as the answer",
      ],
      correctIndex: 3,
      explanation:
        "Rhythmic finality can override harmonic openness; leaving a thread of motion in one instrument keeps the dominant leaning forward into the consequent.",
    },
  ],

  sequence: [
    {
      id: "sequence-q01",
      page: 1,
      question:
        "How does a melodic sequence help a songwriter build a longer, compelling line from very little material?",
      options: [
        "Moving a recognizable idea through new starting pitches builds expectation on each entry, letting you interrupt it right where the story turns",
        "It repeats the exact same pitches on every bar until the chorus arrives",
        "It requires writing a brand-new rhythmic cell for every chord",
        "It hides the chord progression behind rapid chromatic runs",
      ],
      correctIndex: 0,
      explanation:
        "Because the ear grasps a sequential pattern quickly, each repetition generates momentum and expectation that makes a well-timed break dramatically potent.",
    },
    {
      id: "sequence-q02",
      page: 2,
      question:
        "What is the difference between a diatonic sequence and an exact chromatic transposition?",
      options: [
        "A diatonic sequence changes rhythm each bar, while chromatic transposition keeps rhythm fixed",
        "A diatonic sequence preserves scale-step counts within the key (e.g., C–E is 4 semitones, D–F is 3), while exact chromatic transposition preserves exact semitone distances",
        "A diatonic sequence only moves downward, while chromatic transposition only moves upward",
        "There is no difference in C major because all thirds span four semitones",
      ],
      correctIndex: 1,
      explanation:
        "Counting by letter names in C major makes both C–E (4 semitones) and D–F (3 semitones) thirds, so a diatonic sequence adjusts semitone size to stay inside the key.",
    },
    {
      id: "sequence-q03",
      page: 3,
      question:
        "When you sing a short cell twice, start it one step higher, pause after the first note, and hear the rest silently, what should you diagnose if your prediction misses?",
      options: [
        "Whether your guitar strings need to be replaced",
        "Which reverb preset matches the key",
        "Whether you remembered the rhythm, the leap direction, or the precise interval distance most strongly",
        "How many bars are left in the verse",
      ],
      correctIndex: 2,
      explanation:
        "Auditing a missed silent prediction pinpoints which element of the cell—rhythm, direction, or exact interval size—is anchoring your ear and which needs reinforcement.",
    },
    {
      id: "sequence-q04",
      page: 4,
      question:
        "In the C–Dm–Em–G7 sequence (C–E–D, D–F–E, E–G–F in two quarters + one half note, then holding D over G7), why does the final bar stand out?",
      options: [
        "Because the tempo doubles on G7",
        "Because D is an out-of-key chromatic note against G7",
        "Because the vocal leaps up an octave on G7",
        "Because three consecutive rises by a third make the sudden full-bar stillness on D conspicuous",
      ],
      correctIndex: 3,
      explanation:
        "Breaking three climbing cells with a single sustained whole-bar D over G7 uses contrast in motion to spotlight the cadence.",
    },
    {
      id: "sequence-q05",
      page: 5,
      question:
        "In the inverted-cell variation (E–D–C, F–E–D, G–F–E over C–Dm–Em), what creates the dual sense of motion, and how does ending G7 on B below C prepare the loop return?",
      options: [
        "Each individual group descends while the groups as a whole climb, and B sets up an upward semitone return into C",
        "Each group ascends while the overall sequence falls, and B jumps down a fifth to C",
        "Both the groups and the overall line descend, and B repeats C's root",
        "The pitches stay flat while only the chords rise",
      ],
      correctIndex: 0,
      explanation:
        "Descending three-note cells stacked on rising starting pitches create lively internal contrast, and landing on low B over G7 pulls upward by a half step back to C.",
    },
    {
      id: "sequence-q06",
      page: 6,
      question:
        "When playing C through G on the B string (frets 1, 3, 5, 6, 8), what fretboard detail should you notice, and how do you test your ear?",
      options: [
        "Every note is two frets apart; play all notes before singing",
        "Notice the one-fret half step between E (fret 5) and F (fret 6), and sing each group while touching only its starting fret",
        "Skip fret 6 completely so every third is major",
        "Play the sequence with a capo on fret 5 so no open strings ring",
      ],
      correctIndex: 1,
      explanation:
        "Seeing the narrow one-fret gap between E and F makes diatonic step sizes physical, and fretting only each group's first note tests whether you truly hear the remaining steps.",
    },
    {
      id: "sequence-q07",
      page: 7,
      question:
        "If you duplicate a C–E–D MIDI cell into the Dm bar and transpose every note up two semitones chromatically, what note clashes with Dm and how do you make it diatonic?",
      options: [
        "D clashes with Dm; raise it to D#",
        "E clashes with Dm; lower it to Eb",
        "F# clashes with Dm; lower F# to F natural while keeping the original copy muted for A/B comparison",
        "No note clashes because chromatic transposition always stays in key",
      ],
      correctIndex: 2,
      explanation:
        "Shifting C–E–D up two semitones produces D–F#–E; lowering F# to F aligns the cell with D minor's minor third while A/B comparison lets you hear that single-semitone shift.",
    },
    {
      id: "sequence-q08",
      page: 8,
      question:
        "How can you keep a melodic sequence from sounding mechanical without breaking its pitch pattern?",
      options: [
        "Give every syllable identical volume and duration",
        "Change the key signature on every repetition",
        "Remove the chord progression underneath the middle entry",
        "Lengthen the rest before the most important entry, or start gently and let later entries gain intensity",
      ],
      correctIndex: 3,
      explanation:
        "Equal weight on every syllable makes sequences feel robotic; shaping breath spacing before a key entry or building dynamic intensity adds human phrasing while keeping the pitch pattern intact.",
    },
    {
      id: "sequence-q09",
      page: 9,
      question:
        "How can you pair a three-step sequence plus a sustained final bar with a lyric about a single event?",
      options: [
        "Fit three observations moving from a distant detail to close to the speaker into the three cells, then use the sustained final bar for a word admitting what the speaker has been avoiding",
        "Repeat the exact same five-word sentence four times identically",
        "Describe three completely unrelated stories in the first three bars",
        "Put the main confession in bar one and fill bars two through four with distant details",
      ],
      correctIndex: 0,
      explanation:
        "Zooming in from distant details to personal proximity across the three sequential cells builds narrative pressure that breaks open on the sustained admission.",
    },
    {
      id: "sequence-q10",
      page: 10,
      question:
        "What happens when you set ascending sequential cells over a descending bass line like C, G/B, Am, and G7?",
      options: [
        "The melody and bass move in parallel octaves",
        "Contrary motion between rising melody and falling bass creates changing harmonic intervals, letting you decide which clashes earn extra time and which need a nearby chord tone",
        "Every sustained note automatically becomes a root",
        "The sequence stops being recognizable to the listener",
      ],
      correctIndex: 1,
      explanation:
        "Running ascending cells against a descending bass creates rich contrary motion where inspecting each sustained note against its new bass reveals intentional friction vs. spots to adjust.",
    },
    {
      id: "sequence-q11",
      page: 2,
      question:
        "Why are C to E and D to F both called thirds in C major even though they contain different numbers of semitones?",
      options: [
        "Because they both take three beats to sing",
        "Because they share the same top note",
        "Because both span three letter names in the scale (C–D–E and D–E–F), with C–E spanning 4 semitones and D–F spanning 3",
        "Because chromatic transposition ignores letter names",
      ],
      correctIndex: 2,
      explanation:
        "Scale-step interval names count letter names inclusively, so a diatonic sequence preserves 'a third' even as its exact semitone width shifts between major (4) and minor (3).",
    },
    {
      id: "sequence-q12",
      page: 8,
      question:
        "When testing ways to humanize a mechanical-sounding sequence, why should you compare your dynamic or spacing adjustment against the even version first?",
      options: [
        "To confirm that the tempo actually sped up",
        "To verify that all pitches were transposed chromatically",
        "Because you should always apply both changes at maximum intensity",
        "So you can judge clearly and choose one focused source of motion rather than over-complicating the phrase",
      ],
      correctIndex: 3,
      explanation:
        "A/B testing against the neutral version lets you hear whether a lengthened rest or rising intensity gives the cleanest sense of forward motion.",
    },
  ],

  chorus: [
    {
      id: "chorus-q01",
      page: 1,
      question:
        "Before decorating later repetitions of a chorus title hook, what decision should you make first?",
      options: [
        "Decide which signature feature—such as a held vowel over a change, a clipped syllable pair, or a distinctive pickup—must survive every pass",
        "Add harmonies and guitar doubles to every single word",
        "Change the lyric words of the title on each repetition",
        "Transpose the chorus up a whole step on the second repeat",
      ],
      correctIndex: 0,
      explanation:
        "Identifying the core fingerprint that makes the title hook recognizable ensures later embellishments add excitement without erasing what listeners anticipate.",
    },
    {
      id: "chorus-q02",
      page: 2,
      question:
        "How do a refrain, a chorus, and a hook relate to one another?",
      options: [
        "They are strict synonyms that can never overlap",
        "A refrain is a recurring line, a chorus is a returning section that may contain several lines including that refrain, and a hook is any especially memorable feature—all three can overlap",
        "A chorus has only one line, while a refrain is always an instrumental solo",
        "A hook only refers to a guitar riff, never a vocal title",
      ],
      correctIndex: 1,
      explanation:
        "The three terms describe different scopes—line, section, and memorable gesture—and they converge when a title refrain's rhythm acts as the chorus's signature hook.",
    },
    {
      id: "chorus-q03",
      page: 3,
      question:
        "After putting your instrument down and spending a minute describing the verse scene, why should you sing the chorus back from memory without checking your recording?",
      options: [
        "To prove you have perfect pitch",
        "To make sure you forget the verse completely",
        "Because if you consistently simplify an elaborate turn from memory, that remembered version deserves a fair audition as a stronger hook",
        "To practice improvising an unrelated bridge",
      ],
      correctIndex: 2,
      explanation:
        "Unprompted recall after a brief distraction filters out ornamental clutter and reveals the contours and rhythms that naturally stick in a listener's memory.",
    },
    {
      id: "chorus-q04",
      page: 4,
      question:
        "In the six-bar chorus sketch (F–G two beats each, then Am, C/E, F, G, C four beats each), how do the two title placements differ harmonically?",
      options: [
        "Both title statements land on C major",
        "The first lands on F and the second lands on G",
        "The first lands on C/E and the second lands on Am",
        "The first title crosses F–G into Am, while after a reply over C/E and F, the second crosses G into C",
      ],
      correctIndex: 3,
      explanation:
        "Landing the first title on Am and the second on C gives the exact same title hook two contrasting harmonic destinations—open/minor first, resolved/major second.",
    },
    {
      id: "chorus-q05",
      page: 5,
      question:
        "When expanding that six-bar sketch to an eight-bar chorus with three title statements, how does placing the repeated opening pair at the very end differ from placing it before the final G–C?",
      options: [
        "Ending with the repeated opening pair lands on Am to leave a door open, whereas placing it before the last G and C keeps the closing C as a firmer destination",
        "Both placements end on C major with identical closure",
        "Placing it before G–C removes the third title statement",
        "Ending on Am makes the chorus sound more resolved than ending on C",
      ],
      correctIndex: 0,
      explanation:
        "Where you insert the extra two bars determines whether the eight-bar chorus finishes with Am's open-ended lift or C's grounded finality.",
    },
    {
      id: "chorus-q06",
      page: 6,
      question:
        "When you speak the title into your palm to feel where the strongest vowel starts relative to its consonant, how do you prevent swallowing the word on a chosen beat?",
      options: [
        "Drop the opening consonant completely when singing",
        "Start the consonant a fraction early so the strongest vowel lands squarely on the chosen beat",
        "Delay the entire word by a full beat",
        "Sing the consonant louder than the vowel",
      ],
      correctIndex: 1,
      explanation:
        "Placing the initial consonant slightly ahead of the beat allows the open vowel to strike right on the rhythmic target, keeping the title punchy and clear.",
    },
    {
      id: "chorus-q07",
      page: 7,
      question:
        "In the three-statement layering plan (first title nearly alone over bass, second doubled by guitar on the last two notes, third with lower harmony on the long vowel), why should you mute the doubles once?",
      options: [
        "Because vocal harmonies should never appear in a final mix",
        "To make the chorus quieter than the verse",
        "To verify that the underlying title rhythm stays easy to follow even when the extra parts disappear",
        "To check whether the bass guitar is in tune",
      ],
      correctIndex: 2,
      explanation:
        "Arrangement layers should heighten an already sturdy hook; muting the doubles confirms the core vocal rhythm stands solidly on its own.",
    },
    {
      id: "chorus-q08",
      page: 8,
      question:
        "If three title repeats blur together because every one follows a busy fill immediately, what troubleshooting fix helps the familiar phrase register clearly on return?",
      options: [
        "Add an even busier drum fill before the third repeat",
        "Sing all three repeats louder without changing the fills",
        "Speed up the chorus tempo by 8 BPM",
        "Remove the fill before the second statement or leave one beat of silence at the end of the contrasting line",
      ],
      correctIndex: 3,
      explanation:
        "How you prepare a hook's entrance often determines how clearly it lands; clearing a busy fill or opening a one-beat breath frames the returning title.",
    },
    {
      id: "chorus-q09",
      page: 9,
      question:
        "How can you create lyrical development across repeated chorus titles without changing a single word or pitch of the title itself?",
      options: [
        "Write a line between title statements that gives new evidence about the title's meaning, so the identical returning words land with a shifted perspective",
        "Sing the title in a different language on the second pass",
        "Remove the contrasting line so the title repeats back-to-back",
        "Change the melody of the title completely every time",
      ],
      correctIndex: 0,
      explanation:
        "Reframing the story between identical title statements delivers lyrical growth while keeping the sing-along hook completely intact for the listener.",
    },
    {
      id: "chorus-q10",
      page: 10,
      question:
        "In the final A/B chorus experiment, what two climax variations do you record at comparable levels, and how do you choose between them?",
      options: [
        "Whispering the last title versus shouting it; pick whichever is louder",
        "Climbing a third above the previous landing on the last title versus keeping the pitch while moving the bass underneath; use tomorrow's unprompted recall to pick",
        "Cutting the chorus in half versus doubling its length; pick whichever is shorter",
        "Changing the lyrics versus changing the drum kit; pick whichever has more tracks",
      ],
      correctIndex: 1,
      explanation:
        "Comparing a melodic climb against a bass-movement reharmonization at matched volume—and checking which version sticks unprompted the next day—reveals which change truly joined the hook.",
    },
    {
      id: "chorus-q11",
      page: 7,
      question:
        "Why does the layering exercise double only the last two notes of the second title with guitar rather than doubling the entire phrase?",
      options: [
        "Because guitarists cannot play more than two notes in a bar",
        "Because the first half of the title should be muted",
        "It builds progressive lift toward the third statement without overcrowding the vocal early",
        "To change the chord progression on the second title",
      ],
      correctIndex: 2,
      explanation:
        "Graduating from bare voice + bass to a partial two-note guitar double and then a lower harmony on the long vowel gives each title return a distinct sense of growth.",
    },
    {
      id: "chorus-q12",
      page: 4,
      question:
        "In the six-bar F–G–Am–C/E–F–G–C chorus layout, what role does the line over C/E and F play?",
      options: [
        "It is an instrumental drum solo",
        "It repeats the title a third time immediately",
        "It modulates the song into E minor",
        "It serves as a contrasting reply between the first title landing on Am and the second title landing on C",
      ],
      correctIndex: 3,
      explanation:
        "Separating the two title statements with a reply over C/E and F gives the first hook room to breathe and sets up the stronger return into C.",
    },
  ],

  elastic: [
    {
      id: "elastic-q01",
      page: 1,
      question:
        "What makes a delayed vocal entrance feel like expressive elastic phrasing rather than a timing mistake?",
      options: [
        "The band marks a steady arrival so the listener hears the distance, and a following vocal note lands firmly with the band to confirm the delay was intentional",
        "The entire band slows down to wait for the singer on every bar",
        "Every single note in the song is pushed late by the exact same amount",
        "The singer avoids ever aligning with the band's downbeats",
      ],
      correctIndex: 0,
      explanation:
        "Elastic phrasing relies on a shared pulse: contrasting a late approach against a steady band—and then reuniting firmly on a later beat—frames the stretch as a musical sentence.",
    },
    {
      id: "elastic-q02",
      page: 2,
      question:
        "In straight 4/4, delaying an attack by an eighth note moves it from beat 1 to the 'and' of 1. Why must you also track the note's release?",
      options: [
        "Because releases are only relevant on guitar, not vocals",
        "Because moving both the start and the release shifts the entire phrase later instead of genuinely stretching or compressing that note",
        "Because delaying a release automatically changes the time signature",
        "Because every note must end strictly on beat four",
      ],
      correctIndex: 1,
      explanation:
        "Tracking where the note releases determines whether you are shortening/stretching one target pitch within the bar or accidentally sliding the whole phrase off the grid.",
    },
    {
      id: "elastic-q03",
      page: 3,
      question:
        "When marking beats 2 and 4 with your hand, stopping your hum before a chord change, and waiting until the bass has spoken, what boundary are you listening for?",
      options: [
        "The exact pitch of the bass guitar's lowest string",
        "How fast you can tap beats two and four without rushing",
        "How late you can enter before the melody stops feeling connected and starts sounding like a separate response",
        "Whether the chord is major or minor",
      ],
      correctIndex: 2,
      explanation:
        "Testing how far past the bass attack you can wait reveals the sweet spot between connected elastic lean and an entirely separate answering phrase.",
    },
    {
      id: "elastic-q04",
      page: 4,
      question:
        "In the baseline Em9–Cmaj7–G–D exercise, how does the melody cross from Em9 into Cmaj7?",
      options: [
        "It rests through Em9 and enters on G over Cmaj7",
        "It holds E across both Em9 and Cmaj7 without moving",
        "It descends from A to E over Em9 and lands on F# over Cmaj7",
        "It sings E, F#, and G on beats 2, 3, and 4 of Em9, lands on A on beat 1 of Cmaj7, holds A until beat 3, and settles to G",
      ],
      correctIndex: 3,
      explanation:
        "Establishing this square downbeat arrival on A (beat 1 of Cmaj7) and its beat-3 resolution to G gives you a clean baseline before stretching A's entrance.",
    },
    {
      id: "elastic-q05",
      page: 5,
      question:
        "When you move A from beat 1 to the 'and' of 1 over Cmaj7 while extending the previous G across the barline and keeping the return to G on beat 3, how long does A now last?",
      options: [
        "One and a half beats",
        "Two full beats",
        "Three full beats",
        "Half a beat",
      ],
      correctIndex: 0,
      explanation:
        "Entering on the 'and' of 1 and still resolving back to G on beat 3 trims A from two beats to a beat and a half while keeping the reunion on beat 3 locked in.",
    },
    {
      id: "elastic-q06",
      page: 5,
      question:
        "In that same Cmaj7 bar, what happens if you delay A even further until beat 2 while keeping the return to G on beat 3?",
      options: [
        "The phrase returns to feeling completely square on the grid",
        "It creates a much stronger delay and dramatic pull before reuniting on beat 3",
        "It requires dropping Cmaj7 from the progression",
        "A now lasts three beats",
      ],
      correctIndex: 1,
      explanation:
        "Waiting all the way until beat 2 dramatically heightens the tension against the Cmaj7 arrival before the line reconnects on beat 3.",
    },
    {
      id: "elastic-q07",
      page: 6,
      question:
        "With an even guitar pattern where your thumb marks each quarter note, how should you practice placing a delayed peak word cleanly?",
      options: [
        "Stop using your thumb whenever the vocal delays",
        "Sing the peak word first without any pulse, then guess where the guitar fits",
        "Speak the peak word on the thumb attack versus between two thumb attacks, then sing both—taking a breath before the climb so the delayed peak starts cleanly",
        "Speed up the thumb pattern during the delayed word",
      ],
      correctIndex: 2,
      explanation:
        "Contrasting on-thumb vs. between-thumb spoken delivery—and grabbing a breath before the climb—gives the delayed sung peak crisp, confident articulation.",
    },
    {
      id: "elastic-q08",
      page: 7,
      question:
        "Why should you audition an eighth-note MIDI delay both beside a simple click pulse and against the full chords?",
      options: [
        "Because MIDI grids cannot display eighth notes when chords are active",
        "Because chords automatically quantize vocal tracks back to beat one",
        "To make sure the click track stays louder than the vocal in the final mix",
        "Because a delay that sounds dramatic against a bare click can sound gentle when a chord pad enters gradually",
      ],
      correctIndex: 3,
      explanation:
        "Soft-attack accompaniment like a gradual pad cushions timing contrast, so testing against both a stark click and the actual chords ensures the delay reads at the intended intensity.",
    },
    {
      id: "elastic-q09",
      page: 8,
      question:
        "What goes wrong if you drag an entire vocal region later to create elastic phrasing, and how should you fix it?",
      options: [
        "Dragging the whole region shifts the groove-establishing lines too; restore the first three lines, move only the target attack, and check the next two note starts for a reliable point of reunion",
        "Dragging the whole region changes the vocal pitch; transpose it back down",
        "Dragging the whole region is preferred because every line should sound late",
        "Fix it by dragging the drums and bass later by the same amount",
      ],
      correctIndex: 0,
      explanation:
        "Elasticity only registers against established groove; keeping the setup lines locked, nudging only the target attack, and verifying a firm reunion point makes the stretch intelligible.",
    },
    {
      id: "elastic-q10",
      page: 9,
      question:
        "How does delaying only the stressed vowel of a word the narrator struggles to say affect a listener, even when the melody uses familiar pitches?",
      options: [
        "It makes the word blend into the background unnoticed",
        "It keeps preceding words conversational while making the listener wait for that specific piece of emotional information",
        "It forces the melody to modulate into a new key",
        "It sounds identical to delaying an unimportant filler word",
      ],
      correctIndex: 1,
      explanation:
        "Holding back just the stressed vowel of a loaded word—while keeping the setup natural—uses timing alone to spotlight reluctance and weight.",
    },
    {
      id: "elastic-q11",
      page: 10,
      question:
        "When the guitar anticipates the next harmony an eighth note early while the voice enters an eighth note late, how do the two parts interact around the downbeat?",
      options: [
        "Both parts strike beat one together for maximum punch",
        "They erase the chord change completely",
        "They frame the downbeat from opposite sides—which you should keep only if you can still tap the underlying pulse effortlessly",
        "They require the bass to stop playing for the entire chorus",
      ],
      correctIndex: 2,
      explanation:
        "An early guitar anticipation and a late vocal entrance bracket beat one from opposite sides; comparing with a bass squarely on one verifies whether the pulse stays clear and effortless.",
    },
    {
      id: "elastic-q12",
      page: 8,
      question:
        "Why is having one reliable point of reunion in the next two note starts after a delayed attack so important?",
      options: [
        "It prevents the MIDI clip from looping",
        "It guarantees the vocal melody stays on a single pitch",
        "It removes all syncopation from the rest of the verse",
        "It confirms to the listener that the stretch was an intentional phrasing gesture rather than losing the beat",
      ],
      correctIndex: 3,
      explanation:
        "Rejoining the steady pulse right after a delayed attack turns rhythmic tension into a coherent, expressive musical gesture.",
    },
  ],
};
