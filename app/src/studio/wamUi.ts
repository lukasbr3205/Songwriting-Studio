/**
 * Wave 10 — Web Audio Modules 2.x (WAM 2.0) UI Renderer & Native GUI Mount Controller
 *
 * Pure HTML renderer (`renderWamSuiteHtml`) with zero `node:` imports and zero DOM
 * globals required at render time so it is directly testable in Node.
 * All dynamic strings are XSS-escaped via `esc()`.
 */

export type WamLoadStatus = "idle" | "loading" | "ready" | "unavailable" | "failed";

export type WamCapability = "effect" | "instrument" | "midi" | "gui" | "offline";

export type WamParamValue = number | boolean | string;

export interface WamCatalogEntry {
  readonly typeId: string;
  readonly name: string;
  readonly vendor: string;
  readonly version: string;
  readonly license: string;
  readonly description?: string;
  readonly capabilities: readonly WamCapability[];
  readonly supportsEffect: boolean;
  readonly supportsInstrument: boolean;
  readonly supportsMidi: boolean;
  readonly hasGui: boolean;
  readonly offlineCapable: boolean;
}

export interface WamEnumOption {
  readonly value: string;
  readonly label: string;
}

export interface WamParameterView {
  readonly id: string;
  readonly label: string;
  readonly type: "number" | "boolean" | "enum";
  readonly value: WamParamValue;
  readonly defaultValue?: WamParamValue;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly unit?: string;
  readonly enumValues?: readonly WamEnumOption[];
  readonly disabled?: boolean;
}

export interface WamSlotView {
  readonly instanceId: string;
  readonly typeId: string;
  readonly name: string;
  readonly vendor?: string;
  readonly version?: string;
  readonly label?: string;
  readonly status: WamLoadStatus;
  readonly bypass: boolean;
  readonly guiOpen?: boolean;
  readonly missing?: boolean;
  readonly unallowlisted?: boolean;
  readonly errorMessage?: string | null;
  readonly offlineCapable?: boolean;
  readonly hasGui?: boolean;
  readonly parameters: readonly WamParameterView[];
  readonly savedParamsJson?: string;
}

export interface WamInstrumentView {
  readonly instanceId: string;
  readonly typeId: string;
  readonly name: string;
  readonly vendor?: string;
  readonly version?: string;
  readonly status: WamLoadStatus;
  readonly guiOpen?: boolean;
  readonly missing?: boolean;
  readonly unallowlisted?: boolean;
  readonly errorMessage?: string | null;
  readonly offlineCapable?: boolean;
  readonly hasGui?: boolean;
  readonly parameters: readonly WamParameterView[];
  readonly savedParamsJson?: string;
}

export interface WamPanelState {
  readonly trackId: string;
  readonly trackName?: string;
  readonly catalog: readonly WamCatalogEntry[];
  readonly wamInstrument?: WamInstrumentView | null;
  readonly effectSlots: readonly WamSlotView[];
  readonly activeGuiInstanceId?: string | null;
  readonly activeGuiName?: string | null;
  readonly guiError?: string | null;
  readonly runtimeSupported?: boolean;
  readonly runtimeUnsupportedReason?: string | null;
  readonly offlineSupported?: boolean;
  readonly blockOfflineExport?: boolean;
  readonly maxSlots?: number;
  readonly audioTrack?: boolean;
  readonly stripBypassed?: boolean;
}

export interface WamGuiProcessorLike {
  createGui(): Promise<Element | null | undefined> | Element | null | undefined;
  destroyGui?(gui: Element): Promise<void> | void;
}

interface MountedWamGui {
  readonly instanceId: string;
  containerEl: HTMLElement;
  readonly guiEl: Element;
  readonly processor: WamGuiProcessorLike;
  readonly triggerEl: HTMLElement | null;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onClose?: (() => void) | undefined;
}

function esc(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeDomId(raw: string): string {
  return String(raw).replace(/[^A-Za-z0-9_-]/g, "_");
}

function statusMeta(status: WamLoadStatus): { icon: string; label: string; cls: string } {
  switch (status) {
    case "loading":
      return { icon: "⏳", label: "Loading…", cls: "is-loading" };
    case "ready":
      return { icon: "✓", label: "Ready", cls: "is-ready" };
    case "unavailable":
      return { icon: "⚠", label: "Unavailable", cls: "is-unavailable" };
    case "failed":
      return { icon: "✕", label: "Failed", cls: "is-failed" };
    case "idle":
    default:
      return { icon: "○", label: "Idle", cls: "is-idle" };
  }
}

function capabilityLabel(cap: WamCapability): string {
  switch (cap) {
    case "effect":
      return "Effect";
    case "instrument":
      return "Instrument";
    case "midi":
      return "MIDI";
    case "gui":
      return "GUI";
    case "offline":
      return "Offline";
  }
}

function formatParamReadout(param: WamParameterView): string {
  if (param.type === "boolean") {
    return param.value ? "On" : "Off";
  }
  if (param.type === "enum") {
    const valStr = String(param.value);
    const match = param.enumValues?.find((opt) => opt.value === valStr);
    return match ? match.label : valStr;
  }
  const num =
    typeof param.value === "number" && Number.isFinite(param.value)
      ? param.value
      : Number(param.value);
  const formatted = Number.isFinite(num)
    ? Math.abs(num) >= 100
      ? num.toFixed(0)
      : Number.isInteger(num)
        ? String(num)
        : num.toFixed(2)
    : String(param.value);
  return param.unit ? `${formatted} ${param.unit}` : formatted;
}

function renderStatusPill(status: WamLoadStatus): string {
  const meta = statusMeta(status);
  return (
    `<span class="wam-status-pill ${meta.cls}" role="status" data-wam-status="${esc(status)}">` +
    `<span class="wam-status-icon" aria-hidden="true">${meta.icon}</span>` +
    `<span class="wam-status-text">${esc(meta.label)}</span>` +
    `</span>`
  );
}

function renderGenericParams(
  trackId: string,
  instanceId: string,
  scope: "instrument" | "effect",
  parameters: readonly WamParameterView[],
  instanceDisabled: boolean,
): string {
  if (!parameters.length) return "";
  const safeTrackId = esc(trackId);
  const safeInstId = esc(instanceId);
  const idPrefix = sanitizeDomId(`${scope}-${instanceId}`);

  const rows = parameters
    .map((param) => {
      const safeParamId = esc(param.id);
      const safeLabel = esc(param.label);
      const domId = `wam-param-${idPrefix}-${sanitizeDomId(param.id)}`;
      const isDisabled = instanceDisabled || Boolean(param.disabled);
      const disabledAttr = isDisabled ? " disabled" : "";
      const readout = esc(formatParamReadout(param));

      if (param.type === "boolean") {
        const checked = param.value === true || param.value === 1 || param.value === "true" ? " checked" : "";
        return (
          `<div class="wam-param-row wam-param-bool" data-wam-param-row="${safeParamId}">` +
          `<label class="wam-param-label" for="${domId}">${safeLabel}</label>` +
          `<div class="wam-param-control">` +
          `<input id="${domId}" class="wam-checkbox" type="checkbox"${checked}${disabledAttr}` +
          ` aria-label="${safeLabel}"` +
          ` data-wam-param="${safeParamId}" data-wam-instance="${safeInstId}"` +
          ` data-wam-scope="${scope}" data-track-id="${safeTrackId}" />` +
          `<span class="wam-param-readout" data-wam-readout="${safeParamId}">${readout}</span>` +
          `</div>` +
          `</div>`
        );
      }

      if (param.type === "enum") {
        const currentVal = String(param.value ?? "");
        const options = (param.enumValues ?? [])
          .map((opt) => {
            const sel = opt.value === currentVal ? " selected" : "";
            return `<option value="${esc(opt.value)}"${sel}>${esc(opt.label)}</option>`;
          })
          .join("");
        return (
          `<div class="wam-param-row wam-param-enum" data-wam-param-row="${safeParamId}">` +
          `<label class="wam-param-label" for="${domId}">${safeLabel}</label>` +
          `<div class="wam-param-control">` +
          `<select id="${domId}" class="amp-select wam-select"${disabledAttr}` +
          ` aria-label="${safeLabel}"` +
          ` data-wam-param="${safeParamId}" data-wam-instance="${safeInstId}"` +
          ` data-wam-scope="${scope}" data-track-id="${safeTrackId}">` +
          options +
          `</select>` +
          `<span class="wam-param-readout" data-wam-readout="${safeParamId}">${readout}</span>` +
          `</div>` +
          `</div>`
        );
      }

      const min = typeof param.min === "number" && Number.isFinite(param.min) ? param.min : 0;
      const max = typeof param.max === "number" && Number.isFinite(param.max) ? param.max : 1;
      const step =
        typeof param.step === "number" && Number.isFinite(param.step) && param.step > 0
          ? param.step
          : 0.01;
      const rawNum =
        typeof param.value === "number" && Number.isFinite(param.value)
          ? param.value
          : Number(param.value);
      const val = Number.isFinite(rawNum) ? rawNum : min;
      const ariaLabel = param.unit ? `${param.label} (${param.unit})` : param.label;

      return (
        `<div class="wam-param-row wam-param-range" data-wam-param-row="${safeParamId}">` +
        `<label class="wam-param-label" for="${domId}">${safeLabel}</label>` +
        `<div class="wam-param-control">` +
        `<input id="${domId}" class="wam-range" type="range"` +
        ` min="${esc(min)}" max="${esc(max)}" step="${esc(step)}" value="${esc(val)}"${disabledAttr}` +
        ` aria-label="${esc(ariaLabel)}"` +
        ` data-wam-param="${safeParamId}" data-wam-instance="${safeInstId}"` +
        ` data-wam-scope="${scope}" data-track-id="${safeTrackId}" />` +
        `<output class="wam-param-readout" for="${domId}" data-wam-readout="${safeParamId}">${readout}</output>` +
        `</div>` +
        `</div>`
      );
    })
    .join("");

  return (
    `<div class="wam-generic-params" data-wam-generic-params="${safeInstId}" role="group" aria-label="Generic parameter controls">` +
    `<div class="wam-generic-params-title">Generic Parameter Controls</div>` +
    rows +
    `</div>`
  );
}

function renderCatalogSection(state: WamPanelState): string {
  const safeTrackId = esc(state.trackId);
  if (!state.catalog.length) {
    return (
      `<section class="wam-section wam-catalog" aria-label="Approved WAM 2.0 Catalog">` +
      `<h4 class="wam-section-title">Approved Local WAM 2.0 Catalog</h4>` +
      `<p class="wam-empty">No local WAM 2.0 modules are currently allowlisted.</p>` +
      `</section>`
    );
  }

  const cards = state.catalog
    .map((entry) => {
      const safeTypeId = esc(entry.typeId);
      const pills = entry.capabilities
        .map(
          (cap) =>
            `<span class="wam-cap-pill" data-wam-cap="${esc(cap)}">${esc(capabilityLabel(cap))}</span>`,
        )
        .join("");

      const addEffectDisabled = !entry.supportsEffect || state.runtimeSupported === false ? " disabled" : "";
      const useInstDisabled = !entry.supportsInstrument || state.audioTrack || state.runtimeSupported === false ? " disabled" : "";
      const descHtml = entry.description
        ? `<p class="wam-catalog-desc">${esc(entry.description)}</p>`
        : "";

      return (
        `<article class="wam-catalog-card" data-wam-catalog-item="${safeTypeId}">` +
        `<div class="wam-catalog-head">` +
        `<div class="wam-catalog-identity">` +
        `<span class="wam-catalog-name">${esc(entry.name)}</span>` +
        `<span class="wam-catalog-vendor">${esc(entry.vendor)}</span>` +
        `</div>` +
        `<div class="wam-catalog-meta">` +
        `<span class="wam-version-badge">v${esc(entry.version)}</span>` +
        `<span class="wam-license-badge">${esc(entry.license)}</span>` +
        `</div>` +
        `</div>` +
        descHtml +
        `<div class="wam-cap-row" aria-label="Capabilities">${pills}</div>` +
        `<div class="wam-catalog-actions">` +
        `<button type="button" class="wam-btn wam-btn-primary"${addEffectDisabled}` +
        ` data-wam-action="add-effect" data-wam-type-id="${safeTypeId}" data-track-id="${safeTrackId}">` +
        `Add as Track Effect` +
        `</button>` +
        `<button type="button" class="wam-btn wam-btn-secondary"${useInstDisabled}` +
        ` data-wam-action="use-instrument" data-wam-type-id="${safeTypeId}" data-track-id="${safeTrackId}">` +
        `${state.audioTrack ? "Select a note track for instruments" : state.wamInstrument ? "Replace Track Instrument" : "Use as Track Instrument"}` +
        `</button>` +
        `</div>` +
        `</article>`
      );
    })
    .join("");

  return (
    `<section class="wam-section wam-catalog" aria-label="Approved WAM 2.0 Catalog">` +
    `<h4 class="wam-section-title">Approved Local WAM 2.0 Catalog</h4>` +
    `<div class="wam-catalog-grid">${cards}</div>` +
    `</section>`
  );
}

function renderInstrumentCard(state: WamPanelState): string {
  const inst = state.wamInstrument;
  if (!inst) return "";

  const safeTrackId = esc(state.trackId);
  const safeInstId = esc(inst.instanceId);
  const safeTypeId = esc(inst.typeId);
  const isMissing = Boolean(inst.missing || inst.unallowlisted || inst.status === "unavailable");
  const isGuiOpen = Boolean(inst.guiOpen || state.activeGuiInstanceId === inst.instanceId);
  const canOpenGui = Boolean(inst.hasGui !== false && !isMissing && inst.status === "ready");
  const metaBits = [
    inst.vendor ? esc(inst.vendor) : "",
    inst.version ? `v${esc(inst.version)}` : "",
    `<code class="wam-type-id">${safeTypeId}</code>`,
  ]
    .filter(Boolean)
    .join(" · ");

  const missingWarning = isMissing
    ? `<div class="wam-warning-banner" role="alert" data-wam-missing-instrument="${safeInstId}">` +
      `<span aria-hidden="true">⚠</span> ` +
      `<strong>Instrument unavailable — NOT silently replaced.</strong> ` +
      `${esc(inst.errorMessage || "This module or its saved version is unavailable.")} ` +
      `Saved settings are preserved. Restore this version or detach the instrument to return to the track’s original sound.` +
      (inst.savedParamsJson
        ? `<details class="wam-saved-params"><summary>Preserved saved settings</summary><pre><code>${esc(inst.savedParamsJson)}</code></pre></details>`
        : "") +
      `</div>`
    : "";

  const errorBanner =
    inst.status === "failed" && inst.errorMessage
      ? `<div class="wam-error-banner" role="alert">` +
        `<span aria-hidden="true">✕</span> ` +
        `<span>Failed to initialize instrument: ${esc(inst.errorMessage)}</span>` +
        `</div>`
      : "";

  const retryBtn =
    inst.status === "failed"
      ? `<button type="button" class="wam-btn wam-btn-secondary"` +
        ` data-wam-action="retry-instrument" data-wam-instance="${safeInstId}" data-track-id="${safeTrackId}">` +
        `Retry` +
        `</button>`
      : "";

  const guiToggleBtn =
    `<button type="button" class="wam-btn wam-btn-secondary"${!canOpenGui && !isGuiOpen ? " disabled" : ""}` +
    ` aria-expanded="${isGuiOpen ? "true" : "false"}"` +
    ` data-wam-action="${isGuiOpen ? "close-gui" : "open-gui"}"` +
    ` data-wam-instance="${safeInstId}" data-wam-scope="instrument" data-track-id="${safeTrackId}">` +
    `${isGuiOpen ? "Close GUI" : "Open Native GUI"}` +
    `</button>`;

  const genericParams = renderGenericParams(
    state.trackId,
    inst.instanceId,
    "instrument",
    inst.parameters,
    isMissing || inst.status === "loading",
  );

  return (
    `<section class="wam-section wam-instrument-section" aria-label="Active WAM Instrument">` +
    `<h4 class="wam-section-title">Active WAM Instrument</h4>` +
    `<article class="wam-card wam-instrument-card${isMissing ? " is-unavailable" : ""}"` +
    ` data-wam-instrument-card="${safeInstId}" data-wam-type-id="${safeTypeId}">` +
    `<div class="wam-card-head">` +
    `<div class="wam-card-title-group">` +
    `<span class="wam-card-title">${esc(inst.name)}</span>` +
    `<span class="wam-card-meta">${metaBits}</span>` +
    `</div>` +
    renderStatusPill(inst.status) +
    `</div>` +
    missingWarning +
    errorBanner +
    `<div class="wam-card-actions">` +
    retryBtn +
    guiToggleBtn +
    `<button type="button" class="wam-btn wam-btn-danger"` +
    ` data-wam-action="detach-instrument" data-wam-instance="${safeInstId}" data-track-id="${safeTrackId}">` +
    `Detach Instrument` +
    `</button>` +
    `</div>` +
    genericParams +
    `</article>` +
    `</section>`
  );
}

function renderEffectSlots(state: WamPanelState): string {
  const safeTrackId = esc(state.trackId);
  const countLabel =
    typeof state.maxSlots === "number"
      ? `${state.effectSlots.length} / ${state.maxSlots}`
      : String(state.effectSlots.length);

  if (!state.effectSlots.length) {
    return (
      `<section class="wam-section wam-effects-section" aria-label="Active WAM Effect Slots">` +
      `<h4 class="wam-section-title">Active WAM Effect Slots <span class="wam-count-badge">${esc(countLabel)}</span></h4>` +
      `<p class="wam-empty">No WAM 2.0 effect slots on this track yet. Choose an approved module above to insert one.</p>` +
      `</section>`
    );
  }

  const slotCards = state.effectSlots
    .map((slot, idx) => {
      const safeInstId = esc(slot.instanceId);
      const safeTypeId = esc(slot.typeId);
      const displayName = slot.label ? `${slot.name} (${slot.label})` : slot.name;
      const isMissing = Boolean(slot.missing || slot.unallowlisted || slot.status === "unavailable");
      const isGuiOpen = Boolean(slot.guiOpen || state.activeGuiInstanceId === slot.instanceId);
      const canOpenGui = Boolean(slot.hasGui !== false && !isMissing && slot.status === "ready");
      const metaBits = [
        `Slot ${idx + 1}`,
        slot.vendor ? esc(slot.vendor) : "",
        slot.version ? `v${esc(slot.version)}` : "",
        `<code class="wam-type-id">${safeTypeId}</code>`,
      ]
        .filter(Boolean)
        .join(" · ");

      const missingWarning = isMissing
        ? `<div class="wam-warning-banner" role="alert" data-wam-missing-effect="${safeInstId}">` +
          `<span aria-hidden="true">⚠</span> ` +
          `<strong>Effect module unavailable.</strong> ` +
          `${esc(slot.errorMessage || "This module or its saved version is unavailable.")} ` +
          `Its saved parameters are preserved intact. You can explicitly <strong>Bypass</strong> or <strong>Remove</strong> this slot.` +
          (slot.savedParamsJson
            ? `<details class="wam-saved-params"><summary>Preserved saved settings</summary><pre><code>${esc(slot.savedParamsJson)}</code></pre></details>`
            : "") +
          `</div>`
        : "";

      const errorBanner =
        slot.status === "failed" && slot.errorMessage
          ? `<div class="wam-error-banner" role="alert">` +
            `<span aria-hidden="true">✕</span> ` +
            `<span>Failed to load effect: ${esc(slot.errorMessage)}</span>` +
            `</div>`
          : "";

      const retryBtn =
        slot.status === "failed"
          ? `<button type="button" class="wam-btn wam-btn-secondary"` +
            ` data-wam-action="retry-effect" data-wam-instance="${safeInstId}" data-track-id="${safeTrackId}">` +
            `Retry` +
            `</button>`
          : "";

      const bypassBtn =
        `<button type="button" class="wam-btn amp-bypass-btn${slot.bypass ? " is-bypassed" : ""}"` +
        ` aria-pressed="${slot.bypass ? "true" : "false"}"` +
        ` data-wam-action="toggle-bypass" data-wam-instance="${safeInstId}" data-track-id="${safeTrackId}">` +
        `${slot.bypass ? "Bypassed" : "Bypass"}` +
        `</button>`;

      const guiToggleBtn =
        `<button type="button" class="wam-btn wam-btn-secondary"${!canOpenGui && !isGuiOpen ? " disabled" : ""}` +
        ` aria-expanded="${isGuiOpen ? "true" : "false"}"` +
        ` data-wam-action="${isGuiOpen ? "close-gui" : "open-gui"}"` +
        ` data-wam-instance="${safeInstId}" data-wam-scope="effect" data-track-id="${safeTrackId}">` +
        `${isGuiOpen ? "Close GUI" : "Open Native GUI"}` +
        `</button>`;

      const genericParams = renderGenericParams(
        state.trackId,
        slot.instanceId,
        "effect",
        slot.parameters,
        isMissing || slot.status === "loading",
      );

      return (
        `<article class="wam-card wam-effect-card${slot.bypass ? " is-bypassed" : ""}${isMissing ? " is-unavailable" : ""}"` +
        ` data-wam-effect-slot="${safeInstId}" data-wam-type-id="${safeTypeId}">` +
        `<div class="wam-card-head">` +
        `<div class="wam-card-title-group">` +
        `<span class="wam-card-title">${esc(displayName)}</span>` +
        `<span class="wam-card-meta">${metaBits}</span>` +
        `</div>` +
        renderStatusPill(slot.status) +
        `</div>` +
        missingWarning +
        errorBanner +
        `<div class="wam-card-actions">` +
        bypassBtn +
        retryBtn +
        guiToggleBtn +
        `<button type="button" class="wam-btn wam-btn-danger"` +
        ` data-wam-action="remove-effect" data-wam-instance="${safeInstId}" data-track-id="${safeTrackId}">` +
        `Remove` +
        `</button>` +
        `</div>` +
        genericParams +
        `</article>`
      );
    })
    .join("");

  return (
    `<section class="wam-section wam-effects-section" aria-label="Active WAM Effect Slots">` +
    `<h4 class="wam-section-title">Active WAM Effect Slots <span class="wam-count-badge">${esc(countLabel)}</span></h4>` +
    `<div class="wam-effects-list">${slotCards}</div>` +
    `</section>`
  );
}

function renderGuiHostContainer(state: WamPanelState): string {
  const instId = state.activeGuiInstanceId;
  if (!instId) return "";
  const safeInstId = esc(instId);
  const safeTrackId = esc(state.trackId);
  const guiTitle = state.activeGuiName ? `${state.activeGuiName} native GUI` : `WAM GUI (${instId})`;
  const errorNotice = state.guiError
    ? `<div class="wam-warning-banner" role="alert">` +
      `<span aria-hidden="true">⚠</span> ` +
      `<span>${esc(state.guiError)} Generic parameter controls remain available above.</span>` +
      `</div>`
    : "";

  return (
    `<section class="wam-gui-mount-shell" role="region" aria-label="${esc(guiTitle)}"` +
    ` data-wam-gui-shell="${safeInstId}">` +
    `<div class="wam-gui-mount-bar">` +
    `<span class="wam-gui-mount-title">${esc(guiTitle)}</span>` +
    `<button type="button" class="wam-btn wam-btn-secondary"` +
    ` data-wam-action="close-gui" data-wam-instance="${safeInstId}" data-track-id="${safeTrackId}">` +
    `Close GUI (Esc)` +
    `</button>` +
    `</div>` +
    errorNotice +
    `<div class="wam-gui-host" data-wam-gui-host="${safeInstId}" tabindex="-1"` +
    ` role="region" aria-label="${esc(guiTitle)}">${state.guiError ? "" : "Loading editor…"}</div>` +
    `</section>`
  );
}

function renderOfflinePolicyNotice(state: WamPanelState): string {
  const activeItems: Array<{ name: string; offlineCapable: boolean }> = [];
  if (state.wamInstrument && !state.wamInstrument.missing && !state.wamInstrument.unallowlisted) {
    activeItems.push({
      name: state.wamInstrument.name,
      offlineCapable: state.wamInstrument.offlineCapable !== false,
    });
  }
  for (const slot of state.effectSlots) {
    if (!slot.bypass && !slot.missing && !slot.unallowlisted) {
      activeItems.push({
        name: slot.name,
        offlineCapable: slot.offlineCapable !== false,
      });
    }
  }

  const unsupported = activeItems.filter((item) => !item.offlineCapable);
  const hasMissingActive =
    Boolean(state.wamInstrument && (state.wamInstrument.missing || state.wamInstrument.unallowlisted)) ||
    state.effectSlots.some((s) => !s.bypass && (s.missing || s.unallowlisted));

  if (state.blockOfflineExport || unsupported.length > 0 || hasMissingActive) {
    const names = unsupported.map((u) => u.name).join(", ");
    const reason = names
      ? `Active module(s) (${esc(names)}) cannot render deterministically offline.`
      : `An active WAM module on this track is unavailable for offline rendering.`;
    return (
      `<aside class="wam-export-notice is-blocked" role="note" data-wam-export-policy="blocked">` +
      `<strong>Offline Export Blocked:</strong> ${reason} ` +
      `Bypass or remove affected effects. For instruments, restore the module or explicitly detach it before exporting.` +
      `</aside>`
    );
  }

  return (
    `<aside class="wam-export-notice is-supported" role="note" data-wam-export-policy="supported">` +
    `<strong>Offline Export Ready:</strong> No known WAM restrictions on this track. Export checks device availability again before rendering.` +
    `</aside>`
  );
}

export function renderWamSuiteHtml(state: WamPanelState): string {
  const safeTrackId = esc(state.trackId);
  const trackHeading = state.trackName ? ` — ${esc(state.trackName)}` : "";
  const runtimeBanner =
    state.runtimeSupported === false
      ? `<div class="wam-warning-banner" role="alert" data-wam-runtime-unsupported="true">` +
        `<span aria-hidden="true">⚠</span> ` +
        `<strong>Web Audio Modules unavailable in this browser.</strong> ` +
        `${esc(state.runtimeUnsupportedReason || "AudioWorklet support is required to run WAM 2.0 modules.")} ` +
        `Existing song settings remain preserved.` +
        `</div>`
      : "";

  return (
    `<div class="wam-suite" data-wam-suite="${safeTrackId}">` +
    `<header class="wam-header">` +
    `<h3 class="wam-title">Web Audio Modules (WAM 2.0)${trackHeading}</h3>` +
    `<p class="wam-security-banner">` +
    `Only reviewed local modules run here. Songs and presets cannot add code. Desktop VST3, AU and CLAP files are unsupported.` +
    `</p>` +
    `</header>` +
    runtimeBanner +
    renderCatalogSection(state) +
    renderInstrumentCard(state) +
    (state.stripBypassed ? `<div class="wam-warning-banner" role="status">Track effects are bypassed. Enable the rack to hear inserts.</div>` : "") +
    renderEffectSlots(state) +
    renderGuiHostContainer(state) +
    renderOfflinePolicyNotice(state) +
    `</div>`
  );
}

/**
 * Browser-side controller for mounting, focusing, and cleanly destroying native
 * WAM 2.0 Web Component GUIs (`createGui()` / `destroyGui()`).
 */
export class WamGuiMountController {
  private readonly mounted = new Map<string, MountedWamGui>();
  private readonly pending = new Map<string, { container: HTMLElement }>();

  private destroy(processor: WamGuiProcessorLike, gui: Element): void {
    try {
      void Promise.resolve(processor.destroyGui?.(gui)).catch(() => {});
    } catch {
      // Third-party teardown must not prevent host cleanup.
    }
  }

  isMounted(instanceId: string): boolean {
    return this.mounted.has(instanceId);
  }

  getMountedIds(): string[] {
    return Array.from(this.mounted.keys());
  }

  async openGui(
    instanceId: string,
    containerEl: HTMLElement,
    processor: WamGuiProcessorLike,
    triggerEl?: HTMLElement | null,
    onClose?: () => void,
  ): Promise<{ ok: boolean; error?: string }> {
    this.closeGui(instanceId);
    const request = { container: containerEl };
    this.pending.set(instanceId, request);
    let guiEl: Element | null | undefined;
    try {
      guiEl = await processor.createGui();
      if (this.pending.get(instanceId) !== request) {
        if (guiEl) this.destroy(processor, guiEl);
        return { ok: false };
      }
      containerEl = request.container;
      if (!guiEl) {
        containerEl.textContent = "Native GUI unavailable for this module. Use the generic parameter controls above.";
        return { ok: false, error: "Module returned no GUI element." };
      }

      containerEl.textContent = "";
      containerEl.appendChild(guiEl);

      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          this.closeGui(instanceId);
        }
      };
      containerEl.addEventListener("keydown", onKeyDown);

      this.mounted.set(instanceId, {
        instanceId,
        containerEl,
        guiEl,
        processor,
        triggerEl: triggerEl ?? null,
        onKeyDown,
        onClose,
      });

      if (typeof containerEl.focus === "function") {
        containerEl.focus();
      }
      return { ok: true };
    } catch (err) {
      if (this.pending.get(instanceId) !== request) return { ok: false };
      if (guiEl) this.destroy(processor, guiEl);
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: msg };
    } finally {
      if (this.pending.get(instanceId) === request) this.pending.delete(instanceId);
    }
  }

  closeGui(instanceId: string): void {
    this.pending.delete(instanceId);
    const entry = this.mounted.get(instanceId);
    if (!entry) return;
    this.mounted.delete(instanceId);

    entry.containerEl.removeEventListener("keydown", entry.onKeyDown);
    this.destroy(entry.processor, entry.guiEl);
    try {
      if (entry.guiEl.parentNode === entry.containerEl) {
        entry.containerEl.removeChild(entry.guiEl);
      }
    } catch {
      // Ignore DOM detach errors.
    }
    if (entry.triggerEl && entry.triggerEl.isConnected && typeof entry.triggerEl.focus === "function") {
      entry.triggerEl.focus();
    }
    entry.onClose?.();
  }

  reattach(instanceId: string, newContainerEl: HTMLElement): boolean {
    const request = this.pending.get(instanceId);
    if (request) {
      request.container = newContainerEl;
      return true;
    }
    const entry = this.mounted.get(instanceId);
    if (!entry) return false;
    if (entry.containerEl === newContainerEl && entry.guiEl.parentNode === newContainerEl) {
      return true;
    }
    try {
      entry.containerEl.removeEventListener("keydown", entry.onKeyDown);
    } catch {
      // Ignore detach errors on stale container
    }
    newContainerEl.textContent = "";
    newContainerEl.appendChild(entry.guiEl);
    newContainerEl.addEventListener("keydown", entry.onKeyDown);
    entry.containerEl = newContainerEl;
    return true;
  }

  closeAll(): void {
    this.pending.clear();
    for (const id of Array.from(this.mounted.keys())) {
      this.closeGui(id);
    }
  }
}
