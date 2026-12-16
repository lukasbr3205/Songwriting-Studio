// Categorized studio catalog and Web Audio synthesis bank.
// Compatible with both AudioContext and OfflineAudioContext.

import { SESSION_VOICES, renderSessionVoice } from "./catalog/sessionVoices.ts";
import { GUITARS_PLUCKED_CATALOG, renderGuitarPluckedVoice } from "./catalog/guitarsPlucked.ts";
import { KEYS_ORGANS_CATALOG, renderKeysOrganVoice } from "./catalog/keysOrgans.ts";
import { SYNTHS_PADS_CATALOG, renderSynthPadVoice } from "./catalog/synthsPads.ts";
import { BASS_ORCHESTRAL_CATALOG, renderBassOrchestralVoice } from "./catalog/bassOrchestralWorld.ts";

export type InstrumentCategory =
  | "Guitars"
  | "Plucked & World"
  | "Pianos & Keys"
  | "Organs"
  | "Synths & Pads"
  | "Bass"
  | "Orchestral"
  | "Drums";

export interface InstrumentMeta {
  id: string;
  label: string;
  category: InstrumentCategory;
  gmProgram: number;
  description: string;
  tags?: readonly string[];
  isDrum?: boolean;
}

const CATEGORY_ORDER: readonly InstrumentCategory[] = [
  "Guitars",
  "Plucked & World",
  "Pianos & Keys",
  "Organs",
  "Synths & Pads",
  "Bass",
  "Orchestral",
  "Drums",
];

export const INSTRUMENT_CATALOG: readonly InstrumentMeta[] = [
  // Guitars
  {
    id: "guitar",
    label: "Steel Acoustic",
    category: "Guitars",
    gmProgram: 25,
    description: "Bright steel-string acoustic guitar with natural body resonance.",
  },
  {
    id: "guitar-nylon",
    label: "Nylon Classical",
    category: "Guitars",
    gmProgram: 24,
    description: "Warm nylon-string classical guitar with mellow fingerpicked attack.",
  },
  {
    id: "guitar-clean",
    label: "Clean Electric",
    category: "Guitars",
    gmProgram: 27,
    description: "Crisp clean electric guitar with chimey single-coil clarity.",
  },
  {
    id: "guitar-crunch",
    label: "Crunch Electric",
    category: "Guitars",
    gmProgram: 29,
    description: "Overdriven tube-amp crunch guitar for rock rhythms and riffs.",
  },
  {
    id: "guitar-12string",
    label: "12-String Acoustic",
    category: "Guitars",
    gmProgram: 25,
    description: "Shimmering doubled-course 12-string acoustic guitar.",
  },
  {
    id: "guitar-jazz",
    label: "Jazz Hollowbody",
    category: "Guitars",
    gmProgram: 26,
    description: "Smooth archtop hollowbody electric guitar with rounded neck tone.",
  },

  {
    id: "guitar-muted",
    label: "Palm-Muted Electric",
    category: "Guitars",
    gmProgram: 28,
    description: "A short, damped electric attack for rhythmic chops and bass-string riffs.",
  },

  // Pianos & Keys
  {
    id: "piano",
    label: "Concert Grand",
    category: "Pianos & Keys",
    gmProgram: 0,
    description: "Full-range acoustic concert grand piano with clear harmonic bloom.",
  },
  {
    id: "piano-felt",
    label: "Felt Upright Piano",
    category: "Pianos & Keys",
    gmProgram: 1,
    description: "Intimate felt-muted upright piano with soft hammer warmth.",
  },
  {
    id: "epiano",
    label: "Rhodes Electric Piano",
    category: "Pianos & Keys",
    gmProgram: 4,
    description: "Classic tine electric piano with bell-like attack and warm body.",
  },
  {
    id: "wurlitzer",
    label: "Wurlitzer 200A",
    category: "Pianos & Keys",
    gmProgram: 5,
    description: "Vintage reed electric piano with midrange bark and gentle tremolo.",
  },
  {
    id: "organ",
    label: "Hammond B3 Organ",
    category: "Pianos & Keys",
    gmProgram: 16,
    description: "Tonewheel drawbar organ with key percussion and subtle rotary motion.",
  },
  {
    id: "clavinet",
    label: "Funk Clavinet",
    category: "Pianos & Keys",
    gmProgram: 7,
    description: "Snappy, percussive funk clavinet with tight resonant bite.",
  },

  // Synths & Pads
  {
    id: "synth",
    label: "Analog Saw Synth",
    category: "Synths & Pads",
    gmProgram: 81,
    description: "Detuned dual-oscillator analog saw synth with resonant filter sweep.",
  },
  {
    id: "synth-pluck",
    label: "Warm Pluck Synth",
    category: "Synths & Pads",
    gmProgram: 80,
    description: "Punchy polyphonic analog pluck with fast exponential filter snap.",
  },
  {
    id: "synth-lead",
    label: "Mono Lead Synth",
    category: "Synths & Pads",
    gmProgram: 81,
    description: "Expressive cutting lead synth with sub-octave weight and vibrato.",
  },
  {
    id: "pad",
    label: "Warm Analog Pad",
    category: "Synths & Pads",
    gmProgram: 89,
    description: "Lush detuned analog pad for sustained harmonic beds.",
  },
  {
    id: "pad-shimmer",
    label: "Ambient Shimmer Pad",
    category: "Synths & Pads",
    gmProgram: 91,
    description: "Ethereal slow-blooming ambient pad with octave-up shimmer harmonics.",
  },

  // Bass
  {
    id: "bass",
    label: "Fingered Electric Bass",
    category: "Bass",
    gmProgram: 33,
    description: "Round fingerstyle electric bass with solid low-end foundation.",
  },
  {
    id: "bass-picked",
    label: "Picked Rock Bass",
    category: "Bass",
    gmProgram: 34,
    description: "Articulate plectrum bass with bright pick transient and midrange growl.",
  },
  {
    id: "bass-upright",
    label: "Upright Acoustic Bass",
    category: "Bass",
    gmProgram: 32,
    description: "Woody plucked double bass with organic resonance and warm decay.",
  },
  {
    id: "bass-sub",
    label: "808 Sub Bass",
    category: "Bass",
    gmProgram: 38,
    description: "Deep 808 sub bass with initial pitch punch and clean harmonic warmth.",
  },

  // Orchestral
  {
    id: "strings",
    label: "Warm String Ensemble",
    category: "Orchestral",
    gmProgram: 48,
    description: "Cinematic bowed string section with lush ensemble detuning and vibrato.",
  },
  {
    id: "brass",
    label: "Studio Brass Section",
    category: "Orchestral",
    gmProgram: 61,
    description: "Bold studio horn and trumpet section with expressive brass swell.",
  },

  // Drums
  {
    id: "drums",
    label: "Studio Drum Kit",
    category: "Drums",
    gmProgram: 0,
    description: "General MIDI studio acoustic and electronic drum kit (Channel 10).",
    isDrum: true,
  },

  // Wave 9 expanded studio catalog (66 additional playable instruments)
  ...(GUITARS_PLUCKED_CATALOG as readonly InstrumentMeta[]),
  ...(KEYS_ORGANS_CATALOG as readonly InstrumentMeta[]),
  ...(SYNTHS_PADS_CATALOG as readonly InstrumentMeta[]),
  ...(BASS_ORCHESTRAL_CATALOG as readonly InstrumentMeta[]),
  ...SESSION_VOICES,
];

const CATALOG_BY_ID = new Map<string, InstrumentMeta>(
  INSTRUMENT_CATALOG.map((meta) => [meta.id, meta]),
);

const DEFAULT_META: InstrumentMeta = CATALOG_BY_ID.get("piano")!;

export function getInstrumentMeta(id: string): InstrumentMeta {
  return CATALOG_BY_ID.get(id === "guitar-steel" ? "guitar" : id) ?? DEFAULT_META;
}

export function getGmProgramForInstrument(id: string): number {
  return getInstrumentMeta(id).gmProgram;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderInstrumentOptionsHtml(
  selectedId: string,
  includeDrums = false,
): string {
  const groups: string[] = [];
  for (const category of CATEGORY_ORDER) {
    const items = INSTRUMENT_CATALOG.filter(
      (item) => item.category === category && (includeDrums || !item.isDrum),
    );
    if (items.length === 0) continue;
    const options = items
      .map((item) => {
        const selectedAttr = item.id === selectedId ? " selected" : "";
        return `<option value="${escapeHtml(item.id)}"${selectedAttr}>${escapeHtml(item.label)}</option>`;
      })
      .join("");
    groups.push(`<optgroup label="${escapeHtml(category)}">${options}</optgroup>`);
  }
  return groups.join("");
}

// ---------------------------------------------------------------------------
// Web Audio synthesis for new bank voices
// ---------------------------------------------------------------------------

const MAX_VOICE_GAIN = 0.35;
const MIN_GAIN = 0.0001;

const midiToHz = (pitch: number): number => 440 * Math.pow(2, (pitch - 69) / 12);

function clampFreq(hz: number, nyquist: number): number {
  return Math.min(nyquist, Math.max(20, hz));
}

function normalizeVelocity(velocity: number): number {
  if (!Number.isFinite(velocity) || velocity <= 0) return 0;
  // Support both normalized 0..1 (+ headroom gain) and 0..127 MIDI velocity.
  return velocity > 2 ? Math.min(1, velocity / 127) : velocity;
}

let softClipCurveCache: Float32Array<ArrayBuffer> | null = null;
function getSoftClipCurve(): Float32Array<ArrayBuffer> {
  if (!softClipCurveCache) {
    const len = 512;
    const curve = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / (len - 1) - 1;
      curve[i] = Math.tanh(x * 1.9) / Math.tanh(1.9);
    }
    softClipCurveCache = curve;
  }
  return softClipCurveCache;
}

let warmDriveCurveCache: Float32Array<ArrayBuffer> | null = null;
function getWarmDriveCurve(): Float32Array<ArrayBuffer> {
  if (!warmDriveCurveCache) {
    const len = 512;
    const curve = new Float32Array(new ArrayBuffer(len * 4));
    for (let i = 0; i < len; i++) {
      const x = (i * 2) / (len - 1) - 1;
      // Gentle asymmetric tube-like warmth
      curve[i] = Math.tanh((x + 0.08 * x * x) * 2.4) / Math.tanh(2.4);
    }
    warmDriveCurveCache = curve;
  }
  return warmDriveCurveCache;
}

function createCancelFn(
  ctx: BaseAudioContext,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
  envGain: GainNode,
  startAt: number,
  onEnded?: () => void,
): () => void {
  let stopped = false;

  const disconnectAll = () => {
    onEnded?.();
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        /* already disconnected */
      }
    }
  };

  let remaining = sources.length;
  for (const source of sources) {
    source.onended = () => {
      if (--remaining === 0) disconnectAll();
    };
  }

  return () => {
    if (stopped) return;
    stopped = true;
    const t = Math.max(0, Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0);
    const param = envGain.gain;

    try {
      if (t < startAt) {
        param.cancelScheduledValues(t);
        param.setValueAtTime(0, t);
        for (const src of sources) {
          try {
            src.stop(startAt);
          } catch {
            /* already stopped */
          }
        }
      } else {
        if (typeof param.cancelAndHoldAtTime === "function") {
          param.cancelAndHoldAtTime(t);
        } else {
          param.cancelScheduledValues(t);
          param.setValueAtTime(Math.max(0, param.value), t);
        }
        param.setTargetAtTime(0, t, 0.012);
        for (const src of sources) {
          try {
            src.stop(t + 0.08);
          } catch {
            /* already stopped */
          }
        }
      }
    } catch {
      /* safe fallback for OfflineAudioContext or already-ended voices */
    }
  };
}

interface VoiceParams {
  ctx: BaseAudioContext;
  dest: AudioNode;
  hz: number;
  nyquist: number;
  at: number;
  dur: number;
  vel: number;
  normVel: number;
  onEnded?: () => void;
}

/** 1. Felt Upright Piano: muted intimate upright with soft hammer thump. */
function renderFeltPiano(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.3));
  const attack = Math.min(0.014, dur * 0.25);
  const decayEnd = at + Math.min(dur, 1.25);
  const noteOff = at + dur;
  const release = 0.32;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.28);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const feltFilter = ctx.createBiquadFilter();
  feltFilter.type = "lowpass";
  feltFilter.Q.setValueAtTime(0.65, at);
  const startCut = clampFreq(Math.max(hz * 2.8, 950 + 1300 * normVel), nyquist);
  const restCut = clampFreq(Math.max(hz * 1.6, 520 + 480 * normVel), nyquist);
  feltFilter.frequency.setValueAtTime(startCut, at);
  feltFilter.frequency.exponentialRampToValueAtTime(restCut, at + Math.min(dur, 0.45));

  feltFilter.connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, feltFilter];

  const mainOsc = ctx.createOscillator();
  mainOsc.type = "triangle";
  mainOsc.frequency.setValueAtTime(hz, at);
  const mainGain = ctx.createGain();
  mainGain.gain.setValueAtTime(0.7, at);
  mainOsc.connect(mainGain).connect(feltFilter);
  mainOsc.start(at);
  mainOsc.stop(stopTime);
  sources.push(mainOsc);
  nodes.push(mainOsc, mainGain);

  const bodyOsc = ctx.createOscillator();
  bodyOsc.type = "sine";
  bodyOsc.frequency.setValueAtTime(hz, at);
  bodyOsc.detune.setValueAtTime(2.2, at);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.42, at);
  bodyOsc.connect(bodyGain).connect(feltFilter);
  bodyOsc.start(at);
  bodyOsc.stop(stopTime);
  sources.push(bodyOsc);
  nodes.push(bodyOsc, bodyGain);

  if (hz * 2 < nyquist) {
    const overtone = ctx.createOscillator();
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(hz * 2, at);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.11 + 0.08 * normVel, at);
    overtoneGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(0.24, dur + 0.1));
    overtone.connect(overtoneGain).connect(feltFilter);
    overtone.start(at);
    overtone.stop(stopTime);
    sources.push(overtone);
    nodes.push(overtone, overtoneGain);
  }

  // Subtle felt hammer thump
  const thump = ctx.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(clampFreq(150, nyquist), at);
  thump.frequency.exponentialRampToValueAtTime(clampFreq(55, nyquist), at + 0.025);
  const thumpGain = ctx.createGain();
  thumpGain.gain.setValueAtTime(0.08 + 0.08 * normVel, at);
  thumpGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.032);
  thump.connect(thumpGain).connect(feltFilter);
  thump.start(at);
  thump.stop(at + 0.04);
  sources.push(thump);
  nodes.push(thump, thumpGain);

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 2. Wurlitzer 200A: reed electric piano with warm bark and subtle tremolo. */
function renderWurlitzer(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.3));
  const attack = Math.min(0.005, dur * 0.25);
  const decayEnd = at + Math.min(dur, 1.1);
  const noteOff = at + dur;
  const release = 0.2;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.42);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  // Subtle 5.5 Hz tremolo stage
  const tremGain = ctx.createGain();
  tremGain.gain.setValueAtTime(0.92, at);
  const tremLfo = ctx.createOscillator();
  tremLfo.type = "sine";
  tremLfo.frequency.setValueAtTime(5.5, at);
  const tremDepth = ctx.createGain();
  tremDepth.gain.setValueAtTime(0.08, at);
  tremLfo.connect(tremDepth).connect(tremGain.gain);

  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.Q.setValueAtTime(1.15, at);
  tone.frequency.setValueAtTime(clampFreq(Math.max(hz * 4.5, 1900 + 2600 * normVel), nyquist), at);
  tone.frequency.exponentialRampToValueAtTime(
    clampFreq(Math.max(hz * 2.5, 1100 + 900 * normVel), nyquist),
    at + Math.min(dur, 0.32),
  );

  const bark = ctx.createWaveShaper();
  bark.curve = getWarmDriveCurve();
  bark.oversample = "none";
  const driveGain = ctx.createGain();
  driveGain.gain.setValueAtTime(0.55 + 0.45 * normVel, at);

  driveGain.connect(bark).connect(tone).connect(tremGain).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, tremGain, tremLfo, tremDepth, tone, bark, driveGain];

  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(hz, at);
  const fundGain = ctx.createGain();
  fundGain.gain.setValueAtTime(0.75, at);
  fund.connect(fundGain).connect(driveGain);
  fund.start(at);
  fund.stop(stopTime);
  sources.push(fund);
  nodes.push(fund, fundGain);

  if (hz * 2 < nyquist) {
    const reed2 = ctx.createOscillator();
    reed2.type = "triangle";
    reed2.frequency.setValueAtTime(hz * 2, at);
    const reed2Gain = ctx.createGain();
    reed2Gain.gain.setValueAtTime(0.24 + 0.14 * normVel, at);
    reed2Gain.gain.exponentialRampToValueAtTime(
      Math.max(MIN_GAIN, 0.07),
      at + Math.min(0.4, dur + 0.1),
    );
    reed2.connect(reed2Gain).connect(driveGain);
    reed2.start(at);
    reed2.stop(stopTime);
    sources.push(reed2);
    nodes.push(reed2, reed2Gain);
  }

  if (hz * 3 < nyquist) {
    const reed3 = ctx.createOscillator();
    reed3.type = "sine";
    reed3.frequency.setValueAtTime(hz * 3, at);
    const reed3Gain = ctx.createGain();
    reed3Gain.gain.setValueAtTime(0.08 + 0.16 * normVel * normVel, at);
    reed3Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(0.11, dur + 0.05));
    reed3.connect(reed3Gain).connect(driveGain);
    reed3.start(at);
    reed3.stop(stopTime);
    sources.push(reed3);
    nodes.push(reed3, reed3Gain);
  }

  tremLfo.start(at);
  tremLfo.stop(stopTime);
  sources.push(tremLfo);

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 3. Hammond B3 Organ: additive tonewheel drawbars + percussion + gentle rotary motion. */
function renderOrgan(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const attack = Math.min(0.004, dur * 0.25);
  const noteOff = at + dur;
  const release = 0.055;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  env.gain.setValueAtTime(peak, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const cabinet = ctx.createBiquadFilter();
  cabinet.type = "lowpass";
  cabinet.frequency.setValueAtTime(clampFreq(3600 + 800 * normVel, nyquist), at);
  cabinet.Q.setValueAtTime(0.8, at);
  cabinet.connect(env).connect(dest);

  // Subtle Leslie rotary vibrato
  const rotaryLfo = ctx.createOscillator();
  rotaryLfo.type = "sine";
  rotaryLfo.frequency.setValueAtTime(6.1, at);
  const rotaryDepth = ctx.createGain();
  rotaryDepth.gain.setValueAtTime(4.5, at);
  rotaryLfo.connect(rotaryDepth);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, cabinet, rotaryLfo, rotaryDepth];

  // Classic B3 drawbar ratios: 16' (0.5), 8' (1), 5 1/3' (1.5), 4' (2), 2 2/3' (3)
  const drawbars: ReadonlyArray<{ ratio: number; gain: number }> = [
    { ratio: 0.5, gain: 0.34 },
    { ratio: 1.0, gain: 0.52 },
    { ratio: 1.5, gain: 0.24 },
    { ratio: 2.0, gain: 0.3 },
    { ratio: 3.0, gain: 0.14 },
  ];

  for (const bar of drawbars) {
    const f = hz * bar.ratio;
    if (f < 20 || f >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, at);
    rotaryDepth.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(bar.gain, at);
    osc.connect(g).connect(cabinet);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  // B3 3rd-harmonic key percussion ping
  if (hz * 3 < nyquist) {
    const perc = ctx.createOscillator();
    perc.type = "sine";
    perc.frequency.setValueAtTime(hz * 3, at);
    const percGain = ctx.createGain();
    percGain.gain.setValueAtTime(0.2 * normVel + 0.08, at);
    percGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.045);
    perc.connect(percGain).connect(cabinet);
    perc.start(at);
    perc.stop(at + 0.06);
    sources.push(perc);
    nodes.push(perc, percGain);
  }

  rotaryLfo.start(at);
  rotaryLfo.stop(stopTime);
  sources.push(rotaryLfo);

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 4. Funk Clavinet: percussive, snappy, rubber-hammer-on-string funk keyboard. */
function renderClavinet(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.29));
  const attack = Math.min(0.0025, dur * 0.2);
  const decayEnd = at + Math.min(dur, 0.32);
  const noteOff = at + dur;
  const release = 0.06;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.22);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(210, nyquist), at);
  hp.Q.setValueAtTime(0.7, at);

  const bodyPeak = ctx.createBiquadFilter();
  bodyPeak.type = "peaking";
  bodyPeak.frequency.setValueAtTime(clampFreq(1650, nyquist), at);
  bodyPeak.Q.setValueAtTime(1.8, at);
  bodyPeak.gain.setValueAtTime(5.5, at);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.setValueAtTime(2.6, at);
  const snapStart = clampFreq(Math.max(hz * 6, 3200 + 3600 * normVel), nyquist);
  const snapEnd = clampFreq(Math.max(hz * 2.2, 850 + 500 * normVel), nyquist);
  lp.frequency.setValueAtTime(snapStart, at);
  lp.frequency.exponentialRampToValueAtTime(snapEnd, at + Math.min(dur, 0.14));

  hp.connect(bodyPeak).connect(lp).connect(env).connect(dest);

  const osc1 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(hz, at);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.55, at);
  osc1.connect(g1).connect(hp);

  const osc2 = ctx.createOscillator();
  osc2.type = "square";
  osc2.frequency.setValueAtTime(hz, at);
  osc2.detune.setValueAtTime(3.5, at);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.38, at);
  osc2.connect(g2).connect(hp);

  osc1.start(at);
  osc2.start(at);
  osc1.stop(stopTime);
  osc2.stop(stopTime);

  return createCancelFn(ctx, [osc1, osc2], [env, hp, bodyPeak, lp, osc1, g1, osc2, g2], env, at, p.onEnded);
}

/** 5. Warm Pluck Synth: polyphonic analog pluck with punchy exponential filter snap. */
function renderSynthPluck(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.28));
  const attack = Math.min(0.003, dur * 0.2);
  const decayEnd = at + Math.min(dur, 0.36);
  const noteOff = at + dur;
  const release = 0.18;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.24);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(2.6 + 1.4 * normVel, at);
  const cutHigh = clampFreq(Math.max(hz * 5.5, 1800 + 3800 * normVel), nyquist);
  const cutLow = clampFreq(Math.max(hz * 1.4, 380 + 320 * normVel), nyquist);
  filter.frequency.setValueAtTime(cutHigh, at);
  filter.frequency.exponentialRampToValueAtTime(cutLow, at + Math.min(dur + 0.08, 0.22));
  filter.connect(env).connect(dest);

  const osc1 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(hz, at);
  osc1.detune.setValueAtTime(-5, at);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.58, at);
  osc1.connect(g1).connect(filter);

  const osc2 = ctx.createOscillator();
  osc2.type = "square";
  osc2.frequency.setValueAtTime(hz, at);
  osc2.detune.setValueAtTime(5, at);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.36, at);
  osc2.connect(g2).connect(filter);

  osc1.start(at);
  osc2.start(at);
  osc1.stop(stopTime);
  osc2.stop(stopTime);

  return createCancelFn(ctx, [osc1, osc2], [env, filter, osc1, g1, osc2, g2], env, at, p.onEnded);
}

/** 6. Mono Lead Synth: cutting dual-saw + sub-square lead with delayed vibrato. */
function renderSynthLead(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.27));
  const attack = Math.min(0.008, dur * 0.25);
  const decayEnd = at + Math.min(dur, 0.2);
  const noteOff = at + dur;
  const release = 0.14;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.82);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(3.2 + normVel * 1.5, at);
  const cutStart = clampFreq(Math.max(hz * 2.5, 700 + 600 * normVel), nyquist);
  const cutPeak = clampFreq(Math.max(hz * 6, 2200 + 4200 * normVel), nyquist);
  const cutSus = clampFreq(Math.max(hz * 3.5, 1400 + 2000 * normVel), nyquist);
  filter.frequency.setValueAtTime(cutStart, at);
  filter.frequency.exponentialRampToValueAtTime(cutPeak, at + Math.min(0.025, dur * 0.25));
  filter.frequency.exponentialRampToValueAtTime(cutSus, at + Math.min(dur, 0.3));
  filter.connect(env).connect(dest);

  // Expressive delayed vibrato
  const vibLfo = ctx.createOscillator();
  vibLfo.type = "sine";
  vibLfo.frequency.setValueAtTime(5.4, at);
  const vibGain = ctx.createGain();
  vibGain.gain.setValueAtTime(0, at);
  vibGain.gain.linearRampToValueAtTime(10, at + Math.min(0.28, dur * 0.6));
  vibLfo.connect(vibGain);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, filter, vibLfo, vibGain];

  const saw1 = ctx.createOscillator();
  saw1.type = "sawtooth";
  saw1.frequency.setValueAtTime(hz, at);
  saw1.detune.setValueAtTime(-7, at);
  vibGain.connect(saw1.detune);
  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.46, at);
  saw1.connect(g1).connect(filter);
  saw1.start(at);
  saw1.stop(stopTime);
  sources.push(saw1);
  nodes.push(saw1, g1);

  const saw2 = ctx.createOscillator();
  saw2.type = "sawtooth";
  saw2.frequency.setValueAtTime(hz, at);
  saw2.detune.setValueAtTime(7, at);
  vibGain.connect(saw2.detune);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.46, at);
  saw2.connect(g2).connect(filter);
  saw2.start(at);
  saw2.stop(stopTime);
  sources.push(saw2);
  nodes.push(saw2, g2);

  if (hz * 0.5 >= 20) {
    const sub = ctx.createOscillator();
    sub.type = "square";
    sub.frequency.setValueAtTime(hz * 0.5, at);
    const gSub = ctx.createGain();
    gSub.gain.setValueAtTime(0.26, at);
    sub.connect(gSub).connect(filter);
    sub.start(at);
    sub.stop(stopTime);
    sources.push(sub);
    nodes.push(sub, gSub);
  }

  vibLfo.start(at);
  vibLfo.stop(stopTime);
  sources.push(vibLfo);

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 7. Ambient Shimmer Pad: slow-blooming detuned pad with ethereal octave shimmer. */
function renderPadShimmer(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.2));
  const attack = Math.min(0.38, Math.max(0.04, dur * 0.45));
  const noteOff = at + dur;
  const release = 0.65;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  env.gain.setValueAtTime(peak, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(0.85, at);
  const cutStart = clampFreq(Math.max(hz * 1.6, 620), nyquist);
  const cutBloom = clampFreq(Math.max(hz * 5.0, 2200 + 2200 * normVel), nyquist);
  const cutEnd = clampFreq(Math.max(hz * 1.4, 540), nyquist);
  filter.frequency.setValueAtTime(cutStart, at);
  filter.frequency.exponentialRampToValueAtTime(cutBloom, at + Math.min(dur, attack + 0.45));
  filter.frequency.exponentialRampToValueAtTime(cutEnd, releaseEnd);
  filter.connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, filter];

  const layers: ReadonlyArray<{ type: OscillatorType; ratio: number; detune: number; gain: number }> = [
    { type: "sawtooth", ratio: 1, detune: -9, gain: 0.34 },
    { type: "sawtooth", ratio: 1, detune: 9, gain: 0.34 },
    { type: "triangle", ratio: 1, detune: 0, gain: 0.32 },
    { type: "sine", ratio: 2, detune: 4, gain: 0.24 },
    { type: "sine", ratio: 3, detune: -5, gain: 0.1 },
  ];

  for (const layer of layers) {
    const f = hz * layer.ratio;
    if (f < 20 || f >= nyquist) continue;
    const osc = ctx.createOscillator();
    osc.type = layer.type;
    osc.frequency.setValueAtTime(f, at);
    osc.detune.setValueAtTime(layer.detune, at);
    const g = ctx.createGain();
    if (layer.ratio >= 2) {
      // Shimmer overtones bloom slightly slower than the fundamental
      g.gain.setValueAtTime(MIN_GAIN, at);
      g.gain.linearRampToValueAtTime(layer.gain, at + Math.min(dur, attack + 0.25));
    } else {
      g.gain.setValueAtTime(layer.gain, at);
    }
    osc.connect(g).connect(filter);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 8. Picked Rock Bass: punchy plectrum bass with pick transient and midrange growl. */
function renderBassPicked(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.34));
  const attack = Math.min(0.003, dur * 0.2);
  const decayEnd = at + Math.min(dur, 0.35);
  const noteOff = at + dur;
  const release = 0.09;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.72);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const drive = ctx.createWaveShaper();
  drive.curve = getWarmDriveCurve();
  drive.oversample = "none";

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.setValueAtTime(1.75, at);
  const pickCut = clampFreq(Math.max(hz * 7, 1600 + 2000 * normVel), nyquist);
  const bodyCut = clampFreq(Math.max(hz * 3, 540 + 420 * normVel), nyquist);
  lp.frequency.setValueAtTime(pickCut, at);
  lp.frequency.exponentialRampToValueAtTime(bodyCut, at + Math.min(dur, 0.12));

  drive.connect(lp).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, drive, lp];

  const saw = ctx.createOscillator();
  saw.type = "sawtooth";
  saw.frequency.setValueAtTime(hz, at);
  const sawGain = ctx.createGain();
  sawGain.gain.setValueAtTime(0.56, at);
  saw.connect(sawGain).connect(drive);
  saw.start(at);
  saw.stop(stopTime);
  sources.push(saw);
  nodes.push(saw, sawGain);

  const tri = ctx.createOscillator();
  tri.type = "triangle";
  tri.frequency.setValueAtTime(hz, at);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.52, at);
  tri.connect(triGain).connect(drive);
  tri.start(at);
  tri.stop(stopTime);
  sources.push(tri);
  nodes.push(tri, triGain);

  // Crisp plectrum attack click
  if (hz * 2 < nyquist) {
    const pick = ctx.createOscillator();
    pick.type = "square";
    pick.frequency.setValueAtTime(hz * 2, at);
    const pickGain = ctx.createGain();
    pickGain.gain.setValueAtTime(0.22 + 0.2 * normVel, at);
    pickGain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + 0.022);
    pick.connect(pickGain).connect(drive);
    pick.start(at);
    pick.stop(at + 0.03);
    sources.push(pick);
    nodes.push(pick, pickGain);
  }

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 9. Upright Acoustic Bass: woody double bass pluck with organic resonance. */
function renderBassUpright(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.34));
  const attack = Math.min(0.008, dur * 0.25);
  const decayEnd = at + Math.min(dur, 0.85);
  const noteOff = at + dur;
  const release = 0.22;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.34);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const woodRes = ctx.createBiquadFilter();
  woodRes.type = "peaking";
  woodRes.frequency.setValueAtTime(clampFreq(220, nyquist), at);
  woodRes.Q.setValueAtTime(1.4, at);
  woodRes.gain.setValueAtTime(4, at);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.setValueAtTime(0.9, at);
  const pluckCut = clampFreq(Math.max(hz * 4.2, 680 + 520 * normVel), nyquist);
  const warmCut = clampFreq(Math.max(hz * 2.0, 320 + 180 * normVel), nyquist);
  lp.frequency.setValueAtTime(pluckCut, at);
  lp.frequency.exponentialRampToValueAtTime(warmCut, at + Math.min(dur, 0.28));

  woodRes.connect(lp).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, woodRes, lp];

  // Subtle fingerboard pitch settle on pluck
  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(hz, at);
  fund.detune.setValueAtTime(22, at);
  fund.detune.linearRampToValueAtTime(0, at + 0.024);
  const fundGain = ctx.createGain();
  fundGain.gain.setValueAtTime(0.76, at);
  fund.connect(fundGain).connect(woodRes);
  fund.start(at);
  fund.stop(stopTime);
  sources.push(fund);
  nodes.push(fund, fundGain);

  const body = ctx.createOscillator();
  body.type = "triangle";
  body.frequency.setValueAtTime(hz, at);
  body.detune.setValueAtTime(14, at);
  body.detune.linearRampToValueAtTime(-2, at + 0.024);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.36, at);
  body.connect(bodyGain).connect(woodRes);
  body.start(at);
  body.stop(stopTime);
  sources.push(body);
  nodes.push(body, bodyGain);

  if (hz * 2 < nyquist) {
    const h2 = ctx.createOscillator();
    h2.type = "sine";
    h2.frequency.setValueAtTime(hz * 2, at);
    const h2Gain = ctx.createGain();
    h2Gain.gain.setValueAtTime(0.18 + 0.12 * normVel, at);
    h2Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, at + Math.min(0.14, dur + 0.05));
    h2.connect(h2Gain).connect(woodRes);
    h2.start(at);
    h2.stop(stopTime);
    sources.push(h2);
    nodes.push(h2, h2Gain);
  }

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 10. 808 Sub Bass: deep sub sine with initial pitch-drop punch and clean saturation. */
function renderBassSub(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.35));
  const attack = Math.min(0.004, dur * 0.2);
  const decayEnd = at + Math.min(dur, 1.3);
  const noteOff = at + dur;
  const release = 0.14;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.62);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const sat = ctx.createWaveShaper();
  sat.curve = getSoftClipCurve();
  sat.oversample = "none";

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(clampFreq(Math.max(hz * 3.0, 260 + 180 * normVel), nyquist), at);
  lp.Q.setValueAtTime(0.75, at);

  sat.connect(lp).connect(env).connect(dest);

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(clampFreq(hz * 1.48, nyquist), at);
  sub.frequency.exponentialRampToValueAtTime(hz, at + 0.032);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.88, at);
  sub.connect(subGain).connect(sat);

  const harm = ctx.createOscillator();
  harm.type = "triangle";
  harm.frequency.setValueAtTime(hz, at);
  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.16 + 0.1 * normVel, at);
  harm.connect(harmGain).connect(sat);

  sub.start(at);
  harm.start(at);
  sub.stop(stopTime);
  harm.stop(stopTime);

  return createCancelFn(ctx, [sub, harm], [env, sat, lp, sub, subGain, harm, harmGain], env, at, p.onEnded);
}

/** 11. Warm String Ensemble: lush 3-voice detuned bowed strings with subtle vibrato. */
function renderStrings(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.22));
  const attack = Math.min(0.22, Math.max(0.03, dur * 0.35));
  const noteOff = at + dur;
  const release = 0.42;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.03;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.88);
  if (noteOff > at + attack + 0.05) {
    env.gain.linearRampToValueAtTime(sustain, noteOff);
  } else {
    env.gain.setValueAtTime(peak, noteOff);
  }
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(110, nyquist), at);
  hp.Q.setValueAtTime(0.6, at);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.setValueAtTime(0.75, at);
  const startCut = clampFreq(Math.max(hz * 2.0, 900), nyquist);
  const bloomCut = clampFreq(Math.max(hz * 4.5, 2200 + 1800 * normVel), nyquist);
  lp.frequency.setValueAtTime(startCut, at);
  lp.frequency.exponentialRampToValueAtTime(bloomCut, at + Math.min(dur, attack + 0.2));

  hp.connect(lp).connect(env).connect(dest);

  const vibLfo = ctx.createOscillator();
  vibLfo.type = "sine";
  vibLfo.frequency.setValueAtTime(5.0, at);
  const vibGain = ctx.createGain();
  vibGain.gain.setValueAtTime(0, at);
  vibGain.gain.linearRampToValueAtTime(7.5, at + Math.min(0.3, dur * 0.5));
  vibLfo.connect(vibGain);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, hp, lp, vibLfo, vibGain];

  const detunes = [-10, 0, 10];
  for (const det of detunes) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    osc.detune.setValueAtTime(det, at);
    vibGain.connect(osc.detune);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, at);
    osc.connect(g).connect(hp);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  vibLfo.start(at);
  vibLfo.stop(stopTime);
  sources.push(vibLfo);

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

/** 12. Studio Brass Section: bold horn section with signature brass filter bloom. */
function renderBrass(p: VoiceParams): () => void {
  const { ctx, dest, hz, nyquist, at, dur, vel, normVel } = p;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, vel * 0.26));
  const attack = Math.min(0.04, Math.max(0.012, dur * 0.25));
  const decayEnd = at + Math.min(dur, 0.25);
  const noteOff = at + dur;
  const release = 0.16;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.84);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) env.gain.setValueAtTime(sustain, noteOff);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const formant = ctx.createBiquadFilter();
  formant.type = "peaking";
  formant.frequency.setValueAtTime(clampFreq(1150, nyquist), at);
  formant.Q.setValueAtTime(1.2, at);
  formant.gain.setValueAtTime(4.5, at);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.setValueAtTime(1.6, at);
  const cutDark = clampFreq(Math.max(hz * 1.5, 480), nyquist);
  const cutBlat = clampFreq(Math.max(hz * 6.5, 2600 + 3000 * normVel), nyquist);
  const cutHold = clampFreq(Math.max(hz * 4.0, 1800 + 1400 * normVel), nyquist);
  const bloomTime = Math.min(0.06, dur * 0.35);
  lp.frequency.setValueAtTime(cutDark, at);
  lp.frequency.exponentialRampToValueAtTime(cutBlat, at + bloomTime);
  lp.frequency.exponentialRampToValueAtTime(cutHold, at + Math.min(dur, 0.26));

  formant.connect(lp).connect(env).connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, formant, lp];

  const sawSpecs: ReadonlyArray<{ detune: number; gain: number }> = [
    { detune: -6, gain: 0.45 },
    { detune: 6, gain: 0.45 },
  ];

  for (const spec of sawSpecs) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, at);
    // Subtle lip-scoop attack into pitch
    osc.detune.setValueAtTime(spec.detune - 14, at);
    osc.detune.linearRampToValueAtTime(spec.detune, at + 0.032);
    const g = ctx.createGain();
    g.gain.setValueAtTime(spec.gain, at);
    osc.connect(g).connect(formant);
    osc.start(at);
    osc.stop(stopTime);
    sources.push(osc);
    nodes.push(osc, g);
  }

  const sq = ctx.createOscillator();
  sq.type = "square";
  sq.frequency.setValueAtTime(hz, at);
  const sqGain = ctx.createGain();
  sqGain.gain.setValueAtTime(0.2, at);
  sq.connect(sqGain).connect(formant);
  sq.start(at);
  sq.stop(stopTime);
  sources.push(sq);
  nodes.push(sq, sqGain);

  return createCancelFn(ctx, sources, nodes, env, at, p.onEnded);
}

const BANK_VOICE_RENDERERS: Readonly<Record<string, (p: VoiceParams) => () => void>> = {
  "piano-felt": renderFeltPiano,
  wurlitzer: renderWurlitzer,
  organ: renderOrgan,
  clavinet: renderClavinet,
  "synth-pluck": renderSynthPluck,
  "synth-lead": renderSynthLead,
  "pad-shimmer": renderPadShimmer,
  "bass-picked": renderBassPicked,
  "bass-upright": renderBassUpright,
  "bass-sub": renderBassSub,
  strings: renderStrings,
  brass: renderBrass,
};

/**
 * Renders any new studio bank voice into `dest` and returns a click-free cancel function.
 * Returns `null` for instruments already handled by existing webAudioSink/synthVoices/guitarVoices.
 */
export function renderBankVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  instrument: string,
  pitch: number,
  startSec: number,
  durationSec: number,
  velocity: number,
  onEnded?: () => void,
): (() => void) | null {
  const vel = normalizeVelocity(velocity);
  if (vel <= 0) return () => {};

  const nyquist = (ctx.sampleRate || 44100) * 0.45;
  const safePitch = Number.isFinite(pitch) ? Math.max(0, Math.min(127, pitch)) : 60;
  const hz = clampFreq(midiToHz(safePitch), nyquist);
  const at = Number.isFinite(startSec)
    ? Math.max(0, startSec)
    : Math.max(0, Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0);
  const dur = Number.isFinite(durationSec) ? Math.max(0.03, durationSec) : 0.03;
  const normVel = Math.min(1, vel);

  if (Object.hasOwn(BANK_VOICE_RENDERERS, instrument)) {
    const renderer = BANK_VOICE_RENDERERS[instrument];
    if (renderer) return renderer({ ctx, dest, hz, nyquist, at, dur, vel, normVel, onEnded });
  }

  const delegated =
    renderSessionVoice(ctx, dest, instrument, safePitch, at, dur, normVel)
    ?? renderGuitarPluckedVoice(ctx, dest, instrument, safePitch, at, dur, normVel)
    ?? renderKeysOrganVoice(ctx, dest, instrument, safePitch, at, dur, normVel)
    ?? renderSynthPadVoice(ctx, dest, instrument, safePitch, at, dur, normVel)
    ?? renderBassOrchestralVoice(ctx, dest, instrument, safePitch, at, dur, normVel);

  if (!delegated) return null;

  let finished = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const finish = () => {
    if (finished) return;
    finished = true;
    if (timer !== undefined) clearTimeout(timer);
    onEnded?.();
  };
  if (onEnded && typeof setTimeout === "function" && !("startRendering" in ctx)) {
    const waitMs = Math.max(50, Math.round(((at - ctx.currentTime) + dur + 0.55) * 1000));
    timer = setTimeout(finish, waitMs);
  }
  return () => {
    delegated();
    finish();
  };
}
