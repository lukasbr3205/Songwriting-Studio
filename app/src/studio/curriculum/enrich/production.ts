import type { LessonEnrichmentMap } from "./types.ts";

export const productionEnrichments: LessonEnrichmentMap = {
  groove: {
    deepDive:
      "A magnetic pocket is built from the conversation between transients and silence, not from filling every sixteenth-note slot. When the kick drum anchors the downbeat and the bass either locks onto that transient or answers it in the empty beat afterward, the low end breathes instead of smearing. Subtle micro-timing—pushing or pulling subdivisions by a few milliseconds—turns a rigid grid into a groove listeners feel physically.",
    studioTip:
      "Program a two-bar kick-and-snare skeleton in the 16-step Beats Sequencer, nudge the Swing slider between 54% and 58%, then generate a sparse root pattern in the Bassline Generator and apply Humanize to the bass clip so the low end sits slightly behind the snare.",
    commonPitfall:
      "Stacking busy kick hits on top of sustained bass notes muddies the low end and kills forward bounce. Mute the hi-hats, thin out every second kick, and shorten bass note tails before adding any percussion layers.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=Xo94Q2i7pH8",
        title: "Neo Soul Drum & Bassline Techniques",
        teacher: "Ron Got The Recipe",
        watch: "Listen to how the bass leaves gaps right where the snare cracks.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=vAL80qpzG7E",
        title: "Adding Swing & Groove to Hip Hop Drums | You Suck at Drums #4",
        teacher: "You Suck at Producing",
        watch: "Compare the straight grid against the swung hi-hat and kick placements.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=kKdaOcdZ4ic",
        title: "Swing & Syncopation EXPLAINED",
        teacher: "EDMProd",
        watch: "Notice how accenting weak subdivisions creates momentum without raising BPM.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "What is Quantization in Music? Definition, Types, and FAQs",
        source: "Splice",
        url: "https://splice.com/blog/what-is-quantization-in-music/",
        takeaway:
          "Quantization snaps timing to a grid while swing reshapes the grid itself—combining light quantization with swing preserves human feel.",
      },
      {
        title: "Drums That Pop: Tamuz on Texture, Pocket & Purpose",
        source: "Splice",
        url: "https://splice.com/sounds/packs/that-sound/drums-that-pop/story",
        takeaway:
          "Simple grooves that leave space for the bass and vocal consistently hit harder than dense, technical drum patterns.",
      },
    ],
    quote: {
      text: "The groove is everything. If it doesn't make your head nod, nothing else you put on top of it is going to save it.",
      author: "Quincy Jones",
      context: "On rhythm-section production",
    },
  },

  backbeat: {
    deepDive:
      "Moving the snare from beats two and four to a single heavy anchor on beat three cuts the perceived tempo in half while keeping eighth-note subdivisions spinning at full speed. That shift opens huge horizontal real estate for longer vocal phrases, wider guitar strums, and dramatic harmonic weight without touching the project BPM. Switching between regular time and half time across sections is one of the fastest ways to give a chorus or bridge a seismic mood shift.",
    studioTip:
      "Lock your project BPM with Tap Tempo, duplicate your main pattern in the 16-step Beats Sequencer, and move the snare exclusively to step 9 (beat 3) while keeping your 8th-note hats identical so you can A/B standard time and half time seamlessly.",
    commonPitfall:
      "Keeping dense, regular-time kick patterns underneath a half-time snare makes the groove feel cluttered and hesitant. Strip the kick back to beat one and one syncopated pickup so the beat-three snare lands with real gravity.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=k_L8lmou0c0",
        title: "What Is Half-Time/Regular-Time/Double-Time On Drums?",
        teacher: "Mike Barnes Drums",
        watch: "Count steady eighth notes aloud while the snare shifts between regular, half, and double time.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=-DkM0Zlsmmg",
        title: "Behind The Beat w/ Arthur \"L.A.\" Buckner | Lesson 1: The Dilla Feel (Part 1)",
        teacher: "McNally Smith College of Music",
        watch: "Hear how laying the snare slightly behind the beat expands the perceived pocket.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=JE3QM_9sljI",
        title: "Fundamentals of Rhythm for Electronic Music",
        teacher: "Red Means Recording",
        watch: "Pay attention to how phrasing and subdivision density alter perceived speed.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "Exploring the genius of Jeff Porcaro's Rosanna Shuffle",
        source: "MusicRadar",
        url: "https://www.musicradar.com/artists/porcaro-makes-the-whole-process-look-effortless-and-easy-we-can-bet-that-this-didnt-happen-by-accident-or-overnight-exploring-the-genius-of-jeff-porcaros-rosanna-shuffle",
        takeaway:
          "Placing the main backbeat on beat three while ghost notes dance underneath creates a buoyant half-time feel that still drives forward.",
      },
      {
        title: "How to 'thin out' a busy drum beat",
        source: "MusicRadar",
        url: "https://www.musicradar.com/how-to/how-to-thin-out-a-busy-drum-beat",
        takeaway:
          "Subtracting redundant hits turns an overcrowded groove into a spacious half-time pocket that lets melodies breathe.",
      },
    ],
    quote: {
      text: "The space between the notes is just as important as the notes themselves—that's where the weight of the beat lives.",
      author: "Pharrell Williams",
      context: "On minimalism and rhythmic feel",
    },
  },

  takes: {
    deepDive:
      "Fair A/B comparisons depend on isolating a single variable—such as phrasing onset or mic distance—while keeping gain, room reflections, and monitoring level constant. Human ears instinctively equate louder playback with better quality, so even a 1.5 dB difference will trick you into picking an inferior performance. Controlling the room and matching perceived loudness ensures you are judging musical conviction rather than accidental acoustic coloration.",
    studioTip:
      "Arm the Live Mic/Guitar Rig, record ten seconds of room tone to check noise floor, then cut two phrasing takes at the exact same distance and trim their faders in the Vertical Mixer Console so both play back at equal perceived loudness before choosing.",
    commonPitfall:
      "Changing mic distance, preamp gain, and phrasing all at once makes it impossible to know why one take feels stronger. Freeze your physical setup and levels first, then audition one musical variable per pass.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=vEaRjt32kzc",
        title: "Mic Position MATTERS - How to Record and Set Up Vocals (Vocal Recording Tutorial with the Rode NT1)",
        teacher: "AudioHaze",
        watch: "Jump to the back-to-back demos to hear how a few inches of mic placement shifts tone and room bleed.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=cwrXVF9dQ8Y",
        title: "🎤 The Science of Mic Placement: Record Better Vocals TODAY!",
        teacher: "Cato Zane",
        watch: "Note how proximity effect and room modes change low-mid warmth when you lean in.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=BwWgzn71zYQ",
        title: "Two Vocal Mic Placement Mistakes",
        teacher: "Fender Studio",
        watch: "Check your own stand height and off-axis angle against these two quick fixes.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "Home Recording Tips: Which Room Should You Record In?",
        source: "iZotope",
        url: "https://izotope.com/community/blog/home-recording-tips-what-room-to-record-in",
        takeaway:
          "Soft furnishings and irregular surfaces tame harsh early reflections, giving you dry, consistent takes that are easy to compare.",
      },
      {
        title: "SOS Guide To Choosing & Using Studio Microphones",
        source: "Sound On Sound",
        url: "https://www.soundonsound.com/sound-advice/sos-guide-choosing-using-studio-microphones",
        takeaway:
          "Polar pattern and off-axis response determine how much room sound bleeds into a take—position the mic's null point toward reflective walls.",
      },
    ],
    quote: {
      text: "Recording is about capturing a moment of truth, not a clinical specimen. Get the technical setup out of the way so the performance can breathe.",
      author: "Sylvia Massy",
      context: "From Recording Unhinged",
    },
  },

  arrange: {
    deepDive:
      "Listeners perceive song form through contrast in density, register, and rhythmic activity rather than through chord changes alone. If your verse already uses every instrument at full brightness, the chorus has nowhere left to expand. Holding back one signature element—like an octave-higher arpeggio, full low-end bass, or open hi-hats—until the chorus turns a static four-bar loop into a narrative arc.",
    studioTip:
      "Duplicate your core progression across three sections, mute the Bassline Generator in the intro, keep the 16-step Beats Sequencer stripped to kick and rim in the verse, and unleash the Arpeggiator plus a wider chorus pad only when the hook hits.",
    commonPitfall:
      "Trying to make a chorus feel bigger solely by adding more competing tracks usually collapses the headroom and shrinks the impact. Instead, thin out the verse's frequency range and track count so the chorus feels tall and wide by contrast.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=tCpF60PppEI",
        title: "The basics of contrast: give your music depth",
        teacher: "Underdog Electronic Music School",
        watch: "Observe how small changes in dynamics and density immediately transform a flat loop.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=U3U8s2U5rkg",
        title: "Tension Dynamics | First Draft (4/6) - Level 4 | Arrangement & Structure Course",
        teacher: "MIXXIN Academy",
        watch: "Track the energy curve as elements enter and drop out between sections.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=0RgCWt17Jb0",
        title: "Songwriting Lesson: How to Contrast the Verse and Chorus",
        teacher: "Berklee Online",
        watch: "Notice how harmonic rhythm and register shifts reinforce arrangement contrast.",
        role: "Masterclass",
      },
    ],
    articles: [
      {
        title: "Arranging Music for Better Mixdowns",
        source: "iZotope",
        url: "https://izotope.com/community/blog/arranging-music-for-better-mixdown",
        takeaway:
          "Mapping an energy arc—building the chorus first and subtracting elements to form the verse—solves most mix clutter before you touch a fader.",
      },
      {
        title: "Arrangement 101: How to escape the 4-bar loop and turn ideas into full tracks",
        source: "MusicRadar",
        url: "https://www.musicradar.com/how-to/arrange-tracks-like-pro",
        takeaway:
          "Reserving wide pads, brighter registers, and stereo thickening for the chorus creates an earned sense of release after a tighter verse.",
      },
    ],
    quote: {
      text: "The art of arranging is knowing what to leave out so that every remaining sound has a clear reason to be there.",
      author: "George Martin",
      context: "On studio orchestration and pop production",
    },
  },

  mix: {
    deepDive:
      "A static mix—built strictly with faders and panning before reaching for EQ, drive, or reverb—reveals whether your song actually has a clear focal hierarchy. When every track fights for center stage, plugins only amplify the confusion; establishing anchor levels and stereo lanes first solves roughly 80% of mix translation issues. Checking the balance at quiet monitoring volume exposes masking immediately because the ear stops being fooled by sheer loudness.",
    studioTip:
      "Bypass every module in the FX Plugin Rack, pull all faders down in the Vertical Mixer Console, bring up your lead and rhythm anchor first, then pan supporting guitars or keys 25%–45% left and right while auditioning at low volume.",
    commonPitfall:
      "Reaching for EQ boosts and heavy compression before setting honest fader levels creates a loudness arms race where everything gets brighter and harsher. Pull competing faders down by 2–3 dB before boosting anything.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=qjg8YfT-5pw",
        title: "The Basics of Starting a Mix - Setting Levels - Warren Huart: Produce Like A Pro",
        teacher: "Produce Like A Pro",
        watch: "Watch how quickly the song snaps into focus using only volume faders and panning.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=Y5C3EepkQWw",
        title: "Static Mix First: No EQ, No Compression—Just Faders & Panning | REAPER for the Rest of Us",
        teacher: "Straightline Audio",
        watch: "Listen to how decisive level and pan choices clarify dense guitars without a single plugin.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=9aw1aOP1VCA",
        title: "How To Get A Great Volume Balance In Logic Pro X: Mixing In Logic Pro X",
        teacher: "Bedroom Producer",
        watch: "Practice anchoring the vocal and drums first, then tucking supporting instruments around them.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "7 Steps to Creating a Balanced Static Mix",
        source: "iZotope",
        url: "https://izotope.com/community/blog/7-tips-for-a-balanced-static-mix",
        takeaway:
          "Starting with faders down, prioritizing the lead element, and checking balance at low volume builds a mix that translates anywhere.",
      },
      {
        title: "How to mix and master a song from start-to-finish",
        source: "iZotope",
        url: "https://izotope.com/community/blog/mix-and-master",
        takeaway:
          "Treating the static mix as its own dedicated phase prevents over-processing and makes every subsequent EQ or reverb move intentional.",
      },
    ],
    quote: {
      text: "If it doesn't feel right with just the faders up, no amount of gear or plugins is going to fix the emotion.",
      author: "Nigel Godrich",
      context: "On mixing balance and musicality",
    },
  },

  bassline: {
    deepDive:
      "Bass notes do double duty: they lock the rhythmic pocket with the kick drum and steer the listener's ear toward the next chord change. Dropping a short diatonic or chromatic approach note on the final eighth or sixteenth before a bar line creates magnetic forward gravity into the new root. Because low frequencies carry massive acoustic weight, even one well-timed pickup per two bars transforms static root-note playing into a melodic engine.",
    studioTip:
      "Start with a root-only pattern in the Bassline Generator, shorten the final beat of bar 1 to insert a chromatic approach note a half-step below the next root, then roll off mud below 40 Hz or add subtle midrange Drive in the FX Plugin Rack so the pickup cuts through on small speakers.",
    commonPitfall:
      "Putting chromatic pickups before every single bar makes the bass sound restless and steals focus from the lead vocal. Save approach notes for the turnarounds that genuinely need momentum, and let the other bars sit firmly on the root.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=RyRQHI6gMLM",
        title: "How To Play Transitions Between Chords On The Bass",
        teacher: "Tatiana Bass",
        watch: "Compare the diatonic scale walk with the chromatic half-step approach right before beat one.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=mc5X78GVN9I",
        title: "Walking Bass Lines - Chord Tones, Chromatics, Passing Tones & Cycle 5 Explained",
        teacher: "Tony Grey Bass Academy",
        watch: "Notice how targeting the next root on beat one keeps chromatic passing tones grounded.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=JwiMr8ZbgR8",
        title: "How To Play Passing Note on Bass Guitar - Very Easy For Beginners",
        teacher: "Yaw Bass Lessons",
        watch: "Try singing the passing note right before the chord change before programming it.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "How to play walking basslines",
        source: "MusicRadar",
        url: "https://www.musicradar.com/how-to/how-to-play-walking-basslines",
        takeaway:
          "Approaching the next chord's root from a semitone below or above on the final beat creates effortless harmonic pull.",
      },
      {
        title: "37 heavyweight bass production tips",
        source: "MusicRadar",
        url: "https://www.musicradar.com/tutorials/music-production-tutorials/bass-tips-recording-week",
        takeaway:
          "Controlling note length and midrange definition lets moving bass pickups stay audible without clouding the sub-bass foundation.",
      },
    ],
    quote: {
      text: "The bass is the bridge between the rhythm and the harmony—one right note at the turn of a bar can lift the whole room.",
      author: "Daniel Lanois",
      context: "On low-end arrangement and groove",
    },
  },

  layers: {
    deepDive:
      "Frequency masking happens when two instruments fight for the same pitch register, rhythmic attack, and sustain envelope as the lead vocal—especially between 300 Hz and 3 kHz where vocal intelligibility lives. The cleanest fix is almost always architectural before it is surgical: shift a keyboard voicing up an octave, shorten a guitar's sustain, or place answering fills in the singer's breath gaps. Once the arrangement respects the vocal lane, gentle high-pass filtering and small midrange dips finish the job transparently.",
    studioTip:
      "Engage the HPF (around 100–150 Hz) and dip the mid band of the 3-band EQ by 2–3 dB in the FX Plugin Rack on competing guitars or pads, then use the Arpeggiator in a higher octave only during vocal rests while checking clarity in the Vertical Mixer Console.",
    commonPitfall:
      "Cranking the lead vocal fader higher and higher to beat a crowded midrange just makes the mix sound brittle and karaoke-like. Mute competing layers one by one, move overlapping chord voicings out of the vocal octave, and carve space from the accompaniment instead.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=AHs0gKtrlyg",
        title: "How To Give Your Instruments Space For The Vocal",
        teacher: "Help Me Devvon",
        watch: "Listen to how carving colliding midrange frequencies lets the vocal sit forward without raising its volume.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=isX3wKX0blo",
        title: "Clarity & Separation In Mixing",
        teacher: "No Label, No Producer, No Limits",
        watch: "Pay special attention to the final chapter on how arrangement prevents frequency masking before EQ.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=pHjDKieEKBo",
        title: "How to Layer Sounds Without Clashing | EQ & Frequency Masking",
        teacher: "The Star Machine",
        watch: "Notice how contrasting note length—pairing sustained pads with short plucks—keeps layers distinct.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "Mixing Vocals: How to Create Space for Vox",
        source: "iZotope",
        url: "https://izotope.com/community/blog/mixing-vocals-how-to-create-space-for-vox",
        takeaway:
          "Always keep the lead vocal unmuted while EQing guitars and keys so you immediately hear when an instrument encroaches on the singer's lane.",
      },
      {
        title: "Unmasking Your Mix with Neutron",
        source: "iZotope",
        url: "https://izotope.com/community/blog/unmasking-your-mix-with-neutron",
        takeaway:
          "Assigning each layer its own register and rhythmic role during arrangement eliminates masking far more cleanly than extreme EQ cuts.",
      },
    ],
    quote: {
      text: "The vocal is the story. Every other instrument in the track is there to frame it, never to wrestle it for the microphone.",
      author: "Finneas",
      context: "On vocal-first bedroom production",
    },
  },

  transition: {
    deepDive:
      "The final bar before a chorus works like a deep inhale right before a shout: briefly subtracting drums, bass, or sustained chords resets the listener's ear so the chorus downbeat hits twice as hard. Pairing that sudden drop in density with a short vocal pickup or rising-velocity drum fill creates unmistakable directional tension. Great transitions guide attention toward the title line rather than calling attention to themselves as flashy sound effects.",
    studioTip:
      "Clear beats 3 and 4 of the pre-chorus exit bar in the 16-step Beats Sequencer, leave a brief Bassline Generator cutoff, and add a two-hit rising-velocity snare pickup—or automate a quick HPF sweep in the FX Plugin Rack—right into the chorus downbeat.",
    commonPitfall:
      "Letting reverb tails, pads, and sustained bass ring straight across a stop-time gap smudges the silence and robs the chorus entrance of punch. Cut or mute sustaining instruments cleanly before the downbeat so the brief vacuum actually registers.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=VWzC4-D9-ic",
        title: "3 Types of Drum Fills",
        teacher: "Hack Music Theory",
        watch: "Distinguish between subtle variation fills and tension fills that announce a chorus entrance.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=NrarWMuJsHI",
        title: "How to Fix Awkward Song Transitions & Create Impact",
        teacher: "C-Threep",
        watch: "Hear how brief mutes and pickups smooth out abrupt section changes.",
        role: "Alternate angle",
      },
      {
        url: "https://www.youtube.com/watch?v=Hv2Fgck_F5I",
        title: "How to Transition Between Sections",
        teacher: "Hack Music Theory",
        watch: "Compare stitching unrelated sections together versus letting the end of one section telegraph the next.",
        role: "Song breakdown",
      },
    ],
    articles: [
      {
        title: "How to Create Better Transitions in Your Mix",
        source: "iZotope",
        url: "https://izotope.com/community/blog/how-to-create-better-transitions-in-your-mix",
        takeaway:
          "Fixing dull transitions starts in the arrangement—dropping an element or introducing a dedicated chorus texture beats stacking generic risers.",
      },
      {
        title: "How to create a hard stop/start edit",
        source: "MusicRadar",
        url: "https://www.musicradar.com/tuition/tech/how-to-create-a-hard-stop-start-edit-238648",
        takeaway:
          "Chopping instrument tails cleanly before beat one lets a solo vocal pickup slice through silence and amplifies the chorus drop.",
      },
    ],
    quote: {
      text: "Silence is the loudest thing you can put right before a chorus.",
      author: "Rick Rubin",
      context: "On dynamic contrast and production restraint",
    },
  },

  depth: {
    deepDive:
      "Front-to-back depth is an illusion built from three acoustic cues: loudness, high-frequency brightness, and the ratio of dry direct signal to wet reflections. Sounds that are louder, brighter, and drier feel inches from the listener's face, while softer, darker, more reverberant answers naturally recede behind them. Keeping the lead vocal dry and focused while pushing echoing phrases or harmony responses back with softer attacks, subtle Chorus, and darker Reverb turns a flat stereo wall into a 3D stage.",
    studioTip:
      "Duplicate your chorus hook's final phrase onto an answer track, drop its level 6–9 dB in the Vertical Mixer Console, then open the FX Plugin Rack to roll off highs on the 3-band EQ, add light Chorus width, and dial up Reverb wet mix so the echo blooms behind the dry lead.",
    commonPitfall:
      "Drenching the lead vocal and every supporting track in the same long reverb washes the entire chorus into a distant blur with zero front-to-back contrast. Keep your focal lead mostly dry so the wetter background answers have a crisp foreground to sit behind.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=8s8olnFY_w0",
        title: "Mixing with Depth w/ Chris Lord-Alge | Ep. 1 – The Concept",
        teacher: "Waves Audio",
        watch: "Hear how contrasting dry foreground tracks against spatial throws creates immediate 3D scale.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=dn0t2zGiMx4",
        title: "Vocal Mixing Secrets: Build Depth & Width with Studio Reverb & Delays",
        teacher: "Yoad Nevo",
        watch: "Listen to how pushing answer vocals to the back of the stage keeps the lead vocal intimate and clear.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=gk9bKVmAXSk",
        title: "Creating 3D Space In A Mix | Depth, Width & Height",
        teacher: "Audio University",
        watch: "Map your chorus tracks onto the three axes—panning for width, frequency for height, and level plus reverb for depth.",
        role: "Alternate angle",
      },
    ],
    articles: [
      {
        title: "What Is Mix Depth? How to Create Front-Back Space",
        source: "iZotope",
        url: "https://izotope.com/community/blog/what-is-mix-depth-how-to-create-front-back-space",
        takeaway:
          "Volume faders and gentle high-frequency roll-offs establish front-to-back placement long before you reach for long reverb tails.",
      },
      {
        title: "Reverb pre-delay explained: how to avoid a muddy reverb sound",
        source: "iZotope",
        url: "https://izotope.com/community/blog/reverb-pre-delay",
        takeaway:
          "Separating a dry vocal transient from its reverberant tail preserves lyric clarity while still giving the chorus lush spatial depth.",
      },
    ],
    quote: {
      text: "The recording studio is a compositional tool—you aren't just documenting notes, you're painting a three-dimensional acoustic space.",
      author: "Brian Eno",
      context: "From The Studio as Compositional Tool",
    },
  },

  finish: {
    deepDive:
      "A small, completed demo teaches you ten times more than an endlessly tweaked loop because finishing forces real structural and emotional decisions. Defining the single feeling your song should leave behind gives you an objective filter for cutting clever parts that don't serve the hook. Listening all the way through once without touching the mouse—and writing a concrete three-item revision list for tomorrow—separates creative editing from perfectionist paralysis.",
    studioTip:
      "Run a final level pass in the Vertical Mixer Console, confirm no channel is clipping through the FX Plugin Rack, play the entire timeline from bar 1 to the outro hands-off while noting three specific tweaks for tomorrow, and export your project snapshot as v1.",
    commonPitfall:
      "Tweaking snare EQ or swapping synth presets for hours while the song still lacks an ending keeps you trapped in eternal demo purgatory. Commit to a complete beginning, middle, and ending with fewer than ten focused tracks, bounce it, and move forward.",
    extraVideos: [
      {
        url: "https://www.youtube.com/watch?v=8FNmtguAJGE",
        title: "Musical Minimalism: How To Finally Finish Your Songs",
        teacher: "Venus Theory",
        watch: "Take note of how capping your track count and palette accelerates finishing.",
        role: "Deep dive",
      },
      {
        url: "https://www.youtube.com/watch?v=hlnRGJYGZqg",
        title: "How to build a production process that can't fail",
        teacher: "Trev Barnes",
        watch: "Notice why separating structural sketching from detail polishing prevents burnout.",
        role: "Masterclass",
      },
      {
        url: "https://www.youtube.com/watch?v=elvPXRg4SqA",
        title: "Most Overlooked Ways To Finish Music Faster",
        teacher: "Zen World - EvoSounds",
        watch: "Borrow the idea of setting short, stage-by-stage deadlines for arrangement and mixdown.",
        role: "Practice drill",
      },
    ],
    articles: [
      {
        title: "How to Turn Your Rough Draft Demos into Finished Songs",
        source: "Berklee Online",
        url: "https://online.berklee.edu/takenote/writing-rough-drafts/",
        takeaway:
          "Moving in distinct passes—capture ideas fast, rough out a full form, then refine transitions—keeps momentum alive all the way to a finished demo.",
      },
      {
        title: "Christian Smith's top 10 tips for producers",
        source: "MusicRadar",
        url: "https://www.musicradar.com/news/tech/christian-smiths-top-10-tips-for-producers-638575",
        takeaway:
          "One finished, focused track under ten channels teaches you more—and lands harder with listeners—than a hundred over-layered unfinished loops.",
      },
    ],
    quote: {
      text: "A finished song doesn't mean it's perfect—it means it's honest, alive, and ready to meet the world.",
      author: "Prince",
      context: "On prolific studio recording and trusting instinct",
    },
  },
};
