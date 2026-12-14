// AudioWorklet global scope. Align the first stored sample to the scheduled downbeat.
// This processor intentionally writes silence to its output (no microphone feedback).
declare const currentFrame: number;
declare const sampleRate: number;
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: typeof AudioWorkletProcessor): void;

class Capture extends AudioWorkletProcessor {
  private start = Infinity;
  private buffer = new Float32Array(4096);
  private cursor = 0;
  private active = true;

  constructor() {
    super();
    this.port.onmessage = ({ data }) => {
      if (data === "end") this.finish();
      else this.start = Math.round(data * sampleRate);
    };
  }

  private send() {
    const chunk = this.buffer.slice(0, this.cursor);
    this.port.postMessage(chunk, [chunk.buffer]);
    this.cursor = 0;
  }

  private finish() {
    if (!this.active) return;
    this.active = false;
    if (this.cursor) this.send();
    this.port.postMessage("end");
  }

  process(inputs: Float32Array[][], outputs: Float32Array[][]) {
    if (!this.active) return false;
    const input = inputs[0]?.[0];
    for (let i = Math.max(0, this.start - currentFrame); i < outputs[0][0].length; i++) {
      if (currentFrame + i >= this.start + 600 * sampleRate) { this.finish(); return false; }
      this.buffer[this.cursor++] = input?.[i] ?? 0;
      if (this.cursor === this.buffer.length) this.send();
    }
    return true;
  }
}

registerProcessor("pocket-capture", Capture);
export {};
