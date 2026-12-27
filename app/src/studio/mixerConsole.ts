import { resolveAllowlistedWam } from "../audio/wam/wamAllowlist.ts";
import { defaultPluginRegistry } from "../audio/plugin/index.ts";
// Multi-Track Mixing Console UI (Step 06).
// Pure string HTML renderer with full XSS escaping, preserving all legacy selectors
// while adding aligned channel strips, stereo Peak+RMS meters, peak hold, clip reset,
// input trim, sends (Room/Delay pre/post), group bus, shared returns, pinned master,
// compact/expanded views, and optional automation lane panel.

import type { BusConfig, Project, Track } from "../storage/project.ts";
import { resolveMixAudibility } from "../audio/mixGraph.ts";
import { defaultProjectMixer } from "../storage/project.ts";
import { FX_PRESET_OPTIONS, countActivePlugins, detectPresetKey } from "./pluginRack.ts";
import { renderAutomationPanel, type AutomationUiState } from "./automationUi.ts";

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) =>
    ch === "&" ? "&amp;" :
    ch === "<" ? "&lt;" :
    ch === ">" ? "&gt;" :
    ch === '"' ? "&quot;" : "&#39;",
  );
}

export function formatPan(pan: number): string {
  if (Math.abs(pan) < 0.02) return "C";
  const pct = Math.round(Math.abs(pan) * 100);
  return pan < 0 ? `L${pct}` : `R${pct}`;
}

export function formatGainDb(gainDb: number): string {
  if (gainDb <= -60) return "-\u221e dB";
  const rounded = Math.round(gainDb * 10) / 10;
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return (rounded > 0 ? "+" : "") + str + " dB";
}

export interface MixerConsoleOptions {
  compact?: boolean;
  showAutomation?: boolean;
  automationState?: AutomationUiState;
}

function getTrackSend(track: Track, target: "room" | "delay"): { level: number; preFader: boolean } {
  const s = track.sends?.find((x) => x.target === target);
  return { level: s?.level ?? 0, preFader: s?.preFader === true };
}

function activeInsertBadges(track: Track): string {
  const fx = track.fx;
  const tags: string[] = [];
  if (track.plugins?.length) {
    for (const inst of track.plugins) {
      const def = defaultPluginRegistry.getForState(inst.typeId, inst.stateVersion);
      if (resolveAllowlistedWam(inst.typeId, inst.stateVersion)?.supportsEffect) {
        tags.push(inst.bypass ? "WAM (byp)" : "WAM");
        continue;
      }
      if (!def || def.metadataOnly || def.kind === "instrument") { tags.push("Unavailable"); continue; }
      const label = def?.shortName ?? def?.name ?? "FX";
      tags.push(inst.bypass ? `${label} (byp)` : label);
    }
  }
  if (fx) {
    if ((fx.hpf ?? 0) > 0 || (fx.low ?? 0) !== 0 || (fx.mid ?? 0) !== 0 || (fx.high ?? 0) !== 0 || (fx.presence ?? 0) !== 0) {
      tags.push(fx.bypassEq ? "EQ (byp)" : "EQ");
    }
    if (fx.amp && fx.amp !== "off") tags.push(fx.bypassAmp ? "Amp (byp)" : "Amp");
    if ((fx.compression ?? 0) > 0 || fx.compModel) tags.push(fx.bypassComp ? "Comp (byp)" : "Comp");
    if ((fx.drive ?? 0) > 0 || (fx.tape ?? 0) > 0) tags.push("Sat");
    if ((fx.delay ?? 0) > 0 || (fx.delayMix ?? 0) > 0 || (fx.reverb ?? 0) > 0) tags.push("Space");
  }
  if (!tags.length) return `<span class="mixer-insert-empty">Clean</span>`;
  return tags.slice(0, 3).map((t) => `<span class="mixer-insert-chip">${esc(t)}</span>`).join("");
}

function renderStereoMeterHtml(channelAttr: string, label: string, isMaster = false): string {
  return `<div class="mixer-stereo-meter" data-stereo-meter="${channelAttr}" aria-label="Stereo Peak and RMS meter">
    <button type="button" class="mixer-clip-led" data-clip-reset="${channelAttr}" aria-label="Reset clip indicator for ${esc(label)}" data-tooltip="Reset clip and peak hold">CLIP</button>
    <div class="mixer-meter-bars">
      <div class="mixer-meter-col">
        <div class="mixer-meter-rms" data-rms-l="${channelAttr}"></div>
        <div class="mixer-meter-peak" data-peak-l="${channelAttr}"></div>
        <div class="mixer-meter-hold" data-hold-l="${channelAttr}"></div>
      </div>
      <div class="mixer-meter-col">
        <div class="mixer-meter-rms" data-rms-r="${channelAttr}"></div>
        <div class="mixer-meter-peak" data-peak-r="${channelAttr}"></div>
        <div class="mixer-meter-hold" data-hold-r="${channelAttr}"></div>
      </div>
    </div>
    <meter class="${isMaster ? "mixer-meter master-console-meter" : "track-meter mixer-meter"}" ${isMaster ? "data-master-meter" : `data-channel="${channelAttr}"`} min="0" max="1" value="0" aria-hidden="true"></meter>
    <span class="mixer-peak-db" data-peak-db="${channelAttr}">-\u221e</span>
  </div>`;
}


function renderFaderScaleHtml(minDb: number, maxDb: number): string {
  const ticks = minDb <= -60
    ? [
        { label: "+12", db: 12, unity: false },
        { label: "0", db: 0, unity: true },
        { label: "-12", db: -12, unity: false },
        { label: "-24", db: -24, unity: false },
        { label: "-∞", db: -60, unity: false },
      ]
    : [
        { label: "+12", db: 12, unity: false },
        { label: "0", db: 0, unity: true },
        { label: "-12", db: -12, unity: false },
        { label: "-24", db: -24, unity: false },
      ];
  const span = maxDb - minDb;
  return `<div class="mixer-fader-scale" aria-hidden="true">${ticks
    .map((t) => {
      const topPct = (((maxDb - t.db) / span) * 100).toFixed(1);
      return `<span class="mixer-scale-tick${t.unity ? " is-unity" : ""}" style="top:${topPct}%">${t.label}</span>`;
    })
    .join("")}</div>`;
}

function renderBusStrip(bus: BusConfig, kindLabel: string, compact: boolean): string {
  const id = bus.id;
  const gainStr = formatGainDb(bus.gainDb);
  const panStr = formatPan(bus.pan);
  return `<div class="mixer-strip mixer-bus mixer-bus--${id}${bus.mute ? " is-muted" : ""}${bus.solo ? " is-solo" : ""}" data-bus="${id}">
    <div class="mixer-color-bar mixer-bus-bar mixer-bus-bar--${id}"></div>
    <div class="mixer-strip-header mixer-bus-header">
      <span class="mixer-track-name">${esc(bus.name)}</span>
      <span class="mixer-instrument-badge">${esc(kindLabel)}</span>
    </div>
    <div class="mixer-pan-section">
      <div class="mixer-pan-head">
        <span class="mixer-label">PAN</span>
        <output class="mixer-pan-readout" data-bus-pan-out="${id}">${panStr}</output>
      </div>
      <div class="mixer-pan-wrap"><span class="mixer-pan-center" aria-hidden="true"></span><input type="range" class="mixer-pan-slider" data-bus-pan="${id}" min="-1" max="1" step="0.05" value="${bus.pan}" title="Double-click to center" aria-label="${esc(bus.name)} pan"/></div>
    </div>
    <div class="mixer-fader-bank">
      <div class="mixer-fader-wrap">
        ${renderFaderScaleHtml(-60, 12)}
        <input type="range" class="mixer-fader" data-bus-gain="${id}" min="-60" max="12" step="0.5" value="${bus.gainDb}" orient="vertical" title="Double-click to reset to 0 dB" aria-label="${esc(bus.name)} volume dB"/>
      </div>
      ${renderStereoMeterHtml(`bus:${id}`, bus.name)}
    </div>
    <output class="mixer-gain-readout" data-bus-gain-out="${id}">${gainStr}</output>
    ${!compact ? `<div class="mixer-route-row"><span class="mixer-route-tag">Out: Master</span></div>` : ""}
    <div class="mixer-ms-row">
      <button type="button" class="mixer-btn mixer-mute${bus.mute ? " is-active" : ""}" data-act="bus-mute" data-bus="${id}" aria-label="Mute ${esc(bus.name)}" aria-pressed="${bus.mute ? "true" : "false"}" data-tooltip="Mute ${esc(bus.name)}">M</button>
      <button type="button" class="mixer-btn mixer-solo${bus.solo ? " is-active" : ""}" data-act="bus-solo" data-bus="${id}" aria-label="Solo ${esc(bus.name)}" aria-pressed="${bus.solo ? "true" : "false"}" data-tooltip="Solo ${esc(bus.name)}">S</button>
    </div>
  </div>`;
}

export function renderMixerConsole(
  project: Project,
  selectedTrackId?: string,
  options: MixerConsoleOptions = {},
): string {
  if (!project.tracks.length) {
    return `<div class="mixer-console"><p class="mixer-empty">No tracks yet. Add a track in the Arrangement to mix.</p></div>`;
  }

  const compact = options.compact === true;
  const showAutomation = options.showAutomation === true;
  const defaults = defaultProjectMixer();
  const groupBus = project.mixer?.group ?? defaults.group;
  const roomBus = project.mixer?.room ?? defaults.room;
  const delayBus = project.mixer?.delay ?? defaults.delay;
  const masterCfg = project.mixer?.master ?? defaults.master;

  const { trackAudible, anySolo } = resolveMixAudibility(project);
  const activeCount = project.tracks.filter((t) => trackAudible.get(t.id)).length;

  const strips = project.tracks.map((track: Track, index: number) => {
    const id = esc(track.id);
    const name = esc(track.name);
    const instrument = esc(track.instrument);
    const palette = ["#c0a9ff", "#38bdf8", "#fb923c", "#34d399", "#fbbf24", "#f472b6"];
    const rawColor = typeof track.color === "string" && /^#[0-9a-fA-F]{3,8}$/.test(track.color) ? track.color : undefined;
    const color = rawColor ?? palette[index % palette.length];
    const isSelected = track.id === selectedTrackId;
    const isDimmed = !trackAudible.get(track.id);
    const fxCount = countActivePlugins(track);
    const presetKey = detectPresetKey(track);
    const panStr = formatPan(track.pan);
    const gainStr = formatGainDb(track.gainDb);
    const trimDb = track.inputTrimDb ?? 0;
    const outBus = track.outputBus === "group" ? "group" : "master";
    const roomSend = getTrackSend(track, "room");
    const delaySend = getTrackSend(track, "delay");
    const hasAuto = Boolean(track.automation?.some((l) => l.enabled !== false && l.points.length > 0));

    const presetOptions = FX_PRESET_OPTIONS.map((opt) =>
      `<option value="${opt.key}"${opt.key === presetKey ? " selected" : ""}>${esc(opt.label)}</option>`,
    ).join("");

    return `<div class="mixer-strip${isSelected ? " is-selected" : ""}${track.mute ? " is-muted" : ""}${track.solo ? " is-solo" : ""}${isDimmed ? " is-dimmed" : ""}" data-track="${id}" style="--strip-color:${color}">
      <div class="mixer-color-bar"></div>
      <div class="mixer-strip-header"${isSelected ? ' aria-current="true"' : ""}>
        <input type="text" class="mixer-track-name-input" data-act="mixer-rename" data-track="${id}" value="${name}" maxlength="40" aria-label="Track name ${name}" title="Rename ${name}"/>
        <span class="mixer-track-name sr-only">${name}</span>
        <button type="button" class="mixer-instrument-badge mixer-select-btn" data-act="select-track" data-track="${id}" aria-label="Select track ${name}" aria-pressed="${isSelected ? "true" : "false"}">${instrument}${hasAuto ? ' · <span class="mixer-auto-dot" title="Automation active">A</span>' : ""}</button>
      </div>
      ${!compact ? `<div class="mixer-trim-row">
        <span class="mixer-label">TRIM</span>
        <input type="range" class="mixer-mini-slider" data-mixer-trim="${id}" data-track="${id}" min="-24" max="24" step="0.5" value="${trimDb}" title="Pre-insert input trim (double-click to reset)" aria-label="${name} input trim dB"/>
        <output class="mixer-mini-out" data-mixer-trim-out="${id}">${trimDb > 0 ? "+" : ""}${trimDb.toFixed(0)}dB</output>
      </div>` : ""}
      <div class="mixer-fx-section">
        <div class="mixer-fx-top">
          <button type="button" class="mixer-fx-pill${fxCount > 0 && !track.fxBypass ? " is-active" : ""}" data-act="mixer-open-fx" data-track="${id}" data-mixer-fx-count="${id}" title="Open FX Rack for ${name}">
            ${fxCount > 0 ? `${fxCount} FX` : "FX"}
          </button>
          <button type="button" class="mixer-byp-btn${track.fxBypass ? " is-bypassed" : ""}" data-act="mixer-fx-bypass" data-track="${id}" aria-label="Bypass FX on ${name}" aria-pressed="${track.fxBypass ? "true" : "false"}" data-tooltip="Bypass inserts on ${name}">${track.fxBypass ? "Bypassed" : "Bypass"}</button>
        </div>
        ${!compact ? `<div class="mixer-insert-list">${activeInsertBadges(track)}</div>` : ""}
        <select class="mixer-fx-preset" data-fx-preset="${id}" aria-label="FX Preset for ${name}" title="FX Preset">
          ${presetOptions}
        </select>
      </div>
      ${!compact ? `<div class="mixer-sends-section" aria-label="Aux sends for ${name}">
        <div class="mixer-send-row">
          <span class="mixer-send-lbl">Room</span>
          <input type="range" class="mixer-mini-slider" data-mixer-send="room" data-track="${id}" min="0" max="100" step="1" value="${roomSend.level}" aria-label="${name} room send percent"/>
          <output class="mixer-send-out">${roomSend.level}%</output>
          <button type="button" class="mixer-pre-btn${roomSend.preFader ? " is-pre" : ""}" data-act="mixer-send-pre" data-send="room" data-track="${id}" aria-label="Room send pre-fader on ${name}" aria-pressed="${roomSend.preFader ? "true" : "false"}" data-tooltip="Toggle pre/post fader (Room)">${roomSend.preFader ? "Pre" : "Post"}</button>
        </div>
        <div class="mixer-send-row">
          <span class="mixer-send-lbl">Delay</span>
          <input type="range" class="mixer-mini-slider" data-mixer-send="delay" data-track="${id}" min="0" max="100" step="1" value="${delaySend.level}" aria-label="${name} delay send percent"/>
          <output class="mixer-send-out">${delaySend.level}%</output>
          <button type="button" class="mixer-pre-btn${delaySend.preFader ? " is-pre" : ""}" data-act="mixer-send-pre" data-send="delay" data-track="${id}" aria-label="Delay send pre-fader on ${name}" aria-pressed="${delaySend.preFader ? "true" : "false"}" data-tooltip="Toggle pre/post fader (Delay)">${delaySend.preFader ? "Pre" : "Post"}</button>
        </div>
      </div>` : ""}
      <div class="mixer-pan-section">
        <div class="mixer-pan-head">
          <span class="mixer-label">PAN</span>
          <output class="mixer-pan-readout" data-mixer-pan-out="${id}">${panStr}</output>
        </div>
        <div class="mixer-pan-wrap"><span class="mixer-pan-center" aria-hidden="true"></span><input type="range" class="mixer-pan-slider" data-mixer-pan="${id}" data-track="${id}" min="-1" max="1" step="0.05" value="${track.pan}" title="Double-click to center · Shift for fine" aria-label="Pan ${name}"/></div>
      </div>
      <div class="mixer-fader-bank">
        <div class="mixer-fader-wrap">
          ${renderFaderScaleHtml(-60, 12)}
          <input type="range" class="mixer-fader" data-mixer-gain="${id}" data-track="${id}" min="-60" max="12" step="0.5" value="${track.gainDb}" orient="vertical" title="Double-click for 0 dB · Shift for fine" aria-label="Volume ${name} (dB)"/>
        </div>
        ${renderStereoMeterHtml(id, track.name)}
      </div>
      <div class="mixer-gain-row">
        <output class="mixer-gain-readout" data-mixer-gain-out="${id}">${gainStr}</output>
        ${!compact ? `<input type="number" class="mixer-gain-num" data-mixer-gain-num="${id}" data-track="${id}" min="-60" max="12" step="0.5" value="${track.gainDb}" aria-label="Exact volume dB for ${name}" title="Type exact dB (-60 to +12)"/>` : ""}
      </div>
      <div class="mixer-route-row">
        <select class="mixer-out-select" data-mixer-output="${id}" data-track="${id}" aria-label="Output bus for ${name}" title="Output destination">
          <option value="master"${outBus === "master" ? " selected" : ""}>Master</option>
          <option value="group"${outBus === "group" ? " selected" : ""}>Group Bus</option>
        </select>
      </div>
      <div class="mixer-ms-row">
        ${track.kind === "audio" ? `<button type="button" class="mixer-btn mixer-arm${track.armed ? " is-active" : ""}" data-act="arm" data-track="${id}" aria-label="Arm ${name} for recording" aria-pressed="${track.armed ? "true" : "false"}" data-tooltip="Arm ${name} for recording">R</button>` : ""}
        <button type="button" class="mixer-btn mixer-mute${track.mute ? " is-active" : ""}" data-act="mute" data-track="${id}" aria-label="Mute ${name}" aria-pressed="${track.mute ? "true" : "false"}" data-tooltip="Mute ${name}">M</button>
        <button type="button" class="mixer-btn mixer-solo${track.solo ? " is-active" : ""}" data-act="solo" data-track="${id}" aria-label="Solo ${name}" aria-pressed="${track.solo ? "true" : "false"}" data-tooltip="Solo ${name}">S</button>
        ${!compact ? `<button type="button" class="mixer-btn mixer-si${track.soloIsolate ? " is-active" : ""}" data-act="solo-isolate" data-track="${id}" aria-label="Solo isolate ${name}" aria-pressed="${track.soloIsolate ? "true" : "false"}" data-tooltip="Solo isolate ${name} (stays audible when others are soloed)">SI</button>` : ""}
      </div>
    </div>`;
  }).join("");

  const busStrips = [
    renderBusStrip(groupBus, "Submix", compact),
    renderBusStrip(roomBus, "Room FX", compact),
    renderBusStrip(delayBus, "Delay FX", compact),
  ].join("");

  const masterGainStr = formatGainDb(masterCfg.gainDb ?? 0);
  const masterLimOn = masterCfg.limiter !== false;

  const masterStrip = `<div class="mixer-strip mixer-master" data-bus="master">
    <div class="mixer-color-bar mixer-master-bar"></div>
    <div class="mixer-master-header">
      <span class="mixer-track-name">MASTER</span>
      <span class="mixer-instrument-badge">dBFS Peak/RMS</span>
    </div>
    <div class="mixer-fader-bank mixer-master-meter-bank">
      <div class="mixer-fader-wrap">
        ${renderFaderScaleHtml(-24, 12)}
        <input type="range" class="mixer-fader" data-bus-gain="master" min="-24" max="12" step="0.5" value="${masterCfg.gainDb ?? 0}" orient="vertical" title="Master trim (double-click to reset 0 dB)" aria-label="Master bus volume dB"/>
      </div>
      ${renderStereoMeterHtml("bus:master", "Master", true)}
    </div>
    <output class="mixer-gain-readout" data-bus-gain-out="master">${masterGainStr}</output>
    <div class="mixer-master-lim-row">
      <button type="button" class="mixer-btn mixer-lim-btn${masterLimOn ? " is-active" : ""}" data-act="master-limiter" aria-label="Master safety limiter" aria-pressed="${masterLimOn ? "true" : "false"}" data-tooltip="Toggle master safety limiter">Limiter</button>
    </div>
    <div class="mixer-master-summary">
      <span class="mixer-master-count">${activeCount}/${project.tracks.length} active</span>
      <span class="mixer-master-status">${anySolo ? "SOLO" : "LIVE"}</span>
    </div>
  </div>`;

  const selectedTrack = project.tracks.find((t) => t.id === selectedTrackId) ?? project.tracks[0];
  const autoHtml = showAutomation
    ? renderAutomationPanel(project, selectedTrack, options.automationState ?? { param: "gainDb", selectedIndex: -1, curveMode: "linear" })
    : "";

  return `<div class="mixer-console-shell${compact ? " is-compact" : ""}">
    <div class="mixer-console-bar">
      <details class="mixer-signal-info">
        <summary aria-label="Signal flow and routing explanation">Signal flow</summary>
        <p class="mixer-console-hint">Signal: Trim → Inserts → Fader → Pan → Sends/Bus → Master (Equal-Power Pan)</p>
      </details>
      <div class="mixer-console-actions">
        <button type="button" class="mixer-tool-btn${compact ? " is-active" : ""}" data-act="mixer-toggle-compact" aria-pressed="${compact ? "true" : "false"}">Compact View</button>
        <button type="button" class="mixer-tool-btn${showAutomation ? " is-active" : ""}" data-act="mixer-toggle-auto" aria-pressed="${showAutomation ? "true" : "false"}">Automation</button>
        <button type="button" class="mixer-tool-btn" data-act="mixer-reset-clips">Reset Clips</button>
      </div>
    </div>
    <div class="mixer-console" role="region" aria-label="Mixing Console">
      <div class="mixer-strips">
        <div class="mixer-channels">${strips}</div>
        <div class="mixer-divider" aria-hidden="true"></div>
        <div class="mixer-returns">${busStrips}</div>
      </div>
      <div class="mixer-master-slot">${masterStrip}</div>
    </div>
    ${autoHtml}
  </div>`;
}
