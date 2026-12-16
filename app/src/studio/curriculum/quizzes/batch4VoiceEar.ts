import type { QuizQuestion } from "./types.ts";

export const QUIZZES_VOICE_EAR: Record<string, QuizQuestion[]> = {
  "pitch": [
    {
      "id": "pitch-q01",
      "page": 1,
      "question": "Why does singing a short phrase add an extra challenge beyond matching a single isolated pitch?",
      "options": [
        "The human voice cannot hold pitch accurately for more than one beat at a time.",
        "Every two-note phrase requires switching between chest voice and falsetto.",
        "You must imagine the next note internally while the current note is still sounding.",
        "Short phrases always modulate to a new key on the second note."
      ],
      "correctIndex": 2,
      "explanation": "Matching one pitch combines listening, remembering, and producing sound, while a short phrase also requires audiating the next pitch before leaving the current one. Starting with two close notes lets you focus cleanly on that transition."
    },
    {
      "id": "pitch-q02",
      "page": 2,
      "question": "How does matching a piano reference in a different octave affect your vocal exercise?",
      "options": [
        "It preserves the note name and tune while placing the phrase in a comfortable register.",
        "It changes the note name and turns the melody into a different harmony part.",
        "It eliminates timbre differences so your voice sounds identical to the piano.",
        "It forces you to re-tune the accompaniment down by two semitones."
      ],
      "correctIndex": 0,
      "explanation": "An octave changes perceived pitch height while retaining the same note name. Singing in a comfortable octave preserves the melody without straining your voice, even though vocal timbre differs from a piano."
    },
    {
      "id": "pitch-q03",
      "page": 2,
      "question": "What distinguishes a sung vowel from a piano playing the exact same pitch?",
      "options": [
        "Octave displacement",
        "Harmonic progression",
        "Dynamic decay",
        "Timbre"
      ],
      "correctIndex": 3,
      "explanation": "Pitch is the perceived height of a sound, whereas timbre is the tonal color that lets your ear distinguish a sung vowel from a piano sounding the same note."
    },
    {
      "id": "pitch-q04",
      "page": 3,
      "question": "When practicing with a decaying piano note, why should you listen separately for your starting pitch and the pitch you settle on?",
      "options": [
        "Because the piano goes flat as its strings stop vibrating.",
        "Because your initial entry and your settled sustain can tell two different stories about accuracy.",
        "Because only the settled pitch matters when singing with an accompaniment.",
        "Because starting slightly sharp is required to match piano timbre."
      ],
      "correctIndex": 1,
      "explanation": "Hearing the piano decay, imagining your voice entering where it ends, and checking both the attack and the settled pitch reveals whether you hit the target immediately or drifted into it afterward."
    },
    {
      "id": "pitch-q05",
      "page": 4,
      "question": "Over G, C, and D, you sing G then A during the G bar and return to G over C (leaving D instrumental). Why does that final G feel settled?",
      "options": [
        "G becomes the fifth of the C chord, letting the phrase settle while the accompaniment continues.",
        "G is the major third of C, creating a leading-tone resolution.",
        "G acts as a non-chord pedal that clashes until D arrives.",
        "Leaving the D bar silent erases the listener's sense of the G chord."
      ],
      "correctIndex": 0,
      "explanation": "Returning to G over the C chord turns that pitch into the fifth of C, giving the short vocal phrase a stable harmonic resting place while the backing moves on to D."
    },
    {
      "id": "pitch-q06",
      "page": 5,
      "question": "When transposing the G–A–G exercise down two semitones to F–G–F over F, B flat, and C, what should you keep constant to make a fair comparison?",
      "options": [
        "Double the tempo on the lower version so the breath lasts through the C chord.",
        "Sing the lower version louder to compensate for reduced resonance.",
        "Keep both versions at the same quiet volume to hear whether the starting note or the upward step drives the difference.",
        "Replace the upward whole step with a half step so the throat feels identical."
      ],
      "correctIndex": 2,
      "explanation": "Singing both keys at the same quiet volume isolates how pitch placement affects your voice, helping you notice whether the starting note or the upward step accounts for most of the change."
    },
    {
      "id": "pitch-q07",
      "page": 6,
      "question": "What is the recommended way to locate a repeatable starting pitch and practice safely on guitar?",
      "options": [
        "Push to the top of your range on an open 'ah' vowel and repeat without pausing.",
        "Use a gentle hum or easy spoken 'mm', find its neighbor on guitar, echo both on a comfortable vowel, and stop if singing hurts.",
        "Strum full barre chords loudly until your voice locks onto the highest string.",
        "Hold each vowel until you run out of air to build pitch stamina."
      ],
      "correctIndex": 1,
      "explanation": "Starting with a gentle hum or easy 'mm' anchors a relaxed, repeatable pitch, echoing its guitar neighbor with full pauses keeps your ear fresh, and stopping at any discomfort protects your voice."
    },
    {
      "id": "pitch-q08",
      "page": 7,
      "question": "Why should you avoid adding effects like heavy reverb when recording your vocal pitch-matching attempts against a reference track?",
      "options": [
        "Effects shift the digital sample rate and detune the vocal track.",
        "Effects prevent you from recording the vocal on its own separate track.",
        "Effects mute the count-in before the reference instrument drops out.",
        "Effects can obscure the beginning of each note, making it harder to judge your true entry pitch."
      ],
      "correctIndex": 3,
      "explanation": "Keeping the recording dry on its own track lets you clearly hear the onset of every note so you can compare your first and later takes accurately against the same reference."
    },
    {
      "id": "pitch-q09",
      "page": 8,
      "question": "If a dense chord keeps pulling you onto the wrong chord tone, what is the best diagnostic sequence?",
      "options": [
        "Sing louder over the full chord until your target note overpowers the backing.",
        "Switch immediately to a different key where the chord has fewer notes.",
        "Mute the accompaniment, play only the intended note pair, then restore the bass first and the full chord afterward.",
        "Double-track the vocal so the two takes average out to the target pitch."
      ],
      "correctIndex": 2,
      "explanation": "Stripping back to the target pair and rebuilding from the bass upward lets you hear exactly which added chord tone begins pulling your voice off course."
    },
    {
      "id": "pitch-q10",
      "page": 8,
      "question": "Why can a dense chord cause a singer to repeatedly miss a target pitch even when they are singing in tune with the harmony?",
      "options": [
        "Dense chords make octaves impossible to distinguish from fifths.",
        "Dense chords contain multiple convincing chord tones that the ear can latch onto instead of the intended melody note.",
        "Dense chords always remove the root from the bass register.",
        "Dense chords force the singer to change vowels on every beat."
      ],
      "correctIndex": 1,
      "explanation": "Because a rich voicing offers several harmonically valid pitches, your ear can convincingly copy a neighboring chord tone rather than the specific target note."
    },
    {
      "id": "pitch-q11",
      "page": 9,
      "question": "How should you test an everyday two-syllable word on your two-note phrase?",
      "options": [
        "Put both syllables on the upper neighbor so the stress disappears.",
        "Stretch the unstressed syllable across the entire bar to smooth out the speech rhythm.",
        "Reverse the syllables of the word so the consonants land on the downbeat.",
        "Try placing the stronger syllable on the settled pitch and then on the upper neighbor, choosing whichever feels closest to natural speech."
      ],
      "correctIndex": 3,
      "explanation": "Testing the stressed syllable on both the settled pitch and the upper neighbor—then adding a second short word for the return—shows which melodic contour matches natural spoken emphasis."
    },
    {
      "id": "pitch-q12",
      "page": 10,
      "question": "After inserting a silent bar between the reference and your sung phrase, when is a small change in timing worth keeping?",
      "options": [
        "Whenever it improves the natural emphasis of the words.",
        "Whenever it lets you skip the silent bar completely.",
        "Whenever it hides an uncertain starting pitch.",
        "Whenever it matches the metronome grid more strictly than your spoken rhythm."
      ],
      "correctIndex": 0,
      "explanation": "Comparing your delayed, remembered version against an immediate echo tests pitch retention while also revealing slight timing shifts that can make the lyric's natural emphasis land better."
    }
  ],
  "echo": [
    {
      "id": "echo-q01",
      "page": 1,
      "question": "Why is the brief span of silence after a reference pitch stops valuable for ear training?",
      "options": [
        "It gives the accompaniment time to fade into a different chord.",
        "It lets you practice imagining the pitch's continuation and entering from memory rather than leaning on a live sound.",
        "It guarantees that your first sung sound will automatically match your intention.",
        "It replaces the need to record and review your vocal takes."
      ],
      "correctIndex": 1,
      "explanation": "A pitch stays vivid briefly after its source disappears, turning that silence into active practice space where you imagine the continuation and then verify with a recording whether your entry matched your intention."
    },
    {
      "id": "echo-q02",
      "page": 2,
      "question": "What is the difference between a note's onset and its sustain when evaluating an echo exercise?",
      "options": [
        "Onset is the volume level, while sustain is the vowel choice.",
        "Onset only applies to instruments, while sustain only applies to singers.",
        "Onset is heard internally during audiation, while sustain is sung aloud.",
        "Onset is the beginning of the note and sustain is what follows; scoring them separately catches scooping up from below."
      ],
      "correctIndex": 3,
      "explanation": "A singer can audiate a target pitch accurately yet enter from slightly below before correcting. Scoring the onset and the held sustain separately exposes whether your attack actually lands on target."
    },
    {
      "id": "echo-q03",
      "page": 2,
      "question": "What does the term 'audiation' mean in this lesson?",
      "options": [
        "Hearing music internally when the actual sound is absent.",
        "Recording five vocal replies on separate tracks for comparison.",
        "Adjusting headphone bleed so the guide track stays audible.",
        "Singing softly along with a plucked guitar string before damping it."
      ],
      "correctIndex": 0,
      "explanation": "Audiation is the skill of hearing music internally in silence—essential for holding a reference pitch in mind across a gap before you sing."
    },
    {
      "id": "echo-q04",
      "page": 3,
      "question": "Why does the lesson ask you to damp a plucked string, imagine its continuation, and then repeat the same pitch on a different instrument sound?",
      "options": [
        "To train your ear to remember the brightness and texture of the first guitar string.",
        "To verify that different instruments use different tuning standards.",
        "To test whether you are remembering the pitch itself or mainly the brightness and texture of the original attack.",
        "To make the silence shorter so the pitch cannot fade."
      ],
      "correctIndex": 2,
      "explanation": "Changing timbre at the same pitch reveals whether your memory is anchored to true pitch height rather than merely recalling the bright attack or color of a single instrument."
    },
    {
      "id": "echo-q05",
      "page": 4,
      "question": "In the eight-beat C-chord echo drill (E on beat 1 echoed on beat 3, then E on beat 1 answered on beat 4), why might you mute the sustained chord during the gaps?",
      "options": [
        "Because C major clashes with E on beat 4.",
        "Because muting the chord forces you to sing a G instead of E.",
        "Because eight beats is too long for a chord to stay in tune.",
        "Because a sustained C chord contains E and can give away the target pitch during the silence."
      ],
      "correctIndex": 3,
      "explanation": "Since E is the major third of C, letting the C chord ring across the gap supplies the answer continuously instead of testing pure pitch recall."
    },
    {
      "id": "echo-q06",
      "page": 5,
      "question": "When you hear E then G as even quarter notes, wait two beats, and answer with a short E and a long G, what are you checking?",
      "options": [
        "Whether the C harmony turns into a minor chord under the longer G.",
        "Whether changing the rhythm of your reply also alters your estimate of the pitch distance between E and G.",
        "Whether singing faster eliminates the need for a two-beat rest.",
        "Whether G is easier to audiate than E in every octave."
      ],
      "correctIndex": 1,
      "explanation": "Altering the durations in your echo tests whether rhythmic changes distort your sense of the interval distance between the two remembered pitches."
    },
    {
      "id": "echo-q07",
      "page": 6,
      "question": "During the single-fret guitar echo exercise, what should you do if you find yourself reaching or straining for the note?",
      "options": [
        "Quietly hum along while the string rings so you do not lose it.",
        "Switch from a soft 'oo' to a loud shouted vowel.",
        "Move the exercise into an easier octave.",
        "Hold the note twice as long until the throat relaxes."
      ],
      "correctIndex": 2,
      "explanation": "You should wait in silence without humming along, enter briefly on a soft 'oo', and move the exercise to a more comfortable octave whenever you feel yourself reaching."
    },
    {
      "id": "echo-q08",
      "page": 7,
      "question": "Why are closed headphones recommended when recording five spaced vocal replies against a reference clip?",
      "options": [
        "They prevent the guide track from bleeding into the microphone and disguising the true start of your reply.",
        "They add natural room reverb that blends your voice with the guide.",
        "They automatically mute the reference track during playback.",
        "They let you record all five replies on the same track as the guide."
      ],
      "correctIndex": 0,
      "explanation": "Headphone bleed can leak the guide into your vocal track and mask your actual onset, making it hard to tell on solo playback whether you entered cleanly on pitch."
    },
    {
      "id": "echo-q09",
      "page": 8,
      "question": "How can a long reverb tail on the guide track undermine an echo recall test?",
      "options": [
        "It shifts the guide pitch downward by a half step.",
        "It keeps the pitch ringing through the gap, turning a memory test into an easier live pitch-matching exercise.",
        "It makes it impossible to compare five replies with the same gap.",
        "It mutes the vocal track during silent bars."
      ],
      "correctIndex": 1,
      "explanation": "A lingering reverb or delay tail fills the intended silence with the reference pitch; shortening the guide, removing delay, and checking the silence with the voice muted ensures a real recall test."
    },
    {
      "id": "echo-q10",
      "page": 8,
      "question": "Before drawing conclusions about your pitch memory in the five-call recording exercise, what check should you perform?",
      "options": [
        "Shorten each consecutive gap by one beat until there is no rest left.",
        "Add chorus to the guide track so the pitch center sounds wider.",
        "Judge your memory solely from the first of the five attempts.",
        "Check the silence with the voice track muted and compare five replies using the same gap."
      ],
      "correctIndex": 3,
      "explanation": "Verifying that the gaps are genuinely silent and comparing five consistent attempts prevents a single lucky guess or hidden guide tail from skewing your assessment."
    },
    {
      "id": "echo-q11",
      "page": 9,
      "question": "In the two-bar call-and-response exercise using two reliable pitches, what makes the two lines feel connected across a two-beat silence?",
      "options": [
        "Starting the answer on the call's last note while changing the syllable count.",
        "Keeping the exact same syllable count in both lines.",
        "Jumping an octave higher on the first syllable of the reply.",
        "Repeating the call's opening chord on every beat of the silence."
      ],
      "correctIndex": 0,
      "explanation": "Beginning the reply on the final pitch of the call creates a shared entry anchor that links both phrases across silence, even when the lyric's syllable count changes."
    },
    {
      "id": "echo-q12",
      "page": 10,
      "question": "If a quiet drum pickup right before your answer steadies your timing but distracts you from the remembered pitch, what adjustment should you try?",
      "options": [
        "Make the drum pickup louder so it locks in the downbeat.",
        "Replace the drum pickup with a sustained chord that includes the target pitch.",
        "Move the drum pickup earlier so the last beat before your entrance stays clear.",
        "Remove the whole-bar gap and echo immediately after the call."
      ],
      "correctIndex": 2,
      "explanation": "Shifting the pickup earlier preserves a rhythmic cue while leaving the final beat quiet so your internal pitch image stays undisturbed right before you sing."
    }
  ],
  "relative": [
    {
      "id": "relative-q01",
      "page": 1,
      "question": "How does thinking of a melody as a 'map of distances from home' help you move a song into a new key?",
      "options": [
        "You memorize every absolute letter name in all twelve keys before singing.",
        "You keep the same vocal pitches and only transpose the guitar chords.",
        "You replace every whole step with a half step whenever the key changes.",
        "You find the new tonic starting point and reproduce the exact same internal distances relative to it."
      ],
      "correctIndex": 3,
      "explanation": "Once your ear accepts a tonic, every neighboring note has a felt relationship to home; transposing simply means setting a new starting point and keeping those same scale-degree distances intact."
    },
    {
      "id": "relative-q02",
      "page": 2,
      "question": "In a major key, how do scale degrees 1 (tonic), 2 (supertonic), and 3 (mediant) relate to each other?",
      "options": [
        "Degrees 1 and 2 are a half step apart, while 2 and 3 are a whole step apart.",
        "Each adjacent pair is a whole step apart; 1 and 3 belong to the tonic triad, while 2 sits between them and can lead either way.",
        "All three belong to the tonic triad and feel equally settled.",
        "Degree 3 is the most unstable note and always resolves down to 1 by skipping 2."
      ],
      "correctIndex": 1,
      "explanation": "In major, 1–2 and 2–3 are both whole steps; tonic (1) and mediant (3) anchor the tonic triad, while supertonic (2) sits in between with motion available in either direction."
    },
    {
      "id": "relative-q03",
      "page": 3,
      "question": "After letting a major chord fade, humming its tonic, and stepping up to degree 2 and pausing, what should you do before checking on guitar?",
      "options": [
        "Immediately play the entire major scale on guitar to verify your tuning.",
        "Hold degree 2 until it starts sounding like the new tonic.",
        "Listen for both the pull back down to 1 and the invitation to climb to 3, and follow both instincts vocally first.",
        "Jump down an octave so you do not hear any melodic pull."
      ],
      "correctIndex": 2,
      "explanation": "Pausing on degree 2 lets you feel its dual tendency—returning to home or climbing onward—and testing both paths with your voice before checking on guitar trains active relative pitch."
    },
    {
      "id": "relative-q04",
      "page": 4,
      "question": "Over C, F, G7, and C, you sing C–D–E, sustain C over F, hold D over G7, and return to C (degrees 1–2–3, 1, 2, 1). What harmonic insight does sustaining C over F highlight?",
      "options": [
        "The same tonic pitch C belongs comfortably to both the C and F chords.",
        "C becomes an unresolved dissonance over F that must jump to E.",
        "The key has briefly modulated to F major on the second bar.",
        "D is the only note that fits both C and G7."
      ],
      "correctIndex": 0,
      "explanation": "Scale degree 1 (C) acts as the root of C major and the fifth of F major, showing how a single scale degree can stay anchored comfortably across two different chords."
    },
    {
      "id": "relative-q05",
      "page": 5,
      "question": "When you raise the C–F–G7–C exercise two semitones to D, G, A7, D and then move it to G, C, D7, G, what do the opening 1–2–3 notes become?",
      "options": [
        "D–E–F natural, and then G–A–B flat",
        "D–E–F sharp, and then G–A–B",
        "E–F sharp–G sharp, and then A–B–C sharp",
        "D–F–G, and then G–B–C"
      ],
      "correctIndex": 1,
      "explanation": "Preserving the two whole steps of degrees 1–2–3 yields D–E–F sharp in D major and G–A–B in G major, allowing you to compare how each starting pitch feels with identical rhythm."
    },
    {
      "id": "relative-q06",
      "page": 6,
      "question": "Using the guitar's B string to measure the 1–2–3 pattern, which frets give C–D–E and D–E–F sharp?",
      "options": [
        "Frets 1, 2, 4 for C–D–E, and frets 3, 4, 6 for D–E–F sharp.",
        "Open string, fret 2, fret 3 for C–D–E, and frets 2, 4, 5 for D–E–F sharp.",
        "Frets 2, 4, 6 for C–D–E, and frets 5, 7, 9 for D–E–F sharp.",
        "Frets 1, 3, 5 for C–D–E, and frets 3, 5, 7 for D–E–F sharp."
      ],
      "correctIndex": 3,
      "explanation": "On the B string, two-fret (whole-step) spacing places C–D–E on frets 1–3–5 and shifts the exact same physical shape up two frets to 3–5–7 for D–E–F sharp."
    },
    {
      "id": "relative-q07",
      "page": 6,
      "question": "When shifting the 1–2–3 pattern up the B string to a new key, in what order should you sing and play?",
      "options": [
        "Sing each new position first before playing it on the string to verify.",
        "Play the three frets twice, then hum only the middle note.",
        "Play the guitar louder than your voice so the fret guides you.",
        "Only play the highest fret and guess the lower two."
      ],
      "correctIndex": 0,
      "explanation": "Singing each new position before fretting it forces your ear to map the relative distances internally instead of passively copying the guitar."
    },
    {
      "id": "relative-q08",
      "page": 7,
      "question": "In the three-key recording drill with identical tempos and degree numbers written above syllables, when should you unmute the transposed melody guide?",
      "options": [
        "Keep it unmuted during all three vocal takes so you never miss a note.",
        "Unmute it only on the first key and delete it for the remaining two.",
        "Leave it muted while you sing each key, then restore the correctly transposed guide afterward to check the least predictable pitches.",
        "Leave it in the original key while singing the transposed keys."
      ],
      "correctIndex": 2,
      "explanation": "Singing with the melody guide muted tests genuine relative-pitch control, and bringing back the transposed guide afterward pinpoints exactly which degrees felt least predictable."
    },
    {
      "id": "relative-q09",
      "page": 8,
      "question": "What common mistake happens when singers lose track of the key during a chord progression like C to F?",
      "options": [
        "They treat every new chord root as a new degree 1, instead of hearing F as degree 4 in C major.",
        "They sing degree 3 on every bar regardless of the chord.",
        "They transpose the entire melody down an octave whenever the chord changes.",
        "They stop hearing whole steps between degrees 1 and 2."
      ],
      "correctIndex": 0,
      "explanation": "Resetting 'degree 1' on every chord root breaks your map of the key. Keeping a quiet C reference briefly through the F chord—then removing it—trains you to hear F as degree 4 while home remains C."
    },
    {
      "id": "relative-q10",
      "page": 8,
      "question": "How can you test whether your sense of 'home' (tonic) survives an F chord in C major?",
      "options": [
        "Loop the F chord alone for two minutes until C disappears.",
        "Switch the progression to F, B flat, C7, F.",
        "Keep a quiet C reference sounding through the changes briefly, then remove it and check if home stays clear.",
        "Sing only on the downbeat of the C chord and rest over F."
      ],
      "correctIndex": 2,
      "explanation": "Using a quiet tonic C reference briefly and then muting it checks whether your internal tonal center holds steady across the chord change."
    },
    {
      "id": "relative-q11",
      "page": 9,
      "question": "When setting a call-and-response lyric to 1–2–3 (lingering on 3) answered by 3–2–1, what musical choice does swapping the endings help you decide?",
      "options": [
        "Whether the song should be in a minor key instead of major.",
        "Whether the speaker should sound settled at the end of the first sentence or only after the reply.",
        "Whether the accompaniment should drop out on degree 2.",
        "Whether to double the tempo of the second line."
      ],
      "correctIndex": 1,
      "explanation": "Ending on degree 3 feels open and lingering whereas returning to degree 1 feels resolved; swapping them lets you match musical closure to the speaker's narrative intent."
    },
    {
      "id": "relative-q12",
      "page": 10,
      "question": "How should you prepare to enter directly on degree 3 (such as E over C, F sharp over D, or B over G) after hearing only a tonic chord?",
      "options": [
        "Slide audibly up from degree 1 to degree 3 on the first syllable.",
        "Play a dominant seventh chord first to locate degree 3.",
        "Sing degree 3 a half step flat and bend up into tune.",
        "Imagine degrees 1 and 2 silently before entering on degree 3."
      ],
      "correctIndex": 3,
      "explanation": "Silently audiating 1 and 2 lets you land cleanly on degree 3—and if that higher entrance gives the lyric extra urgency, you can reserve the lower degree-1 entrance for the verse."
    }
  ],
  "vowel": [
    {
      "id": "vowel-q01",
      "page": 1,
      "question": "Why is it helpful to separate the roles of vowels and consonants when troubleshooting a hard-to-sing phrase?",
      "options": [
        "Vowels carry most of the sung note's audible length while consonants give the word edges and rhythm, revealing whether you need a different vowel, more articulation time, or a better pause.",
        "Consonants carry pitch height while vowels only mark the beat.",
        "Removing all consonants permanently makes lyrics easier to understand.",
        "Separating them lets you ignore pitch accuracy during rehearsal."
      ],
      "correctIndex": 0,
      "explanation": "Because vowels sustain the tone and consonants define rhythmic edges, isolating them clarifies whether a phrasing snag stems from vowel choice, crowded articulation, or breath placement."
    },
    {
      "id": "vowel-q02",
      "page": 2,
      "question": "How should you treat a diphthong on a long sustained word like 'day' to test clarity?",
      "options": [
        "Split the beat evenly 50/50 between the two vowel sounds.",
        "Move immediately to the second vowel sound on the attack.",
        "Sustain the first vowel nucleus and reserve the second sound for the end, then compare intelligibility.",
        "Drop the second vowel sound completely so it rhymes with 'dah'."
      ],
      "correctIndex": 2,
      "explanation": "A diphthong glides between two vowel sounds in one syllable; holding the primary vowel and saving the closing glide for the release keeps the sustained tone steady without losing word clarity."
    },
    {
      "id": "vowel-q03",
      "page": 3,
      "question": "When you speak a sentence while tapping its natural stresses and then hum those stresses on two pitches, what do the spots where speech moves faster than the hum reveal?",
      "options": [
        "Places where the chord progression needs a key change.",
        "Crowded spots that show which syllables need shorter note values.",
        "Words that should be removed from the lyric completely.",
        "Pitches that fall outside your comfortable tessitura."
      ],
      "correctIndex": 1,
      "explanation": "Comparing conversational speech speed against a two-pitch hum pinpoints crowded syllables that need quicker rhythmic values so the sung line stays natural."
    },
    {
      "id": "vowel-q04",
      "page": 4,
      "question": "Over D, G, D, and A, you sing F#–A, G–A, F#–A, and hold E—first on one easy vowel, then with words. What should you listen for when the words return?",
      "options": [
        "Whether the E in the final bar automatically rises to F sharp.",
        "Whether every consonant lands ahead of the guitar downbeat.",
        "Whether the D chord sounds louder than the A chord.",
        "Whether the repeated A keeps its full audible length across the first three bars."
      ],
      "correctIndex": 3,
      "explanation": "Checking the worded pass against the single-vowel baseline reveals whether consonants or word changes are cutting the repeated A shorter than intended."
    },
    {
      "id": "vowel-q05",
      "page": 5,
      "question": "When comparing 'stay' and 'wait' as the sustained final word of a phrase, what three elements should you evaluate?",
      "options": [
        "Syllable count, rhyme scheme, and guitar fret position.",
        "Microphone distance, backing volume, and reverb tail.",
        "Vowel onset, timing of the final consonant, and emotional implication.",
        "Octave height, chord inversion, and tempo."
      ],
      "correctIndex": 2,
      "explanation": "'Stay' (open ending, asking for presence) and 'wait' (closed 't' consonant, suggesting something may still change) differ in onset, closing consonant timing, and emotional subtext."
    },
    {
      "id": "vowel-q06",
      "page": 6,
      "question": "What step-by-step vocal build does the lesson recommend on two comfortable notes?",
      "options": [
        "Hum briefly, repeat on a comfortable vowel, add just the opening consonant, and finally sing the complete word—keeping volume gentle with breath space.",
        "Full lyric first, then strip back to consonants, then hum at maximum volume.",
        "Whisper the closing consonant first, then add the vowel and pitch together.",
        "Loop the complete word without breathing until the consonants smooth out."
      ],
      "correctIndex": 0,
      "explanation": "Layering from hum to pure vowel to opening consonant to full word—with gentle volume, quiet breaths, and stopping at any discomfort—preserves vocal ease as articulation increases."
    },
    {
      "id": "vowel-q07",
      "page": 7,
      "question": "You record three dry takes (hum, vowel, and lyric) at the same backing level and mic distance. If the worded take becomes hard to follow in one spot, what simple fix might help?",
      "options": [
        "Add heavy compression and delay to the lyric track.",
        "Move closer to the microphone only on the difficult word.",
        "Delete the hum and vowel reference takes.",
        "Make a small timing edit to the backing to open the necessary space."
      ],
      "correctIndex": 3,
      "explanation": "Comparing three controlled dry takes isolates where lyrics collide with the accompaniment; a tiny timing adjustment in the backing can clear room for the words without forcing the vocal."
    },
    {
      "id": "vowel-q08",
      "page": 8,
      "question": "What common habit causes a sung vowel to disappear too early on a long beat?",
      "options": [
        "Taking a quiet breath before the phrase begins.",
        "Spending too much of the beat preparing the final consonant.",
        "Singing on a single pitch across two chords.",
        "Delaying the opening consonant until after the downbeat."
      ],
      "correctIndex": 1,
      "explanation": "Closing down early for an upcoming final consonant chokes off the vowel's sustain; moving the closing sound nearer the release preserves tone while keeping the word recognizable."
    },
    {
      "id": "vowel-q09",
      "page": 8,
      "question": "After moving a closing consonant closer to the release of a long note, what final check must you make?",
      "options": [
        "Confirm that the closing consonant is completely inaudible.",
        "Verify that the pitch drops by a half step on the release.",
        "Ensure the vowel lasts longer than the entire bar.",
        "Check that a listener can still clearly identify the word."
      ],
      "correctIndex": 3,
      "explanation": "Delaying the closing consonant restores vowel length, but you still need to verify that the release lands clearly enough for a listener to recognize the word."
    },
    {
      "id": "vowel-q10",
      "page": 9,
      "question": "When testing two alternative words for the longest syllable in each line of a two-line verse, why must you choose by singing the whole sentence?",
      "options": [
        "Because neighboring consonants and the sentence's meaning affect how each candidate actually lands.",
        "Because individual words cannot be rhymed unless sung aloud.",
        "Because singing in isolation always changes the key.",
        "Because only the first syllable of a verse determines breath placement."
      ],
      "correctIndex": 0,
      "explanation": "A word that looks great on paper can snag against surrounding consonants or shift the sentence's emotional meaning; singing the full line reveals how it truly works in context."
    },
    {
      "id": "vowel-q11",
      "page": 10,
      "question": "If you shorten a phrase's final syllable by one beat and leave the rest of the bar empty (or let the guitar answer), what should decide which ending you keep?",
      "options": [
        "Always keep the longest possible note so the vocal fills the bar.",
        "Always choose the version with the guitar fill so there is no silence.",
        "Let the speaker's intention decide whether decisive, hurried, or unfinished fits best.",
        "Choose whichever version removes the final consonant completely."
      ],
      "correctIndex": 2,
      "explanation": "Trimming a final note by a beat changes the emotional feel—making the line sound decisive, hurried, or unfinished—so the speaker's dramatic intention should guide the choice."
    },
    {
      "id": "vowel-q12",
      "page": 10,
      "question": "What contrast do you hear when comparing an empty final beat after a shortened syllable against a guitar answering in that space?",
      "options": [
        "Whether the guitar is tuned to the same temperament as the voice.",
        "Whether silence or an instrumental reply better supports the mood of the shortened ending.",
        "Whether the vowel nucleus turns into a diphthong.",
        "Whether the opening consonant of the next verse needs to be muted."
      ],
      "correctIndex": 1,
      "explanation": "Comparing bare silence with a guitar answer in the opened beat shows how space versus commentary frames the speaker's shortened final word."
    }
  ],
  "ear": [
    {
      "id": "ear-q01",
      "page": 1,
      "question": "What listening order does the lesson recommend for pulling individual voices out of a chord?",
      "options": [
        "Guess the chord name from memory first, then play a guitar shape to see if it matches.",
        "Focus only on the middle note and ignore the bass until the end.",
        "Start with the outer frame (lowest and highest notes), then locate a pitch inside that frame before testing a chord name.",
        "Arpeggiate every possible triad on guitar until one blends in."
      ],
      "correctIndex": 2,
      "explanation": "Establishing the outer frame first gives clear boundaries, making it much easier to hear inner voices and test a proposed chord symbol against real evidence."
    },
    {
      "id": "ear-q02",
      "page": 2,
      "question": "How do the 'bass' and the 'root' of a chord differ?",
      "options": [
        "They are always the exact same pitch regardless of voicing.",
        "The root is always the highest sounding pitch, while the bass is always the third.",
        "The bass determines chord quality while the root determines the top melody line.",
        "The bass is the lowest sounding pitch and the root is the note the chord is built from; they match in root position and differ in an inversion."
      ],
      "correctIndex": 3,
      "explanation": "Root position puts the root in the bass, but inversions place another chord tone as the lowest sounding pitch—and the top note likewise depends on voicing rather than the chord symbol alone."
    },
    {
      "id": "ear-q03",
      "page": 3,
      "question": "After humming the low note in a reachable octave and singing the upper edge in succession, what is the next step in the three-pitch listening drill?",
      "options": [
        "Immediately name the key signature without singing any inner tones.",
        "Imagine a third pitch between those outer notes and test it against the sustained chord.",
        "Transpose both outer notes up a fifth.",
        "Mute the chord and sing a full major scale between them."
      ],
      "correctIndex": 1,
      "explanation": "Singing the bass and top voice frames the chord; imagining an inner pitch between them and checking it against the sustained sound trains active inner-voice hearing."
    },
    {
      "id": "ear-q04",
      "page": 4,
      "question": "In the chord spellings Cmaj7 (C–E–G–B), Dm7 (D–F–A–C), and G7 (G–B–D–F), which two named positions in each set are the thirds and sevenths that distinguish the qualities?",
      "options": [
        "The second and fourth named notes",
        "The first and third named notes",
        "The first and fourth named notes",
        "The third and fourth named notes"
      ],
      "correctIndex": 0,
      "explanation": "In root-position tertian spelling (1–3–5–7), the second and fourth notes are the third and seventh—the core tones that separate major 7th, minor 7th, and dominant 7th qualities."
    },
    {
      "id": "ear-q05",
      "page": 5,
      "question": "A chord is voiced with E in the bass, G on top, and B and C in between. Why is 'E minor' an incomplete explanation even though E, G, and B are all present?",
      "options": [
        "Because E minor cannot have G as its highest sounding note.",
        "Because B is never part of an E minor triad.",
        "Because chords with four notes can never have E in the bass.",
        "Because the remaining inner C changes the best explanation of the whole sound to an inverted Cmaj7 (Cmaj7/E)."
      ],
      "correctIndex": 3,
      "explanation": "A listener guessing E minor heard three real pitches (E, G, B), but accounting for the inner C reveals the complete four-note Cmaj7 harmony in first inversion."
    },
    {
      "id": "ear-q06",
      "page": 6,
      "question": "When locating a chord's outer voices on guitar by sliding along a string until it blends with your hum, why should you write down both the string and the fret?",
      "options": [
        "Because note names change depending on which string you slide along.",
        "So you can avoid ever using thinner strings for upper voices.",
        "So you can revisit the exact register later, not just the generic letter name.",
        "Because tab notation cannot represent bass notes without chord diagrams."
      ],
      "correctIndex": 2,
      "explanation": "Recording both string and fret preserves the exact octave and voicing register you actually heard, rather than collapsing it into an unvoiced pitch name."
    },
    {
      "id": "ear-q07",
      "page": 7,
      "question": "In the hidden piano-roll drill with three chord clips using different top notes, what does soloing the bass and highest part separately afterward reveal?",
      "options": [
        "The difference between hearing a mistaken pitch versus hearing a correct pitch assigned to the wrong voice.",
        "Whether the tempo drifted between clips.",
        "Which chord symbol is easiest to play on guitar.",
        "Whether the clips need more reverb to blend."
      ],
      "correctIndex": 0,
      "explanation": "Soloing the outer parts after recording your guesses shows whether you actually missed a note or correctly heard an inner/outer pitch but misidentified which voice carried it."
    },
    {
      "id": "ear-q08",
      "page": 8,
      "question": "How can you stop yourself from guessing the next chord out of habit during a familiar progression?",
      "options": [
        "Play the progression twice as fast so you have no time to think.",
        "Shuffle the chord order or start playback halfway through the loop, and require yourself to sing at least one inner pitch before naming a symbol.",
        "Always assume the chord is in root position unless told otherwise.",
        "Skip any chord whose full name is not immediately obvious."
      ],
      "correctIndex": 1,
      "explanation": "Breaking predictable loop order and requiring a sung inner pitch forces real listening—and keeping partial identifications when evidence is ambiguous builds honest ear accuracy."
    },
    {
      "id": "ear-q09",
      "page": 9,
      "question": "In the inner-voice guitar reply (E over Cmaj7, F over Dm7, F over G7, resolving to E on Cmaj7), how does holding F across Dm7 and G7 change its role?",
      "options": [
        "It shifts from the root of Dm7 to the fifth of G7.",
        "It shifts from a non-chord tone to the major third of G7.",
        "It shifts from the third of Dm7 to the seventh of G7 before resolving down to E.",
        "It stays the seventh of both chords."
      ],
      "correctIndex": 2,
      "explanation": "F is the minor third of Dm7 and becomes the minor seventh of G7 simply by staying put, creating a smooth voice-leading pull down to E when Cmaj7 returns."
    },
    {
      "id": "ear-q10",
      "page": 10,
      "question": "When you replace Cmaj7 and Dm7 with Cmaj7/E and Dm7/F before G7, what bass line emerges across the three chords?",
      "options": [
        "C–D–G",
        "E–F–G",
        "G–A–B",
        "E–D–C"
      ],
      "correctIndex": 1,
      "explanation": "Inverting the first two chords creates an ascending stepwise bass line (E–F–G) leading into G7."
    },
    {
      "id": "ear-q11",
      "page": 10,
      "question": "Why does the lesson have you record both a bass-only pass and a full pass of Cmaj7/E – Dm7/F – G7?",
      "options": [
        "To compare your chord guesses from each and judge whether the ascending E–F–G bass clarifies the phrase or softens the intended harmonic arrival.",
        "To prove that inversions cannot be heard without a piano roll.",
        "To eliminate the need for inner voices in a guitar arrangement.",
        "To verify that G7 should also be inverted to G7/F."
      ],
      "correctIndex": 0,
      "explanation": "Comparing bass-only and full-chord passes tests how much the smooth ascending bass steers your ear and whether it helps or obscures the harmonic destination."
    },
    {
      "id": "ear-q12",
      "page": 2,
      "question": "Why can the exact same chord symbol produce several different top melody lines?",
      "options": [
        "Because chord symbols only specify the tempo and not the pitches.",
        "Because inversions change the chord's letter name every time the top note moves.",
        "Because seventh chords have no defined third.",
        "Because the highest sounding note depends on voicing, not solely on the chord symbol."
      ],
      "correctIndex": 3,
      "explanation": "A chord symbol names the pitch collection (and bass if slashed), while the voicing determines which chord tone sits on top."
    }
  ],
  "interval": [
    {
      "id": "interval-q01",
      "page": 1,
      "question": "Why does the lesson start ear training on thirds from one constant, familiar note with two possible destinations?",
      "options": [
        "Singers can only hear thirds accurately when starting on the note A.",
        "Keeping the starting note fixed makes the single-semitone difference between minor and major thirds easier to locate.",
        "Changing the starting note every time turns thirds into fourths.",
        "A constant starting note hides the difference in character between the two intervals."
      ],
      "correctIndex": 1,
      "explanation": "Anchoring the first pitch isolates the one-semitone gap between a minor third and a major third, letting you hear clearly how that tiny distance reshapes a phrase's character."
    },
    {
      "id": "interval-q02",
      "page": 2,
      "question": "How many semitones span a minor third versus a major third, and what happens when you reverse the order of the two notes?",
      "options": [
        "Minor third is 3 semitones, major third is 4; reversing preserves the interval quality while changing direction.",
        "Minor third is 2 semitones, major third is 4; reversing turns minor into major.",
        "Minor third is 3 semitones, major third is 5; reversing changes both letter names and quality.",
        "Minor third is 4 semitones, major third is 3; reversing turns a third into a sixth."
      ],
      "correctIndex": 0,
      "explanation": "A minor third spans 3 semitones and a major third spans 4, both covering three letter names; flipping ascending to descending keeps the exact same quality and size."
    },
    {
      "id": "interval-q03",
      "page": 3,
      "question": "When alternating A–C and A–C sharp (and descending from C or C sharp to A), what should your ear rely on instead of just the mood of an accompanying chord?",
      "options": [
        "The loudness of the guitar attack.",
        "The lyric syllable placed on the lower note.",
        "Whether the interval moves upward or downward.",
        "The actual pitch distance traveled after pausing to imagine each arrival."
      ],
      "correctIndex": 3,
      "explanation": "Pausing after the first note to imagine the destination trains you to recognize the true interval distance rather than leaning on chordal mood alone."
    },
    {
      "id": "interval-q04",
      "page": 4,
      "question": "Over A, Am, A, and Am, you play A up to C sharp and then C natural down to A (and repeat an octave higher). What carries the change in chord quality?",
      "options": [
        "The octave shift on guitar.",
        "The repeated A root note.",
        "The contrast between the upper notes (C sharp versus C natural).",
        "The change from ascending to descending direction."
      ],
      "correctIndex": 2,
      "explanation": "Both gestures anchor on the root A, so the one-semitone shift between C sharp and C natural carries the major-versus-minor quality contrast."
    },
    {
      "id": "interval-q05",
      "page": 5,
      "question": "In the six-pair listening set (D→F, G→B, E→C, B→G#, F→A, C→A), which two descending pairs are minor thirds (3 semitones)?",
      "options": [
        "B down to G sharp, and C down to A",
        "E down to C, and F up to A",
        "E down to C, and B down to G sharp",
        "G up to B, and C down to A"
      ],
      "correctIndex": 0,
      "explanation": "Counting semitones confirms that B down to G sharp (3 semitones) and C down to A (3 semitones) are both descending minor thirds, whereas E down to C spans 4 semitones (major third)."
    },
    {
      "id": "interval-q06",
      "page": 5,
      "question": "In the same six-pair set, how is 'E down to C' correctly labeled when you verify by counting semitones?",
      "options": [
        "Descending minor third (3 semitones)",
        "Descending major third (4 semitones)",
        "Ascending major third (4 semitones)",
        "Descending perfect fourth (5 semitones)"
      ],
      "correctIndex": 1,
      "explanation": "E down to C travels downward by four semitones (E → Eb → D → Db → C), making it a descending major third."
    },
    {
      "id": "interval-q07",
      "page": 6,
      "question": "Using the open A string (fret 3 = C, fret 4 = C sharp), what makes the guitar drill an active ear test rather than passive copying?",
      "options": [
        "Hammer on between frets 3 and 4 rapidly while humming A.",
        "Press fret 3 and fret 4 before plucking so you hear both notes first.",
        "Tune the A string down a whole step before singing.",
        "Pick the open string, sing your intended destination first, and only then press the fret to check (then reverse the process)."
      ],
      "correctIndex": 3,
      "explanation": "Predicting the destination vocally before fretting—and predicting the open A return after sounding the fretted note—forces your ear to measure the interval internally."
    },
    {
      "id": "interval-q08",
      "page": 7,
      "question": "When sequencing interval quiz pairs in a DAW with identical velocities, durations, and instrument sounds, why should you run a second pass in reverse order?",
      "options": [
        "Because reversing the playback turns major thirds into minor thirds.",
        "Because identical velocities make the first pass impossible to hear.",
        "To verify whether you truly learned the intervals rather than memorizing the order of the sequence.",
        "To shorten the silence between examples."
      ],
      "correctIndex": 2,
      "explanation": "Recording answers as direction plus quality and then testing in reverse order exposes whether your ear is identifying the actual intervals or just recalling the list order."
    },
    {
      "id": "interval-q09",
      "page": 8,
      "question": "Why is calling every descending third 'minor' a classic ear-training mistake?",
      "options": [
        "Because descending intervals are always larger than ascending ones.",
        "Because it confuses melodic direction (downward) with interval size (3 vs 4 semitones).",
        "Because minor thirds cannot be sung in descending order.",
        "Because C sharp down to A is only two semitones wide."
      ],
      "correctIndex": 1,
      "explanation": "Direction and quality are independent. Comparing C sharp down to A against C natural down to A—keeping the destination A fixed—lets you hear the extra semitone at the start of the major third."
    },
    {
      "id": "interval-q10",
      "page": 9,
      "question": "After writing a hook that rises a major third on an expectant word and falls a minor third on a shorter reply, why does the lesson suggest swapping the words while keeping the pitches?",
      "options": [
        "Because expectant words never work on rising intervals.",
        "Because swapping words automatically changes the chord progression.",
        "Because falling minor thirds require longer lyrics than rising major thirds.",
        "Because the less obvious word-to-interval pairing may reveal a stronger point of view."
      ],
      "correctIndex": 3,
      "explanation": "Testing the less predictable pairing against your fixed melodic intervals can uncover a sharper emotional angle or fresher lyrical perspective."
    },
    {
      "id": "interval-q11",
      "page": 10,
      "question": "When both notes of a third are played simultaneously (harmonically), how should you extract the two pitches vocally?",
      "options": [
        "Sing the upper note first and guess the lower note from the chord symbol.",
        "Hum the midpoint pitch between the two notes.",
        "Sing the lower note first, then hold that reference internally while finding the upper note.",
        "Only practice harmonic thirds after transposing them up an octave."
      ],
      "correctIndex": 2,
      "explanation": "Anchoring the lower pitch first and keeping it in memory while locating the upper pitch breaks a simultaneous dyad into a clear, measurable interval."
    },
    {
      "id": "interval-q12",
      "page": 10,
      "question": "What arrangement question does comparing a guitar striking a third simultaneously versus separating its attacks help you answer?",
      "options": [
        "Which version lets the listener more clearly notice the changing third.",
        "Which version eliminates the need for a bass track.",
        "Which version turns a minor third into a perfect fifth.",
        "Which version makes the tempo feel slower."
      ],
      "correctIndex": 0,
      "explanation": "Comparing simultaneous and arpeggiated (separated) attacks shows how rhythmic presentation affects how clearly the listener perceives the shifting major/minor third."
    }
  ],
  "guide": [
    {
      "id": "guide-q01",
      "page": 1,
      "question": "How can an inner vocal line create a strong sense of harmonic arrival with very little melodic motion?",
      "options": [
        "By jumping in octaves to match every root movement in the bass.",
        "By singing only the root of every chord on beat 1.",
        "By avoiding all chord tones until the final bar.",
        "By following thirds and sevenths through a cadence so the same note takes on a new role as the chord changes."
      ],
      "correctIndex": 3,
      "explanation": "While the bass makes larger leaps, a guide-tone line tracking thirds and sevenths moves minimally—often staying put or stepping by a half step—as the harmony redefines each pitch."
    },
    {
      "id": "guide-q02",
      "page": 2,
      "question": "In a D7 chord resolving to G, how do its two guide tones (C and F sharp) typically resolve?",
      "options": [
        "C rises to D, and F sharp falls to E.",
        "Both C and F sharp leap down a fourth to G and D.",
        "C (the seventh) descends by step to B, while F sharp (the major third) rises by step to G.",
        "C stays on C, while F sharp drops a whole step to E."
      ],
      "correctIndex": 2,
      "explanation": "A dominant chord's seventh tends to resolve downward by step (C → B), and its major third tends to resolve upward to the next root (F# → G), defining both quality and direction."
    },
    {
      "id": "guide-q03",
      "page": 3,
      "question": "When you sing C over a low A bass and then change the bass to D without moving your voice, what happens to the feel of C?",
      "options": [
        "C now sounds like a seventh waiting to move, creating a half-step pull toward B before G even arrives in the bass.",
        "C becomes a stable root that wants to stay put forever.",
        "C turns into the major third of D.",
        "C clashes so harshly that it must jump up to E."
      ],
      "correctIndex": 0,
      "explanation": "Holding C while the bass moves from A to D recontextualizes C from minor third to dominant seventh, generating an unmistakable downward half-step pull to B."
    },
    {
      "id": "guide-q04",
      "page": 4,
      "question": "Across Am7, D7, Gmaj7, and Gmaj7, you sing C, C, B, B. What harmonic roles do C and B play across those chords?",
      "options": [
        "C is the root of Am7 and third of D7; B is the seventh of Gmaj7.",
        "C is the minor third of Am7 then minor seventh of D7; B becomes the major third of Gmaj7.",
        "C is the fifth of Am7 then ninth of D7; B is the root of Gmaj7.",
        "C is a non-chord pedal on both chords; B is the fifth of Gmaj7."
      ],
      "correctIndex": 1,
      "explanation": "Stretching one vowel on C through Am7 (minor 3rd) and D7 (minor 7th) before articulating a new word on B (major 3rd of Gmaj7) lets the chords supply the drama."
    },
    {
      "id": "guide-q05",
      "page": 5,
      "question": "In the second guide-tone line (G, F sharp, F sharp, F sharp) over Am7, D7, Gmaj7, Gmaj7, what roles does F sharp fulfill?",
      "options": [
        "First the seventh of D7, then the third of Gmaj7.",
        "First the fifth of Am7, then the root of Gmaj7.",
        "First the third of D7, then the major seventh of Gmaj7.",
        "First the ninth of D7, then the fifth of Gmaj7."
      ],
      "correctIndex": 2,
      "explanation": "After G serves as the seventh of Am7, stepping down to F sharp supplies the major third of D7 and then holds as the colorful major seventh of Gmaj7 (which you can compare against rising to G in bar 4)."
    },
    {
      "id": "guide-q06",
      "page": 5,
      "question": "In bar 4 of the G – F# – F# – F# guide-tone line over Gmaj7, what variation does the lesson invite you to compare?",
      "options": [
        "Dropping F sharp down to D for a fifth.",
        "Jumping up an octave to high G on beat 1 of D7.",
        "Repeating G across all four bars as a pedal.",
        "Holding F sharp as the major seventh versus letting it rise to G for the final bar."
      ],
      "correctIndex": 3,
      "explanation": "Comparing a held F sharp (major 7th color) with a step up to G (tonic resolution) lets you hear how much closure or openness you want at the end of the cadence."
    },
    {
      "id": "guide-q07",
      "page": 6,
      "question": "Where on the guitar fretboard can you play both guide-tone lines (C–C–B and G–F#–F#) to sing one while picking the other?",
      "options": [
        "Low E string frets 1, 1, 0 for C–C–B, and A string frets 3, 2, 2 for G–F#–F#.",
        "B string fret 1 twice then open string for C–C–B, and high E string frets 3, 2, 2 for G–F#–F#.",
        "G string frets 5, 5, 4 for C–C–B, and D string frets 5, 4, 4 for G–F#–F#.",
        "B string frets 3, 2, 2 for C–C–B, and high E string fret 1 twice then open for G–F#–F#."
      ],
      "correctIndex": 1,
      "explanation": "B string (frets 1, 1, 0) gives C–C–B and high E string (frets 3, 2, 2) gives G–F#–F#; picking one slowly while singing the other trains your ear to hear their shifting interval distance."
    },
    {
      "id": "guide-q08",
      "page": 7,
      "question": "During multi-track rehearsal of the two guide lines, why should you pay special attention at the D7 entrance when bringing your muted guide back in quietly?",
      "options": [
        "Because D7 is where the harmony shifts underneath your sustained or stepping guide tone, making pitch drift most likely.",
        "Because D7 is where the tempo automatically slows down.",
        "Because panning the lines apart only works during Gmaj7.",
        "Because D7 has no guide tones in common with Am7 or Gmaj7."
      ],
      "correctIndex": 0,
      "explanation": "Recording with your target guide muted and then checking quietly against it—especially at the D7 arrival—immediately reveals whether the chord change pulled your voice off pitch."
    },
    {
      "id": "guide-q09",
      "page": 8,
      "question": "If the bass leap from A to D pulls your voice off the sustained C up toward D, how should you isolate and fix the drift?",
      "options": [
        "Sing D instead of C on the second bar so you match the bass.",
        "Mute the bass permanently so only the upper guitar strings play.",
        "Add reverb to the vocal so the pitch center sounds wider.",
        "Play only the bass and sustained C until the D-against-C combination feels familiar, then restore remaining chord tones one by one."
      ],
      "correctIndex": 3,
      "explanation": "Stripping down to bass plus sustained C stabilizes the minor-seventh interval against D, and adding chord tones back one at a time reveals which pitch first makes holding C feel uncertain."
    },
    {
      "id": "guide-q10",
      "page": 9,
      "question": "When setting a single sustained word across Am7 into D7, why should you keep the sustained portion plain after a short approach note?",
      "options": [
        "Because letting the new chord enter beneath an unadorned sustained vowel shifts the word's emotional meaning without needing extra syllables.",
        "Because adding vibrato changes the chord from D7 to Dm7.",
        "Because approach notes cannot be sung on consonants.",
        "Because Am7 and D7 share the exact same root."
      ],
      "correctIndex": 0,
      "explanation": "Keeping the held vowel clean lets the harmonic change from Am7 to D7 do the expressive work, transforming the word's weight without cluttering the lyric."
    },
    {
      "id": "guide-q11",
      "page": 10,
      "question": "If you delay the second guide line (G, F#, F#, F#) by one bar, what happens when its opening G lands over D7?",
      "options": [
        "It becomes the major third of D7 and sounds completely settled.",
        "It forms a fourth against D and sits a half step from F sharp, creating brief friction that you can shorten or resolve promptly.",
        "It turns D7 into a Gmaj7 chord one bar early.",
        "It matches the C in the first guide line at the unison."
      ],
      "correctIndex": 1,
      "explanation": "Delaying G into the D7 bar creates a suspension-like fourth against D rubbing close to F sharp; shortening G or resolving it quickly lets you decide whether that brief friction serves the lyric."
    },
    {
      "id": "guide-q12",
      "page": 10,
      "question": "When should you keep the delayed-bar overlap that places G against D7?",
      "options": [
        "Always, because every cadence needs a fourth against the dominant.",
        "Never, because fourths against dominant chords are forbidden.",
        "Only if that brief harmonic friction actively strengthens the lyric.",
        "Only when the bass player drops out during D7."
      ],
      "correctIndex": 2,
      "explanation": "The friction of G rubbing against D7's F sharp is a musical tool—keep it when it sharpens the lyric's emotion, and resolve or trim it if it merely distracts."
    }
  ],
  "key-test": [
    {
      "id": "key-test-q01",
      "page": 1,
      "question": "Why should you avoid choosing a song's key by testing only the chorus in isolation?",
      "options": [
        "Lowering a chorus to ease its sustained notes can push a quiet verse too low to communicate clearly; you must compare the most demanding passages and their transition together.",
        "Choruses always require a different key signature than verses.",
        "Verses are always higher in pitch than choruses.",
        "Testing the chorus first permanently locks your guitar capo position."
      ],
      "correctIndex": 0,
      "explanation": "A key shift moves every phrase in the song at once, so evaluating both the chorus peak, the low verse, and the transition between them prevents fixing one section at the expense of another."
    },
    {
      "id": "key-test-q02",
      "page": 2,
      "question": "What is the difference between a melody's range and its tessitura?",
      "options": [
        "Range is the tempo span; tessitura is the chord progression.",
        "Range is the distance between the lowest and highest notes; tessitura is the pitch region where the melody spends most of its time.",
        "Range applies only to verses; tessitura applies only to choruses.",
        "Range measures volume; tessitura measures vowel clarity."
      ],
      "correctIndex": 1,
      "explanation": "Two melodies can share the exact same top pitch yet feel completely different to sing depending on whether that note is a brief neighbor or a sustained chorus tessitura."
    },
    {
      "id": "key-test-q03",
      "page": 3,
      "question": "Why does the lesson ask you to listen to a verse immediately after a chorus and then reverse the order?",
      "options": [
        "To check whether the chorus is louder than the verse.",
        "To eliminate the need for a pre-chorus lead-in.",
        "To hear whether low verse words stay distinct after the chorus and whether the transition feels like a deliberate change of color.",
        "To make sure both sections start on the exact same pitch."
      ],
      "correctIndex": 2,
      "explanation": "Hearing the sections back-to-back in both orders exposes transition issues—such as muddy low verse words after a bright chorus—that can seem invisible when each part is tested alone."
    },
    {
      "id": "key-test-q04",
      "page": 4,
      "question": "In the G, D, Em, C key test (low verse starting on B, higher chorus starting on G held through Em to C), why should you note the exact octaves you chose?",
      "options": [
        "So you can raise the verse an octave on the next take.",
        "Because Em and C cannot share a G in more than one octave.",
        "Because vocal microphones only capture one octave cleanly.",
        "So your next key test preserves the exact pitch distance between verse and chorus."
      ],
      "correctIndex": 3,
      "explanation": "Recording the exact octaves prevents accidentally flipping a section's register during a transposition test, ensuring an honest comparison of the whole song's span."
    },
    {
      "id": "key-test-q05",
      "page": 5,
      "question": "When you lower the G, D, Em, C test by one semitone, what are the two enharmonic chord spellings and their corresponding verse/chorus starting notes?",
      "options": [
        "F–C–Dm–Bb (starts A and F) or E#–B#–Cxm–A#.",
        "Gb–Db–Ebm–Cb (starts Bb and Gb) or F#–C#–D#m–B (starts A# and F#).",
        "Ab–Eb–Fm–Db (starts C and Ab) or G#–D#–E#m–C#.",
        "Gb–Db–Em–C (starts B and Gb) or F#–C#–D#m–B (starts B and F#)."
      ],
      "correctIndex": 1,
      "explanation": "Dropping G–D–Em–C by one semitone produces Gb–Db–Ebm–Cb (starting on Bb and Gb), which is enharmonically identical to F#–C#–D#m–B (starting on A# and F#)."
    },
    {
      "id": "key-test-q06",
      "page": 6,
      "question": "If you place a capo on fret 2 and play D, A, Bm, and G shapes, what sounding progression do you actually produce?",
      "options": [
        "E, B, C#m, and A",
        "F, C, Dm, and Bb",
        "C, G, Am, and F",
        "G, D, Em, and C"
      ],
      "correctIndex": 0,
      "explanation": "Capo 2 raises every played shape by two semitones (one whole step), turning D–A–Bm–G shapes into sounding E, B, C sharp minor, and A."
    },
    {
      "id": "key-test-q07",
      "page": 7,
      "question": "How should you structure and review three vocal key-test takes to make an unbiased decision?",
      "options": [
        "Adjust the mic closer on lower keys, then pick the first take that feels loudest.",
        "Record all three keys in one continuous take without stopping.",
        "Keep mic position, backing volume, and tempo fixed; label each with the sounding key; log verse clarity and chorus ease separately; and listen back in a different order.",
        "Only listen back to the chorus of each take."
      ],
      "correctIndex": 2,
      "explanation": "Holding recording variables constant, rating verse clarity and chorus ease separately, and randomizing playback order prevent fatigue or order bias from skewing your key choice."
    },
    {
      "id": "key-test-q08",
      "page": 8,
      "question": "What goes wrong if you transpose only the chord clip in a DAW while replaying the old melody track unchanged?",
      "options": [
        "It automatically shifts the unpitched drums out of time.",
        "It keeps the song in the original key.",
        "It improves chorus ease without affecting verse clarity.",
        "It creates a different harmonic relationship instead of a fair vocal key comparison."
      ],
      "correctIndex": 3,
      "explanation": "To test a new key fairly, you must shift the reference melody and bass by the exact same number of semitones as the chords—while leaving unpitched drums untouched."
    },
    {
      "id": "key-test-q09",
      "page": 8,
      "question": "When transposing a full DAW demo to compare vocal keys, which track should you leave unshifted?",
      "options": [
        "The unpitched drums",
        "The bass track",
        "The reference melody track",
        "The chord accompaniment track"
      ],
      "correctIndex": 0,
      "explanation": "Pitched elements (chords, bass, and reference melody) must all shift by the same semitone amount, while unpitched drums stay right where they are."
    },
    {
      "id": "key-test-q10",
      "page": 9,
      "question": "How does the lesson suggest crafting a two-bar lead-in to connect a low verse smoothly into a higher chorus?",
      "options": [
        "Jump straight from the lowest verse note to the highest chorus note with no rest.",
        "Repeat the chorus peak three times before the chorus officially begins.",
        "Approach from a pitch area the verse already visits, use a small climb followed by a rest, then land on a held note that changes meaning under the new chord.",
        "Drop the vocal out for four full bars before every chorus."
      ],
      "correctIndex": 2,
      "explanation": "Starting near the verse's home territory, climbing modestly, leaving breathing room via a rest, and landing on a reharmonized held note builds a natural, comfortable bridge into the chorus."
    },
    {
      "id": "key-test-q11",
      "page": 10,
      "question": "If the key of G wins your test, what alternative guitar setup produces the exact same sounding progression (G, D, Em, C) for comparison?",
      "options": [
        "Capo 2 playing D, A, Bm, and G shapes.",
        "Capo 3 playing G, D, Em, and C shapes.",
        "Capo 5 playing E, B, C#m, and A shapes.",
        "Capo 2 playing F, C, Dm, and Bb shapes."
      ],
      "correctIndex": 3,
      "explanation": "Capo 2 raises F, C, Dm, and Bb shapes up two semitones to sound as G, D, Em, and C, letting you compare guitar voicings without moving the vocal key at all."
    },
    {
      "id": "key-test-q12",
      "page": 10,
      "question": "Why compare open G–D–Em–C against capo 2 F–C–Dm–Bb shapes when both sound in the exact same key?",
      "options": [
        "To change the melody's tessitura by a whole step.",
        "To hear differences in ringing open strings and guitar brightness and see which leaves the singer more sonic room.",
        "Because open G chords cannot support a chorus starting on G.",
        "To test whether the drummer plays louder with a capo."
      ],
      "correctIndex": 1,
      "explanation": "Even in the same sounding key, different capo voicings alter string resonance and brightness—and one voicing can carve out noticeably clearer space for the voice."
    }
  ],
  "third-harmony": [
    {
      "id": "third-harmony-q01",
      "page": 1,
      "question": "What two musical relationships must a harmony singer track simultaneously?",
      "options": [
        "Each note must stay four semitones above the lead, and every vowel must differ from the lead.",
        "Each note must double the bass, and the rhythm must be twice as fast as the lead.",
        "Each note must fit vertically against the lead, and successive notes must form a horizontal line you can remember independently.",
        "Each note must sit an octave below the lead, and the volume must match the drums."
      ],
      "correctIndex": 2,
      "explanation": "Strong harmony singing balances vertical blend against the lead with horizontal independence—learning the harmony as its own melody first keeps you from drifting back onto the lead."
    },
    {
      "id": "third-harmony-q02",
      "page": 2,
      "question": "In C major, why do the diatonic thirds C–E, D–F, and E–G have different semitone sizes?",
      "options": [
        "Because D–F and E–G are actually fourths in C major.",
        "Because C–E is a major third (4 semitones) while D–F and E–G are minor thirds (3 semitones); counting two scale steps preserves the key as semitone distance shifts.",
        "Because diatonic thirds ignore the key signature.",
        "Because C–E is a minor third while D–F is a major third."
      ],
      "correctIndex": 1,
      "explanation": "A diatonic third spans two steps of the home scale, naturally alternating between major thirds (C–E) and minor thirds (D–F, E–G) so every harmony note stays inside the key."
    },
    {
      "id": "third-harmony-q03",
      "page": 3,
      "question": "When practicing by stopping a slow lead halfway through, continuing your upper harmony, and letting the lead return, what should you mark if you slide toward the lead's pitch?",
      "options": [
        "Mark the note right before that moment as a reference anchor for the next pass.",
        "Delete the harmony from that point onward.",
        "Raise the lead track's volume until it overpowers your voice.",
        "Switch to singing the lead melody instead."
      ],
      "correctIndex": 0,
      "explanation": "Marking the note just before you get pulled toward the lead gives you a concrete landmark to lock in on the next pass so your harmony holds its own direction."
    },
    {
      "id": "third-harmony-q04",
      "page": 4,
      "question": "Over C, Dm, Em, and C, the lead sings C, D, E, C while the harmony sings E, F, G, C. What makes the final bar require careful slow rehearsal?",
      "options": [
        "The harmony modulates to G major on the final bar.",
        "The lead has to jump up a fifth to match G.",
        "C is not part of the final C major chord.",
        "Both voices land on the same final C (unison), requiring a larger downward jump from G to C in an octave both singers can share."
      ],
      "correctIndex": 3,
      "explanation": "Dropping from G down to C to meet the lead in unison is a wider leap than the earlier stepwise motion, so rehearsing it slowly in a shared octave keeps the landing clean."
    },
    {
      "id": "third-harmony-q05",
      "page": 5,
      "question": "How does the smoother convergence variation alter the final bar of C, Dm, Em, C?",
      "options": [
        "Both voices jump up to G over the final C chord.",
        "The lead holds its E while the harmony steps down from G to meet on E (the third of C).",
        "The harmony drops out completely on bar 4.",
        "The lead drops to C while the harmony rises to A."
      ],
      "correctIndex": 1,
      "explanation": "Meeting on E lets the lead hold steady while the harmony falls just a minor third from G, giving you a smoother, warmer third-of-the-chord unison to compare against ending on the root."
    },
    {
      "id": "third-harmony-q06",
      "page": 6,
      "question": "In the guitar-assisted harmony drill, which strings and frets give the lead (C–D–E) and the upper harmony (E–F–G)?",
      "options": [
        "High E string frets 1, 3, 5 for C–D–E, and B string open, fret 1, fret 3 for E–F–G.",
        "G string frets 1, 3, 5 for C–D–E, and B string frets 2, 4, 6 for E–F–G.",
        "B string frets 1, 3, 5 for C–D–E, and high E string open, fret 1, fret 3 for E–F–G.",
        "B string frets 0, 2, 4 for C–D–E, and high E string frets 1, 2, 4 for E–F–G."
      ],
      "correctIndex": 2,
      "explanation": "Picking C–D–E on B string frets 1–3–5 while singing E–F–G checked against high E (0–1–3)—and then reversing roles—builds two-way harmonic independence."
    },
    {
      "id": "third-harmony-q07",
      "page": 7,
      "question": "When learning a harmony against a recorded lead track, what playback technique helps you lock in your part and then test the unison blend?",
      "options": [
        "Pan the lead completely off and never bring it back.",
        "Turn the lead up to maximum volume from the first pass.",
        "Add heavy delay to the harmony so the unison entrance is blurred.",
        "Turn the lead down while learning, use a brief starting reference pitch then remove it, and bring the lead back up to listen for the exact instant both vowels join at the unison."
      ],
      "correctIndex": 3,
      "explanation": "Lowering the lead initially reduces pitch pull while you learn the harmony line; removing the cue pitch and restoring the lead then reveals how cleanly both vowels fuse at the unison."
    },
    {
      "id": "third-harmony-q08",
      "page": 8,
      "question": "Why does mechanically shifting every lead note up four semitones fail over the D minor chord in C, Dm, Em, C?",
      "options": [
        "Because four semitones above D is F sharp, which clashes with D minor's F natural.",
        "Because four semitones above C is E flat, which clashes with C major.",
        "Because four semitones is a fifth rather than a third.",
        "Because D minor does not contain a third."
      ],
      "correctIndex": 0,
      "explanation": "Parallel major thirds ignore the key signature and turn D into F sharp against Dm's F natural. Counting scale steps and checking chord tones keeps the harmony diatonic."
    },
    {
      "id": "third-harmony-q09",
      "page": 8,
      "question": "If a quick passing note in the lead melody creates an awkward collision with a moving third harmony, what practical fix does the lesson suggest?",
      "options": [
        "Change the chord progression to match the passing note.",
        "Move the harmony up a tritone for that single beat.",
        "Try holding the previous harmony note steady through the passing lead note.",
        "Remove the passing note from the lead melody."
      ],
      "correctIndex": 2,
      "explanation": "Holding the previous harmony pitch across a brief passing lead note avoids forced, awkward collisions while keeping the harmony line smooth and singable."
    },
    {
      "id": "third-harmony-q10",
      "page": 9,
      "question": "When arranging a three-attack bar with upper thirds and choosing one lyric word for both singers to meet on in unison, what expressive effect does removing the harmony on that word create?",
      "options": [
        "It disguises an out-of-tune lead vocal.",
        "It makes the tempo feel slower.",
        "It forces the chord progression to end on a minor chord.",
        "It makes agreement or unity audible right in the lyric."
      ],
      "correctIndex": 3,
      "explanation": "Converging onto a single unison word after harmonized attacks turns the texture shift itself into a lyrical highlight, making agreement physically audible."
    },
    {
      "id": "third-harmony-q11",
      "page": 10,
      "question": "Inspired by Beatles vocal arrangements, how does delaying a harmony entrance by one word change its dramatic feel compared with entering on the lead's first syllable?",
      "options": [
        "Early doubling sounds hesitant, while a delayed entrance hides the lead.",
        "Early doubling suggests solidarity, while a delayed entrance can sound like a reply.",
        "Both timings create the exact same emotional effect as long as the notes stay diatonic.",
        "Delaying the harmony by one word turns a third into an octave."
      ],
      "correctIndex": 1,
      "explanation": "Entering together from syllable one projects immediate solidarity, whereas entering a word later frames the second voice as answering or echoing the lead."
    },
    {
      "id": "third-harmony-q12",
      "page": 6,
      "question": "Why does the lesson ask you to reverse roles in the guitar harmony drill—picking the upper line (E–F–G) while singing the lower line (C–D–E)?",
      "options": [
        "Because training both directions ensures you can hold your own line whether you are singing above or below another part.",
        "Because only the upper line matters in a finished recording.",
        "Because the B string cannot be played softly enough for rehearsal.",
        "Because reversing roles changes the key from C major to G major."
      ],
      "correctIndex": 0,
      "explanation": "Swapping which voice you sing and which you pick prevents one-way habit dependence and sharpens your ear for hearing the interval from either side."
    }
  ],
  "countervoice": [
    {
      "id": "countervoice-q01",
      "page": 1,
      "question": "Why is opening silence useful before a supporting countervoice enters?",
      "options": [
        "It hides the tempo until the second bar.",
        "It establishes whose story we are hearing (the lead) before another voice comments, giving the countervoice a clear entrance and trajectory.",
        "It prevents the supporting singer from ever using contrary motion.",
        "It ensures both voices always sing the exact same lyrics."
      ],
      "correctIndex": 1,
      "explanation": "Letting the lead open alone establishes the primary perspective so that when the supporting vocal enters, changes direction, and exits, it feels purposeful rather than competing."
    },
    {
      "id": "countervoice-q02",
      "page": 2,
      "question": "How do oblique motion, contrary motion, and a dropout differ in vocal arranging?",
      "options": [
        "Oblique moves both voices up together; contrary moves them down together; dropout doubles both parts.",
        "Oblique is singing in unison; contrary is singing in parallel thirds; dropout is fading out the whole song.",
        "Oblique holds one voice while the other moves; contrary sends voices in opposite directions; dropout removes one part for a planned span.",
        "Oblique applies only to guitars; contrary applies only to bass; dropout applies only to drums."
      ],
      "correctIndex": 2,
      "explanation": "Combining oblique motion (one holds, one moves), contrary motion (opposite directions), and planned dropouts creates fresh textural contrast even over an unchanging chord loop."
    },
    {
      "id": "countervoice-q03",
      "page": 3,
      "question": "Why must you listen to the lead line alone before finalizing a backing vocal entrance that sounded beautiful in isolation?",
      "options": [
        "Because isolated backing tracks always play in the wrong key.",
        "Because backing vocals should only enter when the chords are silent.",
        "Because listeners cannot hear held notes beneath a moving melody.",
        "Because a backing entrance that feels lovely on its own might land right on top of and cover the lead sentence's most important syllable."
      ],
      "correctIndex": 3,
      "explanation": "Spotting where the lead's words carry the greatest attention protects crucial syllables from being masked by an otherwise attractive backing entrance."
    },
    {
      "id": "countervoice-q04",
      "page": 4,
      "question": "Over Fmaj7 → Em7, the lead moves A → G while the backing holds E below; over Dm7 → Cmaj7, the lead moves F → E while the backing climbs A → B below. Which two types of motion appear in order?",
      "options": [
        "Oblique motion first (E held against A → G), then contrary motion (F → E down against A → B up).",
        "Parallel motion first, then oblique motion.",
        "Contrary motion first, then parallel motion.",
        "Dropout first, then unison motion."
      ],
      "correctIndex": 0,
      "explanation": "Holding E while the lead steps A → G is oblique motion, and descending F → E while the backing rises A → B is contrary motion—with octaves chosen so the lead stays above."
    },
    {
      "id": "countervoice-q05",
      "page": 5,
      "question": "When you repeat the Fmaj7–Em7–Dm7–Cmaj7 progression but let the backing singer rest during Dm7 before re-entering on B under the final E, what changes?",
      "options": [
        "The final pair of pitches changes from B–E to A–E.",
        "The Cmaj7 chord turns into a Dm7 chord.",
        "The interruption changes the emotional weight of the arrival even though the final pair of pitches (B under E) stays identical.",
        "The lead melody must drop out during Cmaj7."
      ],
      "correctIndex": 2,
      "explanation": "A planned one-bar dropout during Dm7 clears space and makes the backing voice's return on B under E feel like a fresh arrival, despite using the exact same final interval."
    },
    {
      "id": "countervoice-q06",
      "page": 6,
      "question": "After speaking the lead line and marking the consonants that make its key words recognizable, when should the supporting voice enter?",
      "options": [
        "Directly on top of the sharpest opening consonant so they fuse.",
        "On an easy vowel just after one of those key consonants, with an equally careful release so a lingering vowel leaves the next word clear.",
        "Only during the last beat of the entire chorus.",
        "On a percussive consonant right before the lead speaks."
      ],
      "correctIndex": 1,
      "explanation": "Stepping in on a soft vowel right after a key lead consonant—and releasing cleanly—keeps the lead's diction crisp while weaving the countervoice smoothly around it."
    },
    {
      "id": "countervoice-q07",
      "page": 7,
      "question": "Why does the lesson recommend checking your lead and countervoice tracks in mono at a modest level before adding any reverb?",
      "options": [
        "Because mono exposes masking and early attention-grabbing backing phrases clearly so you can fix level or entrance timing before reverb blurs the mix.",
        "Because reverb cannot be applied to stereo vocal tracks.",
        "Because mono automatically shifts the countervoice later by one beat.",
        "Because stereo playback removes all consonants from the lead."
      ],
      "correctIndex": 0,
      "explanation": "Listening dry and in mono at low volume removes stereo width as a crutch, immediately showing whether lowering a supporting phrase or delaying its entrance improves intelligibility."
    },
    {
      "id": "countervoice-q08",
      "page": 8,
      "question": "What happens if a lead and countervoice start and end every single syllable together, and how can you fix the blur?",
      "options": [
        "They automatically create contrary motion; fix it by adding more consonants to the backing.",
        "The backing disappears completely; fix it by turning the backing louder than the lead.",
        "The chord progression loses its bass; fix it by singing both parts in unison.",
        "They can sound like one indistinct line; keep the backing pitch sustained through a lead change and remove backing consonants there, restoring only consonants that serve the meaning."
      ],
      "correctIndex": 3,
      "explanation": "Locked-step consonants and cutoffs can blur two voices into one muddy line; sustaining the backing vowel across a lead move and trimming unnecessary backing consonants lets the lead words emerge."
    },
    {
      "id": "countervoice-q09",
      "page": 9,
      "question": "In the eight-bar plan built around two absences (lead owns bar 1; backing drops out again at the most revealing word in bar 6), what expressive choice should guide the backing's return?",
      "options": [
        "Whether the chords should modulate up a half step in bar 7.",
        "Whether its return should reassure the singer, question the statement, or simply carry the sound into the next phrase.",
        "Whether the lead singer should stop singing in bar 7.",
        "Whether to double the tempo for the final two bars."
      ],
      "correctIndex": 1,
      "explanation": "Treating absences as dramatic framing lets the countervoice's re-entry act as commentary—reassuring, questioning, or bridging smoothly into the next phrase."
    },
    {
      "id": "countervoice-q10",
      "page": 10,
      "question": "Over the final Cmaj7, the lead sustains E while the backing sings the last few words on B, A, and G. What harmonic color does the middle A add against Cmaj7?",
      "options": [
        "A sixth against C",
        "A flat ninth against C",
        "A minor third against C",
        "A diminished fifth against C"
      ],
      "correctIndex": 0,
      "explanation": "Passing through A between B (major 7th) and G (5th) briefly colors the Cmaj7 chord with a warm sixth against C."
    },
    {
      "id": "countervoice-q11",
      "page": 10,
      "question": "When comparing that moving backing answer (B–A–G under a held lead E) against a held B, what artistic question helps you choose between them?",
      "options": [
        "Which option uses fewer notes on the piano roll.",
        "Whether E is higher than B in every octave.",
        "Whether Cmaj7 can be played without a guitar.",
        "Which voice the listener should remember after the ending."
      ],
      "correctIndex": 3,
      "explanation": "A moving countervoice draws final-moment attention away from the held lead, whereas a held B keeps the lead's sustained E in front—so your choice depends on which voice should linger in memory."
    },
    {
      "id": "countervoice-q12",
      "page": 4,
      "question": "When voicing the Fmaj7–Em7–Dm7–Cmaj7 countervoice exercise, why does the lesson remind you to choose octaves that preserve the order of voices?",
      "options": [
        "So both singers always stay in the exact same octave.",
        "Because oblique motion is impossible if the lead is higher.",
        "So the supporting line stays clearly below the lead rather than crossing above it and stealing focus.",
        "Because B cannot be sung below E on Cmaj7."
      ],
      "correctIndex": 2,
      "explanation": "Keeping the backing voice cleanly below the lead preserves the intended voice hierarchy and makes both the oblique and contrary contours easy for the listener to track."
    }
  ]
};
