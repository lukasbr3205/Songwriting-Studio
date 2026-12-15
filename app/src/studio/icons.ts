const paths: Record<string, string> = {
  studio: "M3 4h18v4H3zM3 11h10v3H3zM9 17h12v3H9z",
  learn: "M2 9l10-5 10 5-10 5zM5 11v6q7 5 14 0v-6M22 9v8",
  book: "M4 3h16v18H4zM8 3v18M12 8h5M12 12h5",
  folder: "M2 6h8l2 2h10v12H2zM2 11h20",
  save: "M4 3h13l4 4v14H3V3zM8 3v6h8V3M8 21v-7h8v7",
  stop: "M5 5h14v14H5z",
  play: "M6 4l13 8-13 8z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  record: "M12 4a8 8 0 1 0 .01 0z",
  loop: "M3 12V9q0-3 3-3h14l-3-3m3 3-3 3M21 12v3q0 3-3 3H4l3 3m-3-3 3-3",
  click: "M4 21l6-18h4l6 18zM11 17L21 6M6 17h12",
  undo: "M9 5l-6 6 6 6M3 11h11q7 0 7 8",
  redo: "M15 5l6 6-6 6m6-6H10q-7 0-7 8",
  pad: "M3 12q4-15 9 0t9 0M3 17q4-15 9 0t9 0",
  piano: "M2 5h20v14H2zM7 5v8M10 5v8M15 5v8M18 5v8",
  guitar: "M18.5 3.5l2 2-1.5 1.5-2-2zM17.5 6.5l-4.8 4.8M11.6 10.2c-1.4-.4-2.9 0-3.8 1.1-.7.9-.8 2-.5 3-.8.4-1.6 1-2.1 1.9-1.1 1.9-.5 4.4 1.4 5.5 1.9 1.1 4.4.5 5.5-1.4.5-.9.7-1.9.6-2.8 1-.2 2-.8 2.6-1.7.8-1.2.7-2.8-.2-3.9M10.9 16.4a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.6 0",
  drums: "M3 11q9-4 18 0v8q-9 4-18 0zM3 11q9 5 18 0M9 7l-5-5m10 5 5-5",
  bass: "M4 15q0-4 4-4l3-3 5 5-3 3q0 5-5 5t-4-6zM11 14L21 4m-3 0 3 3",
  audio: "M3 10v4m4-8v12m5-15v18m5-14v10m4-8v6",
  mixer: "M5 4v16M12 4v16M19 4v16M2 8h6m1 7h6m1-6h6",
};
export function icon(name: string) {
  return (
    '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="' +
    (["play", "pause", "stop", "record"].includes(name)
      ? "currentColor"
      : "none") +
    '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    (paths[name] ?? paths.audio) +
    '"/></svg>'
  );
}
