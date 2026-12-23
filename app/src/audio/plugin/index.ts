/**
 * Public entry point for Pocket Rehearsal's browser plugin architecture (Waves 01–03).
 * Registers built-in device definitions on defaultPluginRegistry once.
 */

import { DELAY_DEVICE_DEFINITION } from "./delayDevice.ts";
import { DRIVE_DEVICE_DEFINITION } from "./driveDevice.ts";
import { GAIN_DEVICE_DEFINITION } from "./gainDevice.ts";
import { LEGACY_CHANNEL_STRIP_DEFINITION } from "./legacyBridge.ts";
import { defaultPluginRegistry } from "./registry.ts";

for (const def of [
  GAIN_DEVICE_DEFINITION,
  DRIVE_DEVICE_DEFINITION,
  DELAY_DEVICE_DEFINITION,
  LEGACY_CHANNEL_STRIP_DEFINITION,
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
