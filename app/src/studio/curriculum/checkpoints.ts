/** A specific audible test of the idea at the end of each lesson. */
export const checks: Record<string, string> = {
  held: "Mute the harmony for one pass. Can you predict the change under the held note that will create the strongest pull? Check against your recording.",
  motif:
    "Tap just the attacks on a tabletop. Can someone recognize the second appearance after you alter its ending? If the connection disappears, restore one rhythmic detail.",
  breath:
    "Clap only in the gaps between your phrases. Does the listener have time to hear the final consonant before the guitar responds?",
  contour:
    "Draw the highest pitch of each line as a dot. Does the line connecting the dots still reveal the chorus when you ignore loudness and instrumentation?",
  rhythm:
    "Speak your phrase on one pitch over the metronome. Does the sentence still sound like something you would actually say?",
  target:
    "Pause after the passing note. Can you sing two plausible landing notes over the next chord, then choose the one that better serves the word?",
  answer:
    "Stop after the first phrase. Predict the answer, then play your actual answer. Which expectation did you satisfy and which one did you postpone?",
  sequence:
    "Play only the first note of each repetition. Does that line make sense as a melody? Now restore the shorter notes and test the same direction.",
  chorus:
    "Tomorrow, sing the hook before opening the session. Which pitches or syllables did memory simplify? Test that version against the original.",
  elastic:
    "Count through the delayed high note with the accompaniment muted. If you lose beat one, restore a single repeating guitar attack and compare.",
  major:
    "Sing each root in sequence before strumming. Replace just the second chord. Which note can stay on top of both versions?",
  minor:
    "Play the last two chords twice. Lower the leading tone by a semitone for the second pass. When does the return to minor feel most inevitable?",
  function:
    "End once on the dominant and once on the tonic. Would you use these endings in the same place in the song? Write down why.",
  "harmonic-clock":
    "Move the fastest pair of changes to the opening. Does the phrase now spend its energy before the most important word?",
  seventh:
    "Remove a seventh or ninth from one chord only. Does the change affect the emotion, the melodic freedom, or just the density?",
  suspension:
    "Sing the suspended note and let the guitar resolve below it. Decide whether the singer or the guitarist should get to reveal the third first.",
  pedal:
    "Stop the pedal for the last change. Which version makes the next downbeat feel heavier? Test it without drums.",
  borrow:
    "Record the diatonic and borrowed versions with an identical vocal. Can you point to the syllable that changes meaning when the altered note arrives?",
  secondary:
    "Omit the target chord after the applied dominant. Where do you expect to land? Sing that root and check it before putting the chord back.",
  pivot:
    "Hum a home note before the bridge and another after it. Which chord made the second home sound established enough to end the song?",
  "line-cliche":
    "Play only the moving inner voice against the bass. If you still hear a direction, decide which stationary notes you can remove.",
  reharm:
    "Keep the melody recording untouched. Can you hear a different moment of arrival in each backing? Mark it on the ruler.",
  caged:
    "Choose a root on two strings. Can you play the nearest three chord tones from each without returning to the open shape?",
  strum:
    "Mute every string and record the hand motion as percussion. Can you hear the intended pattern, including accents, before pitches return?",
  triad:
    "Sing the lowest note of each new grip. Do the three bass notes describe three inversions of the same chord?",
  voicelead:
    "Record the highest string by itself. Does that little line support the vocal or accidentally become a stronger hook?",
  bass: "Play the slash bass alone, then replace it with the chord root. Which one carries you into the following chord more smoothly?",
  finger:
    "Record the thumb alone, then add the fingers. Does the thumb hurry at the trickiest finger crossing? Slow only that pair of events.",
  response:
    "Sing the guitar answer before playing it. Can the next lyric still enter on time without cutting the last note of the reply?",
  shell:
    "Restore the full chord for only the last bar. Which color was the stripped-down grip already communicating?",
  counter:
    "Mute one guitar, then the other. Can you describe each job in a different verb, such as pulsing and answering?",
  pitch:
    "Sing the highest repeated phrase and the lowest verse line back to back. Would you choose this key for three relaxed passes?",
  echo: "Leave four silent beats between the reference and your response. Is the first pitch accurate before the guitar checks it?",
  relative:
    "Change the starting note, then sing the same melodic distances. Does the phrase keep its identity in the second key?",
  vowel:
    "Compare the melody on one vowel and on the lyric. At which syllable does the timing or pitch start to shift?",
  ear: "Before touching the guitar, hum the bass and a second note that reveals the chord quality. Can one chord explain both?",
  interval:
    "Check the same third from three starting pitches. Are you identifying the size of the interval or remembering the first guitar position?",
  guide:
    "Sing the inner line without bass, then restore the bass. Which held note changed function even though you stayed on pitch?",
  "key-test":
    "Play the last chorus followed immediately by the first verse. Which candidate key leaves both phrases clear and repeatable?",
  "third-harmony":
    "Solo the second voice. Does it make its own singable phrase? Check the notes where the harmony needed to change direction.",
  countervoice:
    "Remove the backing voice from the first chorus. Does its later entrance give the last chorus a new purpose?",
  object:
    "Circle the one concrete detail a listener could recognize by sound alone. What does that sound imply about the person who noticed it?",
  lens: "Read the widest and closest images consecutively. What happened between them that the listener can supply without another line?",
  rhyme:
    "Speak the line without its last word. If the rhyme is entirely predictable, try preserving only its main vowel and compare the meaning.",
  prosody:
    "Read the sentence as a question, then sing it. Does the strongest musical beat underline the same word in both versions?",
  hook: "Say the title after each verse. Does the second verse change the meaning of that exact phrase without needing a new chorus?",
  metaphor:
    "List three things the literal object can actually do. Which action carries the emotional idea furthest without explaining it?",
  meter:
    "Sing the second verse over the first verse accompaniment. Mark any syllable you rush. Can a shorter verb solve the problem?",
  story:
    "Summarize each section with one new fact. If the bridge merely adds a fact, try changing who understands it.",
  subtext:
    "Delete the sentence that states the emotion. Which small action still gives it away? Keep only details that support that inference.",
  groove:
    "Mute the hats. Can the kick and snare still tell you where the bar begins? Add back just the hat accents.",
  backbeat:
    "Tap quarter notes through both versions. If the beat stays constant, which snare placement gives the words enough room?",
  takes:
    "Hide the take names and reverse the playback order. Do you prefer the same phrase once the louder performance loses its advantage?",
  arrange:
    "Listen from the last bar of each section. Can you predict what is about to arrive from the arrangement alone?",
  mix: "Listen quietly. Which element disappears first? Lower its closest competitor slightly and check whether the missing part becomes readable.",
  bassline:
    "Remove just the approach note before the new root. What happens to forward motion, and does the vocal benefit from the space?",
  layers:
    "Remove one layer for eight bars. Name precisely what is missing. If no musical role disappears, try leaving the part out.",
  transition:
    "Play the final bar of the verse and the first beat of the chorus. Can you feel the arrival without increasing master volume?",
  depth:
    "Match the apparent loudness of the dry and processed versions. Can you locate the words as clearly after the reverb enters?",
  finish:
    "Close the session and play the exported file from the beginning. At what moment does your attention drift? Make that the first revision tomorrow.",
};
