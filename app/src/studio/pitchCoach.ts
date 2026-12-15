import { detectPitch, type TunerReading } from "../audio/tuner.ts";

const names = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const note = (midi: number) => names[midi % 12] + (Math.floor(midi / 12) - 1);
const holdSeconds = 0.8;
const tolerance = 25;
const lowest = 40;
const highest = 72;
let target = 57;
let expanded = false;
let matches = 0;

export function nextTarget(midi: number, random = Math.random): number {
  // Stay near the singer's chosen pitch. A fifth is the biggest single jump.
  const choices = [-7, -5, -4, -3, -2, 2, 3, 4, 5, 7]
    .map((step) => midi + step)
    .filter((n) => n >= lowest && n <= highest);
  return choices[Math.floor(random() * choices.length)];
}

interface Hold {
  start: number;
  last: number;
}

// Use the AudioContext clock. Discontinuous or indistinct samples break the hold.
export function measureMatch(
  midi: number,
  reading: TunerReading | null,
  now: number,
  previous?: Hold,
) {
  const valid = reading && reading.clarity >= 0.85;
  const cents = valid ? (reading.midi - midi) * 100 + reading.cents : null;
  const continued = previous && now >= previous.last && now - previous.last <= 0.18;
  const hold = cents !== null && Math.abs(cents) <= tolerance
    ? { start: continued ? previous.start : now, last: now }
    : undefined;
  const progress = hold ? Math.min(1, (now - hold.start) / holdSeconds) : 0;
  return { cents, hold, progress };
}

let cancel: (() => void) | undefined;

export function stopPitchCoach() {
  cancel?.();
}

function markup() {
  const options = Array.from({ length: highest - lowest + 1 }, (_, i) => {
    const n = i + lowest;
    return `<option value="${n}"${n === target ? " selected" : ""}>${note(n)}</option>`;
  });
  return `
    <summary>Sing it back <span>Match a pitch with your mic</span></summary>
    <div class="pitch-body">
      <div class="pitch-controls">
        <label>Target <select id="pitch-target">${options.join("")}</select></label>
        <button type="button" id="pitch-hear">Hear note</button>
        <button type="button" id="pitch-listen" aria-describedby="pitch-privacy">Start mic</button>
        <button type="button" id="pitch-next">Next note</button>
        <span id="pitch-count">${matches} matched</span>
      </div>
      <div class="pitch-monitor">
        <div class="pitch-display">
          <strong id="pitch-note">—</strong>
          <span id="pitch-cents">No signal</span>
        </div>
        <div class="pitch-scale" aria-hidden="true">
          <div class="pitch-rail"><i id="pitch-needle" hidden></i></div>
          <div class="pitch-labels"><span>Low</span><span>In tune</span><span>High</span></div>
        </div>
        <label class="pitch-hold">Hold · 0.8 s
          <progress id="pitch-progress" value="0" max="1"></progress>
        </label>
      </div>
      <p id="pitch-status" role="status">Choose a comfortable note, listen, then start the mic and hum it back.</p>
      <p id="pitch-privacy">Aim for the center (±25 cents). Mic audio stays on this device and is never recorded. Listening ends after a match or 45 seconds.</p>
    </div>`;
}

export function mountPitchCoach(container: HTMLElement, prepare: () => AudioContext) {
  const card = document.createElement("details");
  card.id = "pitch-coach";
  card.open = expanded;
  card.innerHTML = markup();
  container.insertBefore(card, container.querySelector(".ear-lab__body"));
  const get = <T extends HTMLElement = HTMLElement>(name: string) =>
    card.querySelector<T>("#pitch-" + name)!;
  const picker = get<HTMLSelectElement>("target");
  const hear = get<HTMLButtonElement>("hear");
  const listen = get<HTMLButtonElement>("listen");
  const progress = get<HTMLProgressElement>("progress");
  const needle = get("needle");
  const status = get("status");
  const cents = get("cents");
  const pitch = get("note");
  let listening = false;

  function say(message: string) {
    if (status.textContent !== message) status.textContent = message;
  }

  function reset() {
    needle.hidden = true;
    pitch.textContent = "—";
    cents.textContent = "No signal";
    progress.value = 0;
    delete card.dataset.match;
  }

  function choose(midi: number) {
    stopPitchCoach();
    reset();
    target = midi;
    picker.value = String(target);
    say(`Try ${note(target)}. Listen first, then hum the note from memory.`);
  }

  picker.onchange = () => choose(Number(picker.value));
  get("next").onclick = () => choose(nextTarget(target));
  card.ontoggle = () => {
    if (!card.isConnected) return;
    expanded = card.open;
    if (!expanded) stopPitchCoach();
  };

  async function begin(mic: boolean) {
    if (mic && listening) {
      stopPitchCoach();
      return;
    }
    reset();
    // prepare() stops the studio transport and its previous audition first.
    let ctx: AudioContext;
    try {
      ctx = prepare();
    } catch {
      say("Audio is unavailable. Try a browser with Web Audio support.");
      return;
    }
    const lifetime = new AbortController();
    const { signal } = lifetime;
    let frame = 0;
    let timer = 0;
    let oscillator: OscillatorNode | undefined;
    let gain: GainNode | undefined;
    let source: MediaStreamAudioSourceNode | undefined;
    let stream: MediaStream | undefined;
    let analyser: AnalyserNode | undefined;

    function finish(message: string, matched = false) {
      if (signal.aborted) return;
      lifetime.abort();
      cancel = undefined;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      source?.disconnect();
      analyser?.disconnect();
      oscillator?.disconnect();
      gain?.disconnect();
      listening = false;
      hear.disabled = false;
      listen.disabled = false;
      listen.textContent = "Start mic";
      delete card.dataset.live;
      if (!matched) reset();
      say(message);
    }

    cancel = () => finish(mic ? "Mic off." : "Reference stopped.");
    window.addEventListener("pagehide", stopPitchCoach, { signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopPitchCoach();
    }, { signal });
    listening = mic;
    // Never sample the reference. Leave a short gap after playback for room reflections.
    hear.disabled = true;
    listen.disabled = !mic;
    if (mic) {
      listen.textContent = "Cancel";
      say("Waiting for microphone access…");
    }
    try {
      await ctx.resume();
      if (signal.aborted) return;
      if (!mic) {
        const start = ctx.currentTime + 0.02;
        oscillator = ctx.createOscillator();
        gain = ctx.createGain();
        oscillator.frequency.value = 440 * 2 ** ((target - 69) / 12);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.17, start + 0.035);
        gain.gain.setTargetAtTime(0, start + 0.56, 0.065);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.onended = () => {
          if (!signal.aborted)
            timer = window.setTimeout(() => finish("Start the mic, then hum the note."), 250);
        };
        oscillator.start(start);
        oscillator.stop(start + 0.95);
        say(`Listen to ${note(target)}…`);
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        finish("Mic input needs HTTPS or localhost and a supported browser. You can still hear notes.");
        return;
      }
      const input = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      if (signal.aborted) {
        input.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = input;
      const audio = input.getAudioTracks()[0];
      if (!audio || audio.readyState !== "live") {
        finish("No live mic found. Check the input and try again.");
        return;
      }
      audio.addEventListener("ended", () => finish("Mic disconnected."), { signal });
      source = ctx.createMediaStreamSource(input);
      analyser = ctx.createAnalyser();
      analyser.fftSize = ctx.sampleRate > 96000 ? 8192 : ctx.sampleRate > 48000 ? 4096 : 2048;
      source.connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const scope = analyser;
      let last = -1;
      let hold: Hold | undefined;
      listen.textContent = "Stop mic";
      card.dataset.live = "true";
      timer = window.setTimeout(() => finish("Mic off after 45 seconds. Try another note when ready."), 45000);
      const tick = () => {
        if (signal.aborted) return;
        if (!card.isConnected || !card.open || document.hidden) {
          stopPitchCoach();
          return;
        }
        const now = ctx.currentTime;
        if (now - last >= 0.055) {
          last = now;
          scope.getFloatTimeDomainData(samples);
          const reading = detectPitch(samples, ctx.sampleRate);
          const result = measureMatch(target, reading, now, hold);
          hold = result.hold;
          if (!reading || result.cents === null) {
            reset();
            say(`Listening for ${note(target)}. Hum one steady note.`);
          } else {
            const delta = Math.round(result.cents);
            pitch.textContent = note(reading.midi);
            cents.textContent = `${delta > 0 ? "+" : ""}${delta} cents`;
            needle.hidden = false;
            needle.style.left = Math.max(0, Math.min(100, 50 + delta / 2)) + "%";
            progress.value = result.progress;
            if (result.progress === 1) {
              get("count").textContent = `${++matches} matched`;
              card.dataset.match = "true";
              finish(`Matched ${note(target)}. Mic off. Try the next note.`, true);
              return;
            }
            say(hold ? "On target. Hold steady…" :
              Math.abs(delta) > 700 ? "Try a target closer to your natural pitch." :
              delta < 0 ? "A little low. Slide up gently." : "A little high. Slide down gently.");
          }
        }
        frame = requestAnimationFrame(tick);
      };
      tick();
    } catch (error) {
      finish(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Mic permission declined. You can still hear notes or allow access in site settings."
        : mic ? "Couldn’t start the mic. Check your input and try again." : "Couldn’t play this note. Try again.");
    }
  }

  hear.onclick = () => void begin(false);
  listen.onclick = () => void begin(true);
}
