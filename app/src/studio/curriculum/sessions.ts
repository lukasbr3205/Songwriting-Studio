// Public YouTube metadata and creator chapter starts, checked by scripts/verify-lessons.mjs.
export type SessionCategory = "Songwriting" | "Studio recording";
export interface SessionVideo {
  id: string;
  category: SessionCategory;
  topic: string;
  lesson: string;
  url: string;
  title: string;
  teacher: string;
  seconds: number;
  start: number;
  listen: string;
  practice: string;
}

export const sessions: readonly SessionVideo[] = [
  {
    id: "_eWrQzNJgC8",
    category: "Songwriting",
    topic: "John Mayer · Guitar and melody",
    lesson: "response",
    url: "https://www.youtube.com/watch?v=_eWrQzNJgC8",
    title: "John Mayer - In Repair (One Song, One Day)",
    teacher: "johnmayerVEVO",
    seconds: 1123,
    start: 0,
    listen:
      "Listen for a guitar phrase that leaves room for the voice. Where would you take a breath?",
    practice:
      "Play your own two-bar riff. Sing an answer into the space, then swap the two phrases.",
  },
  {
    id: "zmk6r7_8qt0",
    category: "Songwriting",
    topic: "The Beatles · Building a song together",
    lesson: "motif",
    url: "https://www.youtube.com/watch?v=zmk6r7_8qt0",
    title: '"Learning New Numbers" Clip | The Beatles: Get Back | Disney+',
    teacher: "Disney",
    seconds: 58,
    start: 0,
    listen:
      "In this short rehearsal clip, what is already recognizable while the band is still learning the idea?",
    practice:
      "Record two versions of a tiny motif. Keep its rhythm in both and change only the last pitch.",
  },
  {
    id: "B8Ef1K9XBsg",
    category: "Songwriting",
    topic: "SongTown · Co-writing a title",
    lesson: "hook",
    url: "https://www.youtube.com/watch?v=B8Ef1K9XBsg",
    title:
      "How To Write A Song: Watch Pro Songwriters Turn a Raw Idea Into a Song LIVE",
    teacher: "SongTown",
    seconds: 746,
    start: 148,
    listen:
      "Notice how changing the angle on a title gives the writers a different story to tell.",
    practice:
      "Write a title that could sound like a promise or a warning. Sketch one opening line for each reading.",
  },
  {
    id: "A0jE43M3xuA",
    category: "Songwriting",
    topic: "Jerrod Bettis · From riff to chorus",
    lesson: "contour",
    url: "https://www.youtube.com/watch?v=A0jE43M3xuA",
    title:
      "Creating a Song From Scratch With Jerrod Bettis (One Republic, Adele, Sabrina Carpenter)",
    teacher: "PETEXZEN",
    seconds: 1737,
    start: 250,
    listen:
      "Follow the first guitar riff into the verse and chorus. What changes when a sung line enters?",
    practice:
      "Loop two chords. Try a narrow verse melody, then let just one word in the chorus reach higher.",
  },
  {
    id: "WhB0n_M1bqc",
    category: "Songwriting",
    topic: "Pete Johns · Starting a first draft",
    lesson: "rhythm",
    url: "https://www.youtube.com/watch?v=WhB0n_M1bqc",
    title: "Writing a song from scratch - how to get started",
    teacher: "Pete Johns - Studio Live Today",
    seconds: 2004,
    start: 0,
    listen:
      "Which small decision gets the writing moving? Pause before you hear the next one and make your own choice.",
    practice:
      "Set a ten-minute limit. Tap a rhythm, speak one original line over it and save a rough voice memo.",
  },
  {
    id: "-QT0Bvf2FIQ",
    category: "Songwriting",
    topic: "Rob Scallon & Andrew Huang · Writing on a deadline",
    lesson: "finish",
    url: "https://www.youtube.com/watch?v=-QT0Bvf2FIQ",
    title: "Making an Album in a Day (w/ Andrew Huang)",
    teacher: "Rob Scallon",
    seconds: 1385,
    start: 0,
    listen:
      "Listen for a point where the writers commit to an idea and move on. What still sounds rough but useful?",
    practice:
      "Give yourself three takes for a short demo. Choose one and write down the most important fix for tomorrow.",
  },
  {
    id: "g_ZjHcwvMpo",
    category: "Studio recording",
    topic: "The Beatles · Playing as a band",
    lesson: "groove",
    url: "https://www.youtube.com/watch?v=g_ZjHcwvMpo",
    title: '"Get Back" in Apple Basement | The Beatles: Get Back | Disney+',
    teacher: "Disney",
    seconds: 83,
    start: 0,
    listen:
      "Follow the bass and drums during this studio take. Where does the guitar sit against their pulse?",
    practice:
      "Record the same strumming pattern twice. Accent the backbeat in one take and the offbeats in the other.",
  },
  {
    id: "bQowdSgroY4",
    category: "Studio recording",
    topic: "Joshua Krell · Acoustic guitar microphones",
    lesson: "takes",
    url: "https://www.youtube.com/watch?v=bQowdSgroY4",
    title: "Stereo Mic Placement for Acoustic Guitar | Behind the Scenes",
    teacher: "Joshua Krell",
    seconds: 522,
    start: 332,
    listen:
      "Notice how the microphones point at different parts of the guitar. Listen for the balance of pick noise and body resonance.",
    practice:
      "Using one microphone, record the same four bars from two positions. Match the playback levels and choose the clearer take.",
  },
  {
    id: "a0I5MqlRM_k",
    category: "Studio recording",
    topic: "Wayne.wav · Stacking backing vocals",
    lesson: "third-harmony",
    url: "https://www.youtube.com/watch?v=a0I5MqlRM_k",
    title:
      "Inside a REAL Vocal Recording Session | Background Vocals From Start to Finish",
    teacher: "Wayne.wav",
    seconds: 3298,
    start: 289,
    listen:
      "Listen to the decision about where the harmonies should enter before the singers start stacking parts.",
    practice:
      "Sing a harmony on the final word of each line. Compare that with harmonizing the whole phrase.",
  },
  {
    id: "1_UHePvrBro",
    category: "Studio recording",
    topic: "Lydia Caesar · Punching in a vocal",
    lesson: "vowel",
    url: "https://www.youtube.com/watch?v=1_UHePvrBro",
    title: "Full R&B Recording Session with Lydia Caesar — Problems and All",
    teacher: "Wayne.wav",
    seconds: 5256,
    start: 1240,
    listen:
      "Listen for the consonant, vowel and breath at the join between a new phrase and the previous take.",
    practice:
      "Record two passes of your own refrain. In Takes, replace one phrase and check the join with your eyes closed.",
  },
  {
    id: "-rrKV2odiPw",
    category: "Studio recording",
    topic: "Scary Pockets · Arranging in the room",
    lesson: "arrange",
    url: "https://www.youtube.com/watch?v=-rrKV2odiPw",
    title: "Scary Pockets: How We Arrange and Record (Part I)",
    teacher: "Scary Pockets",
    seconds: 672,
    start: 0,
    listen:
      "Follow one instrument as the arrangement takes shape. How does its part leave space for another player?",
    practice:
      "Make two passes through a verse. Mute one instrument for the first half of the second pass and compare the entrances.",
  },
  {
    id: "lBkKh10YAUs",
    category: "Studio recording",
    topic: "WILKENS · Indie pop layers",
    lesson: "layers",
    url: "https://www.youtube.com/watch?v=lBkKh10YAUs",
    title: "How We Produced An Indie Pop Song From Scratch – Studio Session",
    teacher: "WILKENS",
    seconds: 475,
    start: 0,
    listen:
      "Compare the acoustic guitar with the stacked vocal parts. Which sound carries the rhythm when the vocal gets busy?",
    practice:
      "Build a chorus from guitar, lead voice and a single double. Remove the double everywhere except the title.",
  },
  {
    id: "bFy1KgdC4ss",
    category: "Studio recording",
    topic: "Robot Dog Studio · Tracking without a click",
    lesson: "strum",
    url: "https://www.youtube.com/watch?v=bFy1KgdC4ss",
    title: "Bands Don’t Record Like THIS Anymore (And They Should)",
    teacher: "Robot Dog Studio",
    seconds: 1043,
    start: 0,
    listen:
      "Watch how players cue one another without a metronome. Which gestures help them land a change together?",
    practice:
      "Record eight bars without a click. Tap along to the playback and mark one tempo change that supports the phrase.",
  },
  {
    id: "fpAMn7dNKDc",
    category: "Studio recording",
    topic: "Chris Lord-Alge · Rock drum tracking",
    lesson: "backbeat",
    url: "https://www.youtube.com/watch?v=fpAMn7dNKDc",
    title: "Tracking live drums with Chris Lord-Alge",
    teacher: "Chris Lord-Alge",
    seconds: 563,
    start: 0,
    listen:
      "In this studio excerpt, listen for the impact of each drum and the sound that lingers after it.",
    practice:
      "Program a simple backbeat. Compare a dry version with a short room sound and decide which leaves space for the vocal.",
  },
];
