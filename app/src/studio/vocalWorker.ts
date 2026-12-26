import type { VocalJob, VocalResult } from "./vocalTake.ts";
import { analyzeVocalPitchTrace } from "../audio/vocalPitchEngine.ts";
import { generateVocalHarmonyPlan, renderVocalHarmonyOffline, renderVocalLeadOffline } from "../audio/vocalEffectsEngine.ts";
import { TempoMap } from "../audio/tempo.ts";

function processPhrase(job: VocalJob): VocalResult {
  const { action, mono, sampleRate, settings, song, startTick, chords, spans } = job;
  const manual = settings.targetMode === "manual-scale";
  const tempoMap = new TempoMap(song.tempoMap);
  const trace = analyzeVocalPitchTrace(mono, sampleRate, {
    targetMode: settings.targetMode,
    keyRoot: manual ? settings.manualScaleRoot : song.key,
    keyMode: manual ? settings.manualScaleMode : song.mode,
    chordClips: chords, tempoMap,
    startOffsetSeconds: tempoMap.tickToSeconds(startTick),
    nonChordOverrides: settings.pitchCorrection.overrides,
  });
  if (action === "analyze") return { trace };
  if (action === "harmony") {
    const plan = generateVocalHarmonyPlan(trace, song.key, song.mode, spans, settings.harmony);
    if (!plan.events.some(e => !e.muted)) throw Error("No pitched harmony phrases found. Check the selected clip and harmony settings.");
    const voice = renderVocalHarmonyOffline(mono, sampleRate, trace, plan, settings.harmony);
    return { trace, channels: [voice], summary: `Harmony · ${plan.events.length} segments` };
  }
  const { left, right, correction } = renderVocalLeadOffline(mono, sampleRate, trace, settings);
  const summary = !settings.pitchCorrection.enabled || settings.pitchCorrection.bypass
    ? "Lead · correction off"
    : `Lead · mean pitch error ${correction.measuredBeforeMeanAbsCents.toFixed(1)} → ${correction.measuredAfterMeanAbsCents.toFixed(1)} cents · ${correction.correctedFrames} adjusted frames`;
  return { trace, channels: [left, right], summary };
}

self.onmessage = ({ data }: MessageEvent<VocalJob>) => {
  try {
    const result = processPhrase(data);
    self.postMessage(result, { transfer: [...new Set(result.channels?.map(c => c.buffer))] });
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
