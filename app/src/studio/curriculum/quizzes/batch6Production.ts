import type { QuizQuestion } from "./types.ts";

export const QUIZZES_PRODUCTION: Record<string, QuizQuestion[]> = {
  "groove": [
    {
      "id": "groove-q01",
      "page": 1,
      "question": "Why can two instruments that strike a beat at the exact same moment still feel crowded in a groove?",
      "options": [
        "Their note tails crowd the next accent",
        "Unison attacks consistently cancel out low-end frequencies in a 4/4 bar",
        "Playing together removes the need for a backbeat snare on beats two and four",
        "Two lines must consistently play in different octaves to establish pocket"
      ],
      "correctIndex": 0,
      "explanation": "Pocket depends on players agreeing on both where a beat lives and how much space it occupies. Because the end of a bass note shapes the groove as much as its attack, lingering tails can crowd the next accent."
    },
    {
      "id": "groove-q02",
      "page": 2,
      "question": "On a sixteen-step grid in 4/4, which steps correspond to the main quarter-note beats and the eighth-note offbeats?",
      "options": [
        "Main beats on 1, 4, 8, 12; eighth-note offbeats on 2, 6, 10, 14",
        "Main beats on 1, 5, 9, 13; eighth-note offbeats on 3, 7, 11, 15",
        "Main beats on 1, 3, 5, 7; eighth-note offbeats on 2, 4, 6, 8",
        "Main beats on 2, 6, 10, 14; eighth-note offbeats on 4, 8, 12, 16"
      ],
      "correctIndex": 1,
      "explanation": "In a sixteen-step bar of 4/4, each quarter note spans four steps (1, 5, 9, 13), placing the eighth-note offbeats halfway between them on steps 3, 7, 11, and 15."
    },
    {
      "id": "groove-q03",
      "page": 2,
      "question": "How does an interlocking rhythm pattern differ from a unison attack between kick and bass?",
      "options": [
        "An interlocking pattern alternates bars so kick and bass does not play in the same measure",
        "A unison attack separates the instruments by an eighth note, while interlocking lands them together",
        "An interlocking pattern places one instrument's hit inside a gap left by the other, rather than joining both on the same step",
        "An interlocking pattern requires hi-hats to double every bass note on the even steps"
      ],
      "correctIndex": 2,
      "explanation": "A unison attack joins two instruments on one step for weight, whereas an interlocking pattern lets one instrument speak inside a gap left by the other."
    },
    {
      "id": "groove-q04",
      "page": 3,
      "question": "When you tap your foot to the kick while singing the bass rhythm on one syllable, what does it reveal if your foot suddenly starts copying your voice?",
      "options": [
        "Your tempo has drifted too fast for a sixteen-step grid",
        "The kick drum is too quiet relative to the hi-hats",
        "The bassline is staying strictly on the chord roots",
        "That is the exact spot where the bass is making a competing claim about where the beat lives"
      ],
      "correctIndex": 3,
      "explanation": "When your foot abandons the kick pulse to follow the sung bass rhythm, you have found where the bass pulls against the primary beat, letting you decide deliberately whether that extra emphasis helps the groove."
    },
    {
      "id": "groove-q05",
      "page": 4,
      "question": "In the two-bar Dm7–G7 drill with kicks on steps 1 and 9 and snares on 5 and 13, how does the bass interact with the two kicks?",
      "options": [
        "It starts on D in unison with the first kick on step 1, then answers the second kick on step 11 before repeating the pattern on G",
        "It plays on steps 5 and 13 in unison with the snare throughout both bars",
        "It holds a single whole note from step 1 to step 16 with no offbeat movement",
        "It avoids step 1 entirely and enters only on steps 7 and 15"
      ],
      "correctIndex": 0,
      "explanation": "Locking the first D with the step-1 kick anchors the downbeat, while answering the step-9 kick on step 11 creates a clean interlocking bounce that repeats over G7."
    },
    {
      "id": "groove-q06",
      "page": 5,
      "question": "In the Dm7–G7 note-length variation, why does the G7 bar feel broader even though the kick pattern stays fixed?",
      "options": [
        "The tempo drops by half during the G7 bar",
        "The Dm7 bar shortens its first D to an eighth with A on the 'and' of two, while G7 sustains its low G through beat two before moving to D on the 'and' of three",
        "The snare moves from beats two and four to beat three on G7",
        "The G7 bar removes the bass completely until beat four"
      ],
      "correctIndex": 1,
      "explanation": "Contrasting a short eighth-note D on Dm7 with a low G sustained through beat two on G7 changes the perceived breadth of the second bar without altering a single kick hit."
    },
    {
      "id": "groove-q07",
      "page": 6,
      "question": "When practicing the D (5th fret, A string) and G (3rd fret, low E string) bass groove with your thumb on guitar, how should you control note length?",
      "options": [
        "Let every bass note ring freely until the next chord change",
        "Use a heavy pick stroke and add reverb to smooth out the endings",
        "Touch the string again deliberately to end each note cleanly, practicing the snare tap with the other hand before combining motions",
        "Slide down to the open string at the end of every beat"
      ],
      "correctIndex": 2,
      "explanation": "Deliberately touching the string to mute each note gives you exact control over bass duration, and separating the snare tap first builds clean hand independence."
    },
    {
      "id": "groove-q08",
      "page": 7,
      "question": "What does muting the two-velocity hi-hats after the loop settles help you verify?",
      "options": [
        "Whether the snare needs a louder velocity on step 13",
        "Whether the chord progression works without any bass notes",
        "Whether the project needs a faster sixteenth-note grid",
        "Whether the kick and bass alone already imply the offbeats"
      ],
      "correctIndex": 3,
      "explanation": "If the groove still implies the eighth-note offbeats once the hats are muted, you can keep the hats low in the mix so intricate vocal rhythms stay clear."
    },
    {
      "id": "groove-q09",
      "page": 8,
      "question": "You added an extra kick under every quick bass note and the pulse started feeling blurred. What is the best diagnostic fix?",
      "options": [
        "Remove the kick beneath the quickest bass note, listen at low volume to confirm the note clears up, and keep the next strong kick as the reunion point",
        "Raise the volume of both the kick and bass until the downbeat stands out",
        "Quantize the hi-hats to thirty-second notes to mask the extra kicks",
        "Double the bass part an octave higher so it cuts through the kicks"
      ],
      "correctIndex": 0,
      "explanation": "Mirroring every fast bass move with a kick creates competing attacks that blur the pulse. Stripping the kick under the quick note restores clarity while letting the next strong kick reunite the parts."
    },
    {
      "id": "groove-q10",
      "page": 9,
      "question": "How can speaking a draft verse rhythm across two bars improve your bassline placement?",
      "options": [
        "It tells you which bass fret is easiest to reach with your thumb",
        "It shows where the last important syllable lands so the bass can answer just after it on the second pass, aligning the groove with the singer's breathing",
        "It guarantees the bass only plays on beats one and three",
        "It eliminates the need for a snare backbeat during the verse"
      ],
      "correctIndex": 1,
      "explanation": "Designing the bass answer right after the final important spoken syllable builds the groove around the singer's breath and naturally frames where one sentence ends and the next begins."
    },
    {
      "id": "groove-q11",
      "page": 10,
      "question": "After dropping the second kick from both bars, what changes when you move the single bass attack from beat three to the following eighth note?",
      "options": [
        "The bar shortens from sixteen steps to fourteen steps",
        "The chord progression shifts from Dm7–G7 to Am–Dm",
        "Keeping the bass on beat three supplies the absent beat directly, whereas shifting it to the next eighth asks the listener to feel the missing beat themselves",
        "The snare automatically moves to half time on beat three"
      ],
      "correctIndex": 2,
      "explanation": "A bass hit on beat three fills in for the removed kick with physical certainty, while pushing it an eighth note later leaves beat three empty for the listener's body to supply."
    },
    {
      "id": "groove-q12",
      "page": 8,
      "question": "Why is checking the removed kick at low playback volume especially useful when diagnosing competing low-end attacks?",
      "options": [
        "Low volume disables the stereo panning on the hi-hats",
        "Sub-bass frequencies only become audible when monitors are turned down",
        "Low volume automatically compresses the snare and kick together",
        "Listening quietly strips away loudness bias so you can immediately hear whether the quick bass note speaks more clearly without the extra kick"
      ],
      "correctIndex": 3,
      "explanation": "Checking at low volume makes rhythmic clutter and competing attacks obvious; if the quick bass note immediately snaps into focus once the extra kick is gone, you have confirmed the cause."
    }
  ],
  "backbeat": [
    {
      "id": "backbeat-q01",
      "page": 1,
      "question": "What actually changes—and what stays the same—when a groove switches into half time?",
      "options": [
        "The main snare accent returns half as often at the same tempo",
        "The underlying quarter notes slow to half speed, while the snare stays on beats two and four",
        "The time signature changes from 4/4 to 2/4 so each bar is half as long",
        "The vocal melody is forced to halve its syllable speed to match the snare"
      ],
      "correctIndex": 0,
      "explanation": "Half time widens the scale of the heavy accents without changing the underlying quarter-note clock, giving a singer room to either stretch a thought or deliver a faster stream of words."
    },
    {
      "id": "backbeat-q02",
      "page": 2,
      "question": "On a sixteen-step grid in 4/4, how do you convert a standard backbeat snare into a half-time snare?",
      "options": [
        "Move the snare hits from steps 1 and 9 to steps 5 and 13",
        "Move the snare hits from steps 5 and 13 to step 9 while keeping the sixteen-step bar length unchanged",
        "Delete steps 9 through 16 so the bar loops after eight steps",
        "Add extra snare hits on steps 3, 7, 11, and 15"
      ],
      "correctIndex": 1,
      "explanation": "Standard backbeats sit on beats two and four (steps 5 and 13). Moving the main snare to beat three (step 9) creates half time while the bar still spans all sixteen steps."
    },
    {
      "id": "backbeat-q03",
      "page": 3,
      "question": "While clapping the snare change from beats two and four to beat three over steady eighth-note guitar, what should you do if your spoken beat count starts slowing down with your body?",
      "options": [
        "Stop counting aloud and follow your head movement instead",
        "Switch the guitar from eighth notes to whole notes",
        "Bring the metronome forward until the steady counted beats and the wider half-time clap feel independent",
        "Lower the BPM until the claps feel natural on beats two and four again"
      ],
      "correctIndex": 2,
      "explanation": "Half time can trick your body into dragging the pulse. Bringing the metronome forward trains the steady quarter-note clock and the wider beat-three accent to operate independently."
    },
    {
      "id": "backbeat-q04",
      "page": 4,
      "question": "In the Am–Dm loop comparing regular backbeat (two and four) against half time (beat three), why do you hold a single A note over both chords?",
      "options": [
        "Because A is not a chord tone in either Am or Dm, creating maximum dissonance",
        "To practice muting the hi-hats on beats two and four",
        "To force the kick drum to move off beat one",
        "Holding one steady pitch over identical kick and hats isolates the drum change so you hear its pure rhythmic effect"
      ],
      "correctIndex": 3,
      "explanation": "Keeping the kick, eight steady hats, and a single sustained A constant removes melodic and harmonic distractions so the shift from two-and-four to beat three stands out clearly."
    },
    {
      "id": "backbeat-q05",
      "page": 5,
      "question": "In the four-bar Am–Dm vocal drill (A–C–E over Am; A–F–D over Dm), how does the phrase ending change in the half-time setting?",
      "options": [
        "The final note moves from beat four to beat three and sustains across where the old fourth-beat accent used to land",
        "The final note is removed entirely so beat three stays silent",
        "All three notes are squeezed into beat one before the snare arrives",
        "The melody shifts up an octave to compensate for the slower BPM"
      ],
      "correctIndex": 0,
      "explanation": "Bringing the last note onto beat three and holding it through the former beat-four accent lets the melody ride the new half-time center of gravity instead of fighting the old backbeat."
    },
    {
      "id": "backbeat-q06",
      "page": 6,
      "question": "How does keeping your strumming wrist moving in continuous eighth notes help when you shift muted guitar accents from beats two and four to beat three?",
      "options": [
        "It automatically doubles the volume of the chorus vocal",
        "It gives your hand a steady internal clock even on missed strokes, letting the guitar alter perceived pace without losing time",
        "It eliminates the need for a kick drum on beat one",
        "It forces every chord change to happen on the upbeat of three"
      ],
      "correctIndex": 1,
      "explanation": "A continuous eighth-note wrist motion anchors the underlying pulse while letting you make only beat three audible, changing the perceived scale of movement cleanly beneath your voice."
    },
    {
      "id": "backbeat-q07",
      "page": 7,
      "question": "Before testing a softer hi-hat pattern under a half-time snare, why should you copy the drum region and match snare velocities first?",
      "options": [
        "Because DAWs cannot edit snare positions on an original region",
        "To make the half-time snare louder than the regular backbeat",
        "So kick, hats, and snare loudness stay identical for a clean comparison before you test whether reducing high-frequency hat movement helps a held vocal",
        "To ensure the half-time version runs at half the project BPM"
      ],
      "correctIndex": 2,
      "explanation": "Controlling variables—identical kick, hats, and matched snare velocity—lets you evaluate the half-time shift fairly before reducing high-frequency hat chatter to open space for a sustained vocal."
    },
    {
      "id": "backbeat-q08",
      "page": 8,
      "question": "Why is moving the snare to beat three AND halving the project BPM in the same pass a common mistake?",
      "options": [
        "It makes the kick drum disappear on beat one",
        "It causes the chords to transpose down a fifth",
        "It prevents the metronome from playing in 4/4",
        "It changes two different relationships at once"
      ],
      "correctIndex": 3,
      "explanation": "True half time preserves the project BPM and bar length so chords change in the exact same places. Restoring the original BPM and muting the hats confirms that the kick-to-snare spacing alone communicates the feel."
    },
    {
      "id": "backbeat-q09",
      "page": 9,
      "question": "When testing the longest vowel in your chorus against a half-time snare, what expressive contrast are you comparing?",
      "options": [
        "Starting the vowel right on the beat-three snare for clear impact versus letting the vowel float across the snare",
        "Singing the vowel in falsetto versus chest voice",
        "Cutting the vowel short before beat two versus holding it for four full bars",
        "Panning the vowel left versus centering the snare"
      ],
      "correctIndex": 0,
      "explanation": "Aligning the vowel's onset with the half-time snare gives the word a heavy, decisive landing, whereas sustaining it across the snare creates a floating, weightless arrival."
    },
    {
      "id": "backbeat-q10",
      "page": 10,
      "question": "If you switch to half time midway through a four-bar vocal phrase while keeping the melody and bass identical, what small guitar cue can signal the shift?",
      "options": [
        "Strumming a full bar of sixteenth notes right over the vocal",
        "A shortened guitar stroke just before the change to signal the new scale of movement",
        "Dropping the guitar an octave lower on beat one of bar one",
        "Sustaining a loud open chord through the entire beat-three snare"
      ],
      "correctIndex": 1,
      "explanation": "A brief, shortened guitar stroke right before the transition creates a physical cue that prepares the listener's ear for the wider half-time stride."
    },
    {
      "id": "backbeat-q11",
      "page": 1,
      "question": "How does the extra distance between half-time snare accents affect what a singer can do melodically?",
      "options": [
        "It restricts the singer to one syllable per bar",
        "It forces the singer to avoid resting between phrases",
        "It opens room either to stretch a single thought across more time or to weave a faster stream of words between accents",
        "It requires the singer to double every vocal phrase in harmony"
      ],
      "correctIndex": 2,
      "explanation": "Because the heavy snare lands half as often while the underlying pulse stays steady, the singer gains wider phrasing space for either long sustained lines or brisk conversational delivery."
    },
    {
      "id": "backbeat-q12",
      "page": 10,
      "question": "When evaluating a mid-phrase switch to half time, what critical musical judgment should you make about the second half?",
      "options": [
        "Whether the project BPM was cut accurately in half",
        "Whether every hi-hat hit is at maximum velocity",
        "Whether the bassline switched to a new chord progression",
        "Whether the half-time shift makes the second half feel more intimate, heavier, or merely less energetic than the first"
      ],
      "correctIndex": 3,
      "explanation": "A half-time drop can deepen intimacy or weight, or it can accidentally drain momentum—testing it with identical melody and bass reveals which emotional effect it actually produces."
    }
  ],
  "takes": [
    {
      "id": "takes-q01",
      "page": 1,
      "question": "Why does a take comparison become unreliable if the entrance timing, singing volume, and microphone position all change between takes?",
      "options": [
        "You cannot tell which change helped",
        "Digital recorders cannot align tracks recorded at different microphone distances",
        "Changing volume automatically alters the tempo of the backing track",
        "You should consistently keep every variable random so the best take feels spontaneous"
      ],
      "correctIndex": 0,
      "explanation": "A useful take comparison answers one narrow question. Documenting and holding the rest of the setup steady ensures you know exactly why the winning take worked."
    },
    {
      "id": "takes-q02",
      "page": 2,
      "question": "Why won't turning down playback gain fix a vocal take that clipped on the way in?",
      "options": [
        "Playback gain only affects the headphone mix and not the exported WAV",
        "Overloaded digital input gain already flattened the peaks into distortion during capture, and lowering playback leaves that distortion intact",
        "Playback gain raises the room noise floor whenever you turn it down",
        "Input gain and playback gain are linked so lowering one consistently lowers the other"
      ],
      "correctIndex": 1,
      "explanation": "Input gain sets the recorded signal level before conversion, while playback gain only adjusts listening volume afterward. Leaving headroom on the loudest phrase prevents baked-in peak distortion."
    },
    {
      "id": "takes-q03",
      "page": 3,
      "question": "Why should you listen through headphones to ten seconds of room silence—and listen again during a quiet word—before recording?",
      "options": [
        "To warm up the microphone diaphragm before singing loudly",
        "To measure the exact BPM of the room reflections",
        "To catch continuous low hums, periodic ticks, or clap reflections, since quiet gaps between phrases expose noise that sustained notes hide",
        "To set the playback gain as high as possible without feedback"
      ],
      "correctIndex": 2,
      "explanation": "Sustained notes mask room problems, whereas quiet words and phrase gaps reveal hums, ticks, and slap reflections that can ruin an otherwise great take."
    },
    {
      "id": "takes-q04",
      "page": 4,
      "question": "In the G–C–G–D entrance comparison (Take A on beat one of G vs. Take B on the preceding eighth), why must you record a lead-in bar before G?",
      "options": [
        "So the metronome has time to ramp up to the target tempo",
        "So the acoustic guitar can tune up during the count-in",
        "Because Take A requires four extra beats of silence to match playback gain",
        "So the early eighth-note pickup before beat one of G in Take B is actually captured instead of cut off"
      ],
      "correctIndex": 3,
      "explanation": "Without a lead-in bar before the first chord, an anticipatory eighth-note entrance before beat one of G gets clipped by the start of the recording."
    },
    {
      "id": "takes-q05",
      "page": 5,
      "question": "Once you lock in your preferred entrance over G–C–G–D, what does comparing a final vowel cut off just before beat four of D against one held to the next downbeat test?",
      "options": [
        "The emotional effect of leaving a breath at the end of the phrase versus carrying the line all the way to the next downbeat",
        "Whether the microphone stand was placed too far from the singer",
        "Whether the chord progression needs a half-time snare on beat three",
        "How much input gain headroom is left on the D chord"
      ],
      "correctIndex": 0,
      "explanation": "Keeping the first word and accompaniment identical isolates the release, letting you hear directly how a closing breath changes the emotional weight of the phrase."
    },
    {
      "id": "takes-q06",
      "page": 6,
      "question": "What practical mic-placement adjustments are recommended before comparing two vocal or acoustic guitar takes?",
      "options": [
        "Move the mic closer on Take B so the vocal sounds warmer than Take A",
        "Mark feet and stand positions, turn slightly across the mic if air bursts dominate the first word, or aim toward the guitar's neck joint for string detail—then lock one position",
        "Aim the microphone directly at the guitar soundhole and sing louder to mask air bursts",
        "Hold the microphone in your hand so you can adjust distance mid-phrase"
      ],
      "correctIndex": 1,
      "explanation": "Marking positions prevents accidental tone shifts, turning slightly off-axis tames plosive air bursts, and aiming near the neck joint captures clear acoustic string detail before you compare performances."
    },
    {
      "id": "takes-q07",
      "page": 7,
      "question": "How should you structure a blind playback comparison between Take A and Take B in your DAW?",
      "options": [
        "Play both takes at the same time and pan them hard left and right",
        "Consistently play Take A first at its raw recorded level so you remember the baseline",
        "Put each take on its own aligned track, match playback loudness, alternate which one plays first, and note your preferred entrance before checking which track it was",
        "Choose whichever waveform looks smoother and taller in the timeline"
      ],
      "correctIndex": 2,
      "explanation": "Matching loudness, alternating playback order, and deciding before looking at track names eliminates order bias and loudness bias."
    },
    {
      "id": "takes-q08",
      "page": 8,
      "question": "If an entrance still sounds rushed after you match playback levels and listen with your eyes closed, what should you check before blaming the singer's phrasing?",
      "options": [
        "Whether the microphone cable is picking up a low hum",
        "Whether the backing guitar needs more reverb",
        "Whether the final vowel was held too long on the previous bar",
        "Compare the entrance against the count-in to see if the count-in itself threw off the timing"
      ],
      "correctIndex": 3,
      "explanation": "A misleading or uneven count-in can push a singer early before the phrase even begins, so checking the entrance against the count-in prevents misdiagnosing the singer's feel."
    },
    {
      "id": "takes-q09",
      "page": 9,
      "question": "Why does writing a brief intention beside each take—such as 'asking permission' vs. 'announcing a decision'—improve how you judge timing?",
      "options": [
        "Because the same early entrance can feel eager for one dramatic intention and impatient for another, grounding timing choices in what the narrator is trying to do",
        "Because it reminds you which microphone position you used on each track",
        "Because it guarantees the on-beat entrance will consistently win in a verse",
        "Because it tells you how much input gain to set on the preamp"
      ],
      "correctIndex": 0,
      "explanation": "Timing is does not purely mechanical; tying each take to a specific narrative intention reveals whether an early or on-beat entrance actually serves the story."
    },
    {
      "id": "takes-q10",
      "page": 10,
      "question": "After picking the winning delivery, what do you learn by repeating it at a second microphone distance and comparing at matched loudness?",
      "options": [
        "Whether the song needs a faster tempo to hide room reflections",
        "Whether a closer perspective with breath detail or a farther perspective with more room sound better fits the singer's relationship to the imagined listener",
        "Whether turning down playback gain removes digital clipping",
        "Whether the singer should switch to a different chord progression"
      ],
      "correctIndex": 1,
      "explanation": "At matched loudness, mic distance becomes a storytelling choice: closer captures intimate breath detail, while farther embeds the voice in more room ambience."
    },
    {
      "id": "takes-q11",
      "page": 8,
      "question": "Why can looking at a 'prettier' waveform mislead you during take selection?",
      "options": [
        "Smaller waveforms consistently contain more room reflections",
        "Waveforms hide whether the song is in 4/4 or 3/4",
        "A fuller-looking waveform often just reflects a louder take, tempting you to pick volume over the actual quality of the first consonant, vowel center, and release",
        "Waveforms only display playback gain and does not show input gain"
      ],
      "correctIndex": 2,
      "explanation": "Our ears equate louder with better, and taller waveforms reinforce that bias. Lowering the louder take and closing your eyes lets you judge the consonant, vowel center, and release honestly."
    },
    {
      "id": "takes-q12",
      "page": 7,
      "question": "Why is alternating which take you listen to first important when comparing two aligned vocal tracks?",
      "options": [
        "It prevents your headphones from distorting on the second pass",
        "It automatically equalizes the input gain between both tracks",
        "It forces the DAW to mute the backing track on alternate passes",
        "It counteracts order bias, since whichever take you hear first or second can unfairly anchor your ear"
      ],
      "correctIndex": 3,
      "explanation": "Listening in only one fixed order can bias your judgment toward the first impression or the freshest memory; alternating playback order keeps the comparison fair."
    }
  ],
  "arrange": [
    {
      "id": "arrange-q01",
      "page": 1,
      "question": "How can a single repeated chord sequence support an intro, a verse, and a chorus without sounding flat?",
      "options": [
        "Shift focus from texture to story to hook",
        "By changing the key signature and BPM at the start of every section",
        "By playing every instrument at maximum volume from bar one so the groove does not drop",
        "By removing the melody during the chorus so the chords stand out"
      ],
      "correctIndex": 0,
      "explanation": "Arrangement directs listener attention. Even over the exact same chords, changing texture and focus turns three passes into distinct dramatic sections."
    },
    {
      "id": "arrange-q02",
      "page": 2,
      "question": "How can a chorus feel larger than a busy middle-register verse even while shrinking in density?",
      "options": [
        "By muting the bass and stacking three extra rhythm guitars in the middle register",
        "By expanding in register—such as placing a single sustained high harmony over a low bass—so the arrangement grows wider in pitch while becoming less cluttered in time",
        "By speeding up the tempo by 15 BPM at the chorus downbeat",
        "By doubling the number of sixteenth-note hi-hats while keeping every instrument in one octave"
      ],
      "correctIndex": 1,
      "explanation": "Density is rhythmic activity over time, while register is pitch height. Opening the vertical gap between a low bass and a high sustained harmony can feel much bigger than a crowded mid-range groove."
    },
    {
      "id": "arrange-q03",
      "page": 3,
      "question": "When you play your sketch with your eyes closed without counting bars and consistently anticipate the chorus before it arrives, what should you consider?",
      "options": [
        "Adding four more bars to the verse so the listener stops expecting the chorus",
        "Removing the intro so the chorus begins on bar one",
        "Using a shorter verse or inserting a deliberate pause so the arrangement works with that expectation instead of dragging past it",
        "Raising the playback volume until the verse feels shorter"
      ],
      "correctIndex": 2,
      "explanation": "Listening with closed eyes reveals your real rhythmic patience. When expectation arrives early, trimming the verse or building a deliberate pause turns that tension into momentum."
    },
    {
      "id": "arrange-q04",
      "page": 4,
      "question": "In the Cmaj7–Em7–Am7–Fmaj7 arrangement build, how do the three four-bar passes differentiate the intro, verse, and chorus?",
      "options": [
        "Full band on the intro, solo drums on the verse, and two upper chord notes on the chorus",
        "Bass and backbeat on the intro, silence on the verse, and acoustic strumming alone on the chorus",
        "Continuous dense strumming on all three passes with only volume automation",
        "Two picked upper notes per chord for the intro, bass and lead voice for the verse, and a steady backbeat plus a higher answer only on the third pass"
      ],
      "correctIndex": 3,
      "explanation": "Staggering entrances—spare upper tones for the intro, grounded bass and voice for the verse, and backbeat plus high answer for the chorus—gives each pass a clear job."
    },
    {
      "id": "arrange-q05",
      "page": 5,
      "question": "In the Cmaj7–Em7–Am7–Fmaj7 common-tone technique, what happens to the high E across the intro, verse, and chorus?",
      "options": [
        "It is held through the intro (as a chord tone in all four chords), dropped when the verse singer enters, and restored as a sung harmony in the chorus so the pitch has a new owner",
        "It stays on the guitar at full volume through every bar of the song",
        "It is replaced by F# in the chorus to create chromatic dissonance",
        "It only appears on beat four of Fmaj7 as a bass pickup"
      ],
      "correctIndex": 0,
      "explanation": "Because E belongs to all four harmonies, dropping it for the verse clears vocal room and bringing it back as a sung chorus harmony gives a familiar thread a fresh emotional owner."
    },
    {
      "id": "arrange-q06",
      "page": 6,
      "question": "Why should you record the three guitar gestures—light upper-string picking for the intro, thumb-led low notes for the verse, and a wider strum for the chorus title—without drums first?",
      "options": [
        "Because drums cannot be added after acoustic guitar is recorded",
        "To verify whether your hands and register shifts alone can communicate the song's form before relying on percussion",
        "To prevent the guitar from clashing with the vocal consonants",
        "Because wider strums consistently drift off tempo when played with a backbeat"
      ],
      "correctIndex": 1,
      "explanation": "Testing the arrangement bare ensures the physical contrast in register and strumming gesture genuinely delineates the sections rather than leaning on drums to do all the work."
    },
    {
      "id": "arrange-q07",
      "page": 7,
      "question": "How does ending the last verse bass note one beat early and bringing the low end back with the chorus kick shape the transition?",
      "options": [
        "It hides a weak chord change by filling beat four with reverb",
        "It shifts the chorus into half time automatically",
        "It creates a brief low-end gap that makes the chorus kick and bass return feel decisive—best judged by listening from several bars before it",
        "It shortens the verse from four bars to three bars"
      ],
      "correctIndex": 2,
      "explanation": "Pulling the bass out one beat early opens a clean pocket of air before the chorus downbeat, and auditioning from several bars back confirms whether the drop lands naturally."
    },
    {
      "id": "arrange-q08",
      "page": 8,
      "question": "What is the best way to avoid the 'loop-building trap' of stacking a new part on every repeat while keeping every earlier layer running?",
      "options": [
        "Keep all earlier layers playing but lower the master fader by 6 dB",
        "Add two new instruments per repeat so the chorus stays louder than the verse",
        "Delete the chorus and extend the intro loop",
        "Replace the quiet intro figure with the verse vocal, returning just its final two notes during a vocal pause if you still miss it"
      ],
      "correctIndex": 3,
      "explanation": "Additive-only arranging causes ear fatigue and clutter. Swapping parts out—and quoting just a fragment of the intro motif in a vocal pause—keeps the arrangement alive and focused."
    },
    {
      "id": "arrange-q09",
      "page": 9,
      "question": "How can a recurring instrumental response serve the story as the audience learns new information across sections?",
      "options": [
        "Give the first mention of a person clear vocal space, save a recognizable instrumental response for when their importance becomes clear, and let that motif remind listeners of them later without extra exposition",
        "Play the same loud guitar riff under every lyric from bar one so the listener memorizes it immediately",
        "Mute all instruments whenever a character's name is sung",
        "Change the guitar figure every time the character is mentioned so it does not repeat"
      ],
      "correctIndex": 0,
      "explanation": "Pairing a distinct instrumental motif with a narrative reveal turns that figure into emotional shorthand, recalling the character later without needing another explanatory verse."
    },
    {
      "id": "arrange-q10",
      "page": 10,
      "question": "When testing a second chorus with one fewer track, what specific combination lets you compare open space against dense harmonic support?",
      "options": [
        "Mute the lead vocal, double the continuous pad, and raise the playback volume",
        "Remove the continuous pad, extend the highest vocal note, drop the bass an octave lower if possible, and compare at matched volume",
        "Remove the bass and kick while adding two extra synth pads",
        "Keep the pad loud and shorten the highest vocal note to an eighth note"
      ],
      "correctIndex": 1,
      "explanation": "Stripping the continuous pad while widening the vertical extremes (higher sustained vocal, lower octave bass) tests at matched loudness whether open space makes the refrain feel even larger."
    },
    {
      "id": "arrange-q11",
      "page": 2,
      "question": "What is the precise difference between density and register in an arrangement?",
      "options": [
        "Density is stereo panning width, while register is playback volume",
        "Density is the number of chords per bar, while register is the song's BPM",
        "Density is how much rhythmic activity occupies a span of time, while register is where that activity sits in pitch",
        "Density refers only to drums, while register refers only to vocals"
      ],
      "correctIndex": 2,
      "explanation": "Separating density (activity over time) from register (pitch height) gives you two independent levers to shape section contrast."
    },
    {
      "id": "arrange-q12",
      "page": 7,
      "question": "Why should you evaluate a one-beat bass cutout before the chorus by listening from several bars earlier rather than soloing just the transition bar?",
      "options": [
        "Because the bass note will not sound unless the DAW plays from bar one",
        "Because the chorus kick only triggers after four bars of playback",
        "Because soloing the transition bar changes the bass register",
        "Because the impact of a gap depends on the momentum built up across the preceding bars"
      ],
      "correctIndex": 3,
      "explanation": "A pre-chorus cutout works through contrast with the steady groove that came before it; starting several bars back lets you hear whether the release actually feels earned."
    }
  ],
  "mix": [
    {
      "id": "mix-q01",
      "page": 1,
      "question": "Which part of the song should you balance first to establish a practical starting point for the whole mix?",
      "options": [
        "The busiest few bars",
        "The quietest two bars of the intro, then leave every fader untouched for the chorus",
        "The final fade-out, working backward toward bar one",
        "Each soloed instrument one by one before ever playing them together"
      ],
      "correctIndex": 0,
      "explanation": "Setting clear priorities in the densest bars ensures every essential role—words, pulse, harmony—can coexist under maximum load, giving you a reliable anchor for the rest of the song."
    },
    {
      "id": "mix-q02",
      "page": 2,
      "question": "What is masking, and why can't a track meter alone tell you whether it is happening?",
      "options": [
        "Masking is digital clipping on the master bus, which only shows up in headphones",
        "Masking occurs when one sound makes another harder to distinguish—especially in similar pitch ranges at the same time—and a meter shows signal level without telling you whether words stay intelligible",
        "Masking is panning two instruments to opposite sides, which meters display as phase cancellation",
        "Masking is turning down a fader too far, which meters hide by auto-scaling"
      ],
      "correctIndex": 1,
      "explanation": "Two tracks can show healthy meter levels while still fighting over the same frequency range and obscuring the lyric. Ears, not meters, judge intelligibility."
    },
    {
      "id": "mix-q03",
      "page": 3,
      "question": "What does turning playback volume way down until you can barely follow the song reveal?",
      "options": [
        "Which track has the highest input gain distortion",
        "Whether your stereo pan pots are calibrated accurately",
        "Which part disappears first and which demands attention last—exposing issues like a repeated hi-hat staying obvious after the song title vanishes",
        "How much reverb tail is needed on the lead vocal"
      ],
      "correctIndex": 2,
      "explanation": "Ultra-quiet listening strips away excitement and highlights balance priorities. If a hat pokes out while the title disappears, trimming the hat restores focus before returning to normal volume."
    },
    {
      "id": "mix-q04",
      "page": 4,
      "question": "In the centered three-part balance exercise (voice, strummed guitar, restrained kick), how do you set the guitar and kick levels?",
      "options": [
        "Raise the kick until it is louder than the voice, then tuck the guitar barely audible",
        "Pan guitar hard left and kick hard right so they do not touch the centered voice",
        "Set all three faders to the exact same decibel number on the meters",
        "Bring the guitar up until chord changes read clearly beneath the words, bring the kick up until you can locate beat one with your eyes closed, and log the three gain settings as a reference"
      ],
      "correctIndex": 3,
      "explanation": "Balancing all three in mono center forces you to give each element just enough level to perform its job—harmony for guitar, beat-one anchor for kick—without stepping on the vocal."
    },
    {
      "id": "mix-q05",
      "page": 5,
      "question": "After panning a strummed guitar slightly left and a two-note piano response slightly right, what should you try if the piano disappears when you bring both back to center?",
      "options": [
        "Shorten the guitar sustain underneath the piano response and compare again rather than relying solely on panning",
        "Pan both instruments 100% hard left and right and boost the piano by 10 dB",
        "Mute the lead vocal so the piano has the center to itself",
        "Add a long reverb to the guitar to soften its attack"
      ],
      "correctIndex": 0,
      "explanation": "Panning can disguise sustain overlap, but checking back in center reveals whether the guitar's ringing tail is actually masking the piano reply; shortening the sustain fixes the root cause."
    },
    {
      "id": "mix-q06",
      "page": 6,
      "question": "How can a small change in guitar rhythm make a lower vocal fader setting feel unexpectedly clear?",
      "options": [
        "By strumming continuously through every consonant so the vocal sits on a bed of noise",
        "By moving short guitar strokes out from beneath quiet consonants and into the gaps between words so the consonants remain exposed",
        "By playing higher on the neck during the quietest consonants",
        "By doubling the guitar track and panning it wide"
      ],
      "correctIndex": 1,
      "explanation": "Quiet consonants carry word clarity. Moving sharp guitar strokes into the gaps between sung words stops them from covering those consonants, letting a calmer vocal level read effortlessly."
    },
    {
      "id": "mix-q07",
      "page": 7,
      "question": "When the densest chorus sounds strained as a sum, how should you make space—and how should you compare the new mix to an earlier one?",
      "options": [
        "Turn down only the lead vocal and compare the new mix louder to check punch",
        "Delete the chorus harmony tracks and normalize the chorus to 0 dB",
        "Lower the whole set of tracks proportionally to preserve their balance relationships, and compare earlier and later mixes at matched listening volume",
        "Turn up the master bus so the quieter verses catch up to the chorus"
      ],
      "correctIndex": 2,
      "explanation": "Proportional trim relieves master-bus strain without wrecking your carefully built balance, and volume-matched A/B listening prevents the louder version from winning unfairly."
    },
    {
      "id": "mix-q08",
      "page": 8,
      "question": "What is the danger of spending too long working with the solo button engaged on a supporting instrument?",
      "options": [
        "Soloing permanently alters the track's pan position",
        "Soloing hides string squeaks and buzzes that only appear in the full mix",
        "Soloing disables gain staging on the vocal track",
        "You can make a supporting part sound impressively full by itself while causing it to crowd the song"
      ],
      "correctIndex": 3,
      "explanation": "Solo is great for spotting a buzz or squeak, but mix decisions only matter in context. Checking every edit back in the full mix ensures the part still serves its specific job."
    },
    {
      "id": "mix-q09",
      "page": 9,
      "question": "How can transcribing key chorus words from playback without looking at your lyric sheet expose a hidden mix problem?",
      "options": [
        "If a small pivot word like 'still' disappears, you know to test lowering the instrument striking right beside it because that one word may carry the story's turn",
        "It tells you whether the song's tempo is too slow for the chorus",
        "It proves that the entire vocal track needs heavy compression",
        "It helps you decide whether to pan the lead vocal slightly off-center"
      ],
      "correctIndex": 0,
      "explanation": "Reading along fools your brain into filling in masked words. Listening blind catches vanished pivot words like 'still' so you can clear the exact instrument covering them."
    },
    {
      "id": "mix-q10",
      "page": 10,
      "question": "When comparing supporting instruments centered, gently separated, and widely separated (with the lead fixed in the middle) on both speakers and headphones, what boundary are you listening for?",
      "options": [
        "The point where the lead vocal finally moves to the left speaker",
        "How much width supports a musical conversation between the instruments before they start sounding disconnected like separate performances",
        "How wide you can pan before the bass disappears completely",
        "The exact pan percentage that makes the mix sound loudest on headphones"
      ],
      "correctIndex": 1,
      "explanation": "Too narrow can feel cramped, while overly wide panning—especially on headphones—can split instruments into isolated islands instead of a cohesive ensemble."
    },
    {
      "id": "mix-q11",
      "page": 2,
      "question": "What distinct roles do gain and pan play in a basic mix?",
      "options": [
        "Gain adjusts stereo width, while pan adjusts track loudness",
        "Gain removes low-end hum, while pan controls note length",
        "Gain changes a track's level, while pan places it between the left and right channels",
        "Gain affects only the vocal, while pan affects only drums and bass"
      ],
      "correctIndex": 2,
      "explanation": "Gain sets vertical prominence (how loud a track sits), while pan sets horizontal placement across the left-to-right stereo field."
    },
    {
      "id": "mix-q12",
      "page": 3,
      "question": "After adjusting a poking hi-hat based on a very quiet playback check, what should you do before making your next mix judgment?",
      "options": [
        "Leave the volume barely audible for the rest of the mixing session",
        "Mute the vocal and solo the hi-hat for five minutes",
        "Pan the hi-hat hard left to keep it out of the vocal's way",
        "Return to normal listening volume so your next decision reflects realistic playback"
      ],
      "correctIndex": 3,
      "explanation": "Low-volume checks are a diagnostic spotlight for balance outliers, not a permanent monitoring level—returning to normal volume keeps subsequent judgments grounded."
    }
  ],
  "bassline": [
    {
      "id": "bassline-q01",
      "page": 1,
      "question": "What is the most effective way to discover a bass pickup that makes a chord arrival feel inevitable?",
      "options": [
        "Sing the destination root and work back one note",
        "Pick a random high note an octave above the melody and slide down",
        "Start on the old chord's fifth and hold it across the barline",
        "Add three fast sixteenth notes before every downbeat regardless of the chord"
      ],
      "correctIndex": 0,
      "explanation": "In a low register, even a brief step redirects the ear's expectation. Hearing the destination first and stepping back by one note lets the arrival guide the pickup."
    },
    {
      "id": "bassline-q02",
      "page": 2,
      "question": "In G major approaching a D chord, how do C natural and C sharp differ as bass approaches?",
      "options": [
        "C natural is a chromatic approach a semitone below D, while C sharp is a diatonic approach a whole step below D",
        "C natural is a diatonic approach from the scale a whole step below D, while C sharp is a chromatic approach borrowed from outside the scale a semitone below D for a sharper pull",
        "Both C natural and C sharp are outside G major and create identical tension",
        "C natural resolves upward to G, while C sharp resolves downward to Em"
      ],
      "correctIndex": 1,
      "explanation": "C natural belongs to G major (whole step below D), whereas C sharp borrows a note outside the key just a semitone below D, tightening the gravitational pull toward the landing."
    },
    {
      "id": "bassline-q03",
      "page": 3,
      "question": "When you loop a root change and sing a neighboring pitch right before the downbeat, what perceptual question are you listening for?",
      "options": [
        "Whether the neighboring pitch is louder than the kick drum",
        "Whether the guitar is tuned accurately to the bass",
        "Whether your ear hears that neighbor as still belonging to the old harmony or as advance notice of the new chord",
        "Whether the song should switch from 4/4 to 6/8"
      ],
      "correctIndex": 2,
      "explanation": "Hearing the shift in allegiance—from lingering in the old chord to announcing the incoming root—trains your ear to choose pickups with intentional harmonic pull."
    },
    {
      "id": "bassline-q04",
      "page": 4,
      "question": "In the first G–D–Em–C bass pickup exercise, how do you build the approach from G into D so it stands out clearly?",
      "options": [
        "Play G for four full beats and add C sharp on beat one of the D bar",
        "Shorten every chord to two beats and put chromatic pickups before all four bars",
        "Play D on beat three of the G bar and hold it through the D bar",
        "Shorten the G bass note to three and a half beats, place C sharp on the last eighth, land on D on the downbeat, and keep Em and C plain on their roots"
      ],
      "correctIndex": 3,
      "explanation": "Carving just the final eighth of the G bar for C sharp while leaving Em and C unadorned isolates the chromatic pickup so you hear its exact momentum into D."
    },
    {
      "id": "bassline-q05",
      "page": 5,
      "question": "On the second pass of G–D–Em–C, what two pickups are paired for comparison?",
      "options": [
        "Approaching D with C natural (whole step) and approaching E with D sharp (semitone) at the end of the D bar",
        "Approaching G with F natural and approaching C with B flat",
        "Approaching D with F sharp and approaching C with G sharp",
        "Approaching every chord from a fifth above on beat four"
      ],
      "correctIndex": 0,
      "explanation": "Combining a diatonic whole-step pickup (C natural to D) with a chromatic semitone pickup (D sharp to E) lets you compare both step sizes across the same progression."
    },
    {
      "id": "bassline-q06",
      "page": 6,
      "question": "When practicing C (fret 3), C# (fret 4), and D (fret 5) on the A string against a low G on the 6th string, why must you stop the G with a muted fingertip before the pickup?",
      "options": [
        "To make the guitar sound like an upright bass",
        "So the two low pitches do not ring into each other and muddy the approach",
        "Because fret 4 cannot be fretted while the 6th string is vibrating",
        "To accent the pickup louder than the arriving D root"
      ],
      "correctIndex": 1,
      "explanation": "Low-register intervals blur rapidly when allowed to bleed together; damping the low G right before the pickup keeps the approach note crisp and focused."
    },
    {
      "id": "bassline-q07",
      "page": 7,
      "question": "On a sixteen-step MIDI grid, how should you program an eighth-note bass pickup so it leads the beat without stealing weight from the downbeat?",
      "options": [
        "Start on step 13 for four steps at maximum velocity and move the kick to step 15",
        "Start on step 16 for one step at higher velocity than the downbeat root",
        "Start on step 15 with a two-step length and slightly lower velocity than the arriving root, keeping the kick unchanged",
        "Start on step 14 with a three-step length overlapping step 1 of the next bar"
      ],
      "correctIndex": 2,
      "explanation": "Steps 15–16 give a clean eighth-note pickup, and tucking its velocity slightly below the arriving root lets it lean forward into the unchanged kick and downbeat rather than competing with them."
    },
    {
      "id": "bassline-q08",
      "page": 8,
      "question": "A chromatic bass approach sounds like an accidental wrong chord rather than a smooth pickup. What is the first thing to check?",
      "options": [
        "Whether the lead vocal is singing in the same octave as the bass",
        "Whether the hi-hats are too loud on the odd steps",
        "Whether the bass needs more reverb to blend the dissonance",
        "Whether the approach started too early or bled under the new root—shorten it to a single eighth and align the resolving root precisely with the chord change first"
      ],
      "correctIndex": 3,
      "explanation": "Chromatic tension works because it is brief and resolves cleanly. Over-long or overlapping chromatic notes read as harmonic mistakes until trimmed to a tight eighth right before the chord change."
    },
    {
      "id": "bassline-q09",
      "page": 9,
      "question": "How does mapping bass pickups against a singer's breaths affect the feel of a lyrical question?",
      "options": [
        "A rising pickup at the end of a question can invite the next line, whereas a held root beneath the last word lets the question hang in the air",
        "A rising pickup consistently ends the song, while a held root forces a faster tempo",
        "Bass pickups should only be placed directly on top of the singer's loudest vowel",
        "Holding the root prevents the singer from taking a breath before the next bar"
      ],
      "correctIndex": 0,
      "explanation": "Aligning bass motion with vocal breaths turns the low end into a conversational partner—either nudging the next lyric forward or letting a question linger."
    },
    {
      "id": "bassline-q10",
      "page": 10,
      "question": "When you compare approaching D downward from E flat against approaching D upward from C sharp (same octave and timing), what should guide your choice?",
      "options": [
        "Consistently pick the downward E flat because chromatic descents are louder",
        "Choose the direction that complements the melody—especially favoring contrary motion when the voice moves in the opposite direction",
        "Play both E flat and C sharp simultaneously on step 15",
        "Drop the D root an octave lower whenever you use E flat"
      ],
      "correctIndex": 1,
      "explanation": "Both E flat and C sharp pull into D by a semitone, so choosing the direction that counterbalances the melody's contour gives the arrangement stronger musical shape."
    },
    {
      "id": "bassline-q11",
      "page": 7,
      "question": "Why is keeping the kick drum unchanged while testing an eighth-note bass pickup on step 15 important?",
      "options": [
        "Because MIDI editors cannot move kicks once a bass note is on step 15",
        "Because kicks must consistently play on step 15 to match the bass",
        "It lets you hear whether the bass pickup genuinely leans into the downbeat without undermining the kick's rhythmic anchor",
        "Because changing the kick would transpose the bass pickup by a semitone"
      ],
      "correctIndex": 2,
      "explanation": "A steady kick acts as the fixed goalpost, making it immediately obvious whether the step-15 pickup creates forward pull or steals weight from beat one."
    },
    {
      "id": "bassline-q12",
      "page": 5,
      "question": "Across both passes of the G–D–Em–C exercise (Pass 1 with C#→D; Pass 2 with C→D and D#→E), how many distinct pickups do you have to compare?",
      "options": [
        "One pickup repeated identically on every chord",
        "Two pickups, both diatonic whole steps",
        "Four chromatic pickups, one for each bar",
        "Three pickups, each pointing to a specific chord landing with different step sizes"
      ],
      "correctIndex": 3,
      "explanation": "Pass 1 introduces C# into D, while Pass 2 adds C natural into D and D# into E—giving you three targeted pickups to evaluate against your vocal phrasing."
    }
  ],
  "layers": [
    {
      "id": "layers-q01",
      "page": 1,
      "question": "When a well-played singer, guitar, and piano all articulate the same beat in the middle register, how can you clear the collision?",
      "options": [
        "Separate their register, rhythm or role",
        "Turn all three faders up equally so none of them gets buried",
        "Keep them on the same beat and register, but add heavy reverb to all three",
        "Delete the piano and guitar completely until the chorus"
      ],
      "correctIndex": 0,
      "explanation": "Even beautiful parts clash when they share timing and register. Giving each layer a distinct role—pulse, pitch detail, or sustain—creates immediate clarity."
    },
    {
      "id": "layers-q02",
      "page": 2,
      "question": "How can a sound's envelope (attack, sustain, release) cause clutter even when MIDI notes look neatly separated on screen?",
      "options": [
        "MIDI notes consistently trigger two beats early in a DAW",
        "A sharp attack can mask a vocal consonant, while a long release tail can bleed across and obscure an intended gap",
        "Sustain only exists on acoustic instruments and does not affect MIDI tracks",
        "A fast release makes notes overlap into the following bar"
      ],
      "correctIndex": 1,
      "explanation": "Visual gaps in a piano roll do not guarantee audible gaps. Sharp attacks cover consonants and long releases fill empty beats unless you listen to the actual sound envelope."
    },
    {
      "id": "layers-q03",
      "page": 3,
      "question": "How do you pinpoint which specific instrument pair is fighting your voice during a crowded phrase?",
      "options": [
        "Solo the vocal track and boost its high frequencies until it sounds bright",
        "Turn the playback volume to maximum and sing as loudly as possible",
        "Mute the recorded vocal, sing over the backing at ordinary speaking volume to mark where you start working harder, then mute each instrument separately on that spot",
        "Pan the vocal hard left and the backing tracks hard right"
      ],
      "correctIndex": 2,
      "explanation": "Singing at normal speaking volume immediately reveals where you have to push to be heard, and muting backing instruments one by one isolates the exact culprit."
    },
    {
      "id": "layers-q04",
      "page": 4,
      "question": "In the Fmaj7–Am7–G–C interlocking drill, how do guitar and piano share each bar?",
      "options": [
        "Both guitar and piano play continuous quarter notes on beats one through four",
        "The piano strums beats one and three while the guitar answers on beat four",
        "The guitar plays only on beat four while the piano holds whole notes underneath",
        "The guitar strums beats one and three under the opening phrase, leaving beat four clear for a piano answer targeting A (Fmaj7), G (Am7), B (G), and E (C)"
      ],
      "correctIndex": 3,
      "explanation": "Keeping guitar strokes on beats one and three opens beat four as a dedicated window for crisp upper piano target notes without rhythmic collision."
    },
    {
      "id": "layers-q05",
      "page": 5,
      "question": "On the second pass of Fmaj7–Am7–G–C, how do you make the title feel like the widest point even after dropping a sustained pad?",
      "options": [
        "Bring guitar and piano together only on the title, then lift the piano up an octave while the guitar returns to short low strokes",
        "Keep the pad playing louder than both guitar and piano throughout the pass",
        "Move both guitar and piano down into the bass register for the entire pass",
        "Mute the piano on the title and strum the guitar on all four beats"
      ],
      "correctIndex": 0,
      "explanation": "Uniting guitar and piano selectively on the title—then separating them into high piano and short low guitar strokes—creates dramatic width without needing a constant pad."
    },
    {
      "id": "layers-q06",
      "page": 6,
      "question": "When accompanying a vocal line on guitar by stopping lower-string strokes with the edge of your picking hand, where should you add the upper strings?",
      "options": [
        "Directly on top of the first consonant of every line",
        "Only in the breath after the line, listening for how much more clearly the first consonant speaks",
        "Continuously across every beat while muting the bass strings",
        "Only on the final bar of the song"
      ],
      "correctIndex": 1,
      "explanation": "Damped low-string strokes leave vocal consonants exposed, while saving bright upper strings for the breath after the phrase adds shimmer without masking the lyrics."
    },
    {
      "id": "layers-q07",
      "page": 7,
      "question": "When placing piano responses into empty vocal beats, why should you check the arrangement with reverb turned off first?",
      "options": [
        "Because reverb permanently quantizes MIDI notes",
        "Because piano tracks should not use reverb in a finished demo",
        "To verify that the dry arrangement leaves a real, audible break before the next sung attack—restoring only a small amount of reverb afterward",
        "Because reverb only affects the guitar and does not the piano"
      ],
      "correctIndex": 2,
      "explanation": "Reverb tails can glue parts together and hide overlapping note endings. Confirming clean dry separation first ensures any reverb you add enhances space instead of blurring entries."
    },
    {
      "id": "layers-q08",
      "page": 8,
      "question": "Why can blindly raising a piano part by an octave backfire when trying to clear space for a singer?",
      "options": [
        "Higher piano notes consistently clash with the kick drum",
        "Raising an octave forces the piano out of the song's key",
        "Octave shifts automatically lengthen the piano's release tail",
        "It can push the piano directly into a higher vocal phrase"
      ],
      "correctIndex": 3,
      "explanation": "Higher does not automatically mean clearer if the vocal rises into that same register. Checking actual pitch overlap and trimming doubled notes or attack sharpness solves the real conflict."
    },
    {
      "id": "layers-q09",
      "page": 9,
      "question": "When you write one-sentence purpose statements for each layer (guitar, piano, pad), what should you do if two layers end up with interchangeable sentences?",
      "options": [
        "Combine the two parts or reassign one of them to a later section",
        "Keep both parts running in the same section but pan them slightly apart",
        "Raise the volume of both parts so their shared role feels twice as strong",
        "Rewrite the lyrics so the vocal fits around both overlapping parts"
      ],
      "correctIndex": 0,
      "explanation": "If two layers describe the exact same musical job, they are competing for the same real estate. Merging them or saving one for a later section sharpens the entire arrangement."
    },
    {
      "id": "layers-q10",
      "page": 10,
      "question": "When comparing two title entrances at matched playback level—adding a high piano doubling vs. removing the pad a beat early so the singer reaches that register alone—what expressive choice are you making?",
      "options": [
        "Whether the song should stay in 4/4 or shift to half time",
        "Whether the title should feel like a shared declaration or a solitary realization",
        "Whether the guitar should play open chords or power chords",
        "Whether the vocal needs more input gain on the chorus"
      ],
      "correctIndex": 1,
      "explanation": "Doubling the peak with high piano creates communal reinforcement, while clearing the pad a beat early spotlights the voice alone—turning an arrangement choice into emotional meaning."
    },
    {
      "id": "layers-q11",
      "page": 2,
      "question": "Which three phases make up a sound's envelope as defined in the layers lesson?",
      "options": [
        "Gain, pan, and compression",
        "Intro, verse, and chorus",
        "Attack (beginning), sustain (continuation), and release (fade after the note ends)",
        "Low, middle, and high register"
      ],
      "correctIndex": 2,
      "explanation": "Attack, sustain, and release govern how a note enters, holds, and exits—determining whether it covers consonants or spills into empty gaps."
    },
    {
      "id": "layers-q12",
      "page": 7,
      "question": "How does mapping the vocal as a simple row of occupied and empty beats help when writing keyboard responses?",
      "options": [
        "It tells you which octave to transpose the piano into",
        "It replaces the need for a chord progression",
        "It forces the keyboard to double every sung rhythm",
        "It visually highlights the open windows where piano responses can land and end just before the next sung attack"
      ],
      "correctIndex": 3,
      "explanation": "Seeing occupied versus empty beats turns call-and-response into a clear rhythmic blueprint so keyboard replies breathe around the voice instead of stepping on entrances."
    }
  ],
  "transition": [
    {
      "id": "transition-q01",
      "page": 1,
      "question": "Why can a chorus feel much bigger even at the exact same playback level when the final bar of the verse thins out?",
      "options": [
        "A thinner verse ending increases the contrast",
        "Because thinning the verse automatically raises the master fader on the chorus",
        "Because listeners forget the verse harmony if a beat is left empty",
        "Because drums consistently sound louder after a chord change to G7"
      ],
      "correctIndex": 0,
      "explanation": "Perceived size is relative. A loud final verse bar leaves nowhere to climb, whereas stripping texture right before the downbeat makes the returning band feel huge at identical volume."
    },
    {
      "id": "transition-q02",
      "page": 2,
      "question": "How does a pickup differ from an anticipation, and how can a singer combine or separate them?",
      "options": [
        "A pickup only happens in the bass, while an anticipation only happens in the drums",
        "A pickup starts a phrase before its destination beat, while an anticipation sounds a note of the next harmony early—so a singer can pick up on a current chord tone and save the new chord tone for the downbeat",
        "A pickup consistently lands after beat one, while an anticipation lands on beat three",
        "They are strictly opposite techniques that cannot overlap in the same bar"
      ],
      "correctIndex": 1,
      "explanation": "Pickup refers to rhythmic lead-in before the destination beat, while anticipation refers to harmonic early arrival. Keeping the pickup on the current chord saves the harmonic freshness for beat one."
    },
    {
      "id": "transition-q03",
      "page": 3,
      "question": "When you tap a steady four through the end of a verse and feel the chorus coming, why should you rewind two beats to verify your guess?",
      "options": [
        "To check whether the BPM sped up during the verse",
        "To confirm that the hi-hats are panned to the center",
        "To identify the exact concrete cue—such as a missing kick, higher note, ended vowel, or early entrance—that actually tipped off your ear",
        "To delete the last two beats of the verse automatically"
      ],
      "correctIndex": 2,
      "explanation": "Rewinding two beats turns an intuitive feeling ('the chorus is coming!') into concrete craft knowledge by pinpointing which exact musical change created the anticipation."
    },
    {
      "id": "transition-q04",
      "page": 4,
      "question": "In the Dm–Am–F–G7 into C chorus transition drill, what happens during the G7 bar?",
      "options": [
        "Full drums and bass play through beat four while guitar drops out on beat one",
        "All instruments stop on beat one of G7 and stay silent for four full beats",
        "The snare plays sixteenth notes across beats three and four to build volume",
        "Bass plays on beat one, drums play through beat three, beat four is left completely empty, and guitar, bass, and kick land together on C"
      ],
      "correctIndex": 3,
      "explanation": "Stopping drums after beat three and clearing beat four completely turns that single empty beat into a springboard for the unified guitar, bass, and kick arrival on C."
    },
    {
      "id": "transition-q05",
      "page": 5,
      "question": "Over that same G7-to-C drum gap, what musical contrast do you hear when singing B softly on the 'and' of four (stepping to C) versus singing C early and holding it over the change?",
      "options": [
        "B belongs to G7 and leads cleanly into the new root on beat one, whereas singing C early anticipates the chorus harmony across the barline",
        "B clashes with G7 and must be avoided, whereas C is the only chord tone of G7",
        "Singing B on the 'and' of four shifts the chorus into half time",
        "Singing C early removes the need for the bass to enter on beat one"
      ],
      "correctIndex": 0,
      "explanation": "Using B (the major third of G7) creates a classic leading-tone pickup that saves C for the downbeat, while singing C early anticipates the resolution before the band lands."
    },
    {
      "id": "transition-q06",
      "page": 6,
      "question": "When practicing the beat-four gap with a muted down-up guitar strum, why should your picking hand keep moving past the strings on beat four?",
      "options": [
        "To make a loud scratching sound that replaces the snare drum",
        "Keeping the physical motion going preserves the internal clock so the gap lasts the exact intended length and the vocal pickup rides the returning upstroke into the downstroke",
        "To speed up slightly before the chorus so the entrance feels exciting",
        "Because stopping your hand makes it impossible to change from G7 to C"
      ],
      "correctIndex": 1,
      "explanation": "Freezing the strumming hand during silence makes it easy to rush or drag the gap. Swinging past the strings keeps time rock-solid and aligns the pickup with the upstroke."
    },
    {
      "id": "transition-q07",
      "page": 7,
      "question": "In the drum editor, what two edits of the final four sixteenth-note cells of the verse bar should you compare from at least two bars back?",
      "options": [
        "Doubling the kick on all four cells versus adding a crash cymbal on every cell",
        "Moving those four cells into the chorus versus muting the chorus kick",
        "Removing all four sixteenth-note hits completely versus leaving just the final closed hi-hat",
        "Lowering the snare velocity by 5% versus panning the drums hard right"
      ],
      "correctIndex": 2,
      "explanation": "Comparing total beat-four silence against a single tiny closed hat at the very end tests whether total air or one subtle rhythmic tick gives the chorus a cleaner launch."
    },
    {
      "id": "transition-q08",
      "page": 8,
      "question": "If the chorus suddenly sounds late after you add a beat-four drum cutout, what usually happened—and how should you fix it?",
      "options": [
        "The DAW shifted the chorus forward, so drag the whole chorus region earlier to match",
        "The bass note was too long, so delete beat one of the chorus",
        "The tempo is too slow, so increase the BPM until the gap feels shorter",
        "Silence caused the singer to shorten the last beat and rush the pickup"
      ],
      "correctIndex": 3,
      "explanation": "Unaccompanied silence tempts performers to rush into the downbeat. Practicing with a quiet eighth-note guide stabilizes the internal count without wrecking the chorus grid."
    },
    {
      "id": "transition-q09",
      "page": 9,
      "question": "When a multi-syllable word announces the chorus, how should you align its syllables with the pickup and beat one?",
      "options": [
        "Place the unstressed opening syllable on the pickup so the word's natural stressed accent lands squarely with the full band on beat one",
        "Consistently force the first syllable onto beat one even if it is unstressed",
        "Sing the entire multi-syllable word during the silent beat-four gap",
        "Hold the unstressed syllable across beat one and put the stressed syllable on beat two"
      ],
      "correctIndex": 0,
      "explanation": "Aligning natural speech stress with the full-band downbeat makes the chorus title hit with effortless weight instead of tripping over an accented weak syllable."
    },
    {
      "id": "transition-q10",
      "page": 10,
      "question": "How can you build an effective verse-to-chorus exit using only note lengths without deleting the snare?",
      "options": [
        "Extend the bass and guitar notes two beats into the chorus",
        "Shorten the bass and guitar together while leaving the snare untouched, then test reversing the release order to compare a coordinated cutoff against gradual thinning",
        "Mute the snare on beats two and four while holding bass and guitar as whole notes",
        "Shorten the vocal melody to sixteenth notes while keeping every instrument sustained"
      ],
      "correctIndex": 1,
      "explanation": "Controlling release points lets you sculpt the pre-chorus exit with precision—either as a crisp unified stop or a staggered fade that clues the listener into the coming shift."
    },
    {
      "id": "transition-q11",
      "page": 8,
      "question": "Why is moving the entire chorus earlier on the timeline a bad way to fix a transition that sounds late?",
      "options": [
        "Because it erases the drum editor's sixteenth-note grid",
        "Because it transposes the chorus chord from C to B",
        "Because it breaks the song's underlying bar structure to compensate for a rushed vocal pickup during silence, instead of fixing the timing of the pickup itself",
        "Because the guitar cannot play on beat one if the chorus moves"
      ],
      "correctIndex": 2,
      "explanation": "Shifting the chorus distorts the song's pulse to chase a performance drift. Re-anchoring the singer's count with a temporary eighth-note guide fixes the real issue cleanly."
    },
    {
      "id": "transition-q12",
      "page": 7,
      "question": "Why should you audition drum-editor beat-four cutouts from at least two bars back?",
      "options": [
        "Because closed hi-hats do not trigger unless playback starts two bars early",
        "Because DAWs only apply drum edits after two bars of buffering",
        "Because the vocal pickup begins two bars before G7",
        "Because hearing the established verse groove first is the primary method to judge how naturally the final-beat cutout launches the chorus"
      ],
      "correctIndex": 3,
      "explanation": "Transitions only make sense in motion. Starting at least two bars earlier lets your ear lock into the verse groove so you feel the true tension and release of the edit."
    }
  ],
  "depth": [
    {
      "id": "depth-q01",
      "page": 1,
      "question": "Before reaching for reverb or delay plugins, what creates the primary impression of front-to-back distance in a mix?",
      "options": [
        "Attack, sustain and relative level",
        "Panning the lead vocal hard left and the background vocal hard right",
        "Boosting the master volume until the room noise becomes audible",
        "Putting the exact same long reverb on every track in the session"
      ],
      "correctIndex": 0,
      "explanation": "Depth starts at the source. Performance articulation, breath detail, and level balance establish foreground and background long before effects are added."
    },
    {
      "id": "depth-q02",
      "page": 2,
      "question": "How do dry, wet, echo, and reverb differ in spatial processing?",
      "options": [
        "Dry is reverb, wet is echo, and both replace the original vocal completely",
        "Dry is the original signal and wet is the processed return; an echo repeats an event at a distinct time, whereas reverb blends many reflections into a continuous tail",
        "Echo blends reflections into a smooth room tail, whereas reverb creates one discrete repeat",
        "Dry and wet refer to microphone distance, while echo and reverb refer to track gain"
      ],
      "correctIndex": 1,
      "explanation": "Distinguishing dry vs. wet and discrete repeats (echo) vs. blended room reflections (reverb) lets you shape depth intentionally—noticing the exact threshold where separate repeats merge into a room."
    },
    {
      "id": "depth-q03",
      "page": 3,
      "question": "What ear-training step should you try before adjusting any spatial effect on a vocal line?",
      "options": [
        "Mute the vocal and turn the reverb to 100% wet on the drums",
        "Solo the bass to hear how much room noise was recorded",
        "Listen for the nearest consonant, follow what happens right after the word ends (room tail, answering voice, or discrete repeat), and imitate that tail with your own voice",
        "Compare the visual length of the reverb waveform against the dry track"
      ],
      "correctIndex": 2,
      "explanation": "Imitating the tail with your own voice forces you to hear its real rhythm, length, and softness before touching a plugin knob."
    },
    {
      "id": "depth-q04",
      "page": 4,
      "question": "In the Em–G–C–B7 call-and-response exercise (four beats per chord), how does placing a quiet B–G reply on beats three and four of Em keep the groove clean?",
      "options": [
        "It pushes the reply into the next bar so it overlaps the G chord",
        "It doubles the lead vocal in unison on beats one and two",
        "It replaces the Em chord with a silent rest on beats three and four",
        "It stays inside the Em harmony while answering beats one and two, leaving the next downbeat clear for the G chord"
      ],
      "correctIndex": 3,
      "explanation": "Tucking the quiet reply into beats three and four keeps it harmonically grounded inside Em and finishes cleanly before the G downbeat arrives."
    },
    {
      "id": "depth-q05",
      "page": 5,
      "question": "What changes when you move that B–G reply one beat later so G lands over the G chord, compared with a shortened reply repeating only B?",
      "options": [
        "The delayed reply bridges two harmonies as an echo, while repeating only B tests how to create space for the next line without implying a competing second lead",
        "Moving the reply a beat later makes the song sound out of tune with the G chord",
        "Repeating only B doubles the perceived length of the reverb tail",
        "Both versions sound identical once the lead vocal is muted"
      ],
      "correctIndex": 0,
      "explanation": "Letting the G land across the chord change links Em and G smoothly, while trimming the reply to a single B keeps the background humble so it does not fight the lead."
    },
    {
      "id": "depth-q06",
      "page": 6,
      "question": "When you record two vocal replies from the exact same mic position—one with full lead articulation and one with a softened consonant and shorter vowel—what does comparing them at matched levels reveal?",
      "options": [
        "How much microphone distance changes room noise",
        "How strongly attack and articulation alone push a vocal forward or pull it back in perceived distance",
        "Whether the song needs a stereo delay on the chorus",
        "Which reverb preset matches the tempo of the backing track"
      ],
      "correctIndex": 1,
      "explanation": "Holding mic position and playback level constant isolates articulation, proving that softer consonants and briefer vowels immediately push a reply deeper into the soundstage."
    },
    {
      "id": "depth-q07",
      "page": 7,
      "question": "When placing a vocal reply on its own track and introducing reverb, why should you keep the lead vocal dry on the first pass?",
      "options": [
        "Because lead vocals should not have any reverb in modern production",
        "Because applying reverb to two tracks at once causes digital clipping",
        "So you can clearly hear which part moves backward in depth as you lower the reply until the words just stay distinct and blend in a little reverb",
        "Because dry vocals automatically pan themselves to the center"
      ],
      "correctIndex": 2,
      "explanation": "Keeping the lead dry provides a fixed foreground anchor, making it obvious how level reduction plus a touch of reverb moves the reply back into a second plane."
    },
    {
      "id": "depth-q08",
      "page": 8,
      "question": "Every syllable suddenly turns blurry once you add a vocal reply, yet muting the reply makes the lead crystal clear. What should you do before reaching for EQ?",
      "options": [
        "Boost the lead vocal's treble by 6 dB and leave the reply untouched",
        "Replace the performed reply with an automatic slapback delay",
        "Pan the lead vocal hard left to get it away from the reply",
        "Shorten the final note of the reply or remove its first attack, since a written reply can leave exact gaps that an automatic delay cannot anticipate"
      ],
      "correctIndex": 3,
      "explanation": "Blurry syllables that vanish when the reply is muted signal a timing overlap, not an EQ flaw. Trimming the reply's tail or initial attack fixes the collision at the source."
    },
    {
      "id": "depth-q09",
      "page": 9,
      "question": "Why can repeating only the stressed vowel or final note of a memorable word in the reply be more effective than repeating the entire word verbatim?",
      "options": [
        "The listener's memory supplies the full word, creating a subtler emotional distance than a literal repetition",
        "Single vowels does not trigger reverb reflections",
        "It eliminates the need to match levels between lead and reply",
        "Listeners cannot understand full words on a background track"
      ],
      "correctIndex": 0,
      "explanation": "Echoing just the stressed vowel or closing pitch lets the listener's own mind complete the word, giving you a poetic, haunted distance rather than a mechanical repeat."
    },
    {
      "id": "depth-q10",
      "page": 10,
      "question": "What should you listen for when you temporarily swap apparent distance for one phrase—bringing the reply forward while the lead finishes quietly—before restoring the normal balance?",
      "options": [
        "Whether the chord progression still resolves to B7",
        "Whether the foreground swap meaningfully shifts who seems to be speaking or simply distracts from the title",
        "Whether the reverb tail becomes shorter during the swap",
        "Whether the kick drum disappears under the louder reply"
      ],
      "correctIndex": 1,
      "explanation": "Depth carries narrative authority. Bringing the reply to the front can feel like an inner voice or second character taking over—or it can just pull focus from the hook."
    },
    {
      "id": "depth-q11",
      "page": 2,
      "question": "What specific perceptual transition separates an echo from a reverb as reflections multiply?",
      "options": [
        "The point where the dry signal disappears completely",
        "The point where the track shifts from mono to stereo",
        "The moment you stop identifying separate repeats and start hearing a continuous room",
        "The moment the vocal consonants become louder than the vowels"
      ],
      "correctIndex": 2,
      "explanation": "Listening for that perceptual boundary—discrete echoes versus a unified room impression—helps you choose the right spatial tool for the phrasing gap you have."
    },
    {
      "id": "depth-q12",
      "page": 8,
      "question": "What advantage does a written, performed vocal reply have over an automatic delay effect?",
      "options": [
        "A written reply consistently sounds louder than an automatic delay",
        "Automatic delays cannot repeat pitches in minor keys",
        "A written reply requires no track of its own in the DAW",
        "A written reply can intentionally shorten notes, drop consonants, and leave tailored gaps that an automatic delay cannot anticipate"
      ],
      "correctIndex": 3,
      "explanation": "Because an automatic delay blindly echoes everything fed into it, a performed reply gives you complete editorial control over which syllables repeat and where they stop."
    }
  ],
  "finish": [
    {
      "id": "finish-q01",
      "page": 1,
      "question": "What is the core job of a finished song demo, and how should that shape your arrangement?",
      "options": [
        "Use just enough arrangement to communicate the song unaided",
        "Showcase every instrument and production plugin you own so the track sounds radio-mastered",
        "Include a spoken introduction explaining the chord progression and lyric theme",
        "Keep every section as sparse as possible even if the central groove or contrast disappears"
      ],
      "correctIndex": 0,
      "explanation": "A demo proves the song stands on its own. Deciding whether the key evidence is a lyric, melodic return, groove, or perspective shift lets you build the leanest arrangement that delivers it."
    },
    {
      "id": "finish-q02",
      "page": 2,
      "question": "Why is separating writing, performance, and mix diagnoses crucial in your last ten minutes on a demo?",
      "options": [
        "Because mix changes can fix a chorus that has no clear central idea",
        "Because each problem calls for a different fix: an unclear chorus needs writing, a rushed entrance needs a performance pass, and a buried word needs a balance adjustment",
        "Because you should not touch faders after recording a vocal",
        "Because re-recording a vocal consistently solves both lyric weakness and guitar masking"
      ],
      "correctIndex": 1,
      "explanation": "Misdiagnosing a writing flaw as a mix problem wastes precious time. Matching the fix to the actual layer—writing, performance, or balance—makes your final ten minutes decisive."
    },
    {
      "id": "finish-q03",
      "page": 3,
      "question": "What can you learn by playing your demo while facing away from the screen, then writing down the first lyric you remember and humming whatever lingers when playback stops?",
      "options": [
        "Whether your DAW's waveform display is zoomed to the right scale",
        "Whether the song is exactly one minute long at 80 BPM",
        "Whether what actually sticks matches your intended center—revealing either a stronger accidental hook or a competing part stealing focus",
        "Whether the stereo WAV export clipped on the final decay"
      ],
      "correctIndex": 2,
      "explanation": "Looking away breaks visual familiarity so you experience the demo like a first-time listener. Any mismatch between what lingers and your intended center is golden diagnostic feedback."
    },
    {
      "id": "finish-q04",
      "page": 4,
      "question": "At 80 BPM in 4/4, how long does the compact 20-bar demo form (2-bar intro, 8-bar verse, 8-bar chorus, 2-bar ending) last, and what does it let you test?",
      "options": [
        "Two full minutes, enough time for three verses and a bridge",
        "Thirty seconds, just enough to test the intro guitar tone",
        "Ninety seconds, requiring a tempo change into the chorus",
        "One minute—enough time to reveal section contrast and test whether the ending feels earned"
      ],
      "correctIndex": 3,
      "explanation": "At 80 BPM (3 seconds per 4/4 bar), 20 bars equals exactly 60 seconds: long enough to prove verse-to-chorus contrast and test a satisfying close without bogging down in full-length repetition."
    },
    {
      "id": "finish-q05",
      "page": 5,
      "question": "When you test removing the two-bar intro so the voice begins alone (keeping chorus and ending identical), what specific comparison should guide which version you keep?",
      "options": [
        "How quickly each version establishes the mood—words before a pulse versus pulse before words—and which entrance best serves the first line",
        "Which version produces a smaller WAV file size",
        "Which version lets the bass pickup enter earlier",
        "Whether the chorus sounds louder without an intro"
      ],
      "correctIndex": 0,
      "explanation": "Opening bare with the voice delivers meaning before groove, whereas a two-bar intro sets the sonic world first; comparing how fast the mood registers reveals which entrance fits your opening line."
    },
    {
      "id": "finish-q06",
      "page": 6,
      "question": "Why should you preserve a complete, uninterrupted voice-and-guitar pass—even with small imperfections—before deciding whether a cleaner stitched take is better?",
      "options": [
        "Because uninterrupted passes does not have timing changes across transitions",
        "Because singing straight through a transition often reveals natural phrasing and timing shifts that a surgically cleaner take may lose",
        "Because DAWs require a live reference track before exporting project JSON",
        "Because small errors consistently make a demo more memorable than accurate pitch"
      ],
      "correctIndex": 1,
      "explanation": "Continuous performance captures organic momentum across section boundaries. Keeping that pass as a benchmark ensures you don't polish away the life of the song."
    },
    {
      "id": "finish-q07",
      "page": 7,
      "question": "When wrapping up a demo, what should you export and how should you check the finished audio?",
      "options": [
        "Only export a compressed MP3 and listen to it inside the DAW editor",
        "Delete the original recordings once the stereo WAV is bounced to save disk space",
        "Export a stereo WAV and audition the first sound, every transition, and the final decay outside the editor",
        "Save only the project JSON, since WAV files can be regenerated anytime without raw takes"
      ],
      "correctIndex": 2,
      "explanation": "Auditioning the bounced WAV outside the DAW catches clipped starts, rough transitions, or cut-off decays, while archiving JSON, raw stems, and songbook preserves full editability."
    },
    {
      "id": "finish-q08",
      "page": 8,
      "question": "Your revision list keeps growing, with three separate notes complaining about the same buried line. What is the smartest way to handle it?",
      "options": [
        "Rewrite the melody, add vocal doubles, and record a brand-new vocal take all at once",
        "Ignore all three notes since demos are supposed to sound rough",
        "Raise the entire chorus master volume by 3 dB",
        "Group notes by their effect on a listener to spot one shared root cause—testing a quieter accompaniment under that line before overhauling the melody or vocal"
      ],
      "correctIndex": 3,
      "explanation": "Clustering feedback by listener impact prevents over-editing. One targeted accompaniment trim often resolves three symptoms without sacrificing a good vocal performance."
    },
    {
      "id": "finish-q09",
      "page": 9,
      "question": "After giving your demo a title, a one-sentence intention, and naming the exact moment that delivers it, what should you try if that payoff arrives late?",
      "options": [
        "Hint at its rhythm or image earlier in the song while still leaving enough unsaid for the full return to matter",
        "Move the entire payoff to bar one so the listener hears it immediately",
        "Delete the verse so the chorus happens twice as early",
        "Explain the intention in the demo's filename so listeners wait for it"
      ],
      "correctIndex": 0,
      "explanation": "Foreshadowing a rhythm or image plants an early seed that keeps the listener engaged without giving away the full emotional payoff prematurely."
    },
    {
      "id": "finish-q10",
      "page": 10,
      "question": "When sharing your demo for feedback, why should you ask the listener to describe what they remember BEFORE telling them what you hoped they would hear?",
      "options": [
        "So you can argue with them if they missed your intended hook",
        "So you capture their unprimed words honestly—letting you separate the single observation worth revising from personal taste differences you can respect while leaving the song intact",
        "Because listeners will consistently ask you to shorten the intro if you speak first",
        "So you can copy their exact words into the chorus lyrics"
      ],
      "correctIndex": 1,
      "explanation": "Explaining your intention first contaminates the test. Hearing a listener's unfiltered recall shows what actually landed, helping you choose one high-value revision instead of chasing every subjective preference."
    },
    {
      "id": "finish-q11",
      "page": 2,
      "question": "A well-sung lyric in your chorus is hard to hear underneath the strummed guitar. According to the three-way demo diagnosis, which type of decision does this require?",
      "options": [
        "A writing decision—replace the lyric with a louder vowel",
        "A performance decision—re-record the vocal faster",
        "A mix/balance decision—adjust the relative level or space between the guitar and vocal",
        "A form decision—add a two-bar intro before the verse"
      ],
      "correctIndex": 2,
      "explanation": "When the line is already well-written and well-sung, burying it under guitar is purely a balance issue—not a reason to rewrite or re-track."
    },
    {
      "id": "finish-q12",
      "page": 7,
      "question": "What three checkpoints should you listen for specifically when auditioning your exported stereo WAV outside the editor?",
      "options": [
        "The BPM readout, the MIDI step grid, and the plugin preset names",
        "The input gain level, the microphone distance, and the guitar fret noise",
        "The verse word count, the chorus key signature, and the track colors",
        "The very first sound, each section transition, and the final decay"
      ],
      "correctIndex": 3,
      "explanation": "Checking the opening instant, every transition, and the tail of the final decay outside the DAW ensures no clipped attacks, abrupt splices, or prematurely cut endings slip into the finished file."
    }
  ]
};
