import type { SamplerPatch, SamplerZone } from "../audio/samplerEngine.ts";

export interface SamplerUiOptions {
  trackId: string;
  trackName: string;
  patch: SamplerPatch;
  selectedZoneId: string | null;
  velocity?: number;
  zoom: number; // 1..16
  missingAssetIds: ReadonlySet<string>;
  clippedAssetIds?: ReadonlySet<string>;
  peaksByAssetId?: Readonly<Record<string, readonly number[]>>;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function midiNoteLabel(midi: number): string {
  const m = Math.max(0, Math.min(127, Math.round(midi)));
  const oct = Math.floor(m / 12) - 1;
  return `${NOTE_NAMES[m % 12]}${oct}`;
}

export function renderSamplerWaveformSvg(
  zone: SamplerZone | null,
  zoom: number,
  peaks?: readonly number[],
): string {
  const z = Math.max(1, Math.min(16, Math.round(zoom)));
  const viewW = 640 * z;
  const viewH = 104;
  const midY = viewH / 2;

  if (!zone) {
    return `<svg class="sampler-wave-svg" data-sampler-waveform-svg data-zoom="${z}" viewBox="0 0 640 ${viewH}" role="img" aria-label="Empty sample waveform">
      <line class="sampler-wave-axis" x1="0" y1="${midY}" x2="640" y2="${midY}"></line>
      <text class="sampler-wave-empty" x="320" y="${midY + 4}" text-anchor="middle">Load Demo Bank or Import a local WAV file to view waveform</text>
    </svg>`;
  }

  if (!peaks?.length) return `<div role="status" data-sampler-no-waveform>Waveform unavailable. Load or relink the WAV.</div>`;
  const count = Math.min(peaks.length, 128 * z);
  const bins = Array.from({ length: count }, (_, i) => Math.max(...peaks.slice(
    Math.floor(i * peaks.length / count), Math.floor((i + 1) * peaks.length / count),
  )));
  const step = viewW / bins.length;
  const bars = bins
    .map((amp, i) => {
      const h = Math.max(2, amp * (viewH - 18));
      const x = (i * step).toFixed(1);
      const y = (midY - h / 2).toFixed(1);
      const bw = Math.max(1.5, step - 1).toFixed(1);
      return `<rect class="sampler-wave-bar" x="${x}" y="${y}" width="${bw}" height="${h.toFixed(1)}" rx="1"></rect>`;
    })
    .join("");

  const xStart = (zone.startFrac * viewW).toFixed(1);
  const xEnd = (zone.endFrac * viewW).toFixed(1);
  const xLoopS = (zone.loopStartFrac * viewW).toFixed(1);
  const xLoopE = (zone.loopEndFrac * viewW).toFixed(1);
  const loopRectW = Math.max(0, (zone.loopEndFrac - zone.loopStartFrac) * viewW).toFixed(1);

  return `<svg class="sampler-wave-svg" style="min-width:${Math.round(100 * z)}%" data-sampler-waveform-svg data-zoom="${z}" data-zone-id="${esc(zone.id)}" viewBox="0 0 ${viewW} ${viewH}" preserveAspectRatio="none" role="img" aria-label="Sample waveform with start, end, and loop markers">
    <line class="sampler-wave-axis" x1="0" y1="${midY}" x2="${viewW}" y2="${midY}"></line>
    ${bars}
    ${zone.loopEnabled ? `<rect class="sampler-loop-region" x="${xLoopS}" y="0" width="${loopRectW}" height="${viewH}"></rect>` : ""}
    <line class="sampler-marker-start" data-sampler-marker="start" x1="${xStart}" y1="0" x2="${xStart}" y2="${viewH}"></line>
    <line class="sampler-marker-end" data-sampler-marker="end" x1="${xEnd}" y1="0" x2="${xEnd}" y2="${viewH}"></line>
    ${zone.loopEnabled ? `<line class="sampler-marker-loop" data-sampler-marker="loop-start" x1="${xLoopS}" y1="0" x2="${xLoopS}" y2="${viewH}"></line>` : ""}
    ${zone.loopEnabled ? `<line class="sampler-marker-loop" data-sampler-marker="loop-end" x1="${xLoopE}" y1="0" x2="${xLoopE}" y2="${viewH}"></line>` : ""}
  </svg>`;
}

export function renderSamplerEditor(opts: SamplerUiOptions): string {
  const { trackId, trackName, patch, zoom, missingAssetIds, clippedAssetIds, peaksByAssetId } = opts;
  const safeZoom = Math.max(1, Math.min(16, Math.round(zoom)));
  const activeZone = patch.zones.find((z) => z.id === opts.selectedZoneId) ?? patch.zones[0] ?? null;

  const missingZones = patch.zones.filter((z) => missingAssetIds.has(z.assetId));
  const relinkBanner = missingZones.length > 0
    ? `<div class="sampler-relink-banner" role="alert" data-sampler-relink-banner data-missing-count="${missingZones.length}">
        <div class="sampler-relink-text">
          <strong>${missingZones.length} missing local sample${missingZones.length === 1 ? "" : "s"}:</strong>
          ${missingZones.map((z) => `<span>${esc(z.name || z.assetId)}</span>`).join(", ")} — relink or disable these zones before playback and export.
        </div>
        <div class="sampler-relink-actions">
          ${missingZones
            .slice(0, 3)
            .map(
              (z) =>
                `<label class="sampler-btn" data-act="sampler-relink" data-track="${esc(trackId)}" data-zone-id="${esc(z.id)}" data-asset-id="${esc(z.assetId)}">Relink ${esc(z.name || z.id)}<input type="file" accept=".wav,audio/wav" class="sr-only" data-sampler-relink-input data-track="${esc(trackId)}" data-zone-id="${esc(z.id)}" /></label>`,
            )
            .join("")}
        </div>
      </div>`
    : "";

  const clipWarn =
    activeZone && (activeZone.clipped || clippedAssetIds?.has(activeZone.assetId))
      ? `<div class="sampler-clip-warn" role="status" data-sampler-clip-warning="${esc(activeZone.assetId)}">Source WAV reaches or exceeds full scale. Original levels are preserved without silent normalization — lower Zone Gain if needed.</div>`
      : "";

  // Interactive key-zone mapping keyboard (C2=36 .. C6=84)
  const keysHtml: string[] = [];
  for (let midi = 36; midi <= 84; midi++) {
    const isBlack = BLACK_PCS.has(midi % 12);
    const anyMapped = patch.zones.some((z) => z.enabled && z.lowKey <= midi && midi <= z.highKey);
    const inActiveZone = Boolean(activeZone && activeZone.lowKey <= midi && midi <= activeZone.highKey);
    const isRoot = patch.zones.some((z) => z.enabled && z.rootKey === midi);
    const label = midiNoteLabel(midi);
    keysHtml.push(
      `<button type="button" class="sampler-key ${isBlack ? "is-black" : "is-white"}${anyMapped ? " is-mapped" : ""}${inActiveZone ? " is-in-zone" : ""}${isRoot ? " is-root" : ""}" data-act="sampler-key-audition" data-track="${esc(trackId)}" data-midi="${midi}" data-key-mapped="${anyMapped ? "true" : "false"}" data-key-root="${isRoot ? "true" : "false"}" data-key-active-zone="${inActiveZone ? "true" : "false"}" aria-label="${esc(label)}${isRoot ? " (root key)" : inActiveZone ? " (in active zone)" : ""}">${midi % 12 === 0 ? `<span>${esc(label)}</span>` : ""}</button>`,
    );
  }

  const zonePills = patch.zones
    .map(
      (z) =>
        `<button type="button" class="sampler-zone-pill${activeZone?.id === z.id ? " is-active" : ""}${missingAssetIds.has(z.assetId) ? " is-missing" : ""}" data-act="sampler-select-zone" data-track="${esc(trackId)}" data-zone-id="${esc(z.id)}" aria-pressed="${activeZone?.id === z.id ? "true" : "false"}">${esc(z.name || z.id)} <span class="sampler-mono-val">${esc(midiNoteLabel(z.lowKey))}–${esc(midiNoteLabel(z.highKey))} · V${z.velMin}–${z.velMax}${z.rrGroup ? ` · RR${z.rrGroup}` : ""}</span></button>`,
    )
    .join("");

  function field(label: string, param: string, value: number | boolean, min = 0, max = 1, step = 1, unit = "") {
    const global = param.startsWith("patch.");
    const name = global ? param.slice(6) : param;
    const scope = global ? "patch" : "zone";
    const id = `sampler-${esc(trackId)}-${name}`;
    const control = typeof value === "boolean"
      ? `type="checkbox" ${value ? "checked" : ""}`
      : `type="number" min="${min}" max="${max}" step="${step}" value="${Number(value.toFixed(5))}"`;
    return `<div class="synth-field"><label for="${id}">${label}</label>
      <input id="${id}" ${control} data-sampler-${scope}-param="${name}" data-zone-id="${esc(activeZone?.id ?? "")}" data-track="${esc(trackId)}" aria-describedby="${id}-unit">
      <output id="${id}-unit" data-sampler-${scope}-out="${name}">${unit}</output></div>`;
  }
  const z = activeZone;
  const inspector = z
    ? `<div class="sampler-inspector" data-sampler-inspector data-zone-id="${esc(z.id)}">
        <div class="synth-toolbar-actions">
          <button type="button" class="synth-btn" data-act="sampler-copy-zone" data-track="${esc(trackId)}">Duplicate zone</button>
          <button type="button" class="synth-btn" data-act="sampler-remove-zone" data-track="${esc(trackId)}">Remove zone</button>
          <label class="synth-btn">Replace WAV<input type="file" class="sr-only" accept=".wav,audio/wav" data-sampler-relink-input data-track="${esc(trackId)}" data-zone-id="${esc(z.id)}"></label>
        </div>
        <div class="synth-two-col">
          <div class="synth-card">
            <div class="synth-card-title">Mapping</div>
            ${field("Enabled", "enabled", z.enabled)}
            ${field("Low key", "lowKey", z.lowKey, 0, 127, 1, midiNoteLabel(z.lowKey))}
            ${field("High key", "highKey", z.highKey, 0, 127, 1, midiNoteLabel(z.highKey))}
            ${field("Root key", "rootKey", z.rootKey, 0, 127, 1, midiNoteLabel(z.rootKey))}
            ${field("Min velocity", "velMin", z.velMin, 1, 127)}
            ${field("Max velocity", "velMax", z.velMax, 1, 127)}
            ${field("RR order", "rrGroup", z.rrGroup, 0, 16, 1, "0 off")}
            ${field("Choke group", "chokeGroup", z.chokeGroup, 0, 16, 1, "0 off")}
            <small>Use matching key and velocity ranges with the same root and different RR numbers to alternate samples. Playback restarts the cycle. Unmapped notes are silent.</small>
          </div>
          <div class="synth-card">
            <div class="synth-card-title">Trim, loop &amp; playback</div>
            ${field("Start", "startFrac", z.startFrac * 100, 0, 99.9, 0.01, "%")}
            ${field("End", "endFrac", z.endFrac * 100, 0.1, 100, 0.01, "%")}
            ${field("Loop", "loopEnabled", z.loopEnabled)}
            ${field("Loop start", "loopStartFrac", z.loopStartFrac * 100, 0, 99.9, 0.01, "%")}
            ${field("Loop end", "loopEndFrac", z.loopEndFrac * 100, 0.1, 100, 0.01, "%")}
            ${field("Loop fade", "loopCrossfadeMs", z.loopCrossfadeMs, 0, 250, 1, "ms")}
            ${field("Reverse", "reverse", z.reverse)}
            ${field("One-shot", "oneShot", z.triggerMode === "one-shot")}
            ${field("Tune", "tuneCents", z.tuneCents, -2400, 2400, 1, "cents")}
            ${field("Zone gain", "gainDb", z.gainDb, -48, 12, 0.1, "dB")}
            ${field("Pan", "pan", z.pan, -1, 1, 0.01, "−1 L / 1 R")}
          </div>
        </div>
        <div class="synth-two-col">
          <div class="synth-card">
            <div class="synth-card-title">Global amp envelope</div>
            ${field("Attack", "patch.ampEnv.attack", patch.ampEnv.attack, 0.001, 5, 0.001, "s")}
            ${field("Decay", "patch.ampEnv.decay", patch.ampEnv.decay, 0.005, 10, 0.001, "s")}
            ${field("Sustain", "patch.ampEnv.sustain", patch.ampEnv.sustain, 0, 1, 0.01, "0–1")}
            ${field("Release", "patch.ampEnv.release", patch.ampEnv.release, 0.005, 10, 0.001, "s")}
            ${field("Voices", "patch.maxPolyphony", patch.maxPolyphony, 1, 24)}
          </div>
          <div class="synth-card">
            <div class="synth-card-title">Filter &amp; velocity</div>
            ${field("Filter on", "patch.filter.enabled", patch.filter.enabled)}
            ${field("Cutoff", "patch.filter.cutoffHz", patch.filter.cutoffHz, 20, 20000, 1, "Hz")}
            ${field("Resonance", "patch.filter.q", patch.filter.q, 0.3, 18, 0.1, "Q")}
            ${field("Layer fade", "patch.velocityFade", patch.velocityFade ?? 0, 0, 32, 1, "steps")}
            <small>Fade blends adjacent velocity layers with matching root, key range and RR order.</small>
          </div>
        </div>
      </div>`
    : `<div class="synth-empty-note">No sample zones mapped yet. Click <strong>Load Demo Bank</strong> for an instant 3-root × 2-velocity × 2-RR multisample instrument, or click <strong>Import WAV</strong> to map your own local audio file.</div>`;

  return `<section class="sampler-editor" data-sampler-editor data-track="${esc(trackId)}" data-sampler-zone-count="${patch.zones.length}" data-sampler-dirty="${patch.dirty ? "true" : "false"}" aria-label="${esc(trackName)} Local Sampler">
    <div class="synth-toolbar">
      <div class="synth-toolbar-left">
        <span class="synth-engine-badge">LOCAL SAMPLER</span>
        <label>Preset <input type="text" maxlength="120" data-sampler-patch-param="name" value="${esc(patch.name)}"></label>
        <span class="sampler-bank-name">${patch.zones.length} zone${patch.zones.length === 1 ? "" : "s"}</span>
      </div>
      <div class="synth-toolbar-actions">
        <button type="button" class="synth-btn synth-btn-primary" data-act="sampler-load-demo" data-track="${esc(trackId)}">Load Demo Bank</button>
        <button type="button" class="synth-btn" data-act="sampler-new" data-track="${esc(trackId)}">Empty bank</button>
        <button type="button" class="synth-btn" data-act="sampler-export" data-track="${esc(trackId)}">Save preset</button>
        <label class="synth-btn">Load preset<input type="file" accept=".json" class="sr-only" data-sampler-preset-input data-track="${esc(trackId)}"></label>
        <label class="synth-btn" data-sampler-import-label>Import WAV<input type="file" accept=".wav,audio/wav" class="sr-only" data-sampler-import-input data-track="${esc(trackId)}" /></label>
        <button type="button" class="synth-btn" data-act="sampler-audition" data-track="${esc(trackId)}">▶ Audition zone</button>
        <button type="button" class="synth-btn" data-act="sampler-dup-to-track" data-track="${esc(trackId)}">Copy bank to new track</button>
        <button type="button" class="synth-btn" data-act="midi-panic">Panic</button>
      </div>
    </div>
    <small>Drop one WAV here · 16 MiB and 30 seconds max · 96 MiB decoded per project. Presets and project JSON link local WAVs. Back up with .pocket to include the audio.</small>
    <button type="button" style="display:none" class="synth-btn" data-act="sampler-abort">Cancel import</button>
    ${relinkBanner}
    ${clipWarn}
    <div class="sampler-wave-wrap" data-sampler-waveform-wrap data-track="${esc(trackId)}">
      <div class="synth-spec-caption">
        <span>Waveform Editor ${activeZone ? `— ${esc(activeZone.name || activeZone.id)}` : ""}</span>
        <div class="sampler-zoom-ctl">
          <label for="sampler-zoom-${esc(trackId)}">Zoom</label>
          <input id="sampler-zoom-${esc(trackId)}" type="range" min="1" max="16" step="1" value="${safeZoom}" data-sampler-zoom data-track="${esc(trackId)}" aria-label="Waveform zoom" />
          <output class="synth-mono-val" data-sampler-zoom-out>${safeZoom}x</output>
        </div>
      </div>
      <div class="sampler-wave-scroll">${renderSamplerWaveformSvg(activeZone, safeZoom, activeZone ? peaksByAssetId?.[activeZone.assetId] : undefined)}</div>
    </div>
    <label>Keyboard velocity <input type="range" min="1" max="127" value="${opts.velocity ?? 100}" data-sampler-velocity><output>${opts.velocity ?? 100}</output></label>
    <div class="sampler-keyboard-scroll">
      <div class="sampler-keyboard" data-sampler-keyboard role="group" aria-label="Sample key zone mapping keyboard">${keysHtml.join("")}</div>
    </div>
    ${zonePills ? `<div class="sampler-zone-list" role="group" aria-label="Mapped sample zones">${zonePills}</div>` : ""}
    ${inspector}
  </section>`;
}

// Change the draft only. The host validates and commits one undo step per edit.
export function editSamplerField(patch: SamplerPatch, input: HTMLInputElement) {
  const key = input.dataset.samplerZoneParam;
  const v = input.valueAsNumber;
  const zone = patch.zones.find(z => z.id === input.dataset.zoneId);
  if (key && zone) {
    switch (key) {
      case "loopEnabled":
        zone.loopEnabled = input.checked;
        if (input.checked) zone.triggerMode = "note";
        break;
      case "reverse": case "enabled": zone[key] = input.checked; break;
      case "oneShot":
        zone.triggerMode = input.checked ? "one-shot" : "note";
        if (input.checked) zone.loopEnabled = false;
        break;
      case "lowKey": zone.lowKey = v; zone.highKey = Math.max(v, zone.highKey); break;
      case "highKey": zone.highKey = v; zone.lowKey = Math.min(v, zone.lowKey); break;
      case "velMin": zone.velMin = v; zone.velMax = Math.max(v, zone.velMax); break;
      case "velMax": zone.velMax = v; zone.velMin = Math.min(v, zone.velMin); break;
      case "rootKey": case "gainDb": case "pan": case "tuneCents":
      case "rrGroup": case "chokeGroup": case "loopCrossfadeMs":
        zone[key] = v;
        break;
      case "startFrac": case "endFrac": case "loopStartFrac": case "loopEndFrac":
        zone[key] = v / 100;
        if (zone.startFrac >= zone.endFrac) throw Error("Start must come before end.");
        if (key === "startFrac" || key === "endFrac") {
          zone.loopStartFrac = Math.max(zone.startFrac, zone.loopStartFrac);
          zone.loopEndFrac = Math.min(zone.endFrac, zone.loopEndFrac);
          if (zone.loopStartFrac >= zone.loopEndFrac) {
            zone.loopStartFrac = zone.startFrac;
            zone.loopEndFrac = zone.endFrac;
          }
        }
        if (zone.loopStartFrac < zone.startFrac || zone.loopStartFrac >= zone.loopEndFrac || zone.loopEndFrac > zone.endFrac)
          throw Error("Loop start and end must be in order inside the trim range.");
        break;
    }
  } else {
    switch (input.dataset.samplerPatchParam) {
      case "name": patch.name = input.value.trim() || "Local Sampler"; delete patch.presetId; break;
      case "ampEnv.attack": patch.ampEnv.attack = v; break;
      case "ampEnv.decay": patch.ampEnv.decay = v; break;
      case "ampEnv.sustain": patch.ampEnv.sustain = v; break;
      case "ampEnv.release": patch.ampEnv.release = v; break;
      case "filter.enabled": patch.filter.enabled = input.checked; break;
      case "filter.cutoffHz": patch.filter.cutoffHz = v; break;
      case "filter.q": patch.filter.q = v; break;
      case "velocityFade": patch.velocityFade = v; break;
      case "maxPolyphony": patch.maxPolyphony = v; break;
    }
  }
  patch.dirty = true;
}
