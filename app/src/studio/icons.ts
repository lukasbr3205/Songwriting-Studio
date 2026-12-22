// Original unified SVG icon family for Pocket Rehearsal (shared 20x20 optical grid, 1.75px stroke).
// Decorative glyphs always carry aria-hidden="true", focusable="false", and pointer-events="none"
// so they never enter accessible names or swallow delegated button clicks.

const paths: Record<string, string> = {
  // Navigation & workspace
  studio: "M2.5 3.5h15v3.2h-15zM2.5 9.2h8.5v2.6h-8.5zM7.5 14.2h10v2.6h-10z",
  learn: "M2 7.8 10 3.8l8 4-8 4zM4.5 9.5v4.6q5.5 3.8 11 0V9.5M18 7.8v6.2",
  book: "M3.5 2.8h13v14.4h-13zM6.8 2.8v14.4M9.8 6.8h4.2M9.8 10.2h4.2",
  folder: "M2.2 5.2h6.3l1.6 1.6h7.7v9.2H2.2zM2.2 9.2h15.6",
  save: "M3.5 2.8h10.5l2.8 2.8v11.6H3.5zM6.8 2.8v4.8h6.4V2.8M6.8 17.2v-5.6h6.4v5.6",
  browser: "M2.8 4h14.4v12H2.8zM7.4 4v12M10 7.8h4.4M10 11.4h4.4",
  mixer: "M5 3.2v13.6M10 3.2v13.6M15 3.2v13.6M3 7h4M8 12.6h4M13 8.4h4",

  // Transport & editing
  play: "M6.2 4.2 15.8 10l-9.6 5.8z",
  pause: "M5.5 4.2h3.1v11.6H5.5zM11.4 4.2h3.1v11.6h-3.1z",
  stop: "M4.8 4.8h10.4v10.4H4.8z",
  record: "M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12z",
  loop: "M3.2 9.6V7.8a2.8 2.8 0 0 1 2.8-2.8h9.8l-2.3-2.2M15.8 5l-2.3 2.2M16.8 10.4v1.8a2.8 2.8 0 0 1-2.8 2.8H4.2l2.3 2.2M4.2 15l2.3-2.2",
  click: "M4.2 17.2 8 3.2h4l3.8 14zM5.6 13.6h8.8M10 13.6 15.4 5.4",
  undo: "M7.2 5.2 3.2 9.2l4 4M3.5 9.2h8a5 5 0 0 1 5 5v1.4",
  redo: "M12.8 5.2 16.8 9.2l-4 4M16.5 9.2h-8a5 5 0 0 0-5 5v1.4",
  "add-track": "M2.8 5.4h8.4M2.8 9.8h6M2.8 14.2h6M14.4 9.2v6M11.4 12.2h6",
  split: "M10 2.6v14.8M6.2 7.4H3v5.2h3.2M13.8 7.4H17v5.2h-3.2",
  fit: "M3 7.4V3.8h3.6M17 7.4V3.8h-3.6M3 12.6v3.6h3.6M17 12.6v3.6h-3.6M7 10h6",
  more: "M4.5 10a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 0 0-2.7 0zM8.65 10a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 0 0-2.7 0zM12.8 10a1.35 1.35 0 1 0 2.7 0 1.35 1.35 0 0 0-2.7 0z",

  import: "M10 13V2m-4 4 4-4 4 4M3 12v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4",
  pin: "m6 3 8 0-1 7 3 3H4l3-3zM10 13v5",
  // Utility & micro-controls
  close: "M5.2 5.2l9.6 9.6M14.8 5.2l-9.6 9.6",
  "chevron-down": "M5.5 7.8 10 12.3l4.5-4.5",
  "chevron-left": "M12.2 4.8 6.8 10l5.4 5.2",
  "chevron-right": "M7.8 4.8 13.2 10l-5.4 5.2",
  "arrow-up": "M10 15.8V4.5M5.8 8.7 10 4.5l4.2 4.2",
  "arrow-down": "M10 4.2v11.3M5.8 11.3 10 15.5l4.2-4.2",
  search: "M9.2 3.8a5.4 5.4 0 1 0 0 10.8 5.4 5.4 0 0 0 0-10.8zM16.5 16.5l-3.4-3.4",
  "zoom-in": "M9 3.8a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4zM9 6.8v4.4M6.8 9h4.4M16.4 16.4l-3.4-3.4",
  "zoom-out": "M9 3.8a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4zM6.8 9h4.4M16.4 16.4l-3.4-3.4",
  check: "M4.2 10.6 8 14.4l7.8-8.2",
  help: "M7.4 7.4a2.6 2.6 0 1 1 4.1 2.1c-.9.6-1.5 1.1-1.5 2.2M10 14.8v.1M10 2.8a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4z",
  external: "M11.5 3.8h4.7v4.7M16.2 3.8 9.2 10.8M14.5 12.2v3a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5h3",

  // Track instruments
  pad: "M2.5 10q3.5-9.5 7.5 0t7.5 0M2.5 14.2q3.5-9.5 7.5 0t7.5 0",
  piano: "M2.2 4.5h15.6v11H2.2zM6.2 4.5v6.4M8.8 4.5v6.4M12.6 4.5v6.4M15.2 4.5v6.4",
  guitar: "M15.2 3.2l1.6 1.6-1.2 1.2-1.6-1.6zM14.4 5.6l-3.8 3.8M9.8 8.6c-1.1-.3-2.3 0-3 .9-.6.7-.7 1.6-.4 2.4-.7.3-1.3.8-1.7 1.5-.9 1.5-.4 3.5 1.1 4.4 1.5.9 3.5.4 4.4-1.1.4-.7.6-1.5.5-2.2.8-.2 1.6-.6 2.1-1.4.6-1 .5-2.2-.2-3.1M9.2 13.6a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0",
  drums: "M2.8 9.2q7.2-3.2 14.4 0v6.2q-7.2 3.2-14.4 0zM2.8 9.2q7.2 4 14.4 0M7.6 6L3.6 2.2m8.8 3.8 4-3.8",
  bass: "M3.5 12.5q0-3.2 3.2-3.2l2.4-2.4 4 4-2.4 2.4q0 4-4 4t-3.2-4.8zM9.2 11.6l8-8m-2.4 0 2.4 2.4",
  audio: "M2.8 8.2v3.6m3.6-6.2v8.8M10 3v14m3.6-10.8v7.6m3.6-5.8v4",
};

const FILLED_ICONS = new Set(["play", "pause", "stop", "record", "more"]);

export function icon(name: string, size = 18): string {
  const filled = FILLED_ICONS.has(name);
  return (
    `<svg class="pr-icon" aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 20 20" fill="${
      filled ? "currentColor" : "none"
    }" stroke="${filled && name === "more" ? "none" : "currentColor"}" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" style="pointer-events:none"><path d="${
      paths[name] ?? paths.audio
    }"/></svg>`
  );
}
