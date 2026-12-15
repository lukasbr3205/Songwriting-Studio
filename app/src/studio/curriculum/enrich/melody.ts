import type { LessonEnrichmentMap } from "./types.ts";

export const melodyEnrichments: LessonEnrichmentMap = {
  held: {
    deepDive:
      "A sustained or repeated pitch acts as an emotional constant while the harmony shifts underneath, turning one note into a lens that reveals each chord's color. Because the listener's ear locks onto the fixed tone, every change in harmonic function—fifth to ninth to seventh—registers as a vivid change in gravity without requiring a single melodic leap. This is why common-tone melodies feel both hypnotic and deeply inevitable.",
    studioTip:
      "Load `D G Bm7 A` onto the Chord Track, open the Piano Roll with D Major scale highlighting on, and draw a sustained A4 across all four bars. Then record a Live Mic vocal pass humming A4 while muting and unmuting an Arpeggiator track so you can hear the note shift from consonant anchor to yearning tension on G and Bm7.",
    commonPitfall:
      "Songwriters often panic when a melody feels too simple and start adding decorative leaps before the chords have done their work. Hold the pitch longer than feels comfortable and test swapping one chord underneath before changing a single melody note.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=mUBSDUXTdGA",
        title: "The Beatles Songwriting Secret That Connects ANY Two Chords | The Common Tone Trick",
        teacher: "Adam Loves Guitar",
        watch: "Notice how holding one shared pitch makes even non-diatonic chord shifts feel smooth.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=4Wr8SHxan3M",
        title: "Beginner's Reharm Game: New Chords, Same Song | How To Transform Melodies",
        teacher: "Chris Cadenhead",
        watch: "Try the substitution game with a single repeated note before moving to a full phrase.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=COrOChRZnz8",
        title: "Why Reharmonization Is For You And How To Get Started",
        teacher: "Jens Larsen",
        watch: "Listen for how the same top note takes on a fresh emotional role over each new chord.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "The Woodshed: Composing Independent Melodies",
        source: "Berklee Today",
        url: "https://www.berklee.edu/berklee-today/fall-2014/composing-independent-melodies",
        takeaway: "Explores how reharmonizing a fixed melodic line—even a chanting-tone idea like 'One Note Samba'—reshapes its narrative.",
      },
      {
        title: "The Music Lab: Conversational Verse Melodies",
        source: "American Songwriter",
        url: "https://americansongwriter.com/the-music-lab-conversational-verse-melodies/",
        takeaway: "Shows why restricting a verse to one or two pitches lets rhythm, lyric delivery, and chord changes carry the emotion.",
      },
    ],
    quote: {
      text: "The best melodies are the ones that feel like they were already there waiting to be found.",
      author: "Paul McCartney",
      context: "On simplicity and inevitability in melody writing",
    },
  },

  motif: {
    deepDive:
      "A strong motif is a compact musical fingerprint—often just two to four notes with a distinct rhythmic shape—that listeners recognize even when its pitches shift. Repetition teaches the ear what to expect, while a tiny alteration on the second or third pass delivers the payoff of relative novelty. Building a whole section from one cell gives your song structural unity that random through-composed lines rarely achieve.",
    studioTip:
      "Program `Am F C G` on the Chord Track and turn on A Minor scale highlighting in the Piano Roll. Draw a two-beat, three-note cell in bar 1, duplicate it into bars 2 and 3, then change only the final pitch of bar 2 and stretch the rhythm in bar 4 to hear an A–A' phrase emerge.",
    commonPitfall:
      "Packing too many unrelated ideas into a four-bar phrase leaves the listener with nothing to grab onto. Cut your idea in half until it fits in two beats, then repeat that rhythm verbatim before inventing a second shape.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=TKU2sYP4DKE",
        title: "How to Come Up With a Motif - Music Composition",
        teacher: "Music Matters",
        watch: "Track how rhythmic character and a mix of chord and non-chord tones give a short cell identity.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=5m_M6DMHnKo",
        title: "Melody for Composers (Part1): how to Write a Strong Motif",
        teacher: "Tabletop Composer",
        watch: "Test whether your motif is memorable enough to anchor an entire section on its own.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=8PQUr7wQ0XQ",
        title: "How To Write Music Using Motifs - TWO MINUTE MUSIC THEORY #43",
        teacher: "Jesse Strickland",
        watch: "Watch how Mozart expands a tiny three-note cell across a full opening theme.",
        role: "Song breakdown",
      },
    ],
    articles: [
      {
        title: "7 Melody Writing and Motivic Development Techniques for Songwriters",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/7-melody-writing-and-motivic-development-techniques-for-songwriters/",
        takeaway: "Breaks down seven practical ways—repetition, sequence, extension, and fragmentation—to grow a small motif into a full song.",
      },
      {
        title: "What is Melody in Music? How to Use Melody in Your Songwriting",
        source: "LANDR Blog",
        url: "https://blog.landr.com/melody/",
        takeaway: "Explains how balancing exact motivic repetition with subtle variation creates coherence without monotony.",
      },
    ],
    quote: {
      text: "You have to make the listener feel like they're being carried along by a wave they already know.",
      author: "Brian Wilson",
      context: "On crafting memorable, recurring melodic shapes",
    },
  },

  breath: {
    deepDive:
      "Rests are not empty holes between notes—they are active framing devices that let a lyric land and give the listener's brain time to absorb what was just sung. A well-placed silence creates physical anticipation, spotlights the word right before or after the gap, and opens a pocket for an instrumental reply. Without deliberate breathing room, even a gorgeous melody blurs into wall-to-wall noise.",
    studioTip:
      "Set `G Em C D` on the Chord Track and sketch a simple pulse in the Step Sequencer. In the Piano Roll, intentionally leave beat 4 of bar 1 and beat 1 of bar 3 completely blank, then record a Live Mic vocal take that speaks into those gaps and drops a two-note Arpeggiator answer in bar 2's rest.",
    commonPitfall:
      "Filling every beat with lyrics or notes because silence feels exposed on a solo demo robs the hook of impact. Delete the last beat of every second bar and let the chord ring before deciding if you actually miss the removed notes.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=y7Ah7TVryKc",
        title: "The Spiritual Power of Silence in Music",
        teacher: "Muse & Measure",
        watch: "Notice how deliberate pauses build emotional tension and invite the listener into the phrase.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=yHU0qH-1IHA",
        title: "Why Your Song Feels Emotionally Flat: Melody Writing Tips",
        teacher: "Andrea Stolpe",
        watch: "Pay attention to how resting before a key line makes an ordinary lyric suddenly carry weight.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=OEIk3bJtTNw",
        title: "Three Tips For Writing A Great Melody",
        teacher: "12tone",
        watch: "Focus on the phrasing section to hear how breathing spaces define clear melodic sentences.",
        role: "Masterclass",
      },
    ],
    articles: [
      {
        title: "Writing Melodies: 3 Simple Tools",
        source: "Berklee Online Take Note",
        url: "https://online.berklee.edu/takenote/simple-tools-for-better-melodies/",
        takeaway: "Highlights how contrasting note length, phrase length, and rest space immediately clarifies melodic intent.",
      },
      {
        title: "Making better use of dynamics",
        source: "Songwriting Magazine",
        url: "https://www.songwritingmagazine.co.uk/tips/making-better-use-of-dynamics",
        takeaway: "Shows how treating silence and rests as dynamic tools amplifies the emotional punch of the words around them.",
      },
    ],
    quote: {
      text: "There is a crack, a crack in everything—that's how the light gets in.",
      author: "Leonard Cohen",
      context: "From 'Anthem'—a reminder that space and openings give a phrase its resonance",
    },
  },

  contour: {
    deepDive:
      "Melodic contour is the silhouette a listener traces in the air as a song unfolds, and contrasting contours are what make a chorus feel like liftoff. Keeping the verse conversational in a narrower, lower range creates a sense of grounded storytelling so that a higher register, wider leap, or longer sustained note in the chorus lands with unmistakable emotional release. Saving your single highest pitch for one pivotal word turns the chorus into a true peak.",
    studioTip:
      "Place `C Em F G` on the Chord Track for eight bars and open the Piano Roll with C Major scale highlighting enabled. Confine bars 1–4 (verse) to the five notes between C4 and G4 with short rhythmic values, then open bars 5–8 (chorus) up to C5–E5 with longer held notes so you can visually compare the two silhouettes.",
    commonPitfall:
      "Spending your highest, loudest notes in the first two lines of the verse leaves the chorus nowhere to go. Lower your verse melody by a third or narrow its range first—often the chorus suddenly soars without changing a single chorus note.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=YXRsTcNxyWQ",
        title: "Songwriting: Harmony and Rhythm | Using Melody to Create Contrast Between Sections | Berklee 17/24",
        teacher: "Berklee Online",
        watch: "Compare how range, note duration, and starting beat separate verse energy from chorus payoff.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=-wasc8nm7To",
        title: "How To Write Songs - 5 Melodic Methods for Creating the Perfect Pre-Chorus!",
        teacher: "How To Write Songs",
        watch: "Watch how rising contour and contour contrast build tension right before the chorus arrives.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=iWO1vf8J72I",
        title: "How to Effectively Use Contrast and Repetition | Songwriting | Secrets | Berklee Online",
        teacher: "Berklee Online",
        watch: "Notice how balancing familiar patterns with structural contrast keeps a song moving forward.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "Scaffolding: How to Use Structure to Map Out the Energy Flow of Your Song",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/scaffolding-song-structure/",
        takeaway: "Maps how raising melodic home base from verse to pre-chorus to chorus aligns pitch contour with emotional intensity.",
      },
      {
        title: "Measure for Measure: Earworms Go Viral",
        source: "American Songwriter",
        url: "https://americansongwriter.com/measure-for-measure-earworms-go-viral/",
        takeaway: "Explains why clear, recognizable global melodic contours make hooks easier for listeners to recall and sing back.",
      },
    ],
    quote: {
      text: "If the verse is busy and tight, the chorus needs to open up and let the listener breathe.",
      author: "Max Martin",
      context: "On melodic contrast between song sections",
    },
  },

  rhythm: {
    deepDive:
      "Listeners often recognize a hook from its clapped rhythm alone before a single pitch is played. Starting a phrase on an offbeat or displacing an accent by an eighth note creates forward kinetic pull against a steady drum groove, turning even two or three notes into an infectious line. Writing the rhythm first strips away pitch overwhelm and guarantees your melody locks into the pocket.",
    studioTip:
      "Build a straight kick-and-snare pattern in the Step Sequencer and add `Em7 A7 Dmaj7` on the Chord Track. In the Piano Roll, tap out a two-bar rhythm on a single pitch (D4), nudge one strong syllable an eighth note early off beat 1, and only move notes up or down the D Major scale once the one-note groove already makes your head nod.",
    commonPitfall:
      "Starting every phrase squarely on beat 1 with uniform quarter or eighth notes makes melodies sound stiff and nursery-rhyme-like. Shift just one phrase entrance to the 'and' of beat 4 or beat 2, leaving the drums steady so the syncopation pops.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=gQuuCibwBzY",
        title: "3 Rhythmic Concepts to Improve your Solos [Guitar Lesson]",
        teacher: "Signals Music Studio",
        watch: "Try offsetting a simple melodic phrase by one beat or starting off beat 1 to break rhythmic habits.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=xuAMuTSozn8",
        title: "Vocal Melody Writing Exercises (rhythm)",
        teacher: "SongWriters Chop Shop",
        watch: "Practice borrowing rhythmic grids from strong hooks and singing brand-new pitches over them.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=N4Ejq9vNePI",
        title: "Melodic Rhythm 101: Feel the Difference",
        teacher: "How To Write Songs",
        watch: "Hear how shifting a single note's timing transforms the energy and emotion of the exact same pitches.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "10 ways to write better melodies and harmonies in your DAW",
        source: "MusicRadar",
        url: "https://www.musicradar.com/how-to/10-ways-to-write-better-melodies-and-harmonies-in-your-daw",
        takeaway: "Demonstrates the 'one-note trick' and eighth-note anticipation for writing syncopated melodies in a piano roll.",
      },
      {
        title: "Two Cool Rhythmic Devices",
        source: "Berklee College of Music",
        url: "https://www.berklee.edu/news/two-cool-rhythmic-devices",
        takeaway: "Breaks down how eighth-note syncopation and displaced accents inject momentum into simple motifs.",
      },
    ],
    quote: {
      text: "You can't base your life on other people's expectations—and you can't base a melody only on where the beat expects you to land.",
      author: "Stevie Wonder",
      context: "On rhythmic independence and groove-driven songwriting",
    },
  },

  target: {
    deepDive:
      "Every compelling melody balances gravity and motion: chord tones (root, third, fifth, seventh) provide points of arrival, while passing tones and neighbor tones create the friction that makes arrival feel earned. Landing a non-chord tone on a strong beat and resolving it by step into a chord tone creates an expressive ache—an appoggiatura or suspension—that turns a plain line into a memorable vocal moment.",
    studioTip:
      "Load `Bm7 E A E/G# F#m7` onto the Chord Track and enable A Major scale highlighting in the Piano Roll. First place one long chord tone on beat 1 of each bar as structural guideposts, then weave stepwise passing tones between them and try delaying bar 3's C# target until beat 2 to hear the suspension resolve.",
    commonPitfall:
      "Either clinging exclusively to triad notes (which sounds arpeggiated and robotic) or wandering aimlessly through a scale without landing on chord tones at key changes (which sounds unanchored). Mark one target chord tone per bar first, then treat every other note as a bridge toward or away from it.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=kxyD7DR0z8Q",
        title: "Write Better Melodies. Non-Chord Tone Tricks. 6 short examples",
        teacher: "Implied Music",
        watch: "Compare how passing tones, suspensions, and appoggiaturas each create a different flavor of tension.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=Nc7bJaMD96k",
        title: "How The Beatles exploited dissonance with non-chord tones...",
        teacher: "The Song Scope",
        watch: "Listen to how 'Yesterday' and 'In My Life' place non-chord tones on strong beats before resolving.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=PZ5POrP-NMw",
        title: "How to Dissect a Melody",
        teacher: "8-bit Music Theory",
        watch: "Learn how to strip a melody down to its structural chord-tone skeleton and embellishing tones.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Introduction to Non-Chord Tones",
        source: "Music Theory for the 21st-Century Classroom",
        url: "https://musictheory.pugetsound.edu/mt21c/NonChordTonesIntroduction.html",
        takeaway: "Clear reference classifying passing tones, neighbor tones, suspensions, and anticipations by how they are approached and resolved.",
      },
      {
        title: "Do Chords Limit the Notes I Can Use in My Melody?",
        source: "Secrets of Songwriting",
        url: "https://www.secretsofsongwriting.com/2010/08/11/do-chords-limit-the-notes-i-can-use-in-my-melody/",
        takeaway: "Explains with pop song examples how non-chord tones add color without clashing when they resolve cleanly by step.",
      },
    ],
    quote: {
      text: "Never be ashamed to write a melody that people remember—it's the tension before the resolution that makes them feel it.",
      author: "Burt Bacharach",
      context: "On crafting expressive melodic tension and release",
    },
  },

  answer: {
    deepDive:
      "Human ears hear melody as conversation: an antecedent phrase that ends on an unstable scale degree (like the leading tone or second over a dominant chord) asks a question that naturally pulls the listener forward. When the consequent phrase replies with a matching rhythm and lands on the tonic or third, the pair feels complete, balanced, and deeply satisfying—a miniature story told in four bars.",
    studioTip:
      "Put `C G7 F:2 G7:2 C` on the Chord Track and open the Piano Roll with C Major scale highlighting. Write a two-bar question ending on B4 over G7, duplicate its rhythm into bars 3–4, and test two separate clips—one ending on C5 (closed answer) and one ending on E5 (open answer)—to compare which sets up your next line better.",
    commonPitfall:
      "Resolving every single two-bar phrase back to the root note makes a song feel like it stops and restarts at every comma. Keep your first phrase ending on an active tone (2, 5, or 7) so the second phrase actually has a question to answer.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=5-HvI9TSQUA",
        title: "Call and Response made SIMPLE",
        teacher: "EDMProd",
        watch: "Follow the step-by-step split between an open-ended question phrase and its resolving reply.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=M_BDbdPqtw4",
        title: "How to Compose Longer Melodies - 6 short examples",
        teacher: "Implied Music",
        watch: "Jump to the Question & Answer and Call & Response sections to hear how short cells grow into full periods.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=vCgPyA3QU_U",
        title: "Secrets of melody writing. The Question and Answer effect in song writing and composition",
        teacher: "musicwithnopain",
        watch: "Analyze how pop hooks pair an incomplete opening cell with a decisive answering phrase.",
        role: "Song breakdown",
      },
    ],
    articles: [
      {
        title: "Call and Response: How to Make a Musical Conversation",
        source: "LANDR Blog",
        url: "https://blog.landr.com/call-and-response/",
        takeaway: "Shows how statement-and-answer phrasing works across lead vocals, backing vocals, and instrumental replies.",
      },
      {
        title: "How to Write Call and Response Melodies With Yourself",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/play/how-to-write-call-and-response-melodies-with-yourself/",
        takeaway: "Offers a practical looping workflow for recording a melodic question and improvising contrasting answers.",
      },
    ],
    quote: {
      text: "A great song feels like a conversation where every line answers the feeling of the one before it.",
      author: "Carole King",
      context: "On conversational phrasing and natural melodic flow",
    },
  },

  sequence: {
    deepDive:
      "A diatonic sequence takes a short melodic cell and shifts it up or down the scale to match each new chord, creating instant forward momentum without forcing the listener to learn new material. Because the scale's whole and half steps subtly adjust the intervals at each step, the pattern stays harmonically glued to the key while climbing toward a climax. Breaking the sequence on the third or fourth pass delivers a memorable surprise precisely because the pattern trained the ear to expect one more step.",
    studioTip:
      "Enter `C Dm Em G7` on the Chord Track and enable C Major scale highlighting in the Piano Roll. Draw a three-note cell (`C5–E5–D5`) in bar 1, copy it into bars 2 and 3 shifted up one scale degree each time (`D5–F5–E5`, then `E5–G5–F5`), and break the pattern in bar 4 with one sustained note on an important word.",
    commonPitfall:
      "Repeating a sequence four or more times in a row turns musical momentum into a predictable exercise. Follow the rule of three: state the cell, sequence it once or twice to build drive, then break the shape on the final bar to land the lyric.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=SHjaY3QadOg",
        title: "Using Sequence when Composing Music - Music Composition",
        teacher: "Music Matters",
        watch: "Watch how a four-note cell expands into a 16-bar melody and notice the exact moment the sequence breaks.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=jA7gdz56LtY",
        title: "How to Write a Great Melody (Over Chords)",
        teacher: "David Bruce Composer",
        watch: "Jump to the 'Use Sequences' and 'Adapting the Sequence' chapters to hear sequences fit real chord changes.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=BVuZp5gZCgA",
        title: "Writing a Melody Over a Chord Progression - Music Composition",
        teacher: "Music Matters",
        watch: "Follow how shifting a motif stepwise through a chord loop keeps the top line unified.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "How Imagine Dragons Writes Such Memorable Melodies",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/how-imagine-dragons-writes-such-memorable-melodies/",
        takeaway: "Explains how sequences and 'false sequences' combine familiarity with surprise to boost listener memory retention.",
      },
      {
        title: "Make melodies",
        source: "Ableton Learning Music",
        url: "https://learningmusic.ableton.com/make-melodies/make-melodies.html",
        takeaway: "Interactive look at how repeating and shifting small pitch patterns across a grid creates cohesive melodies.",
      },
    ],
    quote: {
      text: "You take a small pattern that feels true, and you let it travel through the chords until it discovers where it wants to open up.",
      author: "Joni Mitchell",
      context: "On developing motifs across shifting harmonic colors",
    },
  },

  chorus: {
    deepDive:
      "An unforgettable chorus compresses the song's emotional thesis into a singable title hook that survives completely unaccompanied. It works through strategic economy: repeating the core title phrase in prime positions (the first or last line) while varying one timing detail or melodic arrival on the final repeat so the payoff feels both inevitable and fresh. If you can hum it the next morning without touching an instrument, the architecture is doing its job.",
    studioTip:
      "Set `F:2 G:2 Am C/E F G C` on the Chord Track and record two contrasting Live Mic takes of your title hook—one starting squarely on beat 1 and one anticipating beat 1 by an eighth note. Mute the Chord Track and Step Sequencer completely during playback to test whether the naked vocal hook still carries its own rhythm and arc.",
    commonPitfall:
      "Burying the title in the middle of a crowded chorus or writing four completely different melodies for four chorus lines makes the hook impossible to recall. Put your title on bar 1 or bar 7, repeat its core rhythm at least twice, and leave a clear beat of air around it.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=R9KmcJJuZbA",
        title: "Tips for Writing a Great Chorus | Songwriting Analysis",
        teacher: "April Keez",
        watch: "Study how five iconic choruses use title placement, repetition, and rhythmic lift to stick instantly.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=UUrRgbrMa34",
        title: "Songwriting: Melody, Harmony, and Rhythm | Developing Melodic Hooks | Berklee | Scarlet Keys 15/24",
        teacher: "Berklee Online",
        watch: "Notice how aligning melodic stability with the chorus title turns a good line into a lasting hook.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=FJkMaq3mZBw",
        title: "7 GENIUS Melody & Chord Tricks That Make Pop Songs ADDICTIVE",
        teacher: "musicbychi",
        watch: "Focus on the Melody Arc and Micro Hooks sections to see how modern pop choruses engineer payoff.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "How to Write Killer Song Hooks",
        source: "Berklee Online Take Note",
        url: "https://online.berklee.edu/takenote/how-to-write-songs-with-killer-hooks/",
        takeaway: "Outlines five hallmarks of memorable hooks: lyric-melody agreement, contrast, concise phrasing, strong placement, and repetition.",
      },
      {
        title: "How to Write Lyrical Hooks That Stand Out",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/write-lyrical-hooks/",
        takeaway: "Shows how reserving key hook words for the chorus and pausing right before the title amplifies recall.",
      },
    ],
    quote: {
      text: "If you can't sing it back to yourself on the porch the next morning, it probably isn't the chorus yet.",
      author: "Dolly Parton",
      context: "On testing chorus memorability without accompaniment",
    },
  },

  elastic: {
    deepDive:
      "Great vocalists treat the barline as a flexible horizon rather than a brick wall. When the accompaniment holds a steady pulse, delaying a melodic peak by an eighth or quarter note—or letting a phrase spill across the barline into the next chord—creates a human, weightless suspension that feels deeply intentional. Because the listener still feels the underlying grid, the delayed arrival lands with twice the emotional gravity.",
    studioTip:
      "Loop `Em9 Cmaj7 G D` on the Chord Track with a crisp backbeat in the Step Sequencer, and map a four-bar vocal line in the Piano Roll whose peak lands right on bar 4's downbeat. Duplicate the clip, nudge that peak an eighth note late while shortening the following note so the phrase still finishes on time, then sing along on Live Mic with the drums muted to feel the pull.",
    commonPitfall:
      "Stretching a phrase across the bar without anchoring where you rejoin the pulse makes a vocal sound like accidental rushing or dragging. Pick one exact beat—like beat 3 of the next bar—as your lock-in point so the elasticity resolves back into the pocket.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=Uydqhw64g4M",
        title: "Singing Syncopated Rhythms",
        teacher: "Vocal Vista",
        watch: "Practice feeling the 'and' of the beat calmly without rushing so offbeat peaks sound effortless.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=a2XnB5G6oSc",
        title: "Hal Galper Master Class - Rhythm and Syncopation",
        teacher: "Jazz Video Guy",
        watch: "Listen to how forward motion across the barline turns rhythm into a melodic phrasing tool.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=GmuWAs_TMV8",
        title: "How to Count Syncopated Rhythms for Beginners",
        teacher: "Piano Lessons On The Web",
        watch: "Count the steady pulse underneath tied notes across the bar to lock in delayed entrances.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "Kiefer: The Unspoken Magic of \"Time Feel\" in Jazz (Video)",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/play/kiefer-on-practicing-for-touch-and-time-feel/",
        takeaway: "Explores how sitting deliberately behind or ahead of a steady pulse transforms identical rhythms into expressive phrasing.",
      },
      {
        title: "\"Down The Rabbit Hole\": How To Improve Phrasing In Your Songwriting",
        source: "American Songwriter",
        url: "https://americansongwriter.com/down-the-rabbit-hole-a-closer-look-at-phrasing-in-your-songwriting/",
        takeaway: "Demonstrates how delaying a key melodic arrival or shifting phrase placement across beats makes crucial words stand out.",
      },
    ],
    quote: {
      text: "The way you lean behind a beat or wait half a second before a word can change the whole truth of a line.",
      author: "Billie Eilish",
      context: "On intimate, elastic vocal phrasing",
    },
  },
};
