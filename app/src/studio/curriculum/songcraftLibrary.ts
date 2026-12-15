export type QuoteTopic =
  | "songwriting"
  | "melody"
  | "harmony"
  | "lyrics"
  | "guitar"
  | "production";

export interface SongwriterQuoteEntry {
  readonly text: string;
  readonly author: string;
  readonly topic: QuoteTopic;
  /** Original practice prompt, separate from the quoted words. */
  readonly context: string;
  readonly source: string;
  readonly publication: string;
  readonly lessons: readonly string[];
}

export interface BlueprintSection {
  readonly label: string;
  readonly bars: number;
  readonly energy: number;
  readonly tip: string;
}

export interface SongStructureBlueprint {
  readonly id: string;
  readonly name: string;
  readonly genre: string;
  readonly typicalBpm: string;
  readonly totalBars: number;
  readonly summary: string;
  readonly sections: readonly BlueprintSection[];
}

export interface ProgressionEmotionEntry {
  readonly id: string;
  readonly name: string;
  readonly romanNumerals: string;
  readonly key: "C major" | "A minor";
  readonly exampleInC: string;
  readonly emotionalColor: string;
  readonly vibeReference: string;
  /** Valid progression string parseable by `parseProgression` in `app/src/studio/editing.ts`. */
  readonly progression: string;
}

export const FAMOUS_SONGWRITER_QUOTES: readonly SongwriterQuoteEntry[] = [
  {
    "author": "Paul McCartney",
    "topic": "guitar",
    "text": "It's a very pure basic chord and on the guitar it rings out beautifully because the bottom string is open.",
    "context": "Compare an open E chord with its upper four strings alone. Which version leaves more room for the bass?",
    "source": "https://www.paulmccartney.com/news/you-gave-me-the-answer-ovi-from-romania-asks",
    "publication": "Paul McCartney · You Gave Me the Answer",
    "lessons": [
      "caged",
      "shell",
      "pedal"
    ]
  },
  {
    "author": "Joni Mitchell",
    "topic": "harmony",
    "text": "Chords are depictions of emotions.",
    "context": "Sing the same note over a major chord and its parallel minor. Name what changed before you name the interval.",
    "source": "https://www.jonimitchell.com/library/originals/jmOriginal_5960.pdf#page=1",
    "publication": "Woman of Heart and Mind · excerpt in Chords of Inquiry",
    "lessons": [
      "borrow",
      "held",
      "minor",
      "reharm"
    ]
  },
  {
    "author": "Stevie Wonder",
    "topic": "melody",
    "text": "I normally write the melody first. Before I play the chords, I can hear them.",
    "context": "Hum four notes into a recorder. Predict the bass by ear before you reach for the guitar.",
    "source": "https://www.oprah.com/omagazine/oprah-interviews-stevie-wonder/2",
    "publication": "Oprah Interviews Stevie Wonder",
    "lessons": [
      "ear",
      "target",
      "guide",
      "relative"
    ]
  },
  {
    "author": "Ben Gibbard",
    "topic": "production",
    "text": "But I was so attached to the demo, I had a really difficult time breaking out of those tropes.",
    "context": "Keep the vocal at the same tempo and double the snare rate. Compare both takes at equal volume.",
    "source": "https://songexploder.net/transcripts/death-cab-for-cutie-transcript.pdf#page=2",
    "publication": "Song Exploder · transcript, p. 2",
    "lessons": [
      "backbeat",
      "takes"
    ]
  },
  {
    "author": "Colin Meloy",
    "topic": "guitar",
    "text": "It felt really cool to me, really ringing open chords, open strings.",
    "context": "Let the high E ring while you change the lower voices. Where does the sound stop feeling settled?",
    "source": "https://songexploder.net/transcripts/the-decemberists-transcript.pdf#page=2",
    "publication": "Song Exploder · transcript, p. 2",
    "lessons": [
      "voicelead",
      "suspension"
    ]
  },
  {
    "author": "Olivia Rodrigo",
    "topic": "songwriting",
    "text": "A wonderful thing about being a novice is sometimes you make a happy accident.",
    "context": "Move just one finger in a familiar shape. Keep the surprise that gives you a new way to sing the line.",
    "source": "https://songexploder.net/wp-content/uploads/2026/09/Song-Exploder-Olivia-Rodrigo-Transcript-Google-Docs.pdf#page=3",
    "publication": "Song Exploder · transcript, p. 3",
    "lessons": [
      "major",
      "line-cliche"
    ]
  },
  {
    "author": "Lady Gaga",
    "topic": "harmony",
    "text": "It has to grow out of that dissonance and that tension.",
    "context": "Hold the last chord before your chorus one beat longer. Sing two possible ways to release it.",
    "source": "https://songexploder.net/wp-content/uploads/2025/10/Song-Exploder-Lady-Gaga-Transcript.pdf#page=3",
    "publication": "Song Exploder · transcript, p. 3",
    "lessons": [
      "function",
      "secondary",
      "transition"
    ]
  },
  {
    "author": "Selena Gomez",
    "topic": "lyrics",
    "text": "That’s word for word what I felt.",
    "context": "Say the line as if the person in the song were here. Replace a phrase you would never actually say.",
    "source": "https://songexploder.net/transcripts/selena-gomez-transcript.pdf#page=3",
    "publication": "Song Exploder · transcript, p. 3",
    "lessons": [
      "subtext",
      "rhyme"
    ]
  },
  {
    "author": "Troye Sivan",
    "topic": "songwriting",
    "text": "I try and write chorus first because that's the part of the song that I'm intimidated by.",
    "context": "Start on the title. Write a one-line hook before deciding what the verse has to explain.",
    "source": "https://songexploder.net/wp-content/uploads/2024/09/Song-Exploder-Troye-Sivan-Transcript.pdf#page=5",
    "publication": "Song Exploder · transcript, p. 5",
    "lessons": [
      "chorus",
      "hook"
    ]
  },
  {
    "author": "Adam Granduciel",
    "topic": "lyrics",
    "text": "It just put it in a place that was real.",
    "context": "Put a specific object from a remembered room into the verse. Let its condition suggest how the speaker feels.",
    "source": "https://songexploder.net/transcripts/the-war-on-drugs-transcript.pdf#page=6",
    "publication": "Song Exploder · transcript, p. 6",
    "lessons": [
      "object",
      "lens",
      "metaphor"
    ]
  },
  {
    "author": "Jay Som",
    "topic": "guitar",
    "text": "And I thought it'd be really cool to have this languid guitar part that strums as if it's a piano.",
    "context": "Strike three strings together. Play the same notes as a roll and compare how the vocal fits.",
    "source": "https://songexploder.net/transcripts/jay-som-transcript.pdf#page=1",
    "publication": "Song Exploder · transcript, p. 1",
    "lessons": [
      "finger",
      "triad"
    ]
  },
  {
    "author": "Kevin Barnes",
    "topic": "production",
    "text": "How can we make my voice not sound like a voice?",
    "context": "Try a wordless vocal in place of a pad. Blend it quietly, then mute it and listen for the gap.",
    "source": "https://songexploder.net/wp-content/uploads/2025/02/Song-Exploder-of-Montreal-Transcript.pdf#page=10",
    "publication": "Song Exploder · transcript, p. 10",
    "lessons": [
      "layers",
      "vowel"
    ]
  },
  {
    "author": "Phoebe Bridgers",
    "topic": "production",
    "text": "And then a bunch of people went in a different time to sing harmonies.",
    "context": "Record the lead on its own. Add one harmony on the last word and check whether the ending feels different.",
    "source": "https://songexploder.net/transcripts/phoebe-bridgers-transcript.pdf#page=7",
    "publication": "Song Exploder · transcript, p. 7",
    "lessons": [
      "third-harmony",
      "countervoice"
    ]
  },
  {
    "author": "Yola",
    "topic": "production",
    "text": "I love a group vocal.",
    "context": "Stack three quiet answers to your lead. Keep one take in unison and let another hold a different note.",
    "source": "https://songexploder.net/wp-content/uploads/2025/01/Song-Exploder-Yola-Transcript.pdf#page=7",
    "publication": "Song Exploder · transcript, p. 7",
    "lessons": [
      "answer",
      "echo"
    ]
  },
  {
    "author": "Lianne La Havas",
    "topic": "guitar",
    "text": "When I write a guitar part, it can't be anything that doesn't challenge me.",
    "context": "Move a single guitar accent into a gap in your vocal. Loop it slowly until both parts feel independent.",
    "source": "https://songexploder.net/transcripts/lianne-la-havas-transcript.pdf#page=1",
    "publication": "Song Exploder · transcript, p. 1",
    "lessons": [
      "strum",
      "response",
      "counter"
    ]
  },
  {
    "author": "Rivers Cuomo",
    "topic": "melody",
    "text": "And sometimes, it's because on a piano, you can play a melody that's harder to sing.",
    "context": "Play a leap, sing it in a comfortable key, then try a smaller interval. Choose the version that still carries the lyric.",
    "source": "https://songexploder.net/transcripts/weezer-transcript.pdf#page=2",
    "publication": "Song Exploder · transcript, p. 2",
    "lessons": [
      "pitch",
      "interval",
      "key-test",
      "contour"
    ]
  },
  {
    "author": "FINNEAS",
    "topic": "production",
    "text": "And in this case, a muted kick drum.",
    "context": "In this recording a silent kick controls a compressor. Imitate that pulse by alternating soft and strong piano notes.",
    "source": "https://songexploder.net/transcripts/billie-eilish-transcript.pdf#page=3",
    "publication": "Song Exploder · transcript, p. 3",
    "lessons": [
      "groove",
      "mix"
    ]
  },
  {
    "author": "Björk",
    "topic": "melody",
    "text": "The melody’s so simple, and the words are so simple.",
    "context": "Reduce a phrase to its two most important notes. Sing it twice with a different pause each time.",
    "source": "https://songexploder.net/transcripts/bjork-transcript.pdf#page=2",
    "publication": "Song Exploder · transcript, p. 2",
    "lessons": [
      "motif",
      "breath"
    ]
  },
  {
    "author": "Michelle Zauner",
    "topic": "songwriting",
    "text": "I wrote and recorded songs every day for the month of June",
    "context": "Set a ten-minute limit for a complete rough demo. Give it an ending, even if you plan to change it.",
    "source": "https://songexploder.net/transcripts/japanese-breakfast-transcript.pdf#page=1",
    "publication": "Song Exploder · transcript, p. 1",
    "lessons": [
      "finish",
      "arrange"
    ]
  },
  {
    "author": "Evan Cranley",
    "topic": "harmony",
    "text": "I write music with my bass guitar.",
    "context": "Record a low line on the bottom strings. Add two different sets of chords above the same bass notes.",
    "source": "https://songexploder.net/transcripts/stars-transcript.pdf#page=2",
    "publication": "Song Exploder · transcript, p. 2",
    "lessons": [
      "bass",
      "bassline"
    ]
  },
  {
    "author": "Robin Pecknold",
    "topic": "harmony",
    "text": "So I had these two kind of segments of the six strings on the guitar.",
    "context": "Loop a low G and place an F triad above it. Move just the triad and listen for a change of key.",
    "source": "https://songexploder.net/transcripts/fleet-foxes-transcript.pdf#page=2",
    "publication": "Song Exploder · transcript, p. 2",
    "lessons": [
      "seventh",
      "pivot",
      "harmonic-clock"
    ]
  },
  {
    "author": "Sheryl Crow",
    "topic": "lyrics",
    "text": "there's a very distinct cadence and that oftentimes dictates what you're going to sing.",
    "context": "Speak a line twice. Mark the syllables that took the most time and build your melody around those stresses.",
    "source": "https://songexploder.net/transcripts/sheryl-crow-transcript.pdf#page=2",
    "publication": "Song Exploder · transcript, p. 2",
    "lessons": [
      "meter",
      "prosody",
      "rhythm",
      "elastic"
    ]
  },
  {
    "author": "Justin Tranter",
    "topic": "lyrics",
    "text": "making sure it fit her story perfectly.",
    "context": "Ask what the singer knows at the end of verse two that they did not know in verse one. Cut a line that repeats old information.",
    "source": "https://songexploder.net/transcripts/selena-gomez-transcript.pdf#page=3",
    "publication": "Song Exploder · transcript, p. 3",
    "lessons": [
      "story"
    ]
  },
  {
    "author": "Billie Eilish",
    "topic": "production",
    "text": "The piano is so beautiful. It just drew me in like right away.",
    "context": "Try the motif alone on piano. Move it up a step, then give it more space with a short reverb. Which change holds your attention?",
    "source": "https://songexploder.net/transcripts/billie-eilish-transcript.pdf#page=3",
    "publication": "Song Exploder · transcript, p. 3",
    "lessons": [
      "depth",
      "sequence"
    ]
  }
] as const;

export const SONG_STRUCTURE_BLUEPRINTS: readonly SongStructureBlueprint[] = [
  {
    id: "pop-radio-hook",
    name: "Pop Radio Hook",
    genre: "Modern Pop / Synth-Pop",
    typicalBpm: "112–126 BPM",
    totalBars: 76,
    summary:
      "Gets to the hook fast, uses a tight pre-chorus ramp to create lift, and reserves the final chorus for peak harmonic and vocal density.",
    sections: [
      {
        label: "Intro (Hook Tease)",
        bars: 4,
        energy: 4,
        tip: "Introduce the signature synth or guitar motif immediately so listeners recognize the track in seconds.",
      },
      {
        label: "Verse 1",
        bars: 8,
        energy: 4,
        tip: "Pull back percussion to kick/snap and bass; keep the vocal conversational in the lower-mid register.",
      },
      {
        label: "Pre-Chorus 1",
        bars: 4,
        energy: 6,
        tip: "Shift to the IV or vi chord, add a rising snare or synth swell, and shorten lyric phrasing to build urgency.",
      },
      {
        label: "Chorus 1",
        bars: 8,
        energy: 8,
        tip: "Drop full drums, wide stereo pads, and doubled lead vocals on the title hook.",
      },
      {
        label: "Verse 2",
        bars: 8,
        energy: 5,
        tip: "Keep momentum higher than Verse 1 by adding a rhythmic hi-hat pattern or muted guitar counter-riff.",
      },
      {
        label: "Pre-Chorus 2",
        bars: 4,
        energy: 7,
        tip: "Add a subtle vocal harmony or octave synth to signal an even bigger landing.",
      },
      {
        label: "Chorus 2",
        bars: 8,
        energy: 9,
        tip: "Open the upper register with backing harmonies and a crisp tambourine or shaker.",
      },
      {
        label: "Bridge",
        bars: 8,
        energy: 6,
        tip: "Strip out the kick for the first four bars and introduce a fresh chord color before building back up.",
      },
      {
        label: "Final Chorus (Double)",
        bars: 16,
        energy: 10,
        tip: "Start the first 4 bars half-time or stripped back, then explode into full arrangement with vocal ad-libs.",
      },
      {
        label: "Outro",
        bars: 8,
        energy: 5,
        tip: "Echo the intro motif while instruments drop out one by one to leave a clean button ending.",
      },
    ],
  },
  {
    id: "indie-folk-storyteller",
    name: "Indie Folk Storyteller",
    genre: "Indie Folk / Americana",
    typicalBpm: "84–108 BPM",
    totalBars: 76,
    summary:
      "Lets narrative verses breathe with acoustic space, gradually layering organic textures (strings, harmonies, percussion) across the arc.",
    sections: [
      {
        label: "Acoustic Intro",
        bars: 4,
        energy: 2,
        tip: "Establish an intimate fingerpicked or softly strummed acoustic pattern with natural room tone.",
      },
      {
        label: "Verse 1",
        bars: 12,
        energy: 3,
        tip: "Voice and primary guitar carry the scene; leave generous melodic rests so concrete lyric imagery lands.",
      },
      {
        label: "Chorus 1",
        bars: 8,
        energy: 5,
        tip: "Bring in warm bass notes and a subtle second vocal harmony on key emotional words.",
      },
      {
        label: "Verse 2",
        bars: 12,
        energy: 4,
        tip: "Introduce brushed snare, shaker, or a light piano pad to advance the story's forward motion.",
      },
      {
        label: "Chorus 2",
        bars: 8,
        energy: 7,
        tip: "Switch from fingerpicking to full acoustic strumming and add a sustained cello or organ drone.",
      },
      {
        label: "Instrumental Turnaround",
        bars: 8,
        energy: 6,
        tip: "Feature a lyrical violin, harmonica, or clean electric guitar melody that echoes the vocal contour.",
      },
      {
        label: "Bridge (Story Turn)",
        bars: 8,
        energy: 8,
        tip: "Move to the relative minor or subdominant to deliver the emotional reveal with gang vocals or harmonies.",
      },
      {
        label: "Final Chorus",
        bars: 8,
        energy: 9,
        tip: "Peak organic dynamics: full kit, stacked harmonies, and resonant open voicings.",
      },
      {
        label: "Outro",
        bars: 8,
        energy: 3,
        tip: "Return to solo acoustic guitar and a quiet reprise of the opening image.",
      },
    ],
  },
  {
    id: "classic-rock-anthem",
    name: "Classic Rock Anthem",
    genre: "Classic Rock / Arena Rock",
    typicalBpm: "116–134 BPM",
    totalBars: 92,
    summary:
      "Driven by a memorable guitar riff, explosive chorus dynamics, and a cathartic guitar solo that elevates the final third.",
    sections: [
      {
        label: "Riff Intro",
        bars: 8,
        energy: 7,
        tip: "Open with an iconic guitar riff alone for 4 bars, then slam in full drums and bass on bar 5.",
      },
      {
        label: "Verse 1",
        bars: 12,
        energy: 5,
        tip: "Tighten palm-muted guitars or switch to clean arpeggios so the lead vocal cuts cleanly through the midrange.",
      },
      {
        label: "Chorus 1",
        bars: 8,
        energy: 9,
        tip: "Unleash wide power chords, crash cymbals, and sing-along gang backing vocals.",
      },
      {
        label: "Riff Reprise",
        bars: 4,
        energy: 7,
        tip: "Reset tension with a tight 4-bar return to the main guitar hook.",
      },
      {
        label: "Verse 2",
        bars: 12,
        energy: 6,
        tip: "Add Hammond organ swells or subtle guitar fills between vocal phrases.",
      },
      {
        label: "Chorus 2",
        bars: 8,
        energy: 9,
        tip: "Match Chorus 1's punch and lead into the solo with a bold drum fill on the last bar.",
      },
      {
        label: "Guitar Solo",
        bars: 16,
        energy: 9,
        tip: "Shape the solo in two 8-bar halves: melodic and lower-register first, then soaring upper-fret climax.",
      },
      {
        label: "Breakdown / Bridge",
        bars: 8,
        energy: 5,
        tip: "Drop to bass, tom groove, and vocal call-and-response to make the final chorus feel massive.",
      },
      {
        label: "Final Chorus & Tag",
        bars: 12,
        energy: 10,
        tip: "Repeat the hook phrase with soaring vocal harmonies and sustained guitar feedback.",
      },
      {
        label: "Outro",
        bars: 4,
        energy: 8,
        tip: "End on a unified band hit on beat 1 of the final bar for maximum stage impact.",
      },
    ],
  },
  {
    id: "modern-rnb-neo-soul",
    name: "Modern R&B / Neo-Soul",
    genre: "R&B / Neo-Soul",
    typicalBpm: "72–94 BPM",
    totalBars: 72,
    summary:
      "Centers on pocket, extended 7th/9th chord colors, lush vocal stacks, and a hypnotic vamp outro where melody and groove interlock.",
    sections: [
      {
        label: "Chord & Texture Intro",
        bars: 4,
        energy: 3,
        tip: "Establish warm Rhodes or clean electric guitar maj7/min9 voicings with subtle vinyl or room ambience.",
      },
      {
        label: "Verse 1",
        bars: 8,
        energy: 4,
        tip: "Let the vocal sit slightly behind the beat over sparse drums and deep, melodic sub-bass.",
      },
      {
        label: "Pre-Chorus 1",
        bars: 4,
        energy: 6,
        tip: "Introduce chromatic passing chords (ii–V or tritone subs) and whisper-tight vocal doubles.",
      },
      {
        label: "Chorus 1",
        bars: 8,
        energy: 7,
        tip: "Lock in the full swung groove with stacked 3- and 4-part backing harmonies.",
      },
      {
        label: "Verse 2",
        bars: 8,
        energy: 5,
        tip: "Vary the rhythmic cadence of the vocal and add subtle percussive rimshots or finger snaps.",
      },
      {
        label: "Pre-Chorus 2",
        bars: 4,
        energy: 6,
        tip: "Drop the snare briefly on bar 4 so the downbeat of Chorus 2 hits with extra pocket.",
      },
      {
        label: "Chorus 2",
        bars: 8,
        energy: 8,
        tip: "Expand stereo width with warm synth pads or brass swells answering the lead vocal.",
      },
      {
        label: "Bridge (Harmonic Detour)",
        bars: 8,
        energy: 7,
        tip: "Modulate or borrow lush minor-iv / bVI chords to create an intimate, floating harmonic shift.",
      },
      {
        label: "Final Chorus",
        bars: 8,
        energy: 9,
        tip: "Weave expressive vocal runs over the stacked chorus hook without cluttering the bass pocket.",
      },
      {
        label: "Vamp Outro",
        bars: 12,
        energy: 6,
        tip: "Ride a hypnotic two-chord groove while vocal ad-libs and electric piano riffs wind down.",
      },
    ],
  },
  {
    id: "acoustic-ballad",
    name: "Acoustic Ballad",
    genre: "Singer-Songwriter / Piano or Guitar Ballad",
    typicalBpm: "64–78 BPM",
    totalBars: 64,
    summary:
      "Relies on vulnerability and dynamic patience—starting whisper-quiet, peaking at an emotional bridge, and resolving back to stillness.",
    sections: [
      {
        label: "Intro",
        bars: 4,
        energy: 2,
        tip: "Play a simple, resonant piano or acoustic guitar motif with plenty of sustain and air.",
      },
      {
        label: "Verse 1",
        bars: 8,
        energy: 2,
        tip: "Keep accompaniment minimal—just root motion and gentle arpeggios—so every breath in the vocal is heard.",
      },
      {
        label: "Chorus 1",
        bars: 8,
        energy: 5,
        tip: "Widen the chord voicings and lift the vocal melody a third to a fifth higher than the verse.",
      },
      {
        label: "Verse 2",
        bars: 8,
        energy: 4,
        tip: "Add a subtle low cello, upright bass, or warm pad underneath to deepen emotional weight.",
      },
      {
        label: "Chorus 2",
        bars: 8,
        energy: 7,
        tip: "Introduce soft percussion (mallet toms or light snare) and lush string counter-lines.",
      },
      {
        label: "Bridge (Climax)",
        bars: 8,
        energy: 9,
        tip: "Reach the highest vocal note of the song here over rich, sustained chords before a sudden dynamic drop.",
      },
      {
        label: "Final Chorus",
        bars: 12,
        energy: 8,
        tip: "Begin the first 4 bars nearly a cappella, swell back to full warmth, and extend the last phrase.",
      },
      {
        label: "Outro",
        bars: 8,
        energy: 2,
        tip: "Strip everything back to solo instrument and let the final tonic chord ring out naturally.",
      },
    ],
  },
  {
    id: "verse-refrain-traditional",
    name: "Verse-Refrain Traditional",
    genre: "Folk / Country / Classic Songbook",
    typicalBpm: "92–116 BPM",
    totalBars: 68,
    summary:
      "Skips a separate chorus in favor of a recurring title refrain anchored at the end of every verse, broken up by a contrasting middle-eight bridge.",
    sections: [
      {
        label: "Intro",
        bars: 4,
        energy: 3,
        tip: "State the cadence of the refrain instrumentally to set the tonal home and groove.",
      },
      {
        label: "Verse 1 + Refrain",
        bars: 12,
        energy: 4,
        tip: "Spend 8 bars setting up the scene, then land cleanly on the 4-bar title refrain at the cadence.",
      },
      {
        label: "Verse 2 + Refrain",
        bars: 12,
        energy: 5,
        tip: "Deepen the story while adding steady bass or light rhythm guitar; keep the refrain melody identical.",
      },
      {
        label: "Middle-Eight Bridge",
        bars: 8,
        energy: 7,
        tip: "Contrast both melody and harmony—start on IV or ii and build tension toward a V7 turnaround.",
      },
      {
        label: "Verse 3 + Refrain",
        bars: 12,
        energy: 6,
        tip: "Re-enter with the familiar melody, now enriched by harmony vocals on the refrain line.",
      },
      {
        label: "Instrumental Break",
        bars: 8,
        energy: 6,
        tip: "Let acoustic guitar, pedal steel, or piano play the verse melody with expressive ornaments.",
      },
      {
        label: "Final Verse + Extended Refrain",
        bars: 12,
        energy: 8,
        tip: "Deliver the emotional payoff, slow slightly (ritardando) on the final refrain, and resolve cleanly to I.",
      },
    ],
  },
] as const;

export const PROGRESSION_EMOTION_MAP: readonly ProgressionEmotionEntry[] = [
  {
    id: "axis-of-pop",
    name: "Axis of Pop",
    romanNumerals: "I – V – vi – IV",
    key: "C major",
    exampleInC: "C – G – Am – F",
    emotionalColor: "Anthemic, uplifting, bittersweet optimism",
    vibeReference: "Modern pop, stadium rock, and sing-along choruses",
    progression: "C G Am F",
  },
  {
    id: "fifties-doo-wop",
    name: "50s Doo-Wop Turnaround",
    romanNumerals: "I – vi – IV – V",
    key: "C major",
    exampleInC: "C – Am – F – G",
    emotionalColor: "Warm, nostalgic, earnest devotion",
    vibeReference: "1950s doo-wop, classic soul ballads, and retro indie pop",
    progression: "C Am F G",
  },
  {
    id: "sensitive-minor-pop",
    name: "Sensitive Minor-Start",
    romanNumerals: "i – ♭VI – ♭III – ♭VII",
    key: "A minor",
    exampleInC: "Am – F – C – G",
    emotionalColor: "Wistful longing lifting into cinematic hope",
    vibeReference: "Indie rock, acoustic anthems, and emotional pop verses",
    progression: "Am F C G",
  },
  {
    id: "andalusian-cadence",
    name: "Andalusian Cadence",
    romanNumerals: "i – bVII – bVI – V7",
    key: "A minor",
    exampleInC: "Am – G – F – E7",
    emotionalColor: "Dramatic, brooding, tension-charged mystery",
    vibeReference: "Flamenco, surf rock, baroque pop, and theatrical rock",
    progression: "Am G F E7",
  },
  {
    id: "minor-plagal-ache",
    name: "Minor Plagal Borrowed iv",
    romanNumerals: "I – IV – iv – I",
    key: "C major",
    exampleInC: "C – F – Fm – C",
    emotionalColor: "Tender nostalgia with a bittersweet heart-tug",
    vibeReference: "Beatles-era pop, lush ballads, and classic film scores",
    progression: "C F Fm C",
  },
  {
    id: "jazz-neo-soul-turnaround",
    name: "Jazz & Neo-Soul ii–V–I",
    romanNumerals: "ii7 – V7 – Imaj7 – vi7",
    key: "C major",
    exampleInC: "Dm7 – G7 – Cmaj7 – Am7",
    emotionalColor: "Smooth, velvet-warm, late-night sophistication",
    vibeReference: "Jazz standards, neo-soul grooves, and lo-fi R&B",
    progression: "Dm7 G7 Cmaj7 Am7",
  },
  {
    id: "royal-road-odo",
    name: "Royal Road (Ōdō Shinkō)",
    romanNumerals: "IVmaj7 – V7 – iii7 – vi7",
    key: "C major",
    exampleInC: "Fmaj7 – G7 – Em7 – Am7",
    emotionalColor: "Soaring, euphoric, bittersweet forward motion",
    vibeReference: "City pop, J-pop anthems, and lush synth-pop hooks",
    progression: "Fmaj7 G7 Em7 Am7",
  },
  {
    id: "aeolian-rock-drive",
    name: "Aeolian Rock Drive",
    romanNumerals: "i – bVII – bVI – bVII",
    key: "A minor",
    exampleInC: "Am – G – F – G",
    emotionalColor: "Heroic, restless, driving minor energy",
    vibeReference: "Classic rock anthems, folk-rock, and cinematic builds",
    progression: "Am G F G",
  },
  {
    id: "mixolydian-open-road",
    name: "Mixolydian Open-Road",
    romanNumerals: "I – bVII – IV – I",
    key: "C major",
    exampleInC: "C – Bb – F – C",
    emotionalColor: "Earthy, swaggering, sunlit triumph",
    vibeReference: "Classic rock, Americana, Britpop, and roots anthems",
    progression: "C Bb F C",
  },
  {
    id: "pachelbel-descending-bass",
    name: "Descending Bass Canon",
    romanNumerals: "I – V⁶ – vi – iii – IV – I⁶ – IV – V",
    key: "C major",
    exampleInC: "C – G/B – Am – Em – F – C/E – F – G",
    emotionalColor: "Graceful, inevitable, sweeping emotional build",
    vibeReference: "Baroque pop, timeless ballads, and acoustic storytelling",
    progression: "C G/B Am Em F C/E F G",
  },
] as const;

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

const TOPIC_LABELS: Record<QuoteTopic, string> = {
  songwriting: "Songwriting",
  melody: "Melody",
  harmony: "Harmony",
  lyrics: "Lyrics",
  guitar: "Guitar",
  production: "Production",
};

function clampEnergy(energy: number): number {
  if (!Number.isFinite(energy)) return 1;
  return Math.max(1, Math.min(10, Math.round(energy)));
}

function renderQuoteCard(quote: SongwriterQuoteEntry, featured = false): string {
  const topicLabel = TOPIC_LABELS[quote.topic] ?? quote.topic;
  return (
    `<figure class="songcraft-quote${featured ? " is-featured" : ""}" data-topic="${escapeHtml(quote.topic)}">` +
    `<div class="songcraft-quote__head">` +
    `<span class="tag songcraft-topic-tag">${escapeHtml(topicLabel)}</span>` +
    (featured ? `<span class="tag songcraft-featured-tag">Featured Wisdom</span>` : "") +
    `</div>` +
    `<blockquote class="songcraft-quote__text"><p>&ldquo;${escapeHtml(quote.text)}&rdquo;</p></blockquote>` +
    `<figcaption class="songcraft-quote__meta">` +
    `<cite class="songcraft-quote__author">&mdash; ${escapeHtml(quote.author)}</cite>` +
    `<a href="${escapeHtml(quote.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(quote.publication)}</a>` +
    `<span class="songcraft-quote__context">${escapeHtml(quote.context)}</span>` +
    `</figcaption>` +
    `</figure>`
  );
}

function renderBlueprintCard(blueprint: SongStructureBlueprint): string {
  const rowsHtml = blueprint.sections
    .map((sec) => {
      const energy = clampEnergy(sec.energy);
      const pct = energy * 10;
      return (
        `<li class="songcraft-bp-row">` +
        `<div class="songcraft-bp-row__top">` +
        `<span class="songcraft-bp-row__label">${escapeHtml(sec.label)}</span>` +
        `<span class="songcraft-bp-row__bars">${escapeHtml(String(sec.bars))} bars</span>` +
        `<span class="songcraft-bp-row__energy" aria-label="Energy ${energy} out of 10">` +
        `<span class="songcraft-energy-track" aria-hidden="true">` +
        `<span class="songcraft-energy-fill" style="width:${pct}%"></span>` +
        `</span>` +
        `<span class="songcraft-energy-num">${energy}/10</span>` +
        `</span>` +
        `</div>` +
        `<p class="songcraft-bp-row__tip">${escapeHtml(sec.tip)}</p>` +
        `</li>`
      );
    })
    .join("");

  return (
    `<details class="songcraft-blueprint" data-blueprint-id="${escapeHtml(blueprint.id)}">` +
    `<summary class="songcraft-blueprint__summary">` +
    `<span class="songcraft-blueprint__title">${escapeHtml(blueprint.name)}</span>` +
    `<span class="songcraft-blueprint__meta">` +
    `<span class="tag">${escapeHtml(blueprint.genre)}</span>` +
    `<span class="tag">${escapeHtml(blueprint.typicalBpm)}</span>` +
    `<span class="tag">${escapeHtml(String(blueprint.totalBars))} bars</span>` +
    `</span>` +
    `</summary>` +
    `<div class="songcraft-blueprint__body">` +
    `<p class="songcraft-blueprint__desc">${escapeHtml(blueprint.summary)}</p>` +
    `<ol class="songcraft-bp-list">${rowsHtml}</ol>` +
    `</div>` +
    `</details>`
  );
}

function renderProgressionCard(entry: ProgressionEmotionEntry): string {
  const safeProg = escapeHtml(entry.progression);
  return (
    `<article class="songcraft-prog-card" data-progression-id="${escapeHtml(entry.id)}">` +
    `<div class="songcraft-prog-card__head">` +
    `<h4 class="songcraft-prog-card__title">${escapeHtml(entry.name)}</h4>` +
    `<span class="tag">${escapeHtml(entry.key)}</span>` +
    `</div>` +
    `<p class="songcraft-prog-card__roman"><strong>${escapeHtml(entry.romanNumerals)}</strong> ` +
    `<span class="songcraft-prog-card__chords">(${escapeHtml(entry.exampleInC)})</span></p>` +
    `<p class="songcraft-prog-card__emotion"><strong>Emotional color:</strong> ${escapeHtml(entry.emotionalColor)}</p>` +
    `<p class="songcraft-prog-card__vibe"><strong>Vibe reference:</strong> ${escapeHtml(entry.vibeReference)}</p>` +
    `<div class="songcraft-prog-card__actions">` +
    `<button type="button" class="songcraft-prog-btn" data-act="ear-send-progression" ` +
    `data-progression="${safeProg}" data-symbol="${safeProg}" ` +
    `title="Load ${safeProg} into the Studio">Load in Studio</button>` +
    `</div>` +
    `</article>`
  );
}

export function renderSongcraftReferenceSection(featuredQuoteIndex = 0): string {
  const count = FAMOUS_SONGWRITER_QUOTES.length;
  const safeIdx =
    count > 0
      ? ((Math.trunc(Number.isFinite(featuredQuoteIndex) ? featuredQuoteIndex : 0) % count) +
          count) %
        count
      : 0;
  const featuredQuote = FAMOUS_SONGWRITER_QUOTES[safeIdx];

  const allQuotesHtml = FAMOUS_SONGWRITER_QUOTES.map((q) => renderQuoteCard(q, false)).join("");
  const blueprintsHtml = SONG_STRUCTURE_BLUEPRINTS.map((bp) => renderBlueprintCard(bp)).join("");
  const progressionsHtml = PROGRESSION_EMOTION_MAP.map((p) => renderProgressionCard(p)).join("");

  return (
    `<section class="panel songcraft-ref" aria-label="Songcraft Reference and Songwriter Wisdom">` +
    `<details class="songcraft-ref__shell" open>` +
    `<summary class="heading songcraft-ref__header">` +
    `<h2 class="songcraft-ref__title">Songcraft Reference &amp; Songwriter Wisdom</h2>` +
    `<span class="tag">${count} Quotes &middot; ${SONG_STRUCTURE_BLUEPRINTS.length} Blueprints &middot; ${PROGRESSION_EMOTION_MAP.length} Progressions</span>` +
    `</summary>` +
    `<div class="songcraft-ref__body">` +
    (featuredQuote
      ? `<div class="songcraft-ref__featured">${renderQuoteCard(featuredQuote, true)}</div>`
      : "") +
    `<details class="songcraft-ref__group" data-group="quotes">` +
    `<summary class="songcraft-ref__group-title">Browse All ${count} Songwriter Quotes</summary>` +
    `<div class="songcraft-quotes-grid">${allQuotesHtml}</div>` +
    `</details>` +
    `<details class="songcraft-ref__group" data-group="blueprints" open>` +
    `<summary class="songcraft-ref__group-title">Song Structure Blueprints (${SONG_STRUCTURE_BLUEPRINTS.length} Arrangement Arcs)</summary>` +
    `<div class="songcraft-blueprints-list">${blueprintsHtml}</div>` +
    `</details>` +
    `<details class="songcraft-ref__group" data-group="progressions" open>` +
    `<summary class="songcraft-ref__group-title">Progression Emotion Map (${PROGRESSION_EMOTION_MAP.length} Classic Progressions)</summary>` +
    `<div class="songcraft-progs-grid">${progressionsHtml}</div>` +
    `</details>` +
    `</div>` +
    `</details>` +
    `</section>`
  );
}
