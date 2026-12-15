import type { LessonEnrichmentMap } from "./types.ts";

export const harmonyEnrichments: LessonEnrichmentMap = {
  major: {
    deepDive:
      "Diatonic harmony works because every triad shares the same seven-note gravitational field, so moving between chords rearranges shared tones while nudging one or two voices by step. Starting away from I—say on IV or vi—delays resolution and keeps a major key feeling open rather than nursery-rhyme bright. Changing only the order of the same four triads transforms the emotional arc because the ear tracks where tension gathers and whether it resolves down a fifth or drifts sideways by a third.",
    studioTip:
      "Open the Harmony sidebar chord palette in C major, drop four diatonic chords into a loop on the Electric Piano voice, and then reorder the exact same four blocks without adding new chords. Switch to the Guitar Workbench to compare how open voicing shapes connect common tones across your favorite order.",
    commonPitfall:
      "Defaulting to I–V–vi–IV on autopilot and assuming major keys can only sound cheerful. Break the habit by starting a phrase on ii or iii, or using a three- or five-chord cycle so the tonic feels earned instead of automatic.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=Vyc8lezaa9g",
        title: "7 super common chord progressions and why they work",
        teacher: "David Bennett",
        watch: "Notice how rotating the starting chord of the same four-chord loop shifts the emotional center.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=3tuQrKWLCKc",
        title: "How I wish HARMONY was explained to me as a student",
        teacher: "Nahre Sol",
        watch: "Listen to how each chord colors the same scale degree differently before memorizing labels.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=UkatcvIuF4U",
        title: "How To Arrange Chords into BEAUTIFUL 4-PART HARMONIES [Music Theory - Voice Leading]",
        teacher: "Signals Music Studio",
        watch: "Track the single voice that stays stationary between adjacent diatonic triads.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "Common Chord Progressions",
        source: "MusicTheory.net",
        url: "https://www.musictheory.net/lessons/57",
        takeaway: "Maps how diatonic chords naturally flow toward the tonic via circle-of-fifths motion and predominant bridges.",
      },
      {
        title: "How to Write Chord Progressions: Essential Guide",
        source: "LANDR Blog",
        url: "https://blog.landr.com/how-to-write-chord-progressions/",
        takeaway: "Walks through building the diatonic chord scale and using inversions to keep simple triads fluid.",
      },
    ],
    quote: {
      text: "The chords are the bed the melody lies in. If you change the bed, the whole dream changes.",
      author: "Paul Simon",
      context: "On crafting harmonic movement under conversational melodies",
    },
  },

  minor: {
    deepDive:
      "Natural minor gives you a moody, modal drift because its flattened seventh sits a whole step below the tonic, creating a softer, gravity-light pull back to i. Raising that seventh by a half step—turning Em into E7 in A minor—introduces a sharp leading tone (G♯) and a tritone against D that snaps the ear straight home to A. Blending natural minor's spaciousness in the verse with a harmonic-minor V7 only at the turnaround gives minor songs both atmosphere and dramatic release.",
    studioTip:
      "Build Am–Dm–F–Em in the Harmony sidebar chord palette using the Synth or Electric Piano voice, then duplicate the clip and swap Em for E7. Audition the G→A versus G♯→A pull on the Guitar Workbench voicing shapes so you can feel the half-step tension under your fingers.",
    commonPitfall:
      "Either staying strictly in natural minor until the loop feels aimless, or hammering the harmonic-minor V7 on every bar until it sounds theatrical. Save the raised leading tone for the cadence where the lyric actually turns.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=j-j4g0ktPGw",
        title: "How to write Chords and Songs in Minor [Songwriting Basics / Music Theory]",
        teacher: "Signals Music Studio",
        watch: "Compare the darker pull of natural minor v against the urgent snap of a major V7.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=xu2ylGI_Gp8",
        title: "Writing Chord Progressions in Harmonic Minor [MUSIC THEORY / SONG WRITING]",
        teacher: "Signals Music Studio",
        watch: "Listen to how mixing just one harmonic-minor chord into a natural-minor loop creates instant focus.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=XCzZHPD1qKk",
        title: "3 Minor key chord progressions you should know",
        teacher: "David Bennett",
        watch: "Spot which songs combine Aeolian chords with a raised leading tone at the phrase ending.",
        role: "Song breakdown",
      },
    ],
    articles: [
      {
        title: "Scale Degrees",
        source: "MusicTheory.net",
        url: "https://www.musictheory.net/lessons/23",
        takeaway: "Clarifies the crucial acoustic difference between natural minor's subtonic and harmonic minor's leading tone.",
      },
      {
        title: "Music Theory Breakdown: Kanye West's \"Ultralight Beam\"",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/discovery/music-theory-breakdown-kanye-wests-ultralight-beam/",
        takeaway: "Shows how swapping a natural minor v for a harmonic-minor V7 intensifies the pull back to the minor tonic.",
      },
    ],
    quote: {
      text: "Minor chords have a kind of questioning quality—they leave the door cracked open.",
      author: "Elliott Smith",
      context: "On writing bittersweet progressions in minor keys",
    },
  },

  function: {
    deepDive:
      "Functional harmony treats chords as verbs rather than static colors: tonic chords rest, predominants (ii, IV) lean forward by introducing scale degree 4, and dominants (V7, vii°) pack a tritone between 4 and 7 that demands resolution inward to 3 and 1. Once you hear those three jobs—home, departure, and return—you can swap chords within the same family (like substituting vi for I on a deceptive cadence) without breaking the sentence structure of your song.",
    studioTip:
      "Lay down C–Dm–G7–C in the Harmony sidebar chord palette on Electric Piano, then swap Dm for F and the final C for Am to hear how each family member alters the mood while keeping the grammar intact. Toggle the Arpeggiator on slowly to hear B→C and F→E resolve inside G7→C.",
    commonPitfall:
      "Treating functional rules as a rigid checklist and forcing a V7–I cadence into every four-bar pop loop. Sometimes ending a phrase on IV or vi creates the exact unresolved ache your lyric needs—just make sure the choice is deliberate.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=8Lx926gI1QM",
        title: "Why You Want To Think in Functional Harmony",
        teacher: "Jens Larsen",
        watch: "Focus on how grouping chords into tonic, subdominant, and dominant families simplifies substitutions.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=aPMe6_hrowg",
        title: "Functional Harmony - Chord substitutions for songwriters",
        teacher: "Sound Guitar Lessons With Jared",
        watch: "Watch how swapping a single chord for another in the same functional family reshapes the same vocal line.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=D2ltRa2BosE",
        title: "Functional Harmony - Music Theory Lesson",
        teacher: "Ian O'Donnell",
        watch: "Trace the flow chart from tonic to predominant to dominant and predict each resolution before it sounds.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Introduction to Harmony, Cadences, and Phrase Endings",
        source: "Open Music Theory",
        url: "https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-harmony/",
        takeaway: "Breaks down tonic, predominant, and dominant functions alongside authentic and half cadences.",
      },
      {
        title: "Where Have All the V Chords Gone? The Decline of 'Functional Harmony' in Pop",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/where-have-all-the-v-chords-gone-the-decline-of-functional-harmony-in-pop/",
        takeaway: "Explores when modern pop loops intentionally bypass V–I cadences in favor of looping modal stability.",
      },
    ],
    quote: {
      text: "Harmony is just tension and release—knowing how long to hold your breath before you let the listener exhale.",
      author: "Bill Evans",
      context: "On harmonic pacing and resolution",
    },
  },

  "harmonic-clock": {
    deepDive:
      "Harmonic rhythm—the speed at which chords change—acts as an invisible gearshift independent of BPM. Holding a tonic chord for two full bars creates spacious, hypnotic calm, while compressing the last two chords into half-bar changes accelerates momentum straight into the chorus downbeat. Asymmetric chord lengths also align harmonic weight with natural speech stresses, making a melody feel conversational instead of boxed into four-bar squares.",
    studioTip:
      "Enter G–C–Am–D in the Harmony sidebar with equal four-beat blocks on a warm Synth pad, then duplicate the track and reshape the lengths to 8–4–2–2 beats. Turn on the Arpeggiator at an eighth-note subdivision so you can hear the groove stay constant while the harmonic clock speeds up.",
    commonPitfall:
      "Changing chords on beat one of every single bar from intro to outro, which flattens the contrast between verse and chorus. Try slowing the verse to one chord every two bars so a faster pre-chorus or chorus immediately feels like lift-off.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=oZ7uyqmZImY",
        title: "Harmonic Rhythm and Progression - Music Composition",
        teacher: "Music Matters",
        watch: "Compare the slow-moving and fast-moving examples at the exact same tempo to feel the energy shift.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=ktqyrplsWDQ",
        title: "Harmonic Rhythm Explained in 5 Minutes",
        teacher: "Ryan Leach",
        watch: "Notice how speeding up chord changes at the end of a phrase builds urgency without touching the drums.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=Iwqb8eSZhHk",
        title: "Classical Melody Writing Tricks - Music Composition",
        teacher: "Music Matters",
        watch: "Jump to the harmonic rhythm chapter to see how uneven chord durations keep melodies unpredictable.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Songwriting Tips with Shane Adams",
        source: "Berklee Online Take Note",
        url: "https://online.berklee.edu/takenote/video-tutorial-8-songwriting-tips-with-shane-adams/",
        takeaway: "Explains how breaking symmetrical harmonic rhythm creates anticipation and section contrast.",
      },
      {
        title: "Pacing Your Chord Changes to Create Musical Energy",
        source: "The Essential Secrets of Songwriting",
        url: "https://www.secretsofsongwriting.com/2020/01/13/pacing-your-chord-changes-to-create-musical-energy/",
        takeaway: "Offers practical verse-versus-chorus harmonic rhythm ratios for boosting chorus lift.",
      },
    ],
    quote: {
      text: "It's not the notes you play, it's the notes you don't play.",
      author: "Miles Davis",
      context: "On leaving space so every harmonic and rhythmic change carries weight",
    },
  },

  seventh: {
    deepDive:
      "Stacking a seventh and ninth above a triad softens sharp triadic edges and adds rich upper overtones without erasing chord function. A major seventh adds wistful shimmer through the half-step rub between the 7th and the root, a minor seventh warms up a minor chord into a smooth neo-soul cushion, and a ninth floats an airy melodic target right in the singer's sweet spot. Because the 3rd and 7th (guide tones) already define the chord's identity, you can voice extensions lightly and keep the arrangement clear.",
    studioTip:
      "Build C–Am–Dm–G in the Harmony sidebar chord palette, then upgrade only two chords at a time to Cmaj7, Am7, Dm9, and G7 using the Electric Piano voice. Open the Guitar Workbench voicing shapes to compare full barre grips against cleaner 4-note voicings that let the 9th ring on top.",
    commonPitfall:
      "Slapping maj7 and 9 extensions onto every single chord in a dense low register until the mix turns muddy and every chord blurs together. Contrast one or two lush extended chords against plain triads, and keep extensions in the upper midrange or in the vocal melody itself.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=_GXLqQ6z6z8",
        title: "Songs that use 9th, 11th and 13th chords",
        teacher: "David Bennett",
        watch: "Listen to how pop and soul writers place the 9th in the top voice so it reads as melody, not clutter.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=eC8GxmOXKXo",
        title: "It makes you sound better: SEVENTH CHORDS! Music Theory ep. 6",
        teacher: "Paul Davids",
        watch: "Compare the triad and seventh-chord guitar shapes side by side and hear which voice moves by half step.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=7V2bUFmaYEY",
        title: "9, 11, 13 Chords | Guitar Extended Chords",
        teacher: "Sound Guitar Lessons With Jared",
        watch: "Note the difference between Cmaj9 (which includes the 7th) and Cadd9 (which omits it).",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "A Pop Songwriter's Introduction to Jazz Chords",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/a-pop-songwriters-introduction-to-jazz-chords/",
        takeaway: "Explains how 7th and 9th chords support melody notes and add harmonic sophistication without losing pop clarity.",
      },
      {
        title: "Seventh Chords",
        source: "MusicTheory.net",
        url: "https://www.musictheory.net/lessons/45",
        takeaway: "Provides a crisp structural reference for the five core seventh-chord qualities and their interval formulas.",
      },
    ],
    quote: {
      text: "I love chords that have a little ache inside them—when you add that extra note, it stops being just happy or sad and becomes human.",
      author: "Stevie Wonder",
      context: "On extended harmonies and emotional nuance in songwriting",
    },
  },

  suspension: {
    deepDive:
      "A suspended chord temporarily replaces the chord's 3rd with a 4th (sus4) or 2nd (sus2), stripping away the major-or-minor label so the harmony hovers in midair. In a classic 4–3 suspension, that held 4th is prepared as a consonant note in the previous chord, rubs against the new root and 5th, and then sighs downward by a half or whole step into the 3rd. That tiny delayed arrival creates one of the most expressive sighs in songwriting—especially when aligned with a two-syllable word.",
    studioTip:
      "Program F–Gsus4–G–C in the Harmony sidebar with Gsus4 and G splitting a bar (2 beats each) on Electric Piano, then inspect the Guitar Workbench voicing shapes to see how a single finger lifts off the 4th to reveal the 3rd. Try the Arpeggiator on a slow pattern so the C→B resolution rings clearly in the top voice.",
    commonPitfall:
      "Hiding the resolution by jumping to a completely different register or inversion when moving from sus4 to the plain triad. Keep the surrounding voices still so the listener unmistakably hears the 4th step down into the 3rd.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=qu49nYaBfdM",
        title: "Suspended Chords: The Basics + How To Write with Sus2 and Sus4 (Part 1 of 2)",
        teacher: "Signals Music Studio",
        watch: "Notice how sus2 and sus4 embellish a static tonic chord without forcing a full chord change.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=KmpDxDzKhCE",
        title: "Why YOU Love SUS Chords",
        teacher: "Rick Beato",
        watch: "Listen to how delaying the 3rd creates instant yearning across rock, pop, and film cues.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=WOr7gRlWe5o",
        title: "The beauty of Sus2/Sus4 and  Barre Chords! (Music theory ep. 4)",
        teacher: "Paul Davids",
        watch: "Practice the one-finger sus4-to-major transitions on guitar shapes while singing the moving voice.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "Suspended Chords: Create Tension With Sus4 and Sus2",
        source: "LANDR Blog",
        url: "https://blog.landr.com/suspended-chords/",
        takeaway: "Covers both classic resolving suspensions and unresolved floating sus chords for neutral, modern textures.",
      },
      {
        title: "How to understand and use suspended chords effectively",
        source: "MusicRadar",
        url: "https://www.musicradar.com/tutorials/music-theory-songwriting/sometimes-you-dont-want-to-be-overtly-happy-or-sad-and-a-suspended-chord-strikes-that-perfect-balance-how-to-understand-and-use-suspended-chords-effectively",
        takeaway: "Shows how omitting the 3rd creates an emotionally ambiguous balance between major and minor.",
      },
    ],
    quote: {
      text: "I used to call them chords of inquiry—chords that ask a question and hover there before deciding where to land.",
      author: "Joni Mitchell",
      context: "On open-tuned and suspended harmonies",
    },
  },

  pedal: {
    deepDive:
      "A pedal point anchors a single sustained or pulsing pitch—usually the tonic or dominant in the bass—while the upper chords drift through consonant and dissonant relationships above it. When an upper triad clashes against the immovable bass (like D/E over a low E), the ear feels coiled suspense; the moment the bass finally breaks free and moves, the entire chorus seems to burst open. You can also invert the device into a high 'wire' pedal in a synth or guitar top string to glue shifting chords together.",
    studioTip:
      "Build Em–C/E–D/E–Em in the Harmony sidebar for your verse using a pulsing Synth bass or open low-E Guitar Workbench voicing, then write a four-bar chorus using the exact same upper chords with root-position bass (Em–C–D–Em). A/B the transition so you feel the lift when the bass finally moves.",
    commonPitfall:
      "Keeping the pedal running for the entire song with no release, which turns hypnotic tension into monotony. Treat the pedal like a coiled spring—release it onto a moving bass line right at the chorus downbeat or bridge.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=-uckt1o_EUM",
        title: "Songs that use Pedal Point",
        teacher: "David Bennett",
        watch: "Compare tonic pedals (grounded, hypnotic) with dominant pedals (urgent, coiled before a chorus).",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=5E4Nsa6RL9I",
        title: "Musical Drones and Pedal Tones [Theory and Songwriting]",
        teacher: "Signals Music Studio",
        watch: "Notice how holding one drone pitch lets you test wild upper triads that still feel unified.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=gkUPMG6S8QI",
        title: "The drama and magic of pedal tones",
        teacher: "Soundfly",
        watch: "Pay attention to the three placements: bass pedal, midrange inner pedal, and high melodic pedal.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Pedal Point: How a Single Bass Note Can Change Your Chords",
        source: "LANDR Blog",
        url: "https://blog.landr.com/pedal-point/",
        takeaway: "Explains how a sustained bass creates fresh slash-chord colors and sets up huge chorus releases.",
      },
      {
        title: "Embellishing Tones",
        source: "Open Music Theory",
        url: "https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/",
        takeaway: "Defines pedal tones alongside suspensions and anticipations as static-note harmonic devices.",
      },
    ],
    quote: {
      text: "If you keep one note steady in the bass while the chords move overhead, you get a feeling of longing—like watching clouds cross a still sky.",
      author: "Brian Wilson",
      context: "On pedal-point arrangements and harmonic depth in Pet Sounds",
    },
  },

  borrow: {
    deepDive:
      "Modal interchange borrows chords from the parallel minor (same tonic, darker scale degrees ♭3, ♭6, and ♭7) without ever leaving your home key. Swapping F major for F minor in C major introduces A♭, creating a bittersweet chromatic sigh (A→A♭→G) that pulls straight into the tonic's 5th; borrowing ♭VI (A♭) or ♭VII (B♭) adds cinematic lift and rock swagger while preserving the same tonic center. Because the borrowed chord retains its harmonic function—iv is still a predominant—the surprise feels emotionally inevitable rather than random.",
    studioTip:
      "Start with C–F–G–C in the Harmony sidebar, then click the modal borrowing buttons to audition iv (Fm), ♭VI (A♭), and ♭VII (B♭) on the Electric Piano voice. Check the Guitar Workbench voicing shapes to keep the top note moving smoothly by half step (A→A♭→G) across F→Fm→C.",
    commonPitfall:
      "Stuffing three or four borrowed chords into a single bar just to sound 'theory-smart,' which blurs the home key and robs the shadow of its contrast. Establish your major key clearly first so a single well-placed iv or ♭VI lands like a cloud passing over the sun.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=VZVAhmXNmA8",
        title: "Jazz Piano Tutorial - Modal Interchange and Borrowed Chords",
        teacher: "Walk That Bass",
        watch: "Focus on the distinction between modulation (changing tonal center) and modal interchange (keeping the same tonic).",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=p5FSz9fifOg",
        title: "Modal Interchange | Borrowed Chords",
        teacher: "Michael Keithson",
        watch: "Listen for how borrowing chords from parallel minor changes emotional shading under a steady melody note.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=HkDQU1kpXGY",
        title: "Write Chromatic-Infused Chord Progressions With Modal Mixture [MUSIC THEORY/ ARRANGEMENT]",
        teacher: "Signals Music Studio",
        watch: "Trace how modal mixture unlocks smooth descending bass lines without leaving the home key.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "Modal Mixture",
        source: "Open Music Theory",
        url: "https://viva.pressbooks.pub/openmusictheory/chapter/modal-mixture/",
        takeaway: "Details how borrowing ♭3, ♭6, and ♭7 changes chord quality while keeping predominant and tonic functions intact.",
      },
      {
        title: "How to Use Borrowed Chords",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/how-to-use-borrowed-chords/",
        takeaway: "Compares parallel-mode chord charts and shows why smooth voice leading makes borrowed chords click.",
      },
    ],
    quote: {
      text: "The best pop songs live right on the border between major and minor—happy on the surface with a shadow underneath.",
      author: "Carole King",
      context: "On emotional contrast in classic pop songwriting",
    },
  },

  secondary: {
    deepDive:
      "A secondary dominant shines a brief harmonic spotlight on any diatonic chord other than I by preceding it with its own V7—for example, placing A7 (V7/ii) right before Dm in C major. The magic comes from the borrowed leading tone (C♯ in A7) and its tritone against G, which tug the ear upward by half step into D and make Dm feel like a temporary destination. You can even resolve a secondary dominant deceptively (like E7→F instead of Am) for an unexpected emotional lift.",
    studioTip:
      "Lay down C–Am–Dm–G7 in the Harmony sidebar, then use the secondary dominant buttons to flip Am into A7 (V7/ii) or insert E7 (V7/vi) before Am on the Electric Piano voice. Switch to the Guitar Workbench voicing shapes to isolate the altered note (C♯→D or G♯→A) as it resolves.",
    commonPitfall:
      "Ignoring the vocal melody when inserting a secondary dominant—singing a natural C right against the C♯ in A7 creates a harsh clash unless you intend it. Either bend the melody to embrace the chromatic leading tone or let the vocal rest while the chord pulls forward.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=pMopMBiHKfQ",
        title: "Songs that use Secondary Dominants",
        teacher: "David Bennett",
        watch: "Pay special attention to the V7/vi (III7) and deceptive resolution examples from famous pop songs.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=LZ_4Ak1Qk_w",
        title: "Secondary Dominant chords",
        teacher: "Michael Keithson",
        watch: "Notice his 'Mindful of Melody' section on aligning your vocal notes with the temporary leading tone.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=5Mrij-0_I58",
        title: "Secondary Dominants in popular music",
        teacher: "MusicTheoryAdvanced",
        watch: "Hear how rock and indie writers use V/V and V/vi to energize pre-chorus transitions.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Tonicization",
        source: "Open Music Theory",
        url: "https://viva.pressbooks.pub/openmusictheory/chapter/tonicization/",
        takeaway: "Teaches how to spell, label, and voice-lead secondary dominants targeting any major or minor chord in the key.",
      },
      {
        title: "How Secondary Dominants Can Make Your Chord Progressions Less Boring",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/secondary-dominants-can-make-your-chord-progressions-less-boring/",
        takeaway: "Demonstrates transforming a plain C–Am–Dm–G loop into a propulsive chromatic chain using V7 chords.",
      },
    ],
    quote: {
      text: "A great chord change should feel like turning a corner in a familiar neighborhood and suddenly seeing a view you never noticed before.",
      author: "Elton John",
      context: "On crafting forward-moving harmonic turns at the piano",
    },
  },

  pivot: {
    deepDive:
      "Unlike a dramatic truck-driver key change that jumps straight up a half step, a pivot-chord modulation sneaks you into a new key through a chord that belongs diatonically to both worlds. Moving from C major to G major via Am works seamlessly because Am is vi in C and ii in G—so when D7 follows with its brand-new F♯, your ear reinterprets Am in hindsight as a smooth ii–V–I in G. The secret to making the new key stick is confirming it with a full cadence and lingering there long enough to erase the old tonic's gravity.",
    studioTip:
      "Program C–F–G7–C–Am–D7–G–G in the Harmony sidebar on Electric Piano, using the secondary dominant / key-palette controls to spotlight the F♯ inside D7. Loop just the last four bars (Am–D7–G–G) on the Synth pad to verify that G now feels like a true home base.",
    commonPitfall:
      "Snapping back to the old key after a single bar—which turns a modulation into a fleeting tonicization instead of a genuine bridge lift. Stay in the new key for at least four bars with a clear V7–I cadence before engineering your return pivot.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=Vxac3hHrxg8",
        title: "Intro to Modulations and Key Changes [SONGWRITING - MUSIC THEORY]",
        teacher: "Signals Music Studio",
        watch: "Compare direct transpositions against smooth pivot modulations to hear when each serves the song form.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=BUxuvEK8-4A",
        title: "Pivot Chord Modulation | ABBA and Bach's Favorite Modulation Technique",
        teacher: "Sound Theory Academy",
        watch: "Track the exact bar where the shared chord flips its Roman numeral identity from the old key to the new one.",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=QuEht3ZyEps",
        title: "Demystifying Music Modulation: Types and Examples",
        teacher: "At Home With Music",
        watch: "Listen for the first non-diatonic accidental after the pivot chord that announces the new key center.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Extended Tonicization and Modulation to Closely Related Keys",
        source: "Open Music Theory",
        url: "https://viva.pressbooks.pub/openmusictheory/chapter/extended-tonicization-and-modulation-to-closely-related-keys/",
        takeaway: "Explains how to list shared triads between two keys and choose predominant pivots for seamless transitions.",
      },
      {
        title: "Modulation",
        source: "Berklee College of Music",
        url: "https://www.berklee.edu/news/modulation",
        takeaway: "Shows how pivot chords and melodic reinterpretation shift emotional perspective between song sections.",
      },
    ],
    quote: {
      text: "Changing key is like walking into another room—you want the doorway to feel natural, but the light inside should be completely different.",
      author: "David Bowie",
      context: "On harmonic shifts and structural surprises in songwriting",
    },
  },

  "line-cliche": {
    deepDive:
      "A line cliché creates hypnotic forward motion inside a single static chord by moving just one voice chromatically—like C–B–B♭–A descending through C, Cmaj7, C7, and C6 on its way to F. Because the rest of the harmony stays anchored, your ear locks onto that single half-step thread as a miniature countermelody full of noir drama and bittersweet gravity. Whether placed in the bass (lament bass), an inner piano voice, or a guitar top string, one moving semitone does the emotional work of four unrelated chords.",
    studioTip:
      "Enter C–Cmaj7–C7–C6–F in the Harmony sidebar on Electric Piano, then open the Guitar Workbench voicing shapes or Arpeggiator to make sure the descending C–B–B♭–A line stays in one continuous octave instead of jumping around. Mute and unmute a Synth pad holding C–E–G underneath to hear the moving voice pop.",
    commonPitfall:
      "Letting automated chord voicings scramble the chromatic line across different octaves so the ear loses the stepwise thread. Always voice-lead the moving pitch in a single unbroken register, and give the vocal melody space so it doesn't collide with the chromatic steps.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=WtlxfxxjZMg",
        title: "What Do We Learn From The Beatles Part 3 Lennon & McCartney Descending Chords Trick",
        teacher: "James Rundle",
        watch: "Trace the single descending chromatic thread inside 'Michelle,' 'Dear Prudence,' and 'While My Guitar Gently Weeps.'",
        role: "Song breakdown",
      },
      {
        url: "https://www.youtube.com/watch?v=3QmHpJi388U",
        title: "Chord Progression Monday #2 | Descending Chromatic Lines",
        teacher: "Axe of Creation",
        watch: "Watch how keeping the upper guitar grip steady makes the chromatic descent easy to play and hear.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=HkDQU1kpXGY",
        title: "Write Chromatic-Infused Chord Progressions With Modal Mixture [MUSIC THEORY/ ARRANGEMENT]",
        teacher: "Signals Music Studio",
        watch: "Compare diatonic lament descents with full chromatic descents and notice how each lands on the IV or V chord.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "How Portishead Uses Chromatic Voice Leading in \"Glory Box\"",
        source: "Soundfly Flypaper",
        url: "https://flypaper.soundfly.com/write/how-portishead-uses-chromatic-voice-leading-in-glory-box/",
        takeaway: "Dissects how a slow chromatic descent inside a minor vamp builds brooding atmosphere with minimal harmonic clutter.",
      },
      {
        title: "Line Cliché in Music: What It Is, With Examples",
        source: "Songtive",
        url: "https://www.songtive.com/blog/what-are-line-cliches-in-music-and-how-do-you-use-them/",
        takeaway: "Summarizes both descending minor (i–i(maj7)–i7–i6) and ascending major (I–Iaug–I6–I7) chromatic formulas.",
      },
    ],
    quote: {
      text: "You don't need a dozen complicated chords—sometimes moving one single note down a half step breaks your heart right open.",
      author: "Fiona Apple",
      context: "On chromatic piano movement and emotional tension",
    },
  },

  reharm: {
    deepDive:
      "Reharmonization proves that a melody note has no fixed emotion until a chord gives it context: a sustained E feels bright as the 3rd of C, reflective as the 5th of Am, lush as the 9th of Dm9, or darkly dramatic as the ♭13 of A♭maj7(#5). By swapping diatonic relatives, adding modal borrowing, or rewriting the bass contour underneath an untouched vocal line, you can make a repeated chorus hit with fresh meaning on its final pass. The best reharms illuminate a subtext that was already hiding inside the lyric.",
    studioTip:
      "Keep a four-bar melody fixed on a lead track, then create two contrasting Harmony sidebar progressions underneath it on Electric Piano—one using smooth diatonic substitutions (C–Am–Dm9–G7) and a second using modal borrowing or secondary dominants. Mute and solo each chord track in turn while the melody plays untouched.",
    commonPitfall:
      "Reharmonizing every single beat with dense, clever chords until the original melody feels hijacked and loses its groove. Save your boldest chord substitution for one pivotal lyric word or the final chorus repeat so the contrast lands with emotional clarity.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=ys0zXG_sZ4Y",
        title: "7 Levels of Reharmonization (ft. 88bit)",
        teacher: "8-bit Music Theory",
        watch: "Hear how the exact same melody shifts from simple diatonic swaps all the way to chromatic voice-leading reharms.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=4Wr8SHxan3M",
        title: "Beginner's Reharm Game: New Chords, Same Song | How To Transform Melodies",
        teacher: "Chris Cadenhead",
        watch: "Try his step-by-step method of testing every chord that contains your melody's sustained target note.",
        role: "Practice drill",
      },
      {
        url: "https://www.youtube.com/watch?v=6Vy8opl_J8s",
        title: "How to Harmonize a Melody - Music Theory",
        teacher: "Music Matters",
        watch: "Separate structural melody notes from passing tones before choosing your substitute chords.",
        role: "Deep dive",
      },
    ],
    articles: [
      {
        title: "Chord Substitution and Reharmonization",
        source: "Berklee Online Take Note",
        url: "https://online.berklee.edu/takenote/reharmonization-simple-substitution/",
        takeaway: "Explains how to replace chords within tonic, subdominant, and dominant families while preserving phrase flow.",
      },
      {
        title: "Substitutions",
        source: "Open Music Theory",
        url: "https://viva.pressbooks.pub/openmusictheory/chapter/substitutions/",
        takeaway: "Covers applied dominants, modal mixture substitutions, and tritone subs for reshaping existing progressions.",
      },
    ],
    quote: {
      text: "A melody is like a person—put them in a different room with different lighting, and you suddenly see a whole new side of who they are.",
      author: "Prince",
      context: "On reharmonizing recurring hooks across verses and choruses",
    },
  },
};
