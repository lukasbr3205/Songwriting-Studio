// Zero-dependency Web Audio synth & drum voices compatible with both AudioContext and OfflineAudioContext.

export const VOICE_INSTRUMENTS = ["piano", "epiano", "synth", "guitar", "bass", "pad"] as const;
export type VoiceInstrument = (typeof VOICE_INSTRUMENTS)[number];

export const VOICE_LABELS: Record<string, string> = {
  piano: "Piano",
  epiano: "Electric Piano",
  synth: "Analog Synth",
  guitar: "Acoustic Guitar",
  bass: "Bass",
  pad: "Warm Pad",
};

export interface VoiceHandle {
  stop(when?: number): void;
  end: number;
}

const MAX_VOICE_GAIN = 0.35;
const MIN_GAIN = 0.0001;

function clampFreq(hz: number, nyquist: number): number {
  return Math.min(nyquist, Math.max(20, hz));
}

function createVoiceHandle(
  ctx: BaseAudioContext,
  sources: AudioScheduledSourceNode[],
  nodes: AudioNode[],
  envGain: GainNode,
  startAt: number,
  end: number,
  onEnded?: () => void,
): VoiceHandle {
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

  if (sources.length > 0) {
    sources[0].onended = disconnectAll;
  }

  return {
    end,
    stop(when?: number) {
      if (stopped) return;
      stopped = true;
      const rawTime = when !== undefined && Number.isFinite(when) ? when : ctx.currentTime;
      const t = Math.max(0, rawTime);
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
    },
  };
}

/**
 * Warm Fender Rhodes-style electric piano:
 * fundamental sine + soft bell tine harmonics (ratios 2 & 3 with fast exponential decay)
 * routed through a gentle warmth lowpass filter with clickless attack/release envelopes.
 */
export function renderEpianoVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  hz: number,
  at: number,
  dur: number,
  vel: number,
  onEnded?: () => void,
): VoiceHandle {
  const safeAt = Number.isFinite(at) ? Math.max(0, at) : Math.max(0, ctx.currentTime);
  const safeVel = Number.isFinite(vel) ? Math.max(0, vel) : 0;
  if (safeVel <= 0) return { stop() {}, end: safeAt };

  const nyquist = (ctx.sampleRate || 44100) * 0.45;
  const safeHz = Number.isFinite(hz) && hz > 0 ? clampFreq(hz, nyquist) : 440;
  const safeDur = Number.isFinite(dur) ? Math.max(0.03, dur) : 0.03;
  const normVel = Math.min(1, safeVel);

  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, safeVel * 0.32));
  const attack = Math.min(0.006, safeDur * 0.25);
  const decayEnd = safeAt + Math.min(safeDur, 1.4);
  const noteOff = safeAt + safeDur;
  const release = 0.22;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, safeAt);
  env.gain.linearRampToValueAtTime(peak, safeAt + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.36);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) {
    env.gain.setValueAtTime(sustain, noteOff);
  }
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const warmth = ctx.createBiquadFilter();
  warmth.type = "lowpass";
  warmth.Q.setValueAtTime(0.7, safeAt);
  const brightCutoff = clampFreq(Math.max(safeHz * 4.5, 1600 + 2800 * normVel), nyquist);
  const warmCutoff = clampFreq(Math.max(safeHz * 2.4, 1100 + 1200 * normVel), nyquist);
  warmth.frequency.setValueAtTime(brightCutoff, safeAt);
  warmth.frequency.exponentialRampToValueAtTime(warmCutoff, safeAt + Math.min(safeDur, 0.35));

  warmth.connect(env);
  env.connect(dest);

  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [env, warmth];

  // Fundamental body (sine)
  const body = ctx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(safeHz, safeAt);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.78, safeAt);
  body.connect(bodyGain).connect(warmth);
  body.start(safeAt);
  body.stop(stopTime);
  sources.push(body);
  nodes.push(body, bodyGain);

  // 2nd harmonic tine (ratio 2, fast exponential decay)
  if (safeHz * 2 < nyquist) {
    const tine2 = ctx.createOscillator();
    tine2.type = "sine";
    tine2.frequency.setValueAtTime(safeHz * 2, safeAt);
    tine2.detune.setValueAtTime(1.5, safeAt);
    const tine2Gain = ctx.createGain();
    const tine2Level = 0.16 + 0.14 * normVel;
    tine2Gain.gain.setValueAtTime(tine2Level, safeAt);
    tine2Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, safeAt + Math.min(0.28, safeDur + 0.12));
    tine2.connect(tine2Gain).connect(warmth);
    tine2.start(safeAt);
    tine2.stop(stopTime);
    sources.push(tine2);
    nodes.push(tine2, tine2Gain);
  }

  // 3rd harmonic bell ping (ratio 3, very fast exponential decay)
  if (safeHz * 3 < nyquist) {
    const tine3 = ctx.createOscillator();
    tine3.type = "sine";
    tine3.frequency.setValueAtTime(safeHz * 3, safeAt);
    tine3.detune.setValueAtTime(-2, safeAt);
    const tine3Gain = ctx.createGain();
    const tine3Level = 0.06 + 0.12 * normVel * normVel;
    tine3Gain.gain.setValueAtTime(tine3Level, safeAt);
    tine3Gain.gain.exponentialRampToValueAtTime(MIN_GAIN, safeAt + Math.min(0.12, safeDur + 0.06));
    tine3.connect(tine3Gain).connect(warmth);
    tine3.start(safeAt);
    tine3.stop(stopTime);
    sources.push(tine3);
    nodes.push(tine3, tine3Gain);
  }

  return createVoiceHandle(ctx, sources, nodes, env, safeAt, releaseEnd + 0.01, onEnded);
}

/**
 * Lush detuned dual-oscillator analog synth:
 * sawtooth (-6 cents) + triangle (+6 cents) routed through a velocity-sensitive
 * resonant lowpass filter sweep with clean clickless attack/release.
 */
export function renderAnalogSynthVoice(
  ctx: BaseAudioContext,
  dest: AudioNode,
  hz: number,
  at: number,
  dur: number,
  vel: number,
  onEnded?: () => void,
): VoiceHandle {
  const safeAt = Number.isFinite(at) ? Math.max(0, at) : Math.max(0, ctx.currentTime);
  const safeVel = Number.isFinite(vel) ? Math.max(0, vel) : 0;
  if (safeVel <= 0) return { stop() {}, end: safeAt };

  const nyquist = (ctx.sampleRate || 44100) * 0.45;
  const safeHz = Number.isFinite(hz) && hz > 0 ? clampFreq(hz, nyquist) : 440;
  const safeDur = Number.isFinite(dur) ? Math.max(0.03, dur) : 0.03;
  const normVel = Math.min(1, safeVel);

  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, safeVel * 0.28));
  const attack = Math.min(0.012, safeDur * 0.25);
  const decayEnd = safeAt + Math.min(safeDur, 0.28);
  const noteOff = safeAt + safeDur;
  const release = 0.24;
  const releaseEnd = noteOff + release;
  const stopTime = releaseEnd + 0.02;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, safeAt);
  env.gain.linearRampToValueAtTime(peak, safeAt + attack);
  const sustain = Math.max(MIN_GAIN, peak * 0.68);
  env.gain.exponentialRampToValueAtTime(sustain, decayEnd);
  if (noteOff > decayEnd) {
    env.gain.setValueAtTime(sustain, noteOff);
  }
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, releaseEnd);
  env.gain.linearRampToValueAtTime(0, releaseEnd + 0.005);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.setValueAtTime(2.4 + normVel * 2.2, safeAt);

  const filterAttack = Math.min(0.018, safeDur * 0.25);
  const filterDecayEnd = safeAt + Math.min(safeDur, 0.42);
  const filterStart = clampFreq(Math.max(safeHz * 1.5, 320 + normVel * 360), nyquist);
  const filterPeak = clampFreq(Math.max(safeHz * 3.5, 1100 + normVel * 4800), nyquist);
  const filterSustain = clampFreq(Math.max(safeHz * 2.0, 520 + normVel * 1400), nyquist);
  const filterClose = clampFreq(Math.max(safeHz * 1.2, 260), nyquist);

  filter.frequency.setValueAtTime(filterStart, safeAt);
  filter.frequency.exponentialRampToValueAtTime(filterPeak, safeAt + filterAttack);
  filter.frequency.exponentialRampToValueAtTime(filterSustain, filterDecayEnd);
  if (noteOff > filterDecayEnd) {
    filter.frequency.setValueAtTime(filterSustain, noteOff);
  }
  filter.frequency.exponentialRampToValueAtTime(filterClose, releaseEnd);

  filter.connect(env);
  env.connect(dest);

  const osc1 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(safeHz, safeAt);
  osc1.detune.setValueAtTime(-6, safeAt);
  const osc1Gain = ctx.createGain();
  osc1Gain.gain.setValueAtTime(0.62, safeAt);
  osc1.connect(osc1Gain).connect(filter);

  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(safeHz, safeAt);
  osc2.detune.setValueAtTime(6, safeAt);
  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.56, safeAt);
  osc2.connect(osc2Gain).connect(filter);

  osc1.start(safeAt);
  osc2.start(safeAt);
  osc1.stop(stopTime);
  osc2.stop(stopTime);

  return createVoiceHandle(
    ctx,
    [osc1, osc2],
    [env, filter, osc1, osc1Gain, osc2, osc2Gain],
    env,
    safeAt,
    releaseEnd + 0.01,
    onEnded,
  );
}

/**
 * Classic Roland 808/909-style multi-burst bandpass-filtered handclap (MIDI pitch 39).
 */
export function renderClapHit(
  ctx: BaseAudioContext,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
  at: number,
  vel: number,
  onEnded?: () => void,
): VoiceHandle {
  const safeAt = Number.isFinite(at) ? Math.max(0, at) : Math.max(0, ctx.currentTime);
  const safeVel = Number.isFinite(vel) ? Math.max(0, vel) : 0;
  if (safeVel <= 0 || !noiseBuffer || noiseBuffer.length === 0) {
    return { stop() {}, end: safeAt };
  }

  const nyquist = (ctx.sampleRate || 44100) * 0.45;
  const peak = Math.min(MAX_VOICE_GAIN, Math.max(MIN_GAIN, safeVel * 0.34));
  const tailEnd = safeAt + 0.24;
  const stopTime = tailEnd + 0.02;

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(clampFreq(400, nyquist), safeAt);
  hp.Q.setValueAtTime(0.7, safeAt);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(clampFreq(1250, nyquist), safeAt);
  bp.Q.setValueAtTime(1.45, safeAt);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, 0);
  env.gain.setValueAtTime(0, safeAt);

  // Three staggered pre-flam bursts (~11ms spacing) + resonant decay tail
  const bursts = [
    { offset: 0.0, level: peak * 0.88, floor: peak * 0.08, span: 0.0095 },
    { offset: 0.011, level: peak * 0.94, floor: peak * 0.08, span: 0.0095 },
    { offset: 0.022, level: peak, floor: peak * 0.12, span: 0.01 },
  ];

  for (const b of bursts) {
    const start = safeAt + b.offset;
    env.gain.linearRampToValueAtTime(Math.max(MIN_GAIN, b.level), start + 0.0015);
    env.gain.exponentialRampToValueAtTime(Math.max(MIN_GAIN, b.floor), start + b.span);
  }

  const tailStart = safeAt + 0.033;
  env.gain.linearRampToValueAtTime(Math.max(MIN_GAIN, peak * 0.95), tailStart + 0.002);
  env.gain.exponentialRampToValueAtTime(MIN_GAIN, tailEnd);
  env.gain.linearRampToValueAtTime(0, tailEnd + 0.005);

  src.connect(hp).connect(bp).connect(env).connect(dest);
  src.start(safeAt);
  src.stop(stopTime);

  return createVoiceHandle(ctx, [src], [src, hp, bp, env], env, safeAt, tailEnd + 0.01, onEnded);
}
