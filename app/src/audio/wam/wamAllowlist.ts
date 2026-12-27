/**
 * WAM 2.x allowlist, SDK pinning metadata, strict relative URL resolver,
 * and saved-parameter validator for Pocket Rehearsal (Wave 10).
 *
 * Security model:
 * - Only locally vendored, license-audited, commit-pinned WAM 2.x modules
 *   listed in WAM_ALLOWLIST may ever be loaded.
 * - No external CDN URLs, data/blob/javascript URLs, protocol-relative URLs,
 *   or parent-directory traversal are permitted.
 */

export type WamPluginKind = "effect" | "instrument";

export type WamParamPrimitive = number | boolean | string;

export interface WamAllowlistEntry {
  readonly typeId: string;
  readonly wamIdentifier: string;
  readonly name: string;
  readonly vendor: string;
  readonly version: string;
  readonly apiVersion: string;
  readonly kind: WamPluginKind;
  readonly supportsEffect: boolean;
  readonly supportsInstrument: boolean;
  readonly supportsMidi: boolean;
  readonly supportsAutomation: boolean;
  readonly supportsGui: boolean;
  readonly offlineCapable: boolean;
  readonly liveInputSafe: boolean;
  readonly license: string;
  readonly originUrl: string;
  readonly pinnedCommit: string;
  readonly entryRelativePath: string;
  readonly descriptorRelativePath: string;
  readonly defaultParams: Record<string, WamParamPrimitive>;
}

export interface WamSdkInfo {
  readonly name: string;
  readonly version: string;
  readonly apiPackage: string;
  readonly apiVersion: string;
  readonly license: string;
  readonly sdkRelativePath: string;
}

export interface WamSavedParamsValidationResult {
  params: Record<string, WamParamPrimitive>;
  issues: string[];
}

export const WAM_TYPE_ID_PATTERN = /^[a-z0-9]+(?:\.[a-z0-9-]+){2,}$/;

// Project parameter schema, independent of the vendor and SDK releases.
export const WAM_STATE_VERSION = 1;
export const WAM_MAX_PARAM_KEYS = 128;
export const WAM_MAX_PARAM_BYTES = 32_768;
export const WAM_MAX_PARAM_STRING_LENGTH = 2_048;

const FORBIDDEN_PARAM_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const URL_SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;

export const WAM_SDK_INFO: WamSdkInfo = Object.freeze({
  name: "@webaudiomodules/sdk",
  version: "0.0.12",
  apiPackage: "@webaudiomodules/api",
  apiVersion: "2.0.0-alpha.6",
  license: "MIT",
  sdkRelativePath: "wam/sdk/index.js",
});

/**
 * Vendored WAM 2.x modules explicitly approved for execution.
 *
 * `wam.webaudiomodules.example-template`:
 *   MIT License. The local GUI uses standard HTML controls.
 *   Dual-capable AudioWorklet effect (`bypass`, `gain` 0..2 default 1) and
 *   MIDI synth with `wam-midi`, `wam-automation`, and GUI support.
 */
export const WAM_ALLOWLIST: readonly WamAllowlistEntry[] = Object.freeze([
  Object.freeze({
    typeId: "wam.webaudiomodules.example-template",
    wamIdentifier: "com.webaudiomodules.wam-examples.template",
    name: "WAM Example Template",
    vendor: "WebAudioModule",
    version: "1.0.0",
    apiVersion: "2.0.0",
    kind: "effect" as const,
    supportsEffect: true,
    supportsInstrument: true,
    supportsMidi: true,
    supportsAutomation: true,
    supportsGui: true,
    offlineCapable: true,
    liveInputSafe: false,
    license: "MIT",
    originUrl: "https://github.com/webaudiomodules/wam-examples",
    pinnedCommit: "2179e50cf7bbc1f038a6e423651d9915505621f8",
    entryRelativePath: "wam/modules/wam-example-template/index.js",
    descriptorRelativePath: "wam/modules/wam-example-template/descriptor.json",
    defaultParams: Object.freeze({
      bypass: false,
      gain: 1,
    }) as Record<string, WamParamPrimitive>,
  }),
]);

const ALLOWLIST_BY_TYPE_ID = new Map<string, WamAllowlistEntry>(
  WAM_ALLOWLIST.map((entry) => [entry.typeId, entry]),
);

/** Returns true if `typeId` is in the `wam.` plugin namespace. */
export function isWamTypeId(typeId: string): boolean {
  return typeof typeId === "string" && typeId.startsWith("wam.");
}

/** Resolves an allowlisted WAM entry by `typeId`, or `null` if not permitted. */
export function resolveAllowlistedWam(typeId: string, stateVersion = WAM_STATE_VERSION): WamAllowlistEntry | null {
  if (stateVersion !== WAM_STATE_VERSION) return null;
  if (typeof typeId !== "string" || !WAM_TYPE_ID_PATTERN.test(typeId)) {
    return null;
  }
  return ALLOWLIST_BY_TYPE_ID.get(typeId) ?? null;
}

/** Returns true only if `typeId` matches a pinned entry in `WAM_ALLOWLIST`. */
export function isAllowlistedWamType(typeId: string, stateVersion?: number): boolean {
  return resolveAllowlistedWam(typeId, stateVersion) !== null;
}

function assertSafeRelativeWamPath(relativePath: string): string {
  if (typeof relativePath !== "string") {
    throw new Error("WAM path must be a string.");
  }
  const trimmed = relativePath.trim();
  if (trimmed.length === 0) {
    throw new Error("WAM path must not be empty.");
  }
  if (CONTROL_CHAR_PATTERN.test(trimmed)) {
    throw new Error("WAM path must not contain control characters.");
  }
  if (trimmed.includes("\\")) {
    throw new Error("WAM path must not contain backslashes.");
  }
  if (trimmed.startsWith("//")) {
    throw new Error("WAM path must not be protocol-relative.");
  }
  if (trimmed.startsWith("/")) {
    throw new Error("WAM path must be relative, not root-absolute.");
  }
  if (URL_SCHEME_PATTERN.test(trimmed)) {
    throw new Error(`WAM path must not include a URL scheme: ${trimmed}`);
  }
  if (trimmed.includes("?") || trimmed.includes("#")) {
    throw new Error("WAM path must not contain query strings or fragments.");
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    throw new Error("WAM path contains invalid percent-encoding.");
  }

  if (
    CONTROL_CHAR_PATTERN.test(decoded) ||
    decoded.includes("\\") ||
    decoded.startsWith("//") ||
    decoded.startsWith("/") ||
    URL_SCHEME_PATTERN.test(decoded) ||
    decoded.includes("?") ||
    decoded.includes("#")
  ) {
    throw new Error("WAM path contains forbidden syntax after decoding.");
  }

  const segments = trimmed.split("/");
  const decodedSegments = decoded.split("/");
  for (const segment of [...segments, ...decodedSegments]) {
    if (segment.length === 0 || segment === "." || segment === "..") {
      throw new Error(`WAM path contains disallowed segment "${segment}".`);
    }
  }

  return segments.join("/");
}

/**
 * Resolves a strictly validated app-relative WAM asset path against `baseUrl`
 * (or `globalThis.location.href` when running in a browser without an explicit
 * `baseUrl`). Rejects absolute URLs, schemes (`http:`, `https:`, `data:`,
 * `blob:`, `javascript:`, etc.), protocol-relative URLs, backslashes, and any
 * `..` path traversal.
 */
export function resolveRelativeWamUrl(relativePath: string, baseUrl?: string): string {
  const safePath = assertSafeRelativeWamPath(relativePath);

  const maybeLocation = (globalThis as { location?: { href?: unknown } }).location;
  const effectiveBase =
    baseUrl ??
    (typeof maybeLocation?.href === "string" ? maybeLocation.href : undefined);

  if (!effectiveBase) {
    return `./${safePath}`;
  }

  const parsedBase = new URL(effectiveBase);
  if (parsedBase.protocol !== "http:" && parsedBase.protocol !== "https:") {
    throw new Error(`Unsupported WAM base URL protocol: ${parsedBase.protocol}`);
  }

  if (typeof maybeLocation?.href === "string" && parsedBase.origin !== new URL(maybeLocation.href).origin) {
    throw new Error("WAM modules must use the application origin.");
  }
  if (!parsedBase.pathname.endsWith("/")) {
    const lastSlash = parsedBase.pathname.lastIndexOf("/");
    parsedBase.pathname = lastSlash >= 0 ? parsedBase.pathname.slice(0, lastSlash + 1) : "/";
  }
  parsedBase.search = "";
  parsedBase.hash = "";

  const resolved = new URL(safePath, parsedBase);
  if (resolved.origin !== parsedBase.origin) {
    throw new Error("Resolved WAM URL escaped the base origin.");
  }
  if (!resolved.pathname.startsWith(parsedBase.pathname)) {
    throw new Error("Resolved WAM URL escaped the base directory.");
  }
  return resolved.href;
}

function measureUtf8Bytes(text: string): number {
  if (typeof TextEncoder === "function") {
    return new TextEncoder().encode(text).byteLength;
  }
  let bytes = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Validates and sanitizes persisted WAM parameter maps from songs, presets,
 * or dropped/imported files. Enforces max 128 keys, max 32,768 UTF-8 bytes,
 * finite numbers, booleans, and bounded strings.
 */
export function validateWamSavedParams(raw: unknown): WamSavedParamsValidationResult {
  const params: Record<string, WamParamPrimitive> = {};
  const issues: string[] = [];

  if (!isPlainRecord(raw)) {
    issues.push("Saved WAM params must be a plain object.");
    return { params, issues };
  }

  const keys = Object.keys(raw);
  if (keys.length > WAM_MAX_PARAM_KEYS) {
    issues.push(
      `Saved WAM params exceed maximum key count (${keys.length} > ${WAM_MAX_PARAM_KEYS}); extra keys were ignored.`,
    );
  }

  let acceptedCount = 0;
  for (const key of keys) {
    if (acceptedCount >= WAM_MAX_PARAM_KEYS) {
      break;
    }
    if (key.length === 0 || key.length > 128) {
      issues.push(`Ignored WAM param key with invalid length: "${key.slice(0, 32)}".`);
      continue;
    }
    if (FORBIDDEN_PARAM_KEYS.has(key)) {
      issues.push(`Ignored forbidden WAM param key: "${key}".`);
      continue;
    }

    const value = raw[key];
    if (typeof value === "number") {
      if (!Number.isFinite(value)) {
        issues.push(`Ignored non-finite numeric WAM param "${key}".`);
        continue;
      }
      params[key] = value;
      acceptedCount += 1;
    } else if (typeof value === "boolean") {
      params[key] = value;
      acceptedCount += 1;
    } else if (typeof value === "string") {
      if (value.length > WAM_MAX_PARAM_STRING_LENGTH) {
        issues.push(
          `Ignored oversized string WAM param "${key}" (${value.length} > ${WAM_MAX_PARAM_STRING_LENGTH} chars).`,
        );
        continue;
      }
      params[key] = value;
      acceptedCount += 1;
    } else {
      issues.push(`Ignored unsupported value type for WAM param "${key}".`);
      continue;
    }

    const serializedBytes = measureUtf8Bytes(JSON.stringify(params));
    if (serializedBytes > WAM_MAX_PARAM_BYTES) {
      delete params[key];
      acceptedCount -= 1;
      issues.push(
        `Saved WAM params exceed maximum UTF-8 size (${WAM_MAX_PARAM_BYTES} bytes); stopped at key "${key}".`,
      );
      break;
    }
  }

  return { params, issues };
}
