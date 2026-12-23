/**
 * Public entry point for Pocket Rehearsal's browser plugin architecture (Waves 01–06).
 * Registers built-in device definitions on defaultPluginRegistry once.
 */

import { DELAY_DEVICE_DEFINITION } from "./delayDevice.ts";
import { DRIVE_DEVICE_DEFINITION } from "./driveDevice.ts";
import { GAIN_DEVICE_DEFINITION } from "./gainDevice.ts";
import { LEGACY_CHANNEL_STRIP_DEFINITION } from "./legacyBridge.ts";
import { WAVE05_PEDAL_DEFINITIONS } from "./pedalDevices.ts";
import { WAVE06_EQ_DEFINITIONS } from "./eqDevices.ts";
import { WAVE06_MIX_DEFINITIONS } from "./mixDevices.ts";
import { defaultPluginRegistry } from "./registry.ts";

for (const def of [
  GAIN_DEVICE_DEFINITION,
  DRIVE_DEVICE_DEFINITION,
  DELAY_DEVICE_DEFINITION,
  LEGACY_CHANNEL_STRIP_DEFINITION,
  ...WAVE05_PEDAL_DEFINITIONS,
  ...WAVE06_EQ_DEFINITIONS,
  ...WAVE06_MIX_DEFINITIONS,
]) {
  if (!defaultPluginRegistry.has(def.typeId)) {
    defaultPluginRegistry.register(def);
  }
}

export * from "./types.ts";
export * from "./registry.ts";
export * from "./budget.ts";
export * from "./gainDevice.ts";
export * from "./driveDevice.ts";
export * from "./delayDevice.ts";
export * from "./chainHost.ts";
export * from "./legacyBridge.ts";

export * from "./pedalDevices.ts";
export * from "./eqDevices.ts";
export * from "./mixDevices.ts";
