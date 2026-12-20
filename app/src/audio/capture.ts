// AudioWorklet global scope. Align the first stored sample to the scheduled downbeat.
// This processor intentionally writes silence to its output (no microphone feedback).
declare const currentFrame: number;
declare const sampleRate: number;
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: typeof AudioWorkletProcessor): void;

interface StartCommand {
  type: "start";
  atSeconds: number;
  channels?: 1 | 2;
  stopAtSeconds?: number;
  passLengthFrames?: number;
  maxPasses?: number;
}

interface StopAtCommand {
  type: "stop-at";
  atSeconds: number;
}

type CaptureCommand = "end" | number | StartCommand | StopAtCommand;

class Capture extends AudioWorkletProcessor {
  private start = Infinity;
  private stopFrame = Infinity;
  private channels: 1 | 2 = 1;
  private passLengthFrames = 0;
  private maxPasses = 0;
  private currentPass = 0;
  private passFrames = 0;
  private bufL = new Float32Array(4096);
  private bufR = new Float32Array(4096);
  private cursor = 0;
  private active = true;

  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<CaptureCommand>) => {
      if (data === "end") {
        this.finish();
      } else if (typeof data === "number") {
        this.start = Math.round(data * sampleRate);
      } else if (data && typeof data === "object") {
        if (data.type === "start") {
          this.start = Math.round(data.atSeconds * sampleRate);
          this.channels = data.channels === 2 ? 2 : 1;
          this.stopFrame = typeof data.stopAtSeconds === "number" && Number.isFinite(data.stopAtSeconds)
            ? Math.round(data.stopAtSeconds * sampleRate)
            : Infinity;
          this.passLengthFrames = typeof data.passLengthFrames === "number" && data.passLengthFrames > 0
            ? Math.round(data.passLengthFrames)
            : 0;
          this.maxPasses = typeof data.maxPasses === "number" && data.maxPasses > 0
            ? Math.round(data.maxPasses)
            : 0;
          this.currentPass = 0;
          this.passFrames = 0;
        } else if (data.type === "stop-at" && Number.isFinite(data.atSeconds)) {
          this.stopFrame = Math.round(data.atSeconds * sampleRate);
        }
      }
    };
  }

  private send() {
    if (this.cursor <= 0) return;
    if (this.channels === 2) {
      const left = this.bufL.slice(0, this.cursor);
      const right = this.bufR.slice(0, this.cursor);
      this.port.postMessage({ type: "chunk", passIndex: this.currentPass, channels: [left, right] }, [left.buffer, right.buffer]);
    } else if (this.passLengthFrames > 0) {
      const left = this.bufL.slice(0, this.cursor);
      this.port.postMessage({ type: "chunk", passIndex: this.currentPass, channels: [left] }, [left.buffer]);
    } else {
      const chunk = this.bufL.slice(0, this.cursor);
      this.port.postMessage(chunk, [chunk.buffer]);
    }
    this.cursor = 0;
  }

  private finish() {
    if (!this.active) return;
    this.active = false;
    if (this.cursor) this.send();
    if (this.passLengthFrames > 0 && this.passFrames > 0) {
      this.port.postMessage({ type: "pass-end", passIndex: this.currentPass, frames: this.passFrames, partial: this.passFrames < this.passLengthFrames });
      this.passFrames = 0;
    }
    this.port.postMessage("end");
  }

  process(inputs: Float32Array[][], outputs: Float32Array[][]) {
    if (!this.active) return false;
    const inL = inputs[0]?.[0];
    const inR = inputs[0]?.[1] ?? inL;
    const blockLen = outputs[0]?.[0]?.length ?? inL?.length ?? 128;
    const maxEndFrame = this.start + 600 * sampleRate;
    const hardStop = Math.min(this.stopFrame, maxEndFrame);

    for (let i = Math.max(0, this.start - currentFrame); i < blockLen; i++) {
      const absFrame = currentFrame + i;
      if (absFrame >= hardStop) {
        this.finish();
        return false;
      }
      this.bufL[this.cursor] = inL?.[i] ?? 0;
      if (this.channels === 2) {
        this.bufR[this.cursor] = inR?.[i] ?? 0;
      }
      this.cursor++;
      if (this.passLengthFrames > 0) {
        this.passFrames++;
        if (this.cursor === this.bufL.length) this.send();
        if (this.passFrames >= this.passLengthFrames) {
          this.send();
          this.port.postMessage({ type: "pass-end", passIndex: this.currentPass, frames: this.passFrames, partial: false });
          this.currentPass++;
          this.passFrames = 0;
          if (this.maxPasses > 0 && this.currentPass >= this.maxPasses) {
            this.finish();
            return false;
          }
        }
      } else if (this.cursor === this.bufL.length) {
        this.send();
      }
    }
    return true;
  }
}

registerProcessor("pocket-capture", Capture);
export {};
