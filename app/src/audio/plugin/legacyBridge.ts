/**
 * Legacy metadata bridge ("pocket.legacy.channel-strip").
 *
 * Consolidates parameter descriptors for the existing legacy Effects strip
 * (app/src/audio/plugins.ts + app/src/audio/ampRack.ts) with explicit
 * valueDomain ("percent" vs "normalized" vs "physical"), while preserving
 * 100% of existing imports and ensuring legacy FX ownership stays strictly
 * with track.fx (buildPluginChain) so legacy drive/comp/EQ NEVER run twice.
 */

import { PLUGIN_DEFINITIONS } from "../plugins.ts";
import { createPlaceholderProcessor } from "./registry.ts";
import type { DeviceDefinition, ParameterDescriptor } from "./types.ts";

export const LEGACY_CHANNEL_STRIP_TYPE_ID = "pocket.legacy.channel-strip" as const;

function domainForLegacyUnit(unit: string): "percent" | "physical" {
  return unit === "%" ? "percent" : "physical";
}

function unitForLegacyParam(unit: string): ParameterDescriptor["unit"] {
  if (unit === "Hz" || unit === "dB" || unit === "%") return unit;
  return "";
}

/**
 * Canonical ParameterDescriptor view over the 9 core legacy channel-strip parameters
 * defined in app/src/audio/plugins.ts, making percent (0..100) vs physical (Hz/dB) explicit.
 */
export const LEGACY_CHANNEL_STRIP_PARAMETERS: readonly ParameterDescriptor[] =
  PLUGIN_DEFINITIONS.map((def) => ({
    id: def.key,
    label: def.label,
    type: "number" as const,
    unit: unitForLegacyParam(def.unit),
    valueDomain: domainForLegacyUnit(def.unit),
    min: def.min,
    max: def.max,
    step: def.step,
    defaultValue: def.defaultValue,
    scaling: def.unit === "Hz" ? ("log" as const) : def.unit === "dB" ? ("db" as const) : ("linear" as const),
    automatable: false,
    smoothingSeconds: 0.012,
    formatDisplay: (v) => {
      const n = typeof v === "number" && Number.isFinite(v) ? v : def.defaultValue;
      if (def.unit === "dB") return `${n > 0 ? "+" : ""}${n} dB`;
      if (def.unit === "Hz") return `${Math.round(n)} Hz`;
      if (def.unit === "%") return `${Math.round(n)}%`;
      return String(n);
    },
  }));

/**
 * Descriptive metadata entry for the legacy channel strip.
 * Actual DSP execution for legacy track.fx remains exclusively inside buildPluginChain()
 * so old projects sound bit-identical and legacy drive/compression never run twice.
 */
export const LEGACY_CHANNEL_STRIP_DEFINITION: DeviceDefinition = {
  typeId: LEGACY_CHANNEL_STRIP_TYPE_ID,
  name: "Legacy Channel Strip",
  shortName: "Legacy FX",
  version: 1,
  kind: "effect",
  category: "legacy",
  metadataOnly: true,
  vendor: "Pocket Rehearsal",
  channelLayouts: ["stereo"],
  capabilities: {
    syncFastPath: true,
    asyncPrepare: false,
    offlineCapable: true,
    liveInputSafe: true,
    automatable: false,
    reportsLatency: true,
    reportsTail: false,
    supportsMidi: false,
  },
  parameters: LEGACY_CHANNEL_STRIP_PARAMETERS,
  createProcessor: (host, initial) =>
    createPlaceholderProcessor(
      host,
      initial,
      "Legacy channel strip is owned by track.fx (buildPluginChain) to prevent double-processing.",
    ),
};
