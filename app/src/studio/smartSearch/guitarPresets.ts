import { GEAR } from "../gear.ts";
import { board, install, output } from "../toneBoard.ts";
import type { ToneRecipe } from "./toneRecipes.ts";

// Use the same model patches as the editable board and store their actual dial values.
function preset(
  style: string, aliases: string[], instrument: string, models: string[], tip: string,
): ToneRecipe {
  const rig = board({ limiter: true });
  const names = models.map(id => {
    const model = GEAR.find(g => g.id === id);
    if (!model) throw new Error("Unknown guitar preset model " + id);
    install(rig, model);
    return model.name;
  });
  const title = style + " Guitar";
  return {
    id: "style-" + style.toLowerCase().replaceAll(" ", "-"),
    title, artist: "", songOrStyle: title, domain: "Guitar", instrument,
    fx: output(rig), tags: [style, ...aliases], lessonIds: [],
    whyItSoundsLikeIt: names[0] + " amp · " + names.slice(1).join(" · "),
    playingTip: tip,
  };
}

export const GUITAR_PRESETS: readonly ToneRecipe[] = [
  preset("Bluesy", ["blues", "warm blues", "electric blues"], "guitar-strat-neck",
    ["velvet-clean", "green-drive", "near-room"],
    "Try the neck pickup. Pick lightly for the verse, then dig into a bent note for more bite."),
  preset("Distortion", ["distorted", "distorsion", "heavy distortion", "dirty"], "guitar-crunch",
    ["red-stack", "stage-gate", "hard-line", "near-room"],
    "Mute the low strings at the bridge, then lift your palm for the last power chord."),
  preset("Clean", ["glassy", "bright clean", "crystal clean"], "guitar-clean",
    ["coast-clean", "string-glue", "open-room"],
    "Let the top two strings ring as you move the bass note underneath."),
  preset("Crunch", ["crunchy", "light crunch", "edge of breakup"], "guitar-tele-twang",
    ["porch-tweed", "honey-drive", "near-room"],
    "Roll your guitar volume back for chords and bring it up for fills."),
  preset("Indie", ["indie pop", "indie rock", "jangly", "jangle"], "guitar-tele-twang",
    ["copper-chime", "soft-chorus", "backbeat", "near-room"],
    "Play short chord inversions high on the neck and let the echo fill the gaps."),
  preset("Metal", ["heavy", "heavy metal", "high gain", "metalcore"], "guitar-highgain",
    ["iron-grid", "hard-stop", "green-drive", "floor-cut"],
    "Alternate low muted eighth notes with hard stops. Silence all strings during rests."),
  preset("Acoustic", ["acoustic strumming", "folk", "singer songwriter"], "guitar",
    ["spruce-stage", "soft-level", "near-room"],
    "Brush the top strings on the upbeats and save the full strum for the downbeat."),
  preset("Dreamy", ["dream pop", "dreamy clean", "dream", "ethereal"], "guitar-strat-neck",
    ["studio-solid", "pool-chorus", "long-return", "far-room"],
    "Pick a high two-note shape and wait a beat before changing the bass note."),
  preset("Jazz", ["jazzy", "smooth jazz", "jazz clean"], "guitar-jazz",
    ["harbor-jazz", "soft-level", "near-room"],
    "Use your thumb near the neck for round octave lines."),
  preset("Funk", ["funky", "disco", "funk clean"], "guitar-muted",
    ["silver-spur", "quack", "snap-comp"],
    "Keep a steady sixteenth-note motion. Squeeze the chord only on the accents."),
  preset("Classic Rock", ["rock", "vintage rock", "70s rock"], "guitar-lespaul-warm",
    ["west-end", "small-lift", "gravel", "open-room"],
    "Try open fifths and double stops. Leave room for the middle strings to ring."),
  preset("Neo Soul", ["neosoul", "soul", "soulful", "rnb"], "guitar-strat-neck",
    ["velvet-clean", "string-glue", "soft-chorus", "open-room"],
    "Hold the top note of a minor seventh chord while hammering onto an inner string."),
  preset("Country", ["twang", "twangy", "nashville"], "guitar-tele-twang",
    ["silver-spur", "snap-comp", "slap-95", "near-room"],
    "Alternate a flatpicked bass note with a fingerpicked pair of high strings."),
  preset("Surf", ["surf rock", "surfy"], "guitar-surf",
    ["coast-clean", "porch-pulse", "slap-95", "far-room"],
    "Pick close to the bridge and let the final note trail into the reverb."),
  preset("Lead", ["solo", "soloing", "rock lead", "sustaining"], "guitar-brit-lead",
    ["long-sustain", "solo-lift", "lead-echo", "open-room"],
    "Hold a bend for two beats, then add vibrato as the echo fades."),
  preset("Rhythm", ["rock rhythm", "rhythm rock"], "guitar-crunch",
    ["attic-split", "quiet-room", "small-lift", "near-room"],
    "Keep each chord short for the verse and play longer strokes in the chorus."),
  preset("Fuzz", ["fuzzy", "fuzz rock", "psychedelic"], "guitar-lespaul-warm",
    ["railhouse", "round-face", "slow-phase", "open-room"],
    "Play a single-note riff and answer it an octave higher."),
  preset("Ambient", ["atmospheric", "soundscape", "ambient clean"], "guitar-clean",
    ["studio-solid", "slow-orbit", "dotted-375", "far-room"],
    "Fade in after each pick attack with your volume knob to create swells."),
  preset("Shoegaze", ["shoe gaze", "wall of sound"], "guitar-shoegaze",
    ["coast-clean", "wall-fuzz", "pool-chorus", "long-return", "far-room"],
    "Let an open string drone while you slide a chord shape up the neck."),
  preset("Grunge", ["90s rock", "grungy", "alternative rock"], "guitar-crunch",
    ["railhouse", "hard-line", "soft-chorus", "open-room"],
    "Bypass the drive in the verse, then turn it on for the chorus."),
  preset("Lo-Fi", ["lofi", "vintage", "chill"], "guitar-jazz",
    ["harbor-jazz", "hot-reel", "night-pulse", "near-room"],
    "Play sparse seventh chords just behind the beat and let the tremolo pulse."),
  preset("Reggae", ["ska", "dub"], "guitar-muted",
    ["studio-solid", "snap-comp", "backbeat", "near-room"],
    "Play the upbeats and immediately release fretting pressure for a dry chop."),
  preset("Pop Punk", ["punk", "punk rock", "pop punk rock"], "guitar-highgain",
    ["red-stack", "stage-gate", "hot-input", "floor-cut"],
    "Downpick steady eighth notes and open up the last two strokes of each bar."),
  preset("Overdrive", ["overdriven", "overdrive blues", "blues rock", "light overdrive"], "guitar-slide",
    ["porch-tweed", "green-drive", "slap-95", "open-room"],
    "Slide into each target note from a fret below and mute the other strings."),
];
