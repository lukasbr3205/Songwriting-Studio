/**
 * Public entry point for Pocket Rehearsal's browser plugin architecture (Wave 01).
 * Registers built-in device definitions on defaultPluginRegistry once.
 */

import { GAIN_DEVICE_DEFINITION } from "./gainDevice.ts";
import { LEGACY_CHANNEL_STRIP_DEFINITION } from "./legacyBridge.ts";
import { defaultPluginRegistry } from "./registry.ts";

if (!defaultPluginRegistry.has(GAIN_DEVICE_DEFINITION.typeId)) {
  defaultPluginRegistry.register(GAIN_DEVICE_DEFINITION);
}
if (!defaultPluginRegistry.has(LEGACY_CHANNEL_STRIP_DEFINITION.typeId)) {
  defaultPluginRegistry.register(LEGACY_CHANNEL_STRIP_DEFINITION);
}

export * from "./types.ts";
export * from "./registry.ts";
export * from "./gainDevice.ts";
export * from "./chainHost.ts";
export * from "./legacyBridge.ts";
