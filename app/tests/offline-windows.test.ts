import assert from "node:assert/strict";
import test from "node:test";
import { renderOfflineWindows } from "../src/audio/offlineWindows.ts";

const RENDER_QUANTUM_FRAMES = 128;
const SAMPLE_RATE = 48000;

interface PendingSuspend {
  frame: number;
  time: number;
  resolve: () => void;
}

interface FakeContextOptions {
  sampleRate?: number;
  durationSeconds?: number;
  onSuspend?: (time: number, suspendIndex: number) => void;
  rejectSuspendWith?: Error;
  rejectRenderWith?: Error;
}

class FakeOfflineAudioContext {
  readonly sampleRate: number;
  readonly length: number;
  readonly duration: number;
  readonly outputBuffer: AudioBuffer;
  currentTime = 0;
  startRenderingCalls = 0;
  suspendCalls: number[] = [];
  suspendFrames: number[] = [];
  resumeCalls = 0;
  suspended = false;

  private currentFrame = 0;
  private started = false;
  private pending: PendingSuspend[] = [];
  private usedFrames = new Set<number>();
  private waitingForResume: (() => void) | null = null;
  private readonly onSuspend?: (time: number, suspendIndex: number) => void;
  private readonly rejectSuspendWith?: Error;
  private readonly rejectRenderWith?: Error;

  constructor(options: FakeContextOptions = {}) {
    this.sampleRate = options.sampleRate ?? SAMPLE_RATE;
    this.length = Math.round((options.durationSeconds ?? 40) * this.sampleRate);
    this.duration = this.length / this.sampleRate;
    this.onSuspend = options.onSuspend;
    this.rejectSuspendWith = options.rejectSuspendWith;
    this.rejectRenderWith = options.rejectRenderWith;
    this.outputBuffer = {
      sampleRate: this.sampleRate,
      length: this.length,
      duration: this.duration,
      numberOfChannels: 2,
    } as unknown as AudioBuffer;
  }

  suspend(suspendTime: number): Promise<void> {
    if (this.rejectSuspendWith) {
      return Promise.reject(this.rejectSuspendWith);
    }
    if (!Number.isFinite(suspendTime) || suspendTime < 0 || suspendTime >= this.duration) {
      return Promise.reject(
        new Error(`InvalidStateError: suspend time ${suspendTime} outside [0, ${this.duration})`),
      );
    }
    const frame =
      Math.floor((suspendTime * this.sampleRate) / RENDER_QUANTUM_FRAMES) * RENDER_QUANTUM_FRAMES;
    if (frame >= this.length) {
      return Promise.reject(
        new Error(`InvalidStateError: quantized frame ${frame} >= length ${this.length}`),
      );
    }
    if (frame < this.currentFrame) {
      return Promise.reject(
        new Error(`InvalidStateError: cannot suspend in the past (${frame} < ${this.currentFrame})`),
      );
    }
    if (this.started && frame <= this.currentFrame && !this.suspended) {
      return Promise.reject(
        new Error(`InvalidStateError: cannot suspend at active frame ${frame}`),
      );
    }
    if (this.usedFrames.has(frame)) {
      return Promise.reject(new Error(`InvalidStateError: duplicate suspend at frame ${frame}`));
    }
    const quantizedTime = frame / this.sampleRate;
    this.usedFrames.add(frame);
    this.suspendCalls.push(suspendTime);
    this.suspendFrames.push(frame);
    return new Promise<void>((resolve) => {
      this.pending.push({ frame, time: quantizedTime, resolve });
      this.pending.sort((a, b) => a.frame - b.frame);
    });
  }

  resume(): Promise<void> {
    this.resumeCalls++;
    if (!this.suspended) return Promise.resolve();
    this.suspended = false;
    const wake = this.waitingForResume;
    this.waitingForResume = null;
    wake?.();
    return Promise.resolve();
  }

  startRendering(): Promise<AudioBuffer> {
    this.startRenderingCalls++;
    if (this.started) {
      return Promise.reject(new Error("InvalidStateError: startRendering already called"));
    }
    this.started = true;
    if (this.rejectRenderWith) {
      return Promise.reject(this.rejectRenderWith);
    }
    return this.runRenderLoop();
  }

  private async runRenderLoop(): Promise<AudioBuffer> {
    let suspendIndex = 0;
    while (this.pending.length > 0) {
      const next = this.pending.shift()!;
      this.currentFrame = next.frame;
      this.currentTime = next.time;
      this.suspended = true;
      this.onSuspend?.(next.time, suspendIndex++);
      const resumed = new Promise<void>((resolve) => {
        this.waitingForResume = resolve;
      });
      next.resolve();
      await resumed;
      // Allow sequential suspend() registrations queued around resume() to run.
      await Promise.resolve();
    }
    this.currentFrame = this.length;
    this.currentTime = this.duration;
    return this.outputBuffer;
  }

  get asContext(): OfflineAudioContext {
    return this as unknown as OfflineAudioContext;
  }
}

function makeOrderedTimes(count: number, spanSeconds: number): number[] {
  const times: number[] = [];
  for (let i = 0; i < count; i++) {
    times.push((i / count) * spanSeconds);
  }
  return times;
}

function makeClusteredTimes(count: number, spanSeconds: number): number[] {
  const times: number[] = [];
  const clusterSize = 48;
  const clusterCount = Math.ceil(count / clusterSize);
  for (let i = 0; i < count; i++) {
    const cluster = Math.floor(i / clusterSize);
    const base = cluster === 0 ? 0 : (cluster / clusterCount) * spanSeconds;
    const offset = (i % clusterSize) % 3 === 0 ? 0 : 0.00025 * ((i % clusterSize) % 5);
    times.push(Math.min(spanSeconds, base + offset));
  }
  times.sort((a, b) => a - b);
  return times;
}

function assertExactSchedule(
  scheduled: number[],
  scheduledAt: number[],
  times: readonly number[],
): void {
  assert.equal(scheduled.length, times.length, "must schedule every event without skips or duplicates");
  for (let i = 0; i < times.length; i++) {
    assert.equal(scheduled[i], i, `event index out of order at position ${i}`);
    assert.ok(
      scheduledAt[i] >= 0 && scheduledAt[i] <= times[i] + 1e-9,
      `event ${i} scheduled late: currentTime=${scheduledAt[i]} > time=${times[i]}`,
    );
  }
}

test("Empty and small schedules render without suspension", async () => {
  const emptyCtx = new FakeOfflineAudioContext({ durationSeconds: 2 });
  const emptySeen: number[] = [];
  const emptyBuffer = await renderOfflineWindows(emptyCtx.asContext, [], (index) => {
    emptySeen.push(index);
  });
  assert.equal(emptyBuffer, emptyCtx.outputBuffer);
  assert.equal(emptySeen.length, 0);
  assert.equal(emptyCtx.startRenderingCalls, 1);
  assert.equal(emptyCtx.suspendCalls.length, 0);
  assert.equal(emptyCtx.resumeCalls, 0);

  const smallTimes = makeOrderedTimes(32, 2);
  const smallCtx = new FakeOfflineAudioContext({ durationSeconds: 2.5 });
  const smallSeen: number[] = [];
  const smallAt: number[] = [];
  const smallBuffer = await renderOfflineWindows(smallCtx.asContext, smallTimes, (index) => {
    smallSeen.push(index);
    smallAt.push(smallCtx.currentTime);
  });
  assert.equal(smallBuffer, smallCtx.outputBuffer);
  assert.equal(smallCtx.startRenderingCalls, 1);
  assert.equal(smallCtx.suspendCalls.length, 0);
  assert.equal(smallCtx.resumeCalls, 0);
  assertExactSchedule(smallSeen, smallAt, smallTimes);
});

test("Large ordered 40s schedule renders across multiple windows without late, skipped, or duplicate events", async () => {
  const times = makeOrderedTimes(2400, 39.95);
  const ctx = new FakeOfflineAudioContext({ durationSeconds: 40 });
  const scheduled: number[] = [];
  const scheduledAt: number[] = [];

  const buffer = await renderOfflineWindows(ctx.asContext, times, (index) => {
    scheduled.push(index);
    scheduledAt.push(ctx.currentTime);
  });

  assert.equal(buffer, ctx.outputBuffer);
  assert.equal(ctx.startRenderingCalls, 1);
  assert.ok(ctx.suspendCalls.length >= 1, "expected multi-window suspension for 2400 events over 40s");
  assert.ok(ctx.resumeCalls >= ctx.suspendCalls.length, "every suspend must be resumed");
  assert.equal(ctx.suspended, false);
  for (let i = 0; i < ctx.suspendFrames.length; i++) {
    assert.ok(ctx.suspendCalls[i] >= 0 && ctx.suspendCalls[i] < ctx.duration);
    if (i > 0) {
      assert.ok(ctx.suspendFrames[i] > ctx.suspendFrames[i - 1], "suspend quanta must strictly increase");
    }
  }
  assert.ok(scheduledAt.some((time) => time > 0), "expected events in suspended windows after t=0");
  assertExactSchedule(scheduled, scheduledAt, times);
});

test("Clustered 40s schedule with duplicate timestamps keeps strict coverage and timely scheduling", async () => {
  const times = makeClusteredTimes(2400, 39.95);
  const ctx = new FakeOfflineAudioContext({ durationSeconds: 40 });
  const scheduled: number[] = [];
  const scheduledAt: number[] = [];

  const buffer = await renderOfflineWindows(ctx.asContext, times, (index) => {
    scheduled.push(index);
    scheduledAt.push(ctx.currentTime);
  });

  assert.equal(buffer, ctx.outputBuffer);
  assert.equal(ctx.startRenderingCalls, 1);
  assert.ok(ctx.suspendCalls.length >= 1, "expected multi-window suspension for clustered 2400 events");
  assert.ok(ctx.resumeCalls >= ctx.suspendCalls.length, "every suspend must be resumed");
  assert.equal(ctx.suspended, false);
  assertExactSchedule(scheduled, scheduledAt, times);
});

test("Abort signal stops pre-started and mid-window rendering safely", async () => {
  const preAborted = new AbortController();
  const preReason = new Error("Export cancelled before start");
  preAborted.abort(preReason);

  const preCtx = new FakeOfflineAudioContext({ durationSeconds: 40 });
  const preSeen: number[] = [];
  await assert.rejects(
    () =>
      renderOfflineWindows(
        preCtx.asContext,
        makeOrderedTimes(2400, 39.95),
        (index) => {
          preSeen.push(index);
        },
        preAborted.signal,
      ),
    (err: unknown) => err === preReason,
  );
  assert.equal(preSeen.length, 0);
  assert.equal(preCtx.suspendCalls.length, 0);
  assert.equal(preCtx.startRenderingCalls, 0);

  const midAbort = new AbortController();
  const midReason = new Error("Export cancelled mid-render");
  const times = makeOrderedTimes(2400, 39.95);
  const midSeen: number[] = [];
  let abortedAtSuspend = false;
  const midCtx = new FakeOfflineAudioContext({
    durationSeconds: 40,
    onSuspend: (_time, suspendIndex) => {
      if (suspendIndex === 0) {
        abortedAtSuspend = true;
        midAbort.abort(midReason);
      }
    },
  });

  await assert.rejects(
    () =>
      renderOfflineWindows(
        midCtx.asContext,
        times,
        (index) => {
          midSeen.push(index);
        },
        midAbort.signal,
      ),
    (err: unknown) => err === midReason,
  );
  assert.equal(abortedAtSuspend, true, "expected abort to trigger on first suspension");
  assert.ok(midSeen.length < times.length, "must stop scheduling remaining windows after abort");
  assert.equal(midCtx.suspended, false, "must not leave offline context stuck suspended on abort");
});

test("Synchronous schedule errors, suspend errors, and render rejections fail cleanly without hanging", async () => {
  const initBoom = new Error("initial schedule failure");
  const initCtx = new FakeOfflineAudioContext({ durationSeconds: 40 });
  const initSeen: number[] = [];
  await assert.rejects(
    () =>
      renderOfflineWindows(initCtx.asContext, makeOrderedTimes(2400, 39.95), (index) => {
        initSeen.push(index);
        throw initBoom;
      }),
    (err: unknown) => err === initBoom,
  );
  assert.deepEqual(initSeen, [0]);
  assert.equal(initCtx.suspendCalls.length, 0);
  assert.equal(initCtx.startRenderingCalls, 0);

  const windowBoom = new Error("suspended window schedule failure");
  const windowCtx = new FakeOfflineAudioContext({ durationSeconds: 40 });
  const windowSeen: number[] = [];
  let threwAtIndex = -1;
  const times = makeOrderedTimes(2400, 39.95);
  await assert.rejects(
    () =>
      renderOfflineWindows(windowCtx.asContext, times, (index) => {
        windowSeen.push(index);
        if (windowCtx.currentTime > 0 && threwAtIndex === -1) {
          threwAtIndex = index;
          throw windowBoom;
        }
      }),
    (err: unknown) => err === windowBoom,
  );
  assert.ok(threwAtIndex > 0, "expected failure to happen inside a suspended window");
  assert.equal(windowSeen.length, threwAtIndex + 1, "must not schedule events after a failure");
  assert.equal(windowCtx.suspended, false, "must not leave offline context stuck suspended on error");

  const suspendBoom = new Error("suspend failed");
  const suspendCtx = new FakeOfflineAudioContext({
    durationSeconds: 40,
    rejectSuspendWith: suspendBoom,
  });
  await assert.rejects(
    () => renderOfflineWindows(suspendCtx.asContext, times, () => {}),
    (err: unknown) => err === suspendBoom,
  );
  assert.equal(suspendCtx.suspended, false);

  const renderBoom = new Error("startRendering failed");
  const renderCtx = new FakeOfflineAudioContext({
    durationSeconds: 2,
    rejectRenderWith: renderBoom,
  });
  await assert.rejects(
    () => renderOfflineWindows(renderCtx.asContext, makeOrderedTimes(8, 1.5), () => {}),
    (err: unknown) => err === renderBoom,
  );
});

test("Reject invalid or out-of-order event clocks before starting the renderer", async () => {
  for (const times of [[0, -1], [1, NaN], [3, 1], [Infinity]]) {
    const ctx = new FakeOfflineAudioContext();
    await assert.rejects(renderOfflineWindows(ctx.asContext, times, () => assert.fail()), /ordered/);
    assert.equal(ctx.startRenderingCalls, 0);
  }
});
