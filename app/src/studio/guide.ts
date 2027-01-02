export type GuideCategory =
  | "Dynamics"
  | "EQ & Tone"
  | "Amps & Color"
  | "Time & Space"
  | "Instruments"
  | "Studio Tools";

export type GuideFilterCategory = "All" | GuideCategory;

export interface GuideControl {
  readonly name: string;
  readonly description: string;
}

export interface GuideSection {
  readonly id: string;
  readonly title: string;
  readonly category: GuideCategory;
  readonly plainEnglish: string;
  readonly whatItDoes: string;
  readonly controls: readonly GuideControl[];
  readonly whenToUse: string;
  readonly safeStartingSettings: string;
  readonly proTip: string;
}

export interface SignalChainStep {
  readonly step: number;
  readonly label: string;
  readonly targetId: string;
  readonly role: string;
  readonly color: string;
}

export interface FrequencyBand {
  readonly range: string;
  readonly name: string;
  readonly whatLivesHere: string;
  readonly eqMove: string;
  readonly color: string;
}

export const GUIDE_CATEGORIES: readonly GuideFilterCategory[] = [
  "All",
  "Dynamics",
  "EQ & Tone",
  "Amps & Color",
  "Time & Space",
  "Instruments",
  "Studio Tools",
] as const;

export const SIGNAL_CHAIN_STEPS: readonly SignalChainStep[] = [
  {
    step: 1,
    label: "Gate (external)",
    targetId: "gate",
    role: "Reduces noise between notes when available on your input device.",
    color: "#f5b963",
  },
  {
    step: 2,
    label: "HPF / EQ",
    targetId: "hpf-lpf",
    role: "Cleans up rumble and shapes tone before distortion.",
    color: "#8fc6ff",
  },
  {
    step: 3,
    label: "Amp",
    targetId: "amps",
    role: "Builds core guitar or bass character, crunch, and cabinet body.",
    color: "#ff9478",
  },
  {
    step: 4,
    label: "Compressor",
    targetId: "compressor",
    role: "Evens out loud and quiet notes so the part sits steadily.",
    color: "#f5b963",
  },
  {
    step: 5,
    label: "Saturation",
    targetId: "saturation",
    role: "Adds analog warmth, harmonic glue, and subtle edge.",
    color: "#ff9478",
  },
  {
    step: 6,
    label: "Chorus / Phaser",
    targetId: "chorus-phaser",
    role: "Widens and swirls the tone with rhythmic movement.",
    color: "#5fd6b6",
  },
  {
    step: 7,
    label: "Delay",
    targetId: "delay",
    role: "Creates clean echoes before they wash into the room.",
    color: "#5fd6b6",
  },
  {
    step: 8,
    label: "Reverb",
    targetId: "reverb",
    role: "Places the finished sound (and its echoes) in a real space.",
    color: "#5fd6b6",
  },
  {
    step: 9,
    label: "Limiter",
    targetId: "limiter",
    role: "Catches peaks on this track. Watch the combined mix separately.",
    color: "#c0a9ff",
  },
] as const;

export const FREQUENCY_BANDS: readonly FrequencyBand[] = [
  {
    range: "20 – 60 Hz",
    name: "Sub Bass",
    whatLivesHere: "Kick drum chest thump, synth sub-bass, floor rumble.",
    eqMove: "High-pass (cut) almost everything except kick and bass.",
    color: "#ff8c8c",
  },
  {
    range: "60 – 150 Hz",
    name: "Bass & Punch",
    whatLivesHere: "Kick punch, bass guitar fundamentals, warm acoustic body.",
    eqMove: "Boost slightly for weight; cut if the low end feels boomy.",
    color: "#f5b963",
  },
  {
    range: "150 – 400 Hz",
    name: "Warmth & Low-Mid Mud",
    whatLivesHere:
      "Vocal chest warmth, guitar body, piano richness—and boxiness.",
    eqMove: "Small cuts (2–3 dB) around 250–350 Hz clear up muddy mixes fast.",
    color: "#e6d06b",
  },
  {
    range: "400 Hz – 1.5 kHz",
    name: "Midrange & Body",
    whatLivesHere: "Snare crack, guitar chord meat, vocal tone, horn body.",
    eqMove: "Too much sounds honky or nasal; too little sounds hollow.",
    color: "#9ee37d",
  },
  {
    range: "1.5 – 5 kHz",
    name: "Presence & Guitar Bite",
    whatLivesHere: "Vocal clarity, pick attack, electric guitar grit and cut.",
    eqMove: "Gentle boost at 3 kHz brings vocals forward; tame if harsh.",
    color: "#5fd6b6",
  },
  {
    range: "5 – 10 kHz",
    name: "Brilliance & Sibilance",
    whatLivesHere: "Cymbal shimmer, acoustic string sparkle, vocal 'S' sounds.",
    eqMove: "Adds crispness, but watch out for sharp 'S' and 'T' hiss.",
    color: "#8fc6ff",
  },
  {
    range: "10 – 20 kHz",
    name: "Air & Sparkle",
    whatLivesHere: "Silky vocal breath, hi-hat sheen, studio openness.",
    eqMove:
      "Soft high-shelf boost (+1 to +2 dB) adds polish without harshness.",
    color: "#c0a9ff",
  },
] as const;

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: "compressor",
    title: "Compressor",
    category: "Dynamics",
    plainEnglish:
      "Turns down louder moments so you can hear both the quiet words and the big notes.",
    whatItDoes:
      "Select a track and open FX Rack → Compressor. Loop one soft phrase followed by a loud one. Listen for the change in distance between them.",
    controls: [
      {
        name: "Topology",
        description:
          "VCA starts with a balanced response. Opto responds more slowly. FET catches sharp attacks quickly. Each model supplies starting values unless you have set them yourself.",
      },
      {
        name: "Amount",
        description:
          "At 0% the compressor is bypassed. Raise Amount to bring in more of the chosen ratio and makeup gain.",
      },
      {
        name: "Threshold and ratio",
        description:
          "The threshold sets where reduction starts. At 100% Amount, a 3:1 ratio turns roughly 6 dB above threshold into 2 dB above it once the compressor settles.",
      },
      {
        name: "Attack and release",
        description:
          "Attack controls how quickly a peak is reduced. Release controls how quickly the sound recovers. Longer attack preserves more of a guitar pick’s first click.",
      },
      {
        name: "Makeup gain",
        description:
          "Raises the compressed level. Match the apparent loudness of the original before deciding which sounds better.",
      },
    ],
    whenToUse:
      "If a singer disappears in the verse or a strum jumps out of the mix.",
    safeStartingSettings:
      "Try Opto, 50% Amount and a 3:1 ratio. Lower the threshold a little at a time while the loud phrase plays.",
    proTip:
      "If each breath swells up after a note, ease the compression or lengthen release. The mixer meters show signal level, not gain reduction.",
  },
  {
    id: "limiter",
    title: "Limiter",
    category: "Dynamics",
    plainEnglish:
      "Controls sudden peaks at the end of one track’s effects chain.",
    whatItDoes:
      "FX Rack → Output Limiter uses fast compression and a final peak guard. Several tracks playing together can still overload the mix.",
    controls: [
      {
        name: "Output Limiter",
        description:
          "Switch on to catch sharp peaks. The threshold and guard are fixed at −1 dB on the channel.",
      },
      {
        name: "Mixer → Volume",
        description:
          "Lower the fader if loud parts sound pinched. Check the combined OUT meter during the busiest chorus.",
      },
    ],
    whenToUse:
      "For a snare, hard strumming or a stray vocal peak that stands out even after balancing the track.",
    safeStartingSettings:
      "Start with the limiter off. Compare the loudest bar with it on, then off.",
    proTip:
      "If a recorded take already sounds distorted when played quietly without effects, lower the input gain and record it again.",
  },
  {
    id: "gate",
    title: "Noise gate (external)",
    category: "Dynamics",
    plainEnglish: "An optional external tool for quieting gaps between notes.",
    whatItDoes:
      "A gate turns down the input when it falls below a chosen level. Pocket Rehearsal has no built-in gate. If your interface or pedal has one, check it before recording.",
    controls: [
      {
        name: "Threshold",
        description:
          "Raise this just above the idle noise. Play the softest note you intend to keep.",
      },
      {
        name: "Release",
        description: "Lengthen this if a note disappears abruptly as it fades.",
      },
    ],
    whenToUse:
      "A noisy guitar rig with gaps between riffs. A gate cannot remove noise while the guitar is playing.",
    safeStartingSettings:
      "Begin with the gate bypassed. Switch it on and compare your quietest picked notes and longest chord tails.",
    proTip:
      "If you want to keep a delicate vocal ending, try trimming a noisy gap in the recorded clip instead.",
  },
  {
    id: "eq",
    title: "Equalizer (EQ)",
    category: "EQ & Tone",
    plainEnglish:
      "Adjust the balance of bass, midrange and treble on one track.",
    whatItDoes:
      "In FX Rack → 4-Band EQ & Filters, 0 dB leaves that band unchanged. Positive values boost it and negative values cut it. Listen to the vocal and guitar together.",
    controls: [
      {
        name: "Low",
        description:
          "A shelf near 200 Hz adjusts warmth and weight. Trim a little if guitar chords obscure the bass.",
      },
      {
        name: "Mid",
        description:
          "A bell centered on 1.2 kHz changes the body and nasal edge of a vocal or guitar.",
      },
      {
        name: "Presence and Presence frequency",
        description:
          "Set a boost or cut with Presence, then sweep its center between 1 and 8 kHz. At 0 dB, moving the frequency has no effect.",
      },
      {
        name: "High",
        description:
          "A shelf near 4 kHz changes consonants, string detail and cymbal brightness.",
      },
    ],
    whenToUse: "When two parts compete even after setting their volumes.",
    safeStartingSettings:
      "If the lyric is hard to hear, cut guitar Presence by 2 dB around 3 kHz. Return it to zero and compare.",
    proTip:
      "Sing a line over the same two chords. Listen for clearer words without losing the bite of the guitar.",
  },
  {
    id: "hpf-lpf",
    title: "High-Pass & Low-Pass Filters (HPF / LPF)",
    category: "EQ & Tone",
    plainEnglish:
      "Remove low rumble or soften high fizz without changing the entire track’s volume.",
    whatItDoes:
      "High-pass filtering lets the highs through while reducing the lows. Low-pass filtering lets the lows through while reducing the highs.",
    controls: [
      {
        name: "High-Pass (Low Cut)",
        description:
          "Raise the cutoff in Hz until the track begins to thin out, then lower it until the body returns. Set it to 0 to switch it off.",
      },
      {
        name: "Low-Pass (Hi Cut)",
        description:
          "Lower the cutoff to soften bright overtones. Start at the top of the range and compare at 12 kHz and 8 kHz.",
      },
    ],
    whenToUse:
      "Mic stand noise, boomy guitar body resonance or fizzy electric guitar.",
    safeStartingSettings:
      "Try 70 Hz on a vocal and compare against the original. Leave the low-pass control at 20 kHz at first.",
    proTip:
      "The lowest open guitar string in standard tuning is about 82 Hz. A high cutoff can remove some of its weight.",
  },
  {
    id: "amps",
    title: "Guitar & Bass Amps",
    category: "Amps & Color",
    plainEnglish:
      "Give a direct guitar or bass the character of an amplifier and speaker cabinet.",
    whatItDoes:
      "Choose a track, open FX Rack and pick an Amp Model (Clean American, Blues Breakup, Tweed Crunch, British Crunch, Modern High-Gain, Acoustic Preamp, or Bass Rig) plus an independent Cabinet or local WAV Impulse Response. Preamp Gain shapes front-end grit and pick response, while Master drives warm power-stage compression above 78%. Always monitor live amp chains on closed-back headphones—never open speakers—to avoid acoustic feedback loops.",
    controls: [
      {
        name: "Amp Model",
        description:
          "Try Clean Twin for clear chords, Tweed Crunch for a warm edge, Brit Stack for rock, Acoustic Preamp for acoustic guitar or Bass SVT for bass.",
      },
      {
        name: "Drive",
        description:
          "Increase gradually for more grit. Selecting Off bypasses the model.",
      },
      {
        name: "4-Band EQ & Filters",
        description:
          "Adjust the tone separately. Try a small mid boost if a guitar sounds big alone but disappears with drums.",
      },
    ],
    whenToUse:
      "When a direct input sounds thin or a guitar part needs more contrast between sections.",
    safeStartingSettings:
      "Try Clean Twin at 25% Drive or Tweed Crunch at 45%. Play the same soft verse and loud chorus through both.",
    proTip:
      "Compare two strums at different velocities. Choose a model that lets the chorus open up without obscuring the individual chord tones.",
  },
  {
    id: "saturation",
    title: "Saturation & Tube Drive",
    category: "Amps & Color",
    plainEnglish: "Gently round loud peaks and add overtones.",
    whatItDoes:
      "Tape Saturation and Tube Drive change the shape of the sound. Modest amounts add texture. Higher settings can make notes sound gritty or less distinct.",
    controls: [
      {
        name: "FX Rack → Tape Saturation",
        description:
          "Increase warmth and density. Start low to preserve the first sound of the pick.",
      },
      {
        name: "FX Rack → Tape level match",
        description:
          "Turn down your monitors before switching this on. It compensates for tape level loss using a reference tone. Peaks can still clip.",
      },
      {
        name: "FX Rack → Calibrated DSP",
        description:
          "Switches filter response, gate, drive and stereo dynamics on this track. Compare at low volume. Both options start off and stay with the track when you change FX Rack presets.",
      },
      {
        name: "Mixer → Plugins → Tube Drive",
        description:
          "Adds a brighter crunch with speaker filtering. Compare it separately before combining it with an amp.",
      },
    ],
    whenToUse:
      "For a bass that disappears on small speakers or keys that sound too clean.",
    safeStartingSettings:
      "Start at 10% Tape Saturation on the bass with Tube Drive at 0%.",
    proTip:
      "Alternate between the original and processed part at a similar volume. Can you still hear the pitch of each note?",
  },
  {
    id: "reverb",
    title: "Reverb",
    category: "Time & Space",
    plainEnglish:
      "Adds reflections that make a close microphone sound farther away.",
    whatItDoes:
      "Reverb blends the track with a simulated room. It can help separate foreground and background parts or make the whole arrangement feel like a shared performance.",
    controls: [
      {
        name: "Reverb",
        description:
          "Raise the amount to hear more reflections around the original sound. The room shape and decay are built into this effect.",
      },
      {
        name: "Mixer → Solo",
        description:
          "Listen to the tail in isolation, then check whether it covers words or drum hits in the full mix.",
      },
    ],
    whenToUse: "Dry vocals, snare hits and sustained keys.",
    safeStartingSettings:
      "Try 12% on the lead vocal, 25% on backing keys and 0% on bass.",
    proTip:
      "Leave a gap at the end of the phrase. If the room fills every bit of the silence, turn it down.",
  },
  {
    id: "delay",
    title: "Delay",
    category: "Time & Space",
    plainEnglish: "Creates distinct echoes of a word, note or chord.",
    whatItDoes:
      "FX Rack → Delay & Space lets you choose the spacing and strength of repeats. The time stays fixed in milliseconds when the tempo changes.",
    controls: [
      {
        name: "Delay Time",
        description:
          "Sets the gap between repeats, from 50 to 800 ms. For eighth notes divide 30,000 by BPM. At 100 BPM this gives 300 ms.",
      },
      {
        name: "Feedback",
        description:
          "Returns some of each repeat to the input. At 0% you get one echo. Higher values produce a longer trail.",
      },
      {
        name: "Delay Mix",
        description: "Controls how loudly the echoes sit against the original.",
      },
      {
        name: "Mixer → Plugins → Delay",
        description:
          "This separate delay can sound alongside the rack. Turn it down when checking a single repeat.",
      },
    ],
    whenToUse:
      "When the last syllable of a chorus could use a response in the gap before the next line.",
    safeStartingSettings:
      "Try 90 ms, 0% feedback and 12% mix for a short slapback echo.",
    proTip:
      "For a rhythmic guitar part at 100 BPM, try 450 ms for dotted eighth notes. Leave room between attacks for the echoes.",
  },
  {
    id: "chorus-phaser",
    title: "Chorus & Phaser",
    category: "Time & Space",
    plainEnglish: "Add shimmer or a slow sweeping motion to a sustained sound.",
    whatItDoes:
      "Chorus adds a slightly delayed, shifting copy. A phaser changes how frequencies combine, creating a moving hollow sound.",
    controls: [
      {
        name: "Chorus",
        description:
          "Raise the amount to thicken clean guitar or electric piano.",
      },
      {
        name: "Phaser",
        description:
          "Increase the blend to hear the sweep through a held chord. The sweep rate is built in.",
      },
    ],
    whenToUse: "When a long chord sits still behind the vocal.",
    safeStartingSettings:
      "Compare 18% Chorus with 15% Phaser on the same held chord, one at a time.",
    proTip:
      "Try the effect on the second guitar only and leave the first clear.",
  },
  {
    id: "guitars",
    title: "Acoustic & Electric Guitars",
    category: "Instruments",
    plainEnglish:
      "Choose a simulated guitar tone for the same progression or MIDI line.",
    whatItDoes:
      "Open Guitar → Guitar sound to compare a voicing through different instruments. For a MIDI track, use Editor → Sound.",
    controls: [
      {
        name: "Steel Acoustic, Nylon Classical and 12-String Acoustic",
        description:
          "Compare a bright attack, a rounder fingerpicked tone and the shimmer of doubled strings.",
      },
      {
        name: "Clean Electric, Crunch Electric and Jazz Hollowbody",
        description:
          "Use clean tones for clear harmony, crunch for grit and the hollowbody for rounded chord stabs.",
      },
      {
        name: "Palm-Muted Electric",
        description: "Short, damped notes leave space for the kick and bass.",
      },
    ],
    whenToUse: "Before tracking a part on your own guitar.",
    safeStartingSettings:
      "Audition one fingerstyle pattern on Nylon Classical and Steel Acoustic with no effects.",
    proTip:
      "Sing the same line twice. Which guitar leaves space for the quiet consonants?",
  },
  {
    id: "pianos-keys",
    title: "Pianos & Keys",
    category: "Instruments",
    plainEnglish: "Choose a keyboard sound for chords, hooks or rhythm.",
    whatItDoes:
      "Select a MIDI or harmony track and use Editor → Sound to compare the same notes on different keyboards.",
    controls: [
      {
        name: "Concert Grand and Felt Upright Piano",
        description:
          "Try the grand for a defined attack and the felt piano for a softer verse.",
      },
      {
        name: "Rhodes Electric Piano and Wurlitzer 200A",
        description:
          "Compare a bell-like tone with a more percussive reed sound.",
      },
      {
        name: "Hammond B3 Organ and Funk Clavinet",
        description:
          "Try organ for sustained harmony or clavinet for short syncopated notes.",
      },
    ],
    whenToUse: "When the guitar and vocal need a contrasting sound.",
    safeStartingSettings:
      "Play three-note chords with the bottom note above the bass part.",
    proTip:
      "Try dropping the keyboard out for the first half of each verse line. Let it answer the singer.",
  },
  {
    id: "synths-pads",
    title: "Synths & Pads",
    category: "Instruments",
    plainEnglish:
      "Use electronic tones for a lead line, rhythmic accents or a sustained backing layer.",
    whatItDoes:
      "In Editor → Sound, the instrument determines how quickly each note begins and fades. Use the piano roll to set the note length.",
    controls: [
      {
        name: "Analog Saw Synth and Mono Lead Synth",
        description:
          "Use a clear, bright tone for melodic hooks. Leave gaps for the vocal.",
      },
      {
        name: "Warm Pluck Synth",
        description: "Try short notes or an Arp pattern for rhythmic movement.",
      },
      {
        name: "Warm Analog Pad and Ambient Shimmer Pad",
        description:
          "Hold chords behind the singer. Lower the fader until you notice the pad most when it stops.",
      },
    ],
    whenToUse:
      "For a chorus that needs more sustain without another strummed guitar.",
    safeStartingSettings:
      "Start with one pad chord per bar. Try a 120 Hz low cut if the bass loses definition.",
    proTip: "Mute the pad for the first chorus and introduce it in the second.",
  },
  {
    id: "bass",
    title: "Bass (Electric & Synth)",
    category: "Instruments",
    plainEnglish:
      "Connect a drum groove to your chord changes with a low, singable line.",
    whatItDoes:
      "Place a low root on beat one. Add a fifth or a passing note before the next chord. Now hum the bass line alongside the melody.",
    controls: [
      {
        name: "Fingered Electric Bass and Picked Rock Bass",
        description:
          "Choose fingered for a rounder sound or picked to bring out the rhythm.",
      },
      {
        name: "Upright Acoustic Bass and 808 Sub Bass",
        description:
          "Compare a woody pluck with the deep weight of the 808. Check the 808 on headphones as well as small speakers.",
      },
    ],
    whenToUse:
      "Try a different bass note under a held guitar chord to hear an inversion.",
    safeStartingSettings:
      "Center the track and begin with reverb off. Play the bass with just the kick, then bring in the vocal.",
    proTip: "If the low end blurs, shorten the notes before changing the EQ.",
  },
  {
    id: "orchestral",
    title: "Strings & Brass",
    category: "Instruments",
    plainEnglish:
      "Use strings for sustained lines and brass for short accents.",
    whatItDoes:
      "Choose a section in Editor → Sound. MIDI note length and velocity let you change how strongly each part enters.",
    controls: [
      {
        name: "Warm String Ensemble",
        description:
          "Connect longer notes across chord changes to create a countermelody.",
      },
      {
        name: "Studio Brass Section",
        description:
          "Try short, separated notes after the singer finishes a phrase.",
      },
    ],
    whenToUse: "For a bridge or final chorus that needs a new musical voice.",
    safeStartingSettings:
      "Write a two-note answer to the vocal. Play it first on strings and then on brass.",
    proTip:
      "Keep one note common between two chords and let the other move by step.",
  },
  {
    id: "guitar-workbench",
    title: "Guitar Workbench",
    category: "Studio Tools",
    plainEnglish:
      "Build a voicing, hear its chord name and choose which strings to pick.",
    whatItDoes:
      "In Guitar, tap a fret to play that note and tap again to mute it. The nut row toggles open and muted strings. Sounds shows a matching chord and its bass note. For ambiguous shapes you can choose another match.",
    controls: [
      {
        name: "Voicing and capo",
        description:
          "The strings use standard E A D G B e tuning. The capo changes the open pitch. Fret numbers count from the capo.",
      },
      {
        name: "Picking style and Step",
        description:
          "Choose Strum, Travis picking, another fingerstyle preset or a custom pattern. Step sets the duration of each position.",
      },
      {
        name: "String order",
        description:
          "6 is low E and 1 is high e. B picks the bass and A the alternate bass. Type 3+2 for a pinch and - for a rest. A muted string leaves a gap.",
      },
      {
        name: "Audition and Apply",
        description:
          "Hear the pattern first. Apply saves it to a chord, Apply pattern to clip repeats the rhythm across that clip, and Add guitar track creates editable MIDI.",
      },
    ],
    whenToUse:
      "To hear the same melody above a new bass note or picking pattern.",
    safeStartingSettings:
      "Play an open D shape, then add fret 2 on the low E. Listen to the change from D to D/F♯.",
    proTip:
      "Start with B 3 2 1 A 3 2 1. Replace one upper note with a rest wherever your voice needs space.",
  },
  {
    id: "live-rig-tuner",
    title: "Live Rig & Chromatic Tuner",
    category: "Studio Tools",
    plainEnglish: "Tune and record a microphone or guitar input.",
    whatItDoes:
      "Open Live Rig / Rec and allow microphone access. Choose the input device and Guitar or Mic. For an electric guitar, use a compatible instrument input on an audio interface.",
    controls: [
      {
        name: "Input Gain and tuner",
        description:
          "Play a single string and watch the pitch display. Check your loudest notes on the input meter. Reduce hardware gain if the interface clips.",
      },
      {
        name: "Monitor",
        description:
          "Off leaves browser monitoring silent. Dry lets you hear the input. Live FX previews the chosen tone preset. Use headphones when monitoring.",
      },
      {
        name: "Count-in and Latency Trim",
        description:
          "Choose up to two bars to prepare. If the captured part consistently starts late, try a small trim. It removes time from the beginning of the take.",
      },
      {
        name: "Keep take and Retake",
        description:
          "Keep take adds the performance to the project. Retake discards the current attempt. An overlapping overdub goes onto a new track.",
      },
    ],
    whenToUse:
      "To capture a sung idea or compare live guitar against the programmed part.",
    safeStartingSettings:
      "Start with monitoring off, 0 dB software gain, no latency trim and a one-bar count-in.",
    proTip:
      "Save the project after keeping a take. Record a second pass from the same bar and compare them in Takes.",
  },
  {
    id: "take-comping",
    title: "Take Comping & Lanes",
    category: "Studio Tools",
    plainEnglish:
      "Combine the best phrases from separate recordings into one editable performance.",
    whatItDoes:
      "Record and keep each pass separately from the same start point. Open Takes, promote the most consistent full take, then replace only the phrases you prefer from other clips.",
    controls: [
      {
        name: "In, Out and Audition",
        description:
          "Enter quarter notes from the start of each clip. In 4 and Out 8 selects the second bar of a 4/4 clip. Audition plays that range.",
      },
      {
        name: "Use range",
        description:
          "Adds the chosen phrase to the draft. The latest selection replaces any overlapping phrase.",
      },
      {
        name: "Create comp",
        description:
          "Creates a new editable track. The original clips stay in place. Mute contributing tracks silences their entire tracks, including any other clips on them.",
      },
    ],
    whenToUse:
      "For vocals, fingerpicking and solos where different passes have different strengths.",
    safeStartingSettings:
      "Promote take one. Audition a short phrase in take two and choose Use range. Create the comp before saving the project.",
    proTip:
      "Cut in a quiet gap and listen across each join. If it clicks, adjust the boundary and try again.",
  },
  {
    id: "step-sequencer",
    title: "Step Sequencer",
    category: "Studio Tools",
    plainEnglish: "Build a drum part one step at a time.",
    whatItDoes:
      "Open Beats. A pattern is 16 sixteenths in 4/4. Each row plays a different sound, including kick, snare, clap, hats and tom.",
    controls: [
      {
        name: "Pads",
        description:
          "Tap a square to cycle through off, normal and accent. Tap a sound name to hear it.",
      },
      {
        name: "Bars and swing",
        description:
          "Bars repeats the pattern. Swing delays alternate sixteenths. Start at 50% for straight timing.",
      },
      {
        name: "Apply",
        description:
          "Write the pattern to a drum clip. Open the clip in Editor to change individual hits.",
      },
    ],
    whenToUse: "To support a vocal or guitar idea with a pulse.",
    safeStartingSettings:
      "Put kick on steps 1 and 9, snare on 5 and 13, and closed hat on odd steps.",
    proTip:
      "Accent every other hat. Sing the verse over it and remove any hit that crowds the lyric.",
  },
  {
    id: "arpeggiator",
    title: "Arpeggiator",
    category: "Studio Tools",
    plainEnglish: "Turn a chord clip into an editable rhythmic MIDI part.",
    whatItDoes:
      "Select a chord clip and open Arp. Generate MIDI Track writes a separate part. Generate a fresh version if you later change the harmony.",
    controls: [
      {
        name: "Pattern",
        description:
          "Up, Down and Up-Down play chord tones in sequence. Chord Pulse repeats a block chord. Root-Fifth, Octave Pump and Walking Bass build bass parts.",
      },
      {
        name: "Rate",
        description:
          "Choose quarters, eighths, eighth-note triplets or sixteenths.",
      },
      {
        name: "Octaves and Gate",
        description:
          "Choose one or two octaves. Gate sets how much of each step sounds before the next note.",
      },
    ],
    whenToUse: "For motion beneath a held vocal note.",
    safeStartingSettings: "Try Up-Down, 1/8, one octave, 60% Gate and E-Piano.",
    proTip:
      "Compare the generated part against a single held chord. Keep the pattern only where it helps the groove.",
  },
  {
    id: "mixer-gain-staging",
    title: "Mixer & Gain Staging",
    category: "Studio Tools",
    plainEnglish:
      "Set the balance between parts and leave room for louder moments.",
    whatItDoes:
      "Gain staging means managing level throughout the signal path. Tracks that sound clean alone can overload the output when added together.",
    controls: [
      {
        name: "Gain",
        description: "Adjust the level of one track relative to the others.",
      },
      {
        name: "Pan",
        description:
          "Move a part left or right. Keep the lead centered and spread two different guitar takes apart.",
      },
      {
        name: "Mute and Solo",
        description:
          "Mute removes a part from the mix. Solo lets you concentrate on the selected tracks.",
      },
      {
        name: "Meters",
        description:
          "Watch for peaks as you add tracks. A track meter cannot tell you how loud the combined signal will be.",
      },
    ],
    whenToUse:
      "Check balance in the busiest part of the song, then return to the quietest verse.",
    safeStartingSettings:
      "Start with a centered vocal. Raise the backing until the words become hard to hear, then back it off slightly.",
    proTip:
      "Before turning a quiet part up, try bringing a competing track down by 2 dB.",
  },
  {
    id: "ear-trainer",
    title: "Ear Lab & Songwriting Lessons",
    category: "Studio Tools",
    plainEnglish:
      "Practice hearing intervals, chords and progressions, then apply them to a song.",
    whatItDoes:
      "Open Ear Lab. Replay a question, sing back the notes and choose your answer. Read the feedback before moving on.",
    controls: [
      {
        name: "Intervals",
        description:
          "Choose ascending, descending or harmonic to hear two notes moving up, moving down or sounding together.",
      },
      {
        name: "Chords and Progressions",
        description:
          "Identify a chord quality or the pattern of chord roots and qualities.",
      },
      {
        name: "Spark Lab",
        description:
          "Audition a writing prompt. Send to Studio adds its chords as an exercise section. Record your own response.",
      },
      {
        name: "Lessons and Songbook",
        description:
          "Use the guided practice and printable workbook, then save a reflection or lyric idea with your project.",
      },
    ],
    whenToUse: "For a short warm-up before writing.",
    safeStartingSettings:
      "Try five intervals. Sing the second note before choosing an answer.",
    proTip:
      "Find the interval on your guitar, then write a new phrase that starts with the same leap.",
  },
  {
    id: "midi-daw-tools",
    title: "MIDI, Piano Roll & Export Tools",
    category: "Studio Tools",
    plainEnglish: "Edit notes and choose the right export for your next step.",
    whatItDoes:
      "MIDI contains pitch, timing, duration and velocity. Select a MIDI clip to edit a part or change the instrument in Editor.",
    controls: [
      {
        name: "Piano Roll",
        description:
          "Draw, move and resize notes. Raise velocity to make a note stand out.",
      },
      {
        name: "Quantize and Snap",
        description:
          "Quantize moves notes toward grid positions. Snap helps place edits on the grid.",
      },
      {
        name: "WAV and MIDI",
        description:
          "WAV renders the audible mix. MIDI transfers playable note events to another music program. Audio clips and studio effects stay out of MIDI.",
      },
      {
        name: "Project JSON",
        description:
          "Exports the arrangement and settings. It references browser-local recordings by ID. Keep separate copies of audio and Songbook text.",
      },
    ],
    whenToUse:
      "To edit a part, share a demo or move instrumental notes into another studio.",
    safeStartingSettings:
      "Save locally, then use File to export a WAV for listening and a JSON copy for editing.",
    proTip:
      "To preserve an isolated take, solo its track and export WAV. Check that all other tracks are silent first.",
  },
  {
    id: "rehearsal",
    title: "Section rehearsal · Chords and lyrics",
    category: "Studio Tools",
    plainEnglish: "Hear one section on repeat while you follow its chords, guitar frets and your own lyrics.",
    whatItDoes: "Select a chord clip in Arrangement and choose Rehearse. Choose a different loop section or click a chord to jump straight to it.",
    controls: [
      { name: "Studio mix", description: "Practice with the arrangement at its recorded tempo. The mixer’s mute and solo choices still apply." },
      { name: "Guitar only", description: "Play the chord clip on its own at 50%, 75%, 90% or full speed. The guide keeps your chords, capo and picking pattern. The project tempo stays unchanged." },
      { name: "Songbook", description: "Choose a verse, chorus, bridge or lyrics entry. Match the entry title to your section name to show it automatically when you change sections." },
    ],
    whenToUse: "Work on a difficult entrance, a tricky change of fingering or the placement of a lyric over a moving bass.",
    safeStartingSettings: "Choose Guitar only at 75%. Sing one vowel over the last two chords. Add the words once you can land the first note of the loop again.",
    proTip: "Switch back to Studio mix. Listen for a word the drums cover up. Try moving that word one syllable earlier before changing the mix.",
  },
  {
    id: "guitar-ideas",
    title: "My guitar ideas · Saved shapes and picking",
    category: "Instruments",
    plainEnglish: "Keep a voicing and its picking pattern ready for other songs in this browser.",
    whatItDoes: "Open Guitar, edit the fretboard and choose a sound. Enter a name under My guitar ideas and choose Save idea.",
    controls: [
      { name: "Hear saved", description: "Listen to the saved idea without replacing the shape you are editing." },
      { name: "Pattern only", description: "Try the saved picking order and subdivision on your current chord. Your guitar sound, frets and capo stay in place." },
      { name: "Load idea", description: "Recall the full shape, sound, capo and picking. Apply it to a chord or clip when you want the arrangement to change." },
    ],
    whenToUse: "Compare two ways to play the same harmony while keeping your melody steady.",
    safeStartingSettings: "Save one open voicing and one inversion. Hum the same note against both and listen to how the low string changes its character.",
    proTip: "Up to 100 ideas stay in this browser. Apply favorites to a project before exporting a .pocket file to take the played parts with you.",
  },
  {
    id: "sing-it-back",
    title: "Sing it back · Pitch matching",
    category: "Studio Tools",
    plainEnglish:
      "Hear one note, sing it from memory and watch how closely your voice matches it.",
    whatItDoes:
      "Open Ear Lab → Sing it back. Pick a comfortable target from E2 to C5. Play the reference, wait for it to fade, then start the mic and hum.",
    controls: [
      {
        name: "Target and Hear note",
        description:
          "Pick a pitch near your speaking voice. Hear note plays it with the microphone off so the speaker cannot earn a match.",
      },
      {
        name: "Start mic and Stop mic",
        description:
          "Allow microphone access to see your note and distance from the target. Pitch detection stays on this device. The coach saves no audio.",
      },
      {
        name: "Pitch meter",
        description:
          "A semitone spans 100 cents. Negative numbers mean low, positive numbers mean high. Stay within 25 cents of the target for 0.8 seconds to match it.",
      },
      {
        name: "Next note",
        description:
          "Move up or down by at most a fifth. The mic turns off after a match, after 45 seconds of listening or when you close the exercise.",
      },
    ],
    whenToUse: "Before recording a melody with a tricky first note.",
    safeStartingSettings:
      "Choose an easy pitch, use headphones and hum quietly. If you see a difference near 1,200 cents, move the target an octave closer to your voice.",
    proTip:
      "Try a phrase that begins on the target. Sing its first word without looking at the meter, then check where you landed.",
  },
  {
    id: "backup",
    title: "Portable song backup (.pocket)",
    category: "Studio Tools",
    plainEnglish:
      "Take one editable song, its recordings and its Songbook to another browser or device.",
    whatItDoes:
      "Choose File → Back up song to download a .pocket file. It includes the arrangement, track settings, take stars, Songbook entries and up to 20 saved revisions per entry.",
    controls: [
      {
        name: "Original recordings",
        description:
          "The backup contains each referenced recording in full, including muted takes and parts you trimmed out of a clip. The file is unencrypted. Keep it private.",
      },
      {
        name: "Restore a copy",
        description:
          "Choose File → Restore a copy and select the file. The studio verifies it and gives the restored project and recordings fresh IDs, leaving the original song intact.",
      },
      {
        name: "What stays in the browser",
        description:
          "The backup covers one project. Global lesson progress and your saved guitar library stay in the original browser. Export project JSON also leaves recordings and Songbook text behind.",
      },
      {
        name: "Backup limits",
        description:
          "Allow up to 256 MiB of audio across 2,048 recordings and 16 MiB for the project, Songbook and file metadata. Keep room in browser storage for the restored copy.",
      },
    ],
    whenToUse: "Before changing devices, clearing site data or making major edits.",
    safeStartingSettings:
      "Save locally first. Restore a test copy, play a take and check a Songbook revision before depending on the backup.",
    proTip:
      "If someone only needs to hear your song, share an exported WAV mix. Private takes and earlier lyric drafts stay with you.",
  },
  {
    id: "stems",
    title: "Separate WAV tracks · Stems for GarageBand",
    category: "Studio Tools",
    plainEnglish:
      "Download a ZIP with one stereo WAV per chosen track so you can remix the song in another studio.",
    whatItDoes:
      "Choose File → Separate WAV tracks. Every file starts at zero, preserves leading silence and lasts through the project plus a two-second tail. The format is 44.1 kHz, 16-bit stereo.",
    controls: [
      {
        name: "Audible, All and None",
        description:
          "Audible follows the current mute and solo settings. All includes muted parts with playable clips. Choose None to start a custom selection.",
      },
      {
        name: "Include track effects",
        description:
          "Clear this to bypass track effects. Gain, pan and master processing remain on. Each track renders in solo, so summing the files may sound different from the full mix.",
      },
      {
        name: "Download ZIP",
        description:
          "The project can run up to ten minutes, with up to 30,000 scheduled voices per render. If the WAV selection exceeds 512 MiB, export smaller batches without changing the arrangement.",
      },
    ],
    whenToUse: "To hand off a vocal, guitar and backing parts for separate processing.",
    safeStartingSettings:
      "Unzip the download. In GarageBand, place each WAV on its own audio track with its left edge at bar 1. Leave the silence before late entrances in place.",
    proTip:
      "Export a WAV mix as a reference too. Compare the first downbeat and a late chorus against the imported tracks, then mute the reference while mixing.",
  },
  {
    id: "vocal-guitar-mix-recipes",
    title: "Mixing Vocals & Guitar Together",
    category: "Studio Tools",
    plainEnglish: "Practical starting chains to make acoustic guitar, electric guitar, and lead vocals sit together without fighting.",
    whatItDoes: "Carves complementary EQ pockets, controls vocal dynamics gently, and glues vocal + guitar inside one shared Room Return instead of stacking separate reverbs.",
    controls: [
      { name: "Lead Vocal", description: "HPF 90 Hz · Mid Bell -2 dB @ 350 Hz (Q 1.4) · Presence +2 dB @ 3.5 kHz · Opto Comp (-18 dB, 3:1, 15 ms attack) · Room Send 18%." },
      { name: "Acoustic Guitar", description: "HPF 110 Hz · Mid Bell -2.5 dB @ 2.8 kHz (Q 1.2) to leave space for the voice · Gentle VCA Comp (2.5:1) · Pan L25 or R25 · Room Send 14%." },
      { name: "Electric Guitar", description: "Clean Twin or Tweed Crunch · HPF 100 Hz · LPF 7.5 kHz · Delay Send 15% (1/8 synced) · Route guitars to Group Bus to ride them together." },
      { name: "Chorus Ride (Automation)", description: "Open Mixer -> Automation -> Volume on Lead Vocal and draw a +1.5 to +2.5 dB lift into the chorus downbeat." }
    ],
    whenToUse: "When your vocal sounds buried behind strummed guitar or your demo feels dry and disconnected.",
    safeStartingSettings: "Start with faders around -6 dB so the Master peak stays below -3 dBFS before adding effects.",
    proTip: "Always toggle A/B in the FX Rack to check that your EQ/compression actually improves clarity instead of just sounding louder."
  },
  {
    id: "common-mixing-mistakes",
    title: "Common Home-Demo Mixing Mistakes",
    category: "Studio Tools",
    plainEnglish: "The five fastest ways a good song gets muddy, harsh, or fatiguing—and how to fix each in ten seconds.",
    whatItDoes: "Highlights gain-staging, mud buildup, reverb wash, over-compression, and clipping traps so you keep your mixes punchy and open.",
    controls: [
      { name: "Muddy Low-Mids (200–400 Hz)", description: "Acoustic guitar body and vocal chest voice collide here. Use HPF (80–120 Hz) and a gentle -2 dB Mid Bell dip on the guitar." },
      { name: "Too Many Separate Reverbs", description: "Putting different reverbs on every track smears the groove. Send vocal and guitar to the single shared Room Return instead." },
      { name: "Over-Compressing Vocals", description: "Watch the GR meter: 3–6 dB of gain reduction sounds natural; >12 dB brings up room noise and harsh sibilance." },
      { name: "Red Master Clip LED", description: "If the Master CLIP LED lights up, pull down your track faders or Group Bus—don't rely on WAV hard-clipping." }
    ],
    whenToUse: "Whenever a mix sounds smaller, harsher, or muddier after adding plugins than it did dry.",
    safeStartingSettings: "Keep Master peaks around -3 to -1 dBFS and check your mix at low speaker/headphone volume.",
    proTip: "Mute your reverb/delay returns for 10 seconds while balancing faders—if the dry balance works, the wet mix will shine."
  },
  {
    id: "daw-stem-midi-import",
    title: "Exporting Aligned WAV Stems & MIDI",
    category: "Studio Tools",
    plainEnglish: "How to move your finished demo into Logic, Reaper, Ableton, or GarageBand with every bar locked in sync.",
    whatItDoes: "Exports 16-bit PCM stereo WAV stems (44.1 kHz or 48 kHz) starting from the same 0:00 origin with a controlled tail, plus Standard MIDI (.mid) with tempo and meter.",
    controls: [
      { name: "Dry Linear Stems", description: "Uncheck 'Include track effects' to bypass inserts, shared returns, and nonlinear master limiting—dry stems sum mathematically to the dry mix." },
      { name: "Processed Stems", description: "Keep effects checked to print amp/EQ/comp tone. Note: nonlinear master bus compression and shared returns mean processed stems will not null against the full stereo mix." },
      { name: "DAW Import Steps", description: "Create a session matching your song BPM & sample rate, drag all unzipped WAVs to Bar 1 Beat 1 (0:00), and drag the .mid file to Bar 1 if you want editable MIDI." }
    ],
    whenToUse: "When handing tracks to a collaborator, mix engineer, or moving a finished Pocket Rehearsal demo into a desktop DAW.",
    safeStartingSettings: "44.1 kHz (or 48 kHz for video), 2 s tail (4 s if using long reverb/delay), and Master peak below -1 dBFS.",
    proTip: "Pocket Rehearsal exports open-standard WAV + MIDI files (not proprietary .band/.als bundles) so your music opens cleanly in any DAW years from now."
  },

  {
    id: "eq-analyzer",
    title: "8-Band Parametric EQ, Graphic EQ & Spectrum Analyzer",
    category: "EQ & Tone",
    plainEnglish: "Shape frequency balance with surgical precision or broad musical strokes, backed by a logarithmic frequency response curve.",
    whatItDoes: "Parametric EQ-8 gives 8 bands (high-pass, low-shelf, peaking bell, high-shelf, low-pass, notch) evaluated at your project's real sample rate with zero latency. Graphic EQ offers 10 fixed ISO octave bands (31 Hz to 16 kHz) for fast tone shaping.",
    controls: [
      { name: "Interactive Curve & Nodes", description: "Drag any numbered band node horizontally for frequency and vertically for gain, or focus a node and use Arrow keys (hold Shift for fine steps)." },
      { name: "Q (Bandwidth)", description: "Low Q (0.5–1.0) shapes a wide musical region; high Q (4–12) targets a narrow resonance or room ring without thinning nearby notes." },
      { name: "Pre / Post Analyzer", description: "Compare the spectrum before and after EQ. Turn it Off or close the rack to zero out analyzer CPU usage." },
      { name: "Listening Exercise", description: "Insert EQ-8 on an acoustic guitar track, enable Band 1 as a High-Pass at 90 Hz, and dip Band 3 by -2.5 dB around 280 Hz (Q 1.5). Toggle Bypass while playing with a vocal to hear how the low-mid mud clears." }
    ],
    whenToUse: "When carving space between overlapping instruments, taming harsh frequencies, or checking low-end rumble.",
    safeStartingSettings: "Start flat (all bands 0 dB), make small 1.5–3 dB cuts before boosting, and level-match with Output Gain.",
    proTip: "If you need more than +6 dB of boost to hear an instrument, check whether another track is masking it in the same frequency range."
  },
  {
    id: "dynamics-suite",
    title: "Dynamics Suite (Compressor, Multiband, De-Esser, Transient & Limiter)",
    category: "Dynamics",
    plainEnglish: "Control loudness, punch, vocal sibilance, and peak ceilings without adding latency to your live monitor path.",
    whatItDoes: "Includes a multi-model Compressor (VCA, Opto, FET with wet/dry parallel mix), a 3-Band Multiband Compressor with phase-matched Linkwitz-Riley crossovers, a De-Esser with Detector Audition, a Transient Shaper for attack/sustain, and a zero-latency sample-peak Limiter.",
    controls: [
      { name: "Compressor Models", description: "VCA is tight and transparent, Opto is smooth and vocal-friendly, and FET grabs fast drum or strum transients." },
      { name: "De-Esser Audition", description: "Toggle Audition to hear only the isolated high-frequency sibilance band while sweeping Frequency (4–9 kHz) onto harsh 'S' and 'T' sounds." },
      { name: "Sample-Peak Limiter", description: "The insert limits individual samples at its output (default −1 dBFS). Later effects and mixing can raise peaks. Choose File → Export protected WAV to reduce the final stereo mix if its 4× estimated peak exceeds −1 dBTP." },
      { name: "Listening Exercise", description: "Place the Transient Shaper on a drum track, push Attack to +40% and Sustain to -20%, then toggle Bypass to hear how stick snap tightens without raising overall track volume." }
    ],
    whenToUse: "Use Compressor for steady vocal/bass levels, Multiband to tame boomy chords only when they peak, De-Esser for sharp consonants, and Limiter as a final peak safety net.",
    safeStartingSettings: "Aim for 2–5 dB of gain reduction on the GR meter; match makeup gain so Bypass doesn't fool your ears with louder volume.",
    proTip: "Always listen in context with the full arrangement—soloed compression often sounds better louder even when it hurts the groove."
  },
  {
    id: "saturation-stereo-width",
    title: "Saturation & Stereo Width (M/S & Mono Check)",
    category: "Amps & Color",
    plainEnglish: "Add warm harmonic density with RMS auto-gain, and widen or focus stereo tracks while checking mono compatibility.",
    whatItDoes: "Saturator models Tape, Tube, and Console harmonic curves with an auto-gain compensator so added drive doesn't trick you with extra loudness. Stereo Utility adjusts Mid/Side width from 0% (mono) to 200% (wide) plus a one-click Mono Check.",
    controls: [
      { name: "Auto-Gain Compensation", description: "Keeps perceived output loudness close to the dry signal as you raise Drive so you judge harmonic tone honestly." },
      { name: "Width & Mono Check", description: "100% is untouched stereo, 0% collapses to mono, and >100% boosts Side energy. Click Mono Check to verify lead vocals and guitars don't vanish on phone speakers." },
      { name: "Listening Exercise", description: "Insert Stereo Utility on a stereo guitar or synth bus, push Width to 160%, watch the Phase Correlation meter, and toggle Mono Check to hear whether center punch holds up." }
    ],
    whenToUse: "Use Saturator to glue thin digital synths or warm up vocals; use Stereo Utility to narrow bass below 100% or widen pads and doubled guitars.",
    safeStartingSettings: "Drive 20–35% with Auto-Gain on; keep Width between 80% and 135% and Phase Correlation above +0.2.",
    proTip: "If a track disappears when you hit Mono Check, its left and right channels are out of phase—narrow its Width or fix the stereo delay/chorus before exporting."
  },
  {
    id: "meters-lufs",
    title: "Trustworthy Metering (Peak, RMS, GR, Phase & BS.1770-4 LUFS)",
    category: "Studio Tools",
    plainEnglish: "Watch the selected track during playback. Try changing its fader and listen for how the loudness changes.",
    whatItDoes: "Peak and RMS show the selected track after the fader. Max GR shows the largest gain reduction reported by one active compressor or insert band. The compressor panel shows only the channel strip compressor. The phase display compares the two channels. M estimates momentary loudness over 400 ms. I follows uninterrupted playback in the visible rack.",
    controls: [
      { name: "Latched Clip Reset", description: "A detected sample at 0 dBFS or higher lights CLIP. Turn down gain and click Reset. Intersample peaks can still exceed the sample peak." },
      { name: "Phase Correlation (-1 to +1)", description: "+1.00 is identical mono, +0.3 to +0.8 is healthy stereo, 0.0 is uncorrelated, and negative values warn of phase cancellation in mono." },
      { name: "BS.1770-4 LUFS", description: "Live LUFS estimates use K-weighting and gating. Stopping, switching tracks, hiding the rack or interrupting the sample stream starts a new measurement." },
      { name: "Listening Exercise", description: "Play your loudest chorus, watch the Peak and LUFS readouts, then pull track faders down 3 dB and click Clip Reset to confirm clean headroom with zero red clips." }
    ],
    whenToUse: "Use these readings to compare takes on one track. Check your final export separately.",
    safeStartingSettings: "Start with headroom and compare bypass at similar listening levels. Check the loudest phrase in mono.",
    proTip: "Peak level tells you whether you'll clip; RMS and LUFS tell you how loud the song actually feels."
  },

  {
    id: "first-guitar-chain",
    title: "Five-Minute First Guitar Chain (Amp, Cabinet, Pedals & Looper)",
    category: "Amps & Color",
    plainEnglish: "Build a responsive guitar tone in minutes using a channel amp followed by editable inserts.",
    whatItDoes: "Combines the Wave 04 Amp & Cabinet Studio with Wave 05 Pedalboard inserts and the transport-locked Looper so you can audition, adjust, and record clean or edge-of-breakup guitar parts without external software.",
    controls: [
      { name: "1. Pick a Base Voice", description: "Choose a guitar track (such as Strat Neck Clean or Electric Guitar) or use Smart Search (⌘K / Ctrl+K) to load an editable tone recipe." },
      { name: "2. Shape the Insert Chain", description: "The channel amp comes first. Add a compressor or overdrive in the FX Rack, then use the arrows to move it before your other inserts. On Distortion and Fuzz, try Reduce aliasing if high notes sound metallic. It softens fast transitions and uses extra processing. Leave it off for the original sound." },
      { name: "3. Set Amp & Cabinet", description: "Choose a clean or crunch amp model and pair it with a 1×12 or 2×12 cabinet (or import your own WAV impulse response)." },
      { name: "4. Add Space & Loop", description: "Place Chorus, Studio Delay, or Spring/Plate Reverb after the amp, then use the Looper to practice rhythm and lead layers in sync with the bar grid." }
    ],
    whenToUse: "Use when starting a guitar sketch, dialing a clean-to-edge rhythm part, or building a rehearsal loop.",
    safeStartingSettings: "Clean Twin amp at 25–35% Drive, 1×12 Open cab, Optical Compressor at 3:1, and 20–30% Reverb Mix with output trim keeping peaks below -6 dBFS.",
    proTip: "Compare your wet chain against dry at matched loudness using A/B or bypass before raising drive—louder always fools the ear at first."
  },
  {
    id: "vocal-chain-quickstart",
    title: "Vocal Chain Quickstart & Safe Recording Defaults",
    category: "Studio Tools",
    plainEnglish: "Record vocals cleanly with live monitoring off by default, then shape clarity, sibilance, and optional offline pitch or harmony.",
    whatItDoes: "Keeps raw microphone takes completely dry and un-normalized in storage while letting you audition and mix with High-Pass EQ, Optical Compression, De-Esser, Plate Reverb, and the Wave 09 Vocal Suite.",
    controls: [
      { name: "Monitoring Off by Default", description: "Pocket Rehearsal never turns on live mic monitoring automatically and never applies destructive normalization to live input." },
      { name: "Core Vocal Inserts", description: "Start with Parametric EQ-8 (high-pass around 80–100 Hz), De-Esser (6–8 kHz), Optical Compressor (3–5 dB GR), and subtle Plate Reverb." },
      { name: "Vocal Suite Pitch & Harmony", description: "Run opt-in offline pitch trace and gentle correction on a recorded take, or add a stereo doubler and key-aware harmony voice without overwriting your original audio." }
    ],
    whenToUse: "Use whenever recording lead vocals, doubles, or scratch harmonies on an Audio track.",
    safeStartingSettings: "Aim for vocal peaks around -12 dBFS when recording. Keep De-Esser gentle (3–4 dB max reduction) and Reverb Mix around 12–18%.",
    proTip: "If you hear echoes or feedback while recording, keep software monitoring off and use closed-back headphones."
  },
  {
    id: "sampler-import-guide",
    title: "Importing WAV Samples & Relinking Missing Assets",
    category: "Instruments",
    plainEnglish: "Load local WAV files into the Sampler or Cabinet IR loader safely without inflating project JSON or silently altering your peaks.",
    whatItDoes: "Decodes PCM16 and Float32 WAV files into IndexedDB binary assets linked by ID, flags clipped samples honestly without silent normalization, and bundles all linked WAVs into portable .pocket backups.",
    controls: [
      { name: "Bounded WAV Import", description: "Validates WAV headers, sample rates, and size bounds before storing binary audio separately from project JSON." },
      { name: "Clipping Notice", description: "Samples that hit 0 dBFS display a clear warning so you can trim gain yourself rather than having dynamics silently reshaped." },
      { name: "Missing-Asset Relink", description: "Restore a complete .pocket backup to recover linked WAV files. With only a project JSON, load the original local WAV into the missing zone again." }
    ],
    whenToUse: "Use when importing drum one-shots, melodic samples, or custom guitar cabinet IRs.",
    safeStartingSettings: "Export .pocket backups whenever moving projects between browsers so all linked recordings, sampler zones, and IRs travel together.",
    proTip: "Never paste base64 audio into project JSON—Pocket Rehearsal rejects embedded base64 blobs to keep autosave fast and reliable."
  },
  {
    id: "preset-recovery-limits",
    title: "Preset Recovery, Compatibility Limits & Safe Budgets",
    category: "Studio Tools",
    plainEnglish: "Save reusable chains without overwriting existing presets, stay within real-time insert budgets, and keep future or unknown devices safe.",
    whatItDoes: "Enforces per-track (8) and per-project (48) authoring insert budgets, protects user presets with automatic collision-safe naming, and preserves unknown or newer-version device state opaquely across save, reload, and backup.",
    controls: [
      { name: "Collision-Safe Presets", description: "Use Save insert preset in Smart Search. A duplicate name gets a suffix. In FX Rack, choose the saved rack to recall its inserts. The source instrument and channel strip are separate. Keep a .pocket backup of the song." },
      { name: "Insert & CPU Budgets", description: "Up to 8 inserts per track and 48 per project for new edits. Incompatible track targets (such as a vocal audio chain on a MIDI track) are blocked cleanly before mutating clips." },
      { name: "Opaque Preservation", description: "Unknown or future plugin versions remain inert and editable-disabled rather than crashing playback or losing saved parameters." }
    ],
    whenToUse: "Use when saving custom tone chains, troubleshooting a budget cap, or reopening a project shared from another version.",
    safeStartingSettings: "Keep active chains focused (3–5 inserts per track) and export a .pocket backup before major arrangement overhauls.",
    proTip: "Every Smart Search recipe apply, Replace, or Append is a single atomic undoable edit—press Ctrl/⌘+Z to revert the entire chain in one step."
  },
  {
    id: "developer-adding-device",
    title: "Adding a Device, Browser Support & Runtime Permissions",
    category: "Studio Tools",
    plainEnglish: "Understand what browsers Pocket Rehearsal supports, which permissions are optional, and how built-in devices and WAMs plug into the host.",
    whatItDoes: "Documents the browser Web Audio + AudioWorklet requirements, offline same-origin security boundaries, and the PluginRegistry / DeviceChainHost contract for adding new DSP processors.",
    controls: [
      { name: "Browser Support", description: "The desktop checks use Chrome. Test other browsers and physical devices before a session. The WAM host requires AudioWorklet and a secure context. Built-in instruments remain available without WAM." },
      { name: "Runtime Permissions", description: "Microphone tools request access when enabled. Leave monitoring off unless you need it. Hardware MIDI is optional. Projects and WAV assets use local IndexedDB." },
      { name: "Adding a Built-In Device", description: "Register a PluginDefinition in app/src/audio/plugin/registry.ts with bounded parameter specs, liveInputSafe/offlineCapable flags, and a deterministic processor factory in DeviceChainHost." }
    ],
    whenToUse: "Reference when checking browser compatibility, troubleshooting mic/MIDI permissions, or extending the plugin catalog.",
    safeStartingSettings: "Serve dist/ from localhost or HTTPS so AudioWorklet, getUserMedia, and IndexedDB work without secure-context blocks.",
    proTip: "All DSP, Smart Search, and bundled WAM modules run 100% locally with zero third-party CDN calls at runtime."
  },
  {
    id: "verified-plugins-licensing-desktop",
    title: "Verified Plugin List, Licensing & Desktop DAW Boundary",
    category: "Studio Tools",
    plainEnglish: "See exactly which external Web Audio Module is verified, how open-source licenses are respected, and what requires a desktop DAW.",
    whatItDoes: "States the exact verified WAM 2.x inventory, open-source license attributions, and the honest architectural boundary between browser Web Audio and native desktop plugin formats.",
    controls: [
      { name: "Verified External WAM", description: "wam.webaudiomodules.example-template (v1, MIT license) powered by pinned @webaudiomodules/sdk@0.0.12, bundled locally on a strict allowlist with offline-export policy enforcement." },
      { name: "Built-In Catalog", description: "The Device Browser lists 91 instruments and 68 presets. Smart Search includes the 60 classic tone recipes plus 11 more, and shows usable registered effects separately." },
      { name: "Desktop Boundary (VST3 / AU / CLAP)", description: "Web browsers cannot directly load native desktop VST3, Audio Unit (AU), or CLAP binaries. Use Export WAV Stems + Standard MIDI to move your Pocket Rehearsal arrangement seamlessly into Logic Pro, Ableton Live, Reaper, or Pro Tools." }
    ],
    whenToUse: "Read when checking external plugin compatibility, open-source licensing, or moving a finished sketch into a desktop DAW.",
    safeStartingSettings: "Export Dry Linear Stems (effects unchecked) plus Standard MIDI when handing off tracks to a desktop DAW with native VST3/AU/CLAP plugins.",
    proTip: "Align the left edges at bar 1 for full-song stems or at the loop start for range exports. MIDI carries note timing but omits recorded sound, plugin processing and the sampler’s audio files."
  },
] as const;

const CATEGORY_BADGE_CLASS: Readonly<Record<GuideCategory, string>> = {
  Dynamics: "badge-dynamics",
  "EQ & Tone": "badge-eq",
  "Amps & Color": "badge-amps",
  "Time & Space": "badge-time",
  Instruments: "badge-instruments",
  "Studio Tools": "badge-tools",
};

export function filterGuideSections(
  query: string,
  category: GuideFilterCategory,
): readonly GuideSection[] {
  const normalized = query.trim().toLowerCase();
  return GUIDE_SECTIONS.filter((section) => {
    if (category !== "All" && section.category !== category) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    const haystack = [
      section.id,
      section.title,
      section.category,
      section.plainEnglish,
      section.whatItDoes,
      section.whenToUse,
      section.safeStartingSettings,
      section.proTip,
      ...section.controls.flatMap((c) => [c.name, c.description]),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderSignalChain(container: HTMLElement): void {
  container.replaceChildren();
  SIGNAL_CHAIN_STEPS.forEach((item, index) => {
    const stepWrap = el("div", "chain-step");

    const link = el("a", "chain-node");
    link.href = `#${item.targetId}`;
    link.style.setProperty("--node-color", item.color);

    link.append(
      el("span", "chain-num", `Step ${item.step}`),
      el("span", "chain-name", item.label),
      el("span", "chain-role", item.role),
    );

    stepWrap.append(link);

    if (index < SIGNAL_CHAIN_STEPS.length - 1) {
      const arrow = el("span", "chain-arrow", "→");
      arrow.setAttribute("aria-hidden", "true");
      stepWrap.append(arrow);
    }

    container.append(stepWrap);
  });
}

function renderFrequencyMap(container: HTMLElement): void {
  container.replaceChildren();
  for (const band of FREQUENCY_BANDS) {
    const card = el("article", "freq-band");
    card.style.setProperty("--band-color", band.color);

    const bar = el("div", "freq-bar");
    bar.setAttribute("aria-hidden", "true");

    card.append(
      bar,
      el("span", "freq-range", band.range),
      el("h3", "freq-name", band.name),
      el("p", "freq-lives", band.whatLivesHere),
      el("p", "freq-move", band.eqMove),
    );
    container.append(card);
  }
}

function buildGuideCard(section: GuideSection): HTMLElement {
  const card = el("article", "guide-card");
  card.id = section.id;
  card.dataset.category = section.category;

  const header = el("div", "card-header");
  const metaRow = el("div", "card-meta-row");

  const badge = el(
    "span",
    `category-badge ${CATEGORY_BADGE_CLASS[section.category]}`,
    section.category,
  );

  const anchor = el("a", "anchor-link", `#${section.id}`);
  anchor.href = `#${section.id}`;
  anchor.setAttribute("aria-label", `Direct link to ${section.title}`);

  metaRow.append(badge, anchor);
  header.append(metaRow, el("h3", "card-title", section.title));

  const plainBox = el("p", "plain-english");
  plainBox.append(
    el("span", "plain-english-label", "In plain English"),
    document.createTextNode(section.plainEnglish),
  );

  const whatBlock = el("div", "card-block");
  whatBlock.append(
    el("h4", "block-heading", "What it does"),
    el("p", undefined, section.whatItDoes),
  );

  const controlsBlock = el("div", "card-block");
  controlsBlock.append(el("h4", "block-heading", "Key controls explained"));
  const dl = el("dl", "controls-list");
  for (const ctrl of section.controls) {
    const row = el("div", "control-row");
    row.append(
      el("dt", undefined, ctrl.name),
      el("dd", undefined, ctrl.description),
    );
    dl.append(row);
  }
  controlsBlock.append(dl);

  const usageGrid = el("div", "usage-grid");
  const whenBox = el("div", "usage-box");
  whenBox.append(
    el("h4", "block-heading", "When to use it"),
    el("p", undefined, section.whenToUse),
  );
  const settingsBox = el("div", "usage-box");
  settingsBox.append(
    el("h4", "block-heading", "Safe starting settings"),
    el("p", undefined, section.safeStartingSettings),
  );
  usageGrid.append(whenBox, settingsBox);

  const tipBox = el("div", "pro-tip");
  tipBox.append(
    el("h4", "block-heading", "Pro tip"),
    el("p", undefined, section.proTip),
  );

  card.append(header, plainBox, whatBlock, controlsBlock, usageGrid, tipBox);
  return card;
}

export function initGuidePage(): void {
  const filtersEl = document.getElementById("guide-filters");
  const searchEl = document.getElementById(
    "guide-search",
  ) as HTMLInputElement | null;
  const gridEl = document.getElementById("guide-grid");
  const countEl = document.getElementById("guide-count");
  const emptyEl = document.getElementById("guide-empty");
  const resetBtn = document.getElementById("guide-reset");
  const printBtn = document.getElementById("guide-print");
  const chainEl = document.getElementById("signal-chain-diagram");
  const freqEl = document.getElementById("frequency-map-grid");

  if (!filtersEl || !searchEl || !gridEl || !countEl || !emptyEl) {
    return;
  }

  let activeCategory: GuideFilterCategory = "All";
  let searchQuery = "";
  let highlightedId: string | null = null;

  if (chainEl) renderSignalChain(chainEl);
  if (freqEl) renderFrequencyMap(freqEl);

  const renderFilterPills = (): void => {
    filtersEl.replaceChildren();
    for (const cat of GUIDE_CATEGORIES) {
      const btn = el("button", "filter-pill", cat);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(cat === activeCategory));
      btn.addEventListener("click", () => {
        activeCategory = cat;
        filtersEl
          .querySelectorAll("button")
          .forEach((button) =>
            button.setAttribute("aria-pressed", String(button === btn)),
          );
        renderCards();
      });
      filtersEl.append(btn);
    }
  };

  const renderCards = (): void => {
    document
      .getElementById("guide-main")
      ?.classList.toggle(
        "is-filtered",
        activeCategory !== "All" || !!searchQuery.trim(),
      );
    const matches = filterGuideSections(searchQuery, activeCategory);
    gridEl.replaceChildren();

    for (const section of matches) {
      const card = buildGuideCard(section);
      if (highlightedId === section.id) {
        card.classList.add("is-highlighted");
      }
      gridEl.append(card);
    }

    const total = GUIDE_SECTIONS.length;
    countEl.textContent =
      matches.length === total
        ? `Showing all ${total} entries`
        : `Showing ${matches.length} of ${total} entries`;

    emptyEl.hidden = matches.length > 0;
  };

  const focusHashTarget = (scroll: boolean): void => {
    const rawHash = window.location.hash.replace(/^#/, "").trim();
    if (!rawHash) {
      highlightedId = null;
      gridEl
        .querySelectorAll(".guide-card.is-highlighted")
        .forEach((node) => node.classList.remove("is-highlighted"));
      return;
    }

    const targetSection = GUIDE_SECTIONS.find((s) => s.id === rawHash);
    if (!targetSection) {
      const genericTarget = document.getElementById(rawHash);
      if (genericTarget && scroll) {
        genericTarget.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    const currentlyVisible = filterGuideSections(
      searchQuery,
      activeCategory,
    ).some((s) => s.id === rawHash);
    if (!currentlyVisible) {
      activeCategory = "All";
      searchQuery = "";
      searchEl.value = "";
      renderFilterPills();
    }

    highlightedId = rawHash;
    renderCards();

    const targetEl = document.getElementById(rawHash);
    if (targetEl && scroll) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  searchEl.addEventListener("input", () => {
    searchQuery = searchEl.value;
    renderCards();
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      activeCategory = "All";
      searchQuery = "";
      searchEl.value = "";
      renderFilterPills();
      renderCards();
      searchEl.focus();
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  window.addEventListener("hashchange", () => focusHashTarget(true));

  renderFilterPills();
  renderCards();
  if (window.location.hash) {
    focusHashTarget(true);
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initGuidePage(), {
      once: true,
    });
  } else {
    initGuidePage();
  }
}
