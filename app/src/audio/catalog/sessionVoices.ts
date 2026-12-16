// Small additive models shared by live playback, previews and offline export.
import type { InstrumentMeta } from "../instrumentBank.ts";

type Partial = readonly [ratio: number, level: number, decaySeconds?: number];
interface Model extends InstrumentMeta {
  partials: readonly Partial[];
  attack: number;
  release: number;
  vibrato?: number;
  scoop?: number;
}
function voice(id: string, label: string, category: Model["category"], gmProgram: number,
  description: string, tags: string, attack: number, release: number,
  partials: readonly Partial[], vibrato = 0, scoop = 0): Model {
  return {id, label, category, gmProgram, description, tags: tags.split(", "), attack, release, partials, vibrato, scoop};
}

export const SESSION_VOICES: readonly Model[] = [
  voice("guitar-silk", "Silk & Steel", "Guitars", 25,
    "Soft fingerpicked bass with a delicate string attack. Leaves space for a vocal.", "fingerstyle, folk, intimate",
    .006,.18,[[1,1,1.4],[2,.43,.72],[3.002,.19,.52],[4.004,.08,.25],[7,.09,.045]],0,5),
  voice("guitar-octaves", "Octave Jazz Guitar", "Guitars", 26,
    "A thumbed hollowbody doubled an octave up for rounded jazz leads.", "octaves, mellow, soul",
    .012,.12,[[1,1,1.2],[2.001,.89,.95],[3,.17,.4],[4.004,.22,.42],[6,.08,.08]],4),
  voice("guitar-harmonics", "Electric Harmonics", "Guitars", 31,
    "Chiming harmonics with a soft attack and a slowly beating upper octave.", "chime, clean, indie",
    .018,.38,[[1,.35,1.2],[2,1,2.1],[2.008,.45,1.8],[3,.34,.7],[5,.09,.21]]),
  voice("guitar-pedal-steel", "Pedal Steel", "Guitars", 26,
    "A rising pitch and slow volume swell for a singing country counterline.", "slide, country, swell",
    .105,.32,[[1,1],[2,.45,2.3],[3,.25,1.4],[4,.09,.8],[6,.06,.44]],14,-105),
  voice("guitar-doublestop", "Nashville High Strung", "Guitars", 25,
    "Bright high strings that shimmer behind a second acoustic part.", "acoustic, double, bright",
    .003,.19,[[1,.48,1.1],[1.005,.38,.96],[2,.86,1.25],[3,.3,.36],[4.009,.42,.61],[8,.14,.043]],0,9),
  voice("key-cp", "Electric Stage Grand", "Pianos & Keys", 2,
    "Biting hammer attack with a midrange ring that cuts through guitars.", "stage piano, pop, hammer",
    .004,.22,[[1,1,2.4],[1.002,.42,1.88],[2.004,.68,1],[3.01,.35,.75],[5.03,.31,.14],[7.06,.18,.07]]),
  voice("key-reed", "Reed Harmonium", "Organs", 20,
    "Breathing, slightly detuned reeds for sustained acoustic chords.", "pump organ, drone, warm",
    .078,.23,[[1,1],[1.006,.35],[2,.21],[3,.43],[5,.22],[7,.065]],3,-9),
  voice("key-celeste", "Celeste Drawbars", "Organs", 16,
    "Twin detuned pipes with a low drawbar and a short percussive click.", "organ, gospel, church",
    .009,.095,[[.5,.35],[1,1],[1.009,.54],[1.5,.19],[2,.24],[3,.34,.068]]),
  voice("pluck-kalimba", "Thumb Kalimba", "Plucked & World", 108,
    "A warm wooden body under a quick metallic tine.", "thumb piano, tines, acoustic",
    .003,.19,[[1,1,.93],[2,.16,.19],[5.91,.34,.085],[8.26,.08,.043]]),
  voice("pluck-oud", "Fretless Oud", "Plucked & World", 24,
    "Quick double-course pluck with a rounded, fretless pitch entrance.", "lute, acoustic, pluck",
    .004,.12,[[1,1,.7],[.994,.52,.68],[2,.43,.4],[3,.55,.24],[4,.21,.16],[6,.18,.055]],3,-25),
  voice("pluck-dulcimer", "Hammered Dulcimer", "Plucked & World", 15,
    "A bright mallet strike blooms into three closely tuned strings.", "folk, mallets, shimmer",
    .002,.35,[[1,1,1.7],[.996,.45,1.2],[1.004,.5,1.4],[2.008,.66,.71],[3.01,.4,.63],[5.02,.32,.23]]),
  voice("mallet-pan", "Steel Pan", "Orchestral", 114,
    "Tuned metal with a punchy octave and an elastic pitch attack.", "steel drum, tropical, percussion",
    .004,.2,[[1,1,.87],[2.012,.75,.46],[3.019,.21,.31],[4.12,.15,.086]],0,42),
  voice("mallet-wood", "Concert Xylophone", "Orchestral", 13,
    "Dry wooden bars with a short, focused strike for rhythmic hooks.", "percussion, mallets, staccato",
    .002,.09,[[1,1,.24],[3.001,.54,.086],[6.12,.2,.043],[9.8,.09,.026]]),
  voice("wind-oboe", "Solo Oboe", "Orchestral", 68,
    "A narrow double-reed sound with gentle vibrato for answering the melody.", "woodwind, reed, chamber",
    .036,.12,[[1,.74],[2,1],[3,.78],[4,.68],[5,.36],[6,.15],[7,.1]],8,-15),
  voice("wind-bassoon", "Chamber Bassoon", "Orchestral", 70,
    "Dark reedy body and woody upper harmonics for a moving low line.", "woodwind, reed, low",
    .047,.15,[[1,1],[2,.24],[3,.75],[4,.41],[5,.36],[7,.21],[9,.08]],5,-11),
  voice("wind-harmonica", "Blues Harmonica", "Organs", 22,
    "Bent reed attack with a slow pitch shake and a nasal top end.", "mouth harp, blues, folk",
    .026,.105,[[1,1],[1.008,.32],[2,.6],[3,.54],[4,.31],[5,.27],[6,.11]],19,-78),
  voice("bass-mute", "Foam Mute Bass", "Bass", 33,
    "A tight low thump with a fast-decaying bridge attack for syncopated grooves.", "muted, soul, funk",
    .005,.085,[[1,1,.49],[2,.5,.16],[3,.28,.12],[6,.19,.033]],0,23),
];
const byId = new Map(SESSION_VOICES.map(v => [v.id, v]));
export function renderSessionVoice(ctx: BaseAudioContext, dest: AudioNode, id: string,
  pitch: number, at: number, duration: number, velocity: number): (()=>void) | null {
  const model = byId.get(id);
  if (!model) return null;
  const freq = 440 * 2 ** ((pitch - 69) / 12);
  const partials = model.partials.filter(([ratio]) => freq * ratio < ctx.sampleRate * .45);
  const total = partials.reduce((n, [, level]) => n + level, 0);
  const attack = Math.min(duration * .6, model.attack);
  const end = at + duration + model.release;
  const env = ctx.createGain();
  const peak = .30 * velocity / Math.max(1, total);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + attack);
  env.gain.setValueAtTime(peak, at + duration);
  env.gain.exponentialRampToValueAtTime(.00001, end);
  env.connect(dest);
  const sources: OscillatorNode[] = [];
  const depth = model.vibrato ? ctx.createGain() : null;
  if (depth) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.1;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(model.vibrato!, at + .29);
    lfo.connect(depth);
    sources.push(lfo);
  }
  for (const [ratio, level, decay] of partials) {
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.frequency.value = freq * ratio;
    if (model.scoop) {
      osc.detune.setValueAtTime(model.scoop, at);
      osc.detune.setTargetAtTime(0, at, Math.min(.052, .005 + attack * .45));
    }
    depth?.connect(osc.detune);
    amp.gain.setValueAtTime(level, at);
    if (decay) amp.gain.setTargetAtTime(0, at + attack, decay * (.8 + velocity * .2));
    osc.connect(amp).connect(env);
    sources.push(osc);
  }
  for (const source of sources) { source.start(at); source.stop(end); }
  return () => {
    const now = ctx.currentTime;
    env.gain.cancelScheduledValues(now);
    env.gain.setTargetAtTime(0, now, .003);
    for (const source of sources) source.stop(Math.min(end, now + .018));
  };
}
