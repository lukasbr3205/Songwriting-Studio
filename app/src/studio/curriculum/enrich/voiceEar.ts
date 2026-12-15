import type { LessonEnrichmentMap } from "./types.ts";

export const voiceEarEnrichments: LessonEnrichmentMap = {
  pitch: {
    deepDive:
      "Accurate singing starts before a note leaves your mouth: your auditory cortex maps a target frequency and sends a pre-phonatory tension command to the vocal folds. When your larynx is relaxed and breath pressure stays steady, your voice locks onto the center of the pitch rather than fighting for it from underneath. Singing in a comfortable key removes unnecessary register strain so your ear and vocal folds can coordinate cleanly.",
    studioTip:
      "Program your two-bar motif in the Piano Roll, then open the Live Mic Recording Rig with the Chromatic Tuner visible while you echo the phrase. If the needle consistently sits flat on the highest note, use Key/Capo transposition to lower the loop by one or two semitones before recording a fresh comparison take.",
    commonPitfall:
      "Pushing extra volume to force a note into tune usually drives the pitch sharp and introduces throat tension. Drop to a gentle conversational volume, center the pitch on the Chromatic Tuner first, and only add dynamic weight once the tuning feels effortless.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=sW0kDEtH53I",
        title: "Fix your PITCH in 10 minutes - Vocal Lesson",
        teacher: "Singeo",
        watch: "Notice how vocal fold coordination and ear training are paired in each exercise.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=bBKH3sNeikg",
        title: "Sing on Pitch: 3 Exercises to Make It Happen Every Time",
        teacher: "Ramsey Voice Studio",
        watch: "Compare the flat-fixing and sharp-fixing vowel cues against your own tendencies.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=D21pN7KQlcg",
        title: "Pitch Accuracy and Flexibility - Vocal Exercise",
        teacher: "Jacobs Vocal Academy",
        watch: "Track whether your pitch stays centered on the return downward step.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "Sing on Pitch: 8 Exercises to Make It Happen Every Time",
        source: "Ramsey Voice Studio",
        url: "https://ramseyvoice.com/sing-on-pitch/",
        takeaway:
          "Breaks intonation into hearing the target, matching gently, adjusting sharp or flat errors, and memorizing the physical sensation of being in tune.",
      },
      {
        title: "Voice Lessons to Develop Your Singing",
        source: "Berklee Online",
        url: "https://online.berklee.edu/takenote/singing-lessons-to-develop-your-sound-and-style/",
        takeaway:
          "Connects low-torso breath support, vocal agility, and self-monitoring so pitch matching stays relaxed across a full phrase.",
      },
    ],
    quote: {
      text: "If you can't sing it, you can't hear it.",
      author: "Paul McCartney",
      context: "On trusting the voice as the most honest test of a melody",
    },
  },

  echo: {
    deepDive:
      "Pitch matching relies on real-time acoustic feedback, whereas pitch recall trains audiation—the ability to hear a note clearly inside your head during silence. Holding a pitch in auditory working memory across a gap forces your vocal folds to pre-tune before onset instead of sliding up to the note after you start making sound. That clean attack is what makes vocal entrances sound confident on a recording.",
    studioTip:
      "Place a single quarter-note reference pitch on beat one in the Piano Roll followed by three beats of silence, then record five passes in the Live Mic Recording Rig while watching the Chromatic Tuner on beat four. Use Mixer solo on your vocal track afterward to hear whether your onset landed cleanly or scooped into pitch.",
    commonPitfall:
      "Humming quietly under your breath during the silent gap turns a recall drill into a matching drill. Commit to complete vocal silence while hearing the pitch internally, then release your breath cleanly onto the center of the note.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=-2A6DYAj1fA",
        title: "How to Sing in Tune | Pitch Matching & Ear Training Exercises for Singers",
        teacher: "Kurt Wolf",
        watch: "Pay attention to the explanation of pre-phonatory tuning before you make sound.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=lX_PDhCTJao",
        title: "Singing - Hit The Right Pitch!",
        teacher: "Singeo",
        watch: "Jump to the 'Hearing notes before you sing them' section and practice the silent pause.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=HqpU-wj5ck8",
        title: "Fix Your Pitch Fast! Sing in Tune with This Bullseye Vocal Exercise",
        teacher: "Kurt Wolf",
        watch: "Aim for a dead-center onset without drifting sharp or flat during the sustain.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "Ear Training Exercises to Help You Become a Better Musician",
        source: "Berklee Online",
        url: "https://online.berklee.edu/takenote/ear-training-exercises-to-help-you-become-a-better-musician/",
        takeaway:
          "Explains how strengthening inner hearing through vocal recall lets you hear, sing, and transcribe musical ideas without guessing.",
      },
      {
        title: "What Is Ear Training? Complete Guide for Musicians",
        source: "ToneGym",
        url: "https://www.tonegym.co/blog/item?id=musical-ear-training",
        takeaway:
          "Shows how developing your inner ear bridges the gap between imagining a phrase and capturing it accurately on the first take.",
      },
    ],
    quote: {
      text: "You have to hear it in your head first. If you can hear it, you can play it.",
      author: "Stevie Wonder",
      context: "On inner hearing and musical intuition",
    },
  },

  relative: {
    deepDive:
      "Relative pitch tracks how each scale degree feels against a tonal center—degree 1 feels settled, degree 2 leans forward with gentle motion, and degree 3 brings warm major color—regardless of which letter name is home. Once your ear locks onto those functional gravities, moving a melody to a new key requires hearing only the new tonic rather than recalculating every note from scratch.",
    studioTip:
      "Enter a C–F–G7–C progression and put only the tonic reference note on beat one of the Piano Roll, then use Key/Capo transposition to shift the loop up two semitones. Record your 1–2–3 vocal line in the Live Mic Recording Rig without adding guide notes, then unmute a verification Piano Roll track in the Mixer to check your accuracy.",
    commonPitfall:
      "Playing the whole melody on an instrument before singing it trains imitation rather than relative pitch. Give yourself only the starting tonic chord, sing the numbered scale degrees aloud first, and use your instrument strictly to check after the fact.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=Y6BPB3Cso00",
        title: "Essential Ear Training - Feeling the Major Scale",
        teacher: "Max Konyi",
        watch: "Focus on the chapters for degrees 1, 2, and 3 and notice the emotional pull of each.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=-S2D-BxSkBU",
        title: "Sight Singing, Relative Pitch, and Solfege",
        teacher: "Brad Harrison Music",
        watch: "Compare movable-do solfege with scale numbers as a way to carry melodies across keys.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=d9glE7p0KZA",
        title: "Best Ear Training Exercise I Know (for ALL musicians)",
        teacher: "Logan James Music",
        watch: "Practice producing each scale degree from a single drone before checking on an instrument.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "What is Solfège? The Power of Sight Singing & Ear Training",
        source: "ToneGym",
        url: "https://www.tonegym.co/blog/item?id=what-is-solfege",
        takeaway:
          "Demonstrates how movable-do solfege anchors every pitch to a movable tonic so you can transpose melodies reliably by ear.",
      },
      {
        title: "5 Easy Ear Training Techniques You Can Work on Every Day",
        source: "Soundfly / Flypaper",
        url: "https://flypaper.soundfly.com/tips/every-day-ear-training-techniques/",
        takeaway:
          "Outlines daily habits—like singing scales while playing and finding a song's home note—that build durable relative pitch.",
      },
    ],
    quote: {
      text: "Music is a language, and you have to learn to speak it before you worry about spelling it.",
      author: "Nina Simone",
      context: "On internalizing musical relationships by ear",
    },
  },

  vowel: {
    deepDive:
      "Vowels carry nearly all the pitch, sustain, and acoustic resonance in singing, because the vocal tract acts as a tunable filter whose shape amplifies specific harmonics. Consonants give lyrics their meaning and rhythmic snap, but heavy or prolonged consonants interrupt airflow and pull the larynx out of alignment. Stripping a line down to one relaxed vowel reveals the true legato spine before you reintroduce words.",
    studioTip:
      "Record two back-to-back passes in the Live Mic Recording Rig over your D–G–D–A loop: one take on a single open vowel and a second take with full lyrics. Solo and A/B both takes in the Mixer at matching volume while glancing at the Chromatic Tuner to spot the exact consonant that nudges your pitch off center.",
    commonPitfall:
      "Chewing on ending consonants or closing onto diphthongs too early cuts off sustain and makes sustained chorus words sound pinched. Hold the primary pure vowel for almost the entire duration of the note and place the closing consonant cleanly at the very last fraction of the beat.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=ALQn0GMT6cQ",
        title: "Singing Clear Vowels -  SMOOTH & BEAUTIFUL LINE, LEGATO!",
        teacher: "Healthy Vocal Technique",
        watch: "Try the five-vowel alignment exercise and feel how little your jaw needs to move.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=hLhTbCABpIk",
        title: "Vowels: A Singer's Secret Weapon",
        teacher: "Singeo",
        watch: "Compare how a spoken word differs from its sung vowel shape on sustained notes.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=6UFJHEGfXgg",
        title: "Secrets of CONSONANTS IN SINGING - Helping or Hurting You?",
        teacher: "Healthy Vocal Technique",
        watch: "Notice how quick, light consonants keep airflow moving instead of choking the phrase.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Vowels: The Singer's Secret Weapon",
        source: "Singeo",
        url: "https://www.singeo.com/chorus/vowels-the-singers-secret-weapon/",
        takeaway:
          "Explains how choosing resonant vowel shapes instead of literal spoken diphthongs unlocks easier high notes and steadier tone.",
      },
      {
        title: "The Complete Guide to Improving Vocal Control",
        source: "Ramsey Voice Studio",
        url: "https://ramseyvoice.com/vocal-control/",
        takeaway:
          "Shows how replacing difficult lyrics with a single balanced syllable reveals tension spots and restores smooth phrase connection.",
      },
    ],
    quote: {
      text: "You've got to feel what you're singing—if you don't feel it, nobody else will.",
      author: "Billie Holiday",
      context: "On phrasing, tone, and effortless vocal delivery",
    },
  },

  ear: {
    deepDive:
      "Hearing a chord by ear is a top-and-bottom framing problem: your ear naturally grabs the highest and lowest pitches first, while the inner voices define major, minor, or seventh color. Because an inverted chord puts a third or fifth in the bass, locking onto the lowest note and then testing the third and seventh above it prevents you from misnaming the root.",
    studioTip:
      "Sequence a four-bar progression with one slash chord in the Piano Roll, then hide the chord track view and use the Mixer to solo only the harmony while you hum the bass note into the Chromatic Tuner. Once you identify the outer notes and inner third/seventh, unmute your reference Piano Roll notes to verify your guess.",
    commonPitfall:
      "Assuming the lowest note you hear is always the chord's root leads to wrong chord names whenever an inversion or bass walk appears. Always sing up from the bass note to check whether the intervals above it spell a root-position stack or an inverted triad.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=l75bMXAJZdY",
        title: "Learn How to Hear Chord Progressions (Harmonic Audiation and Ear Training)",
        teacher: "Beau Taillefer",
        watch: "Notice how bass motion, blocked chords, and melodic patterns reinforce each other.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=DHGgL-rVSKI",
        title: "How to Recognise Pop Song Chord Progressions By Ear (3 Levels)",
        teacher: "Beyond Middle C",
        watch: "Pause before each answer reveal and sing the bass line first to predict the chord.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=YA-TXGYxOSw",
        title: "Exercises to Hear (Almost) Every Chord - 1 Hour of Ear Training",
        teacher: "Joe Luegers Music Academy",
        watch: "Jump to Level 6 to drill common seventh chords alongside major and minor triads.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "How to Recognize Chords Faster",
        source: "Soundfly / Flypaper",
        url: "https://flypaper.soundfly.com/play/how-to-recognize-chords-faster/",
        takeaway:
          "Combines bass-note tracking, chord-quality color recognition, and familiar song anchors to identify chords quickly in real time.",
      },
      {
        title: "Ear-Training Exercises: Intervals, Chords, Scales & More",
        source: "ToneGym",
        url: "https://www.tonegym.co/exercise/index",
        takeaway:
          "Breaks harmonic ear training into short daily drills separating triad qualities, seventh extensions, and functional progressions.",
      },
    ],
    quote: {
      text: "The ear is the most important instrument you own. Train it to hear the whole picture, not just your own part.",
      author: "Rick Rubin",
      context: "On active listening in songwriting and production",
    },
  },

  interval: {
    deepDive:
      "Major and minor thirds sit just one semitone apart—four half steps versus three—yet that single fret flips the emotional polarity of Western harmony from bright and open to shadowed and intimate. Hearing thirds accurately in both ascending and descending directions is essential because vocal melodies frequently leap up by one third and resolve down by the other.",
    studioTip:
      "Program six two-note pairs in the Piano Roll mixing ascending and descending major and minor thirds across different starting pitches. Play them back without looking at the grid, sing each interval back into the Chromatic Tuner to confirm the exact semitone span, and then turn your favorite pair into a sung hook on the Live Mic Recording Rig.",
    commonPitfall:
      "Relying only on ascending song references leaves you guessing when an interval moves downward or sounds harmonically at the same time. Practice singing every third both up and down from the same root so your ear recognizes the raw bright-versus-dark quality instantly.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=c22qJHEKqXM",
        title: "Ear training exercise. Intervals : Minor third or Major third (minor 3rd or major 3rd)",
        teacher: "Solfo",
        watch: "Call out major or minor before the answer appears, then sing the interval back.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=vJnAnrX2uXQ",
        title: "Songs that will help you identify descending intervals",
        teacher: "David Bennett",
        watch: "Compare the descending minor third and major third chapters around the 2:00–3:30 mark.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=_aDCO3h_xik",
        title: "Ear Training 101 - MASTERING INTERVALS",
        teacher: "Rick Beato",
        watch: "Watch how singing intervals against a fixed reference cements them faster than passive quizzes.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "How to Distinguish Intervals by Ear",
        source: "ToneGym",
        url: "https://www.tonegym.co/blog/item?id=how-to-distinguish-intervals-by-ear",
        takeaway:
          "Explains how pairing consonance-versus-dissonance listening with personal song references builds reliable ascending and descending interval recall.",
      },
      {
        title: "What Is an Interval in Music? Exploring the Spaces Between the Notes",
        source: "ToneGym",
        url: "https://www.tonegym.co/blog/item?id=what-is-an-interval",
        takeaway:
          "Connects semitone counts to vocal sight-singing and shows how to verify tricky intervals by singing stepwise between the two notes.",
      },
    ],
    quote: {
      text: "A great melody is just the right distance between two notes at the exact moment you need to feel it.",
      author: "Dolly Parton",
      context: "On melodic intervals and emotional storytelling",
    },
  },

  guide: {
    deepDive:
      "The third and seventh of every chord are its guide tones: they define whether a chord is major, minor, or dominant and naturally connect across progressions by half steps or common tones. In Am7–D7–Gmaj7, holding C from Am7 into D7 and letting it fall a half step to B on Gmaj7 creates an effortless inner melody that outlines the entire progression even without chords underneath.",
    studioTip:
      "Sequence the guide-tone lines (C–C–B and G–F#–F#) on a separate Piano Roll track above your Am7–D7–Gmaj7 loop, then record yourself singing the inner line in the Live Mic Recording Rig. Use Mixer mute on the guide-tone track on alternate bars to verify your ear can hold the voice-leading motion against the moving bass.",
    commonPitfall:
      "Defaulting back to the root of every chord makes vocal melodies sound boxy and predictable while hiding the harmonic color. Anchor your sustained lyric syllables on the third or seventh instead, and let the bass handle the roots.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=AVDW8peOxN8",
        title: "What Are Guide Tones?? PART 1 (3rds and 7ths)",
        teacher: "School of Sax - George Philips",
        watch: "Trace how the 3rd of one chord smoothly becomes or steps into the 7th of the next.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=R2S3IeScDwM",
        title: "Essential Aural Skills for Singers | Singing Chord Tones by Ear (Part 1: Major Triads)",
        teacher: "Saher Galt",
        watch: "Practice isolating and singing the inner third of a sounding chord without drifting to the root.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=OO9uorAarts",
        title: "Struggling with Ear Training? SING CHORD TONES Instead",
        teacher: "Beau Taillefer",
        watch: "See how singing chord tones through progressions builds real-world harmonic fluency.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Voice Leading Paradigms for Harmony in Music Composition",
        source: "Berklee Online",
        url: "https://online.berklee.edu/takenote/voice-leading-paradigms-for-harmony-in-music-composition/",
        takeaway:
          "Shows how keeping common tones and moving thirds and sevenths by step turns vertical chords into smooth, singable horizontal lines.",
      },
      {
        title: "How to Use Guide-Tones to Navigate Chord Changes",
        source: "Learn Jazz Standards",
        url: "https://www.learnjazzstandards.com/blog/learning-jazz/jazz-theory/use-guide-tones-navigate-chord-changes/",
        takeaway:
          "Demonstrates how targeting 3rds and 7ths on strong beats and decorating them with approach notes creates melodies that spell out the harmony.",
      },
    ],
    quote: {
      text: "You have to know the chords so well that you can sing the story happening inside them.",
      author: "Aretha Franklin",
      context: "On harmonic awareness and phrasing through chord changes",
    },
  },

  "key-test": {
    deepDive:
      "Choosing a song's key is less about your single highest note and more about tessitura—the pitch band where the melody spends most of its time. A key that lets you hit one dramatic chorus peak can still exhaust your voice if the verse sits too low to project or the chorus camps right on your register break. Testing both the quietest verse line and a repeated chorus reveals the true sweet spot.",
    studioTip:
      "Use Key/Capo transposition to test your verse-to-chorus transition in three adjacent keys (original, minus one semitone, and plus one or minus two semitones), recording each full pass on the Live Mic Recording Rig. Solo each take in the Mixer and listen back for where your verse tone stays warm without your chorus sounding tight.",
    commonPitfall:
      "Locking in a key just because the guitar chords feel familiar in open position forces your voice to accommodate the fretboard instead of the song. Find the vocal sweet spot first, then use a capo or alternate voicings to make the guitar comfortable in that key.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=2-C44ZsOTRk",
        title: "Find the Right Key for a Song | Your Best Vocal Range",
        teacher: "Vocal Splendor Studios",
        watch: "Focus on the tessitura and 'glory note' chapters to balance comfort with emotional lift.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=KJtUlLo-qWA",
        title: "Tessitura | Vocal Range and YOUR Singing Sweet Spot  🎤",
        teacher: "Dr Dan's Voice Essentials",
        watch: "Notice the distinction between your anatomical outer limits and your sustainable performing sweet spot.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=w1wf2O0T35k",
        title: "How to FINALLY Find The Right Key For Your Voice!",
        teacher: "Ramsey Voice Studio",
        watch: "Use this quick checklist before committing to a final key for your demo.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "How to Find Your Vocal Range for Singing Pop and R&B",
        source: "Berklee Online",
        url: "https://online.berklee.edu/takenote/how-to-find-your-vocal-range-for-singing-pop-and-rb/",
        takeaway:
          "Recommends recording yourself in multiple keys and comparing playback to align a song's tessitura with your strongest vocal register.",
      },
      {
        title: "Singing Keys Explained: How to Find What Key to Sing In",
        source: "MasterClass",
        url: "https://www.masterclass.com/articles/singing-keys",
        takeaway:
          "Explains why singers don't have one universal 'best key'—key selection depends on where each individual melody sits in your range.",
      },
    ],
    quote: {
      text: "The voice is an instrument, and you have to respect where it wants to live so the emotion comes through without a fight.",
      author: "Adele",
      context: "On vocal comfort, key choice, and emotional delivery",
    },
  },

  "third-harmony": {
    deepDive:
      "Diatonic harmony in thirds moves two scale steps above or below the lead melody, automatically alternating between major and minor thirds so both parts stay inside the key and reinforce the chords. Holding your own harmony line requires splitting your attention: your ear tracks the lead's rhythm and phrasing while your inner hearing anchors your pitch to the underlying chord rather than getting pulled into unison.",
    studioTip:
      "Record your lead vocal first in the Live Mic Recording Rig, then enter the harmony pitches into a quiet Piano Roll guide track. Lower the lead vocal fader in the Mixer while recording your harmony pass, then mute the Piano Roll guide and check both vocal tracks together to confirm your planned unison landing.",
    commonPitfall:
      "Trying to improvise a harmony line at full lead-vocal volume almost always pulls your voice back onto the lead melody at tricky leaps. Learn your harmony part solo against the chords first, mark one anchor pitch where you tend to drift, and only bring the lead vocal up once the line feels independent.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=Zf7Oh99Qp4k",
        title: "How do vocal harmonies work?",
        teacher: "David Bennett",
        watch: "Watch the opening Thirds and Unison chapters to hear how parallel thirds resolve cleanly onto key words.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=LF6Zl-Uu-Ls",
        title: "Vocal Lesson: Ear Training for SINGERS (Sing-a-long practice)",
        teacher: "Singeo",
        watch: "Sing along with the 'Joanna' 1–3–5–8 arpeggio drill to lock in harmony anchor intervals.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=urZoxWljlXw",
        title: "5 Types of VOCAL HARMONIES Every Musician Should Know",
        teacher: "Songs By Spencer",
        watch: "Compare parallel thirds with other harmony textures to decide where tight thirds fit best.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "How to Create Vocal Harmonies: A Step-by-Step Guide",
        source: "Splice",
        url: "https://splice.com/blog/how-to-create-vocal-harmonies/",
        takeaway:
          "Shows how to map melody anchor notes to open chord tones first and then connect filler notes smoothly inside the scale.",
      },
      {
        title: "Ear Training for Singers (Sing-a-Long Practice)",
        source: "Singeo",
        url: "https://www.singeo.com/chorus/ear-training-for-singers/",
        takeaway:
          "Provides numbered scale and arpeggio drills that train singers to locate thirds and fifths quickly against a lead melody.",
      },
    ],
    quote: {
      text: "The best harmonies don't just decorate a melody—they make two voices sound like one bigger truth.",
      author: "Jeff Buckley",
      context: "On vocal blending and emotional weight in harmony",
    },
  },

  countervoice: {
    deepDive:
      "When a backing vocal stops shadowing the lead in lockstep and adopts oblique motion (holding a common tone while the lead moves) or contrary motion (moving in the opposite direction), the chorus suddenly gains three-dimensional depth. Giving the countervoice its own phrasing and softer consonants lets it frame the lead lyric instead of competing with it for intelligibility.",
    studioTip:
      "Sketch your oblique and contrary countervoice lines in the Piano Roll against your Fmaj7–Em7–Dm7–Cmaj7 progression, then record the backing vocal in the Live Mic Recording Rig using gentler consonants than the lead. Use Mixer mute/solo to toggle the countervoice on alternate chorus passes and verify that every dropout makes the next entrance hit harder.",
    commonPitfall:
      "Singing every word of the lead lyric with hard consonants on a countervoice creates rhythmic clutter and blurs the main story. Save crisp diction for the lead vocal, lean on open vowels or selective echo phrases for the countervoice, and leave the opening line bare so the harmony arrival feels earned.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=nFqubZ7it3A",
        title: "The 7 Levels Of Vocal Harmony (feat. A Capella Science)",
        teacher: "12tone",
        watch: "Listen to how independence increases from parallel motion to oblique pads and full counterpoint.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=3i0-DK4P-8c",
        title: "The 7 Levels of Vocal Harmony",
        teacher: "Jaco Explains",
        watch: "Note how classic arrangements from The Beach Boys and Queen separate backing voices by register and motion.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=UkatcvIuF4U",
        title: "How To Arrange Chords into BEAUTIFUL 4-PART HARMONIES [Music Theory - Voice Leading]",
        teacher: "Signals Music Studio",
        watch: "Observe how contrary motion and held common tones create smooth, independent inner lines.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "Kimbra's 7 Different Roles for Background Vocals",
        source: "Soundfly / Flypaper",
        url: "https://flypaper.soundfly.com/write/kimbra-7-different-roles-for-background-vocals/",
        takeaway:
          "Breaks down how countermelodies, sustained vocal pads, and strategic space turn backing vocals into an active arrangement partner.",
      },
      {
        title: "Crafting Perfect Pop Backing Vocals",
        source: "Sound On Sound",
        url: "https://www.soundonsound.com/techniques/crafting-perfect-pop-backing-vocals",
        takeaway:
          "Covers planning backing vocal roles, tightening phrasing against the lead, and using clean tracking habits so layered parts stay clear.",
      },
    ],
    quote: {
      text: "A great backing vocal is like a second actor on stage—it knows when to step forward and when to stay completely still.",
      author: "Amy Winehouse",
      context: "On classic soul backing arrangements and vocal interplay",
    },
  },
};
