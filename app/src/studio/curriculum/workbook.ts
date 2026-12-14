import { parseChord, pitchClass, transposeChord } from "../../theory/chords.ts";
import { parseProgression, parseChordToken } from "../editing.ts";
import { guitarShapes } from "../guitar.ts";
import { lessons } from "../lessons.ts";
import { checks } from "./checkpoints.ts";
import { notes } from "./notes.ts";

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
  const shift = (delta: number) =>
    chords
      .map(
        (c) =>
          transposeChord(c.symbol, delta) +
          (c.beats === 4 ? "" : ":" + c.beats),
      )
      .join("   ");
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
  ): Page => ({
    title: titles[i],
    prose: lines[i],
    label,
    extra,
    rows,
    prompt: questions[i],
    url,
  });
  const backing = first
    ? "One cycle lasts " +
      time +
      " quarter beats. At 80 BPM that takes " +
      time * 0.75 +
      " seconds. Each number after a chord gives its length in quarter beats. A chord without a number lasts four here."
    : "Work from a voice memo or a spoken line. Remove the backing for one pass so you hear exactly where consonants, pauses and changes of intensity fall.";
  let clock = 0;
  const changes = chords.map((c) => [
    c.symbol,
    c.bass,
    c.notes.join("  "),
    String(c.beats),
  ]);
  const map = chords.map((c) => {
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
  const alternate = first
    ? "Here are two optional key tests. Each version preserves the intervals between roots, the chord qualities and the duration of each change. Move the melody by the same amount to compare singing keys."
    : production
      ? "Use the same short section for both passes. Start with a sustained chord behind the singer, then shorten each chord to reveal the ends of the words. Keep the vocal level and timing identical."
      : "Changing the first verb can alter the listener’s entire reading of a scene. Try a version that suggests an ongoing action and another that makes it feel finished.";
  return [
    page(0, "What to listen for", l.explanation, [
      ["Session goal", l.goal],
      ["Keep", l.deliverable],
    ]),
    page(
      1,
      first ? "Read the progression" : "Separate the layers",
      first
        ? backing
        : production
          ? "Listen for three layers in order. Find the lead, identify the source of the pulse and listen for what fills the space between phrases. Mute each layer in turn to hear the contribution it makes."
          : "Separate what can be observed from what is inferred. Try naming a physical event first, the story it suggests second, and the sound that could make the listener feel that story third.",
      first
        ? [["Chord", "Bass", "Tones", "Beats"], ...changes]
        : production
          ? [
              ["Layer", "Role"],
              ["Lead", "Carries the hook or main line"],
              ["Pulse", "Makes the next beat predictable"],
              ["Texture", "Supports the mood between attacks"],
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
      first ? "Follow the changes" : "From observation to form",
      second
        ? "Compare the first two chords, " +
            first.symbol +
            " and " +
            second.symbol +
            ". " +
            (common.length
              ? "They share " +
                common.join(", ") +
                ". Sing one shared pitch over both. Check how its role changes against the bass."
              : "Their upper structures share no chord tones. Move from " +
                first.notes[0] +
                " to a nearby tone of " +
                second.symbol +
                ", then hold the first pitch instead and listen for friction.")
        : first
          ? "Stay over " +
            first.symbol +
            " for the full cycle. Sing its root and then the next chord tone. Return to the root without replaying it, using the bass as a check."
          : "Start from one observable change. Delay the explanation for a bar. Let the listener hear the event once before using rhythm or harmony to suggest why it mattered.",
      [["Try it · 6 min", l.steps[1].text]],
    ),
    page(
      4,
      "A controlled comparison",
      alternate,
      first
        ? [
            ["Original", l.progression],
            ["Down a tone", shift(-2)],
            ["Up a tone", shift(2)],
          ]
        : [
            ["Version A", "Leave the ending open for a full beat."],
            ["Version B", "Place a short reply in that space."],
          ],
    ),
    page(
      5,
      first ? "Guitar shapes  /  standard tuning" : "Performance marks",
      first
        ? "Read from low E to high E. Zero means an open string and x means silent. Try the first grip and then the alternative, if shown. Some extended shapes leave out the perfect fifth. Choose by sound and comfort."
        : "Mark the exact moment each important sound begins. A slash can mark a breath or a release. An underline marks the word or instrument carrying the accent. Use those marks as instructions on the next pass.",
      first
        ? [
            ["Chord", "First grip", "Alternative"],
            ...[...new Set(chords.map((c) => c.symbol))]
              .slice(0, 5)
              .map((s) => {
                const f = grip(s);
                return [s, f[0] ?? "Try a capo", f[1] ?? "—"];
              }),
          ]
        : [
            ["Mark", "Action"],
            ["/", "Breathe or stop the sound"],
            ["__", "Bring a single detail forward"],
            ["(  )", "Try leaving this part out"],
          ],
    ),
    page(
      6,
      first ? "Timing map  /  80 BPM" : "Map the section",
      first
        ? "Count the first attack as beat one. Times below start at zero, as they do on an audio recording. If a part leads into a change, place its attack before the listed time and check the arrival by ear."
        : "Listen to the beginning, middle and ending separately. Decide what changes in each one. Write the point where your attention shifts from a sound to a word, or from the voice back to the instruments.",
      first
        ? [["Chord", "Beat", "Start", "Length"], ...map]
        : [
            ["Beginning", "What sets the expectation?"],
            ["Middle", "What interrupts or deepens it?"],
            ["Ending", "What continues after the voice stops?"],
          ],
    ),
    page(7, "A test you can hear", checks[l.id], [
      ["Listen back · 5 min", l.steps[3].text],
    ]),
    page(8, "Original writing  /  10 min", l.steps[2].text, [
      ["Save this", l.deliverable],
      [
        "Songbook",
        "Keep the phrase you chose and one alternative. Mark the beat or word where they part ways.",
      ],
    ]),
    page(9, "Optional challenge", l.challenge, [
      ["First version", "Describe one decision you would defend."],
      ["Revision", "Describe the single change worth trying next."],
      ["Next session", "Recreate the part from memory before listening back."],
    ]),
  ];
}
