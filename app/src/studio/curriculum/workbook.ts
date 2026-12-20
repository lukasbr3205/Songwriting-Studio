import { parseChord, pitchClass } from "../../theory/chords.ts";
import { parseProgression, parseChordToken } from "../editing.ts";
import { guitarShapes } from "../guitar.ts";
import { lessons } from "../lessons.ts";
import { checks } from "./checkpoints.ts";
import { notes } from "./notes.ts";
import { WORKBOOK_META } from "./meta/index.ts";

type Lesson = (typeof lessons)[number];
export interface Page {
  title: string;
  prose: string;
  label: string;
  extra: string;
  rows: string[][];
  prompt: string;
  url?: string;
}
const titles = [
  "The central idea",
  "How it works",
  "Listen with a purpose",
  "A worked example",
  "Change one thing",
  "At the instrument",
  "In the arrangement",
  "When it sounds wrong",
  "Make it your own",
  "Beyond the first draft",
];
const questions = [
  "Where in a song of yours could this idea solve a problem?",
  "Explain the difference in sound without using a technical term.",
  "What did you predict before the sound changed? What actually happened?",
  "Which detail will you keep fixed while you test the example?",
  "Play both versions quietly. Which detail changes the meaning?",
  "What would make this easier to perform while singing?",
  "If the vocal is the focus, what can another instrument leave out?",
  "What did the simplest version reveal about the problem?",
  "What do you want a listener to notice first?",
  "What choice will you carry into the next song?",
];

// Related practice examples use the same chord spellings, duration syntax and shapes as Studio.
export function workbook(l: Lesson): Page[] {
  const lines = notes[l.id];
  if (!lines || lines.length !== 10)
    throw Error("Missing notes for " + l.title);
  const meta = WORKBOOK_META[l.id];
  if (!meta) throw Error("Missing workbook metadata for " + l.id);

  const tokens = l.progression ? parseProgression(l.progression) : [];
  const chords = tokens.map((token) => {
    const { symbol, beats = 4 } = parseChordToken(token);
    return { symbol, beats, ...parseChord(symbol) };
  });
  const first = chords[0],
    second = chords[1];
  const common =
    first && second
      ? first.notes.filter((n) =>
          second.notes.some((x) => pitchClass(x) === pitchClass(n)),
        )
      : [];
  const time = chords.reduce((a, b) => a + b.beats, 0);
  const grip = (s: string) =>
    guitarShapes(s)
      .slice(0, 2)
      .map((f) => f.map((i) => (i === -1 ? "x" : i)).join("  "));
  const start = l.video.start;
  const page = (
    i: number,
    label: string,
    extra: string,
    rows: string[][] = [],
    url?: string,
    promptOverride?: string,
  ): Page => ({
    title: titles[i],
    prose: lines[i],
    label,
    extra,
    rows,
    prompt: promptOverride ?? questions[i],
    url,
  });

  const backing = first
    ? "One cycle lasts " +
      time +
      " quarter beats (" +
      time * 0.75 +
      " s at 80 BPM). Numbers after a chord mark quarter beats; unlabeled chords last four."
    : "Work from a voice memo or spoken line. Mute the backing for one pass so you hear consonants, breaths and intensity clearly.";

  let clock = 0;
  const changes = chords.slice(0, 6).map((c) => [
    c.symbol,
    c.bass,
    c.notes.join("  "),
    String(c.beats),
  ]);
  const map = chords.slice(0, 6).map((c) => {
    const value = [
      c.symbol,
      String(clock + 1),
      String(clock * 0.75) + " s",
      String(c.beats * 0.75) + " s",
    ];
    clock += c.beats;
    return value;
  });

  const production = l.category === "Production";
  const harmonicLink = second
    ? common.length
      ? `${first.symbol} → ${second.symbol} share ${common.join(", ")}; hold one shared tone to hear its role shift.`
      : `${first.symbol} → ${second.symbol} share no chord tones; step from ${first.notes[0]} to a neighbor in ${second.symbol}.`
    : null;

  const followLesson = lessons.find((x) => x.id === meta.followUp.id);
  const followLabel = followLesson
    ? `${followLesson.title} (${followLesson.id}): ${meta.followUp.why}`
    : `${meta.followUp.id}: ${meta.followUp.why}`;

  return [
    page(
      0,
      "Skill & listening question",
      l.explanation,
      [
        ["Session goal", l.goal],
        ["Prerequisite", meta.prerequisite],
        ["Keep", l.deliverable],
      ],
      undefined,
      meta.listeningQuestion,
    ),
    page(
      1,
      first ? "Read the progression" : "Separate the layers",
      first
        ? backing
        : production
          ? "Listen for lead, pulse and texture in order. Mute each layer once to hear what disappears."
          : "Separate observable detail from emotional label: name the physical event first, then the feeling it implies.",
      first
        ? [["Chord", "Bass", "Tones", "Beats"], ...changes]
        : production
          ? [
              ["Layer", "Role"],
              ["Lead", "Carries the hook or main vocal line"],
              ["Pulse", "Makes the next beat predictable"],
              ["Texture", "Supports mood between attacks"],
            ]
          : [
              ["Layer", "Example"],
              ["Action", "A turn of the key"],
              ["Inference", "Someone has returned"],
              ["Sound", "One isolated click in a quiet room"],
            ],
    ),
    page(
      2,
      "YouTube  /  " + l.video.teacher,
      l.video.title,
      [
        ["Listen for", l.video.watch],
        ["First pass · 4 min", l.steps[0].text],
      ],
      l.video.url + (start ? "&t=" + start + "s" : ""),
    ),
    page(
      3,
      "Concrete worked example",
      meta.workedExample,
      [
        ["Try it · 6 min", l.steps[1].text],
        ...(harmonicLink ? [["Harmonic link", harmonicLink]] : []),
      ],
    ),
    page(
      4,
      "Controlled comparison  /  " + meta.contrast.variable,
      meta.contrast.hear,
      [
        ["Version A", meta.contrast.versionA],
        ["Version B", meta.contrast.versionB],
        ["Alternative", meta.contrast.alternative],
      ],
    ),
    page(
      5,
      first ? "At the instrument  /  EADGBE (6E–1e)" : "Physical execution",
      meta.instrumentNote,
      first
        ? [
            ["Chord", "First grip", "Alternative"],
            ...[...new Set(chords.map((c) => c.symbol))]
              .slice(0, 4)
              .map((s) => {
                const f = grip(s);
                return [s, f[0] ?? "Try a capo", f[1] ?? "—"];
              }),
          ]
        : [
            ["Mark", "Action"],
            ["/", "Breathe or stop the sound"],
            ["__", "Bring a single stressed word or hit forward"],
            ["(  )", "Try leaving this part out"],
          ],
    ),
    page(
      6,
      first ? "Studio timing map  /  80 BPM" : "Map the section",
      first
        ? "Count the first attack as beat one. Times start at zero to match an audio track; place pickups before the listed arrival."
        : "Listen to beginning, middle and ending separately and note where attention shifts between voice and instruments.",
      first
        ? [["Chord", "Beat", "Start", "Length"], ...map]
        : [
            ["Beginning", "What sets the expectation?"],
            ["Middle", "What interrupts or deepens it?"],
            ["Ending", "What continues after the voice stops?"],
          ],
    ),
    page(7, "Diagnostic listening check", checks[l.id], [
      ["Common mistake", meta.commonMistake],
      ["Listen back · 5 min", l.steps[3].text],
    ]),
    page(8, "Original writing  /  10 min", l.steps[2].text, [
      ["Deliverable", l.deliverable],
      ["Check 1", meta.rubric[0]],
      ["Check 2", meta.rubric[1]],
      ["Check 3", meta.rubric[2]],
    ]),
    page(9, "Optional extension & transfer", l.challenge, [
      ["Listening lens", meta.listeningLens],
      ["Next lesson", followLabel],
    ]),
  ];
}
