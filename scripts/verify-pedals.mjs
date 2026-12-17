// Run against the standalone studio browser build. No microphone or external song is needed.
import assert from "node:assert/strict";

export async function verifyPedals(page) {
  const results = await page.evaluate(async () => {
    const { buildPluginChain } = await import("/assets/audio/plugins.js");
    const { impulse } = await import("/assets/audio/mix.js");
    const hz = 24000;
    const sample = new Float32Array(hz);
    for (let i = 0; i < hz; i++) {
      const phase = 2 * Math.PI * 220 * i / hz;
      sample[i] = (i < hz / 4 ? 0.0002 : 0.1) * (Math.sin(phase) + 0.25 * Math.sin(6 * phase));
    }
    async function render(fx) {
      const ctx = new OfflineAudioContext(1, hz, hz);
      const src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, hz, hz);
      src.buffer.copyToChannel(sample, 0);
      const graph = buildPluginChain(ctx, src, ctx.destination, fx, impulse);
      src.start();
      const buffer = await ctx.startRendering();
      graph.disconnect();
      return buffer.getChannelData(0);
    }
    function rms(a, b, start = 0.3, end = 1) {
      let power = 0;
      for (let i = start * hz; i < end * hz; i++) power += (a[i] - (b?.[i] ?? 0)) ** 2;
      return Math.sqrt(power / ((end - start) * hz));
    }
    const dry = await render({});
    const result = {};
    for (const [name, fx] of Object.entries({
      bypass: {flanger: 0, tremolo: 0, wah: 0, gate: 0, boost: 0, fuzz: 0},
      gate: {gate: 55}, boost: {boost: 50}, wah: {wah: 80}, fuzz: {fuzz: 75},
      flanger: {flanger: 80}, tremolo: {tremolo: 80},
      full: {gate: 35, wah: 70, boost: 75, fuzz: 80, amp: "brit-stack", ampGain: 65,
        flanger: 35, tremolo: 45, delayMix: 24, reverb: 8, limiter: true},
    })) {
      const y = await render(fx);
      result[name] = {
        peak: y.reduce((n, v) => Math.max(n, Math.abs(v)), 0),
        quiet: rms(y, null, 0.1, 0.2), sustain: rms(y), delta: rms(y, dry),
      };
    }
    return result;
  });
  for (const [name, m] of Object.entries(results)) {
    assert.ok(m.peak > 0.005 && m.peak < 1, name + " invalid peak " + m.peak);
    if (name !== "bypass" && name !== "gate")
      assert.ok(m.delta > 0.001, name + " did not change audio");
  }
  assert.equal(results.bypass.delta, 0);
  assert.ok(results.gate.quiet < 0.01 * results.bypass.quiet);
  assert.ok(results.gate.delta < 0.001);
  assert.ok(results.boost.sustain > 1.5 * results.bypass.sustain);
  assert.ok(results.tremolo.sustain < 0.8 * results.bypass.sustain);
  return results;
}
