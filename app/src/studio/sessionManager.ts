// Centralized session state, committed edit contract, serialized write queue,
// versioned local recovery, audio ownership, and sanitized diagnostics.
import { parseProject, type Project } from "../storage/project.ts";
import {
  classifyStorageError,
  type ProjectStore,
  type RecoverySnapshot,
  type StorageErrorCode,
} from "../storage/db.ts";

export interface SelectionState {
  trackId: string;
  clipId: string;
}

export interface HistoryEntry {
  project: Project;
  selection: SelectionState;
  revision: number;
}

export interface CommitOptions {
  select?: Partial<SelectionState>;
}

export interface CommitResult {
  old: Project;
  next: Project;
  revision: number;
  selection: SelectionState;
}

export function repairSelectionForProject(
  project: Project,
  current: SelectionState,
): SelectionState {
  const track =
    project.tracks.find((t) => t.id === current.trackId) ?? project.tracks[0];
  const trackId = track?.id ?? "";
  const clip =
    track?.clips.find((c) => c.id === current.clipId) ?? track?.clips[0];
  return { trackId, clipId: clip?.id ?? "" };
}

/**
 * Separates durable arrangement state (validated Project + revision + undo/redo)
 * from transient editor selection (trackId/clipId).
 * Guarantees validate-first, commit-once semantics: if mutator or parseProject throws,
 * the previous project, selection, undo stack, and dirty flag remain completely intact.
 */
export class ProjectSession {
  private _project: Project;
  private _selection: SelectionState;
  private _revision = 0;
  private _lastSavedRevision = 0;
  private _lastSavedAt = 0;
  private _stored = false;
  private _dirty = false;
  private _undo: HistoryEntry[] = [];
  private _redo: HistoryEntry[] = [];
  private readonly maxUndo: number;

  constructor(initial: Project, maxUndo = 80) {
    this._project = parseProject(initial);
    this._selection = repairSelectionForProject(this._project, {
      trackId: "",
      clipId: "",
    });
    this.maxUndo = maxUndo;
  }

  get project(): Project { return this._project; }
  get selection(): SelectionState { return { ...this._selection }; }
  get revision(): number { return this._revision; }
  get lastSavedRevision(): number { return this._lastSavedRevision; }
  get lastSavedAt(): number { return this._lastSavedAt; }
  get stored(): boolean { return this._stored; }
  get dirty(): boolean { return this._dirty; }
  get canUndo(): boolean { return this._undo.length > 0; }
  get canRedo(): boolean { return this._redo.length > 0; }
  get undoDepth(): number { return this._undo.length; }
  get redoDepth(): number { return this._redo.length; }

  setSelection(next: Partial<SelectionState>): SelectionState {
    this._selection = repairSelectionForProject(this._project, {
      trackId: next.trackId ?? this._selection.trackId,
      clipId: next.clipId ?? this._selection.clipId,
    });
    return this.selection;
  }

  /** Validate-first, commit-once replacement. Throws before mutating anything on invalid input. */
  commitProject(candidate: Project, opts?: CommitOptions): CommitResult {
    const checked = parseProject(candidate);
    const old = this._project;
    const prevSelection = { ...this._selection };
    this._undo.push({
      project: structuredClone(old),
      selection: prevSelection,
      revision: this._revision,
    });
    if (this._undo.length > this.maxUndo) this._undo.shift();
    this._redo = [];
    this._project = checked;
    this._revision++;
    this._dirty = true;
    const desired: SelectionState = {
      trackId: opts?.select?.trackId ?? prevSelection.trackId,
      clipId: opts?.select?.clipId ?? prevSelection.clipId,
    };
    this._selection = repairSelectionForProject(this._project, desired);
    return {
      old,
      next: this._project,
      revision: this._revision,
      selection: this.selection,
    };
  }

  /** Clone, mutate, validate, and commit once. Any thrown error leaves state untouched. */
  commit(mutator: (draft: Project) => void, opts?: CommitOptions): CommitResult {
    const draft = structuredClone(this._project);
    mutator(draft);
    return this.commitProject(draft, opts);
  }

  /** Step undo (back = true) or redo (back = false), restoring selection by ID. */
  stepHistory(back: boolean): CommitResult | null {
    const from = back ? this._undo : this._redo;
    const to = back ? this._redo : this._undo;
    const entry = from.pop();
    if (!entry) return null;
    const old = this._project;
    to.push({
      project: structuredClone(old),
      selection: { ...this._selection },
      revision: this._revision,
    });
    this._project = entry.project;
    this._revision++;
    this._dirty = this._revision !== this._lastSavedRevision;
    this._selection = repairSelectionForProject(this._project, entry.selection);
    return {
      old,
      next: this._project,
      revision: this._revision,
      selection: this.selection,
    };
  }

  /** Load a fresh project (resets undo/redo and revision). */
  resetTo(
    incoming: Project,
    opts?: { stored?: boolean; savedAt?: number; select?: Partial<SelectionState> },
  ): SelectionState {
    const checked = parseProject(incoming);
    this._project = checked;
    this._undo = [];
    this._redo = [];
    this._revision = 0;
    this._lastSavedRevision = 0;
    this._stored = opts?.stored ?? true;
    this._lastSavedAt = opts?.savedAt ?? (this._stored ? Date.now() : 0);
    this._dirty = false;
    this._selection = repairSelectionForProject(this._project, {
      trackId: opts?.select?.trackId ?? "",
      clipId: opts?.select?.clipId ?? "",
    });
    return this.selection;
  }

  /** Mark an explicit save as completed only if it matches the active project ID. */
  markSaved(projectId: string, savedRevision: number, savedAt: number): boolean {
    if (projectId !== this._project.id) return false;
    this._stored = true;
    this._lastSavedRevision = Math.max(this._lastSavedRevision, savedRevision);
    this._lastSavedAt = savedAt;
    if (this._revision <= this._lastSavedRevision) {
      this._dirty = false;
    }
    return true;
  }
}

export type WriteStatus = "idle" | "saving" | "saved" | "saved-stale" | "error";

export interface WriteQueueState {
  status: WriteStatus;
  lastSavedAt: number;
  lastSavedRevision: number;
  lastErrorCode: StorageErrorCode | null;
  lastErrorMessage: string | null;
  recoveryStatus: WriteStatus;
  recoveryUpdatedAt: number;
  pendingWrites: number;
}

export interface SaveJob {
  project: Project;
  revision: number;
}

export interface RecoveryJob {
  snapshot: RecoverySnapshot;
}

/**
 * Serialized per-project write queue and debounced local recovery writer.
 * Prevents slow writes from overtaking newer edits or crossing projects.
 * Never claims Saved before the underlying store write succeeds.
 */
export class ProjectWriteQueue {
  private store: ProjectStore;
  private now: () => number;
  private debounceMs: number;
  private chain: Promise<void> = Promise.resolve();
  private revisions = new Map<string, {
    requested: number;
    committed: number;
    recovery?: RecoverySnapshot;
  }>();
  private recoveryTimer: ReturnType<typeof setTimeout> | undefined;
  private queuedRecovery: RecoveryJob | null = null;
  private _state: WriteQueueState = {
    status: "idle",
    lastSavedAt: 0,
    lastSavedRevision: 0,
    lastErrorCode: null,
    lastErrorMessage: null,
    recoveryStatus: "idle",
    recoveryUpdatedAt: 0,
    pendingWrites: 0,
  };
  private onStatus?: (s: WriteQueueState) => void;

  constructor(
    store: ProjectStore,
    opts?: { now?: () => number; debounceMs?: number; onStatus?: (s: WriteQueueState) => void },
  ) {
    this.store = store;
    this.now = opts?.now ?? (() => Date.now());
    this.debounceMs = opts?.debounceMs ?? 600;
    this.onStatus = opts?.onStatus;
  }

  get state(): WriteQueueState {
    return { ...this._state };
  }

  private emit(): void {
    this.onStatus?.(this.state);
  }

  // Reopening even the same project restarts the editor's revision counter.
  // Jobs already in the chain retain their original revision records.
  beginSession(): void {
    this.cancelPendingRecovery();
    this.revisions.clear();
  }

  private revisionsFor(projectId: string) {
    if (!this.revisions.has(projectId)) this.revisions.set(projectId, { requested: -1, committed: -1 });
    return this.revisions.get(projectId)!;
  }

  /** Enqueue an explicit save. Superseded older snapshots for the same project are skipped. */
  enqueueSave(job: SaveJob): Promise<{ saved: boolean; stale: boolean; savedAt: number }> {
    const projectId = job.project.id;
    const revisions = this.revisionsFor(projectId);
    revisions.requested = Math.max(revisions.requested, job.revision);
    const snapshot = structuredClone(job.project);
    this._state.pendingWrites++;
    this._state.status = "saving";
    this._state.lastErrorCode = null;
    this._state.lastErrorMessage = null;
    this.emit();

    const run = async (): Promise<{ saved: boolean; stale: boolean; savedAt: number }> => {
      try {
        if (job.revision < revisions.requested) {
          return { saved: false, stale: true, savedAt: this._state.lastSavedAt };
        }
        await this.store.save(snapshot);
        const ts = this.now();
        revisions.committed = job.revision;
        // Only retire a draft written by this session. Another tab may have
        // replaced it since the last flush, even at a lower revision number.
        if (revisions.recovery && revisions.recovery.revision <= job.revision) {
          try {
            await this.store.removeRecovery(projectId, revisions.recovery);
            delete revisions.recovery;
          } catch {
            /* non-fatal cleanup */
          }
        }
        const newerArrived = revisions.requested > job.revision;
        this._state.lastSavedAt = ts;
        this._state.lastSavedRevision = job.revision;
        this._state.status = newerArrived ? "saved-stale" : "saved";
        this._state.lastErrorCode = null;
        this._state.lastErrorMessage = null;
        return { saved: true, stale: newerArrived, savedAt: ts };
      } catch (err) {
        const info = classifyStorageError(err);
        this._state.status = "error";
        this._state.lastErrorCode = info.code;
        this._state.lastErrorMessage = info.message;
        throw err;
      } finally {
        this._state.pendingWrites = Math.max(0, this._state.pendingWrites - 1);
        this.emit();
      }
    };

    const resultPromise = this.chain.then(run, run);
    this.chain = resultPromise.then(() => undefined, () => undefined);
    return resultPromise;
  }

  /** Debounce a local recovery snapshot write. */
  scheduleRecovery(snapshot: RecoverySnapshot): void {
    this.queuedRecovery = { snapshot: structuredClone(snapshot) };
    if (this.recoveryTimer !== undefined) clearTimeout(this.recoveryTimer);
    if (this.debounceMs <= 0) {
      void this.flushRecovery();
      return;
    }
    this.recoveryTimer = setTimeout(() => {
      this.recoveryTimer = undefined;
      void this.flushRecovery();
    }, this.debounceMs);
  }

  /** Immediately flush any queued debounced recovery snapshot. */
  async flushRecovery(): Promise<boolean> {
    if (this.recoveryTimer !== undefined) {
      clearTimeout(this.recoveryTimer);
      this.recoveryTimer = undefined;
    }
    const job = this.queuedRecovery;
    if (!job) return false;
    this.queuedRecovery = null;
    const revisions = this.revisionsFor(job.snapshot.projectId);
    this._state.recoveryStatus = "saving";
    this.emit();
    const run = async (): Promise<boolean> => {
      try {
        // Check inside the chain: a save ahead of this flush may still fail.
        if (job.snapshot.revision <= revisions.committed) {
          this._state.recoveryStatus = "idle";
          return false;
        }
        await this.store.saveRecovery(job.snapshot);
        revisions.recovery = job.snapshot;
        this._state.recoveryStatus = "saved";
        this._state.recoveryUpdatedAt = job.snapshot.updatedAt || this.now();
        return true;
      } catch (err) {
        const info = classifyStorageError(err);
        this._state.recoveryStatus = "error";
        this._state.lastErrorCode = info.code;
        this._state.lastErrorMessage = info.message;
        return false;
      } finally {
        this.emit();
      }
    };
    const p = this.chain.then(run, run);
    this.chain = p.then(() => undefined, () => undefined);
    return p;
  }

  cancelPendingRecovery(): void {
    if (this.recoveryTimer !== undefined) {
      clearTimeout(this.recoveryTimer);
      this.recoveryTimer = undefined;
    }
    this.queuedRecovery = null;
  }
}

export type AudioOwner =
  | "idle"
  | "transport"
  | "melody"
  | "rehearsal"
  | "rig"
  | "audition";

/**
 * Single audio ownership coordinator.
 * Guarantees that claiming audio for any feature cleanly releases the prior owner
 * and advances a monotonic generation token so stale async resumes/auditions abort safely.
 */
export class AudioOwnerController {
  private _owner: AudioOwner = "idle";
  private _token = 0;
  private releaseCurrent?: () => void;

  get owner(): AudioOwner { return this._owner; }
  get token(): number { return this._token; }

  claim(nextOwner: AudioOwner, onRelease?: () => void): number {
    const prevRelease = this.releaseCurrent;
    this.releaseCurrent = undefined;
    this._token++;
    this._owner = nextOwner;
    if (prevRelease) {
      try { prevRelease(); } catch { /* ignore cleanup error */ }
    }
    this.releaseCurrent = onRelease;
    return this._token;
  }

  release(expectedOwner?: AudioOwner): number {
    if (expectedOwner && this._owner !== expectedOwner) return this._token;
    const prevRelease = this.releaseCurrent;
    this.releaseCurrent = undefined;
    this._token++;
    this._owner = "idle";
    if (prevRelease) {
      try { prevRelease(); } catch { /* ignore cleanup error */ }
    }
    return this._token;
  }

  isCurrent(token: number): boolean {
    return token === this._token;
  }
}

export interface DiagnosticsInput {
  sampleRate: number | null;
  audioContextState: string;
  pendingEvents: number;
  audioOwner: AudioOwner;
  transportState: string;
  activeProjectId: string;
  writeState: WriteQueueState;
  dirty: boolean;
  revision: number;
  missingAudioCount: number;
  storageAvailable: boolean;
}

export interface SanitizedDiagnosticsReport {
  readonly generatedAt: string;
  readonly sampleRate: number | null;
  readonly audioContextState: string;
  readonly pendingEvents: number;
  readonly audioOwner: AudioOwner;
  readonly transportState: string;
  readonly activeProjectIdShort: string;
  readonly lastWriteStatus: WriteStatus;
  readonly lastSavedAt: string | null;
  readonly lastWriteErrorCode: StorageErrorCode | null;
  readonly recoveryStatus: WriteStatus;
  readonly recoveryUpdatedAt: string | null;
  readonly pendingWrites: number;
  readonly dirty: boolean;
  readonly revision: number;
  readonly missingAudioCount: number;
  readonly storageAvailable: boolean;
  readonly privacyNote: string;
}

export function shortenProjectId(id: string): string {
  const clean = (id || "").trim();
  if (!clean) return "none";
  return clean.length <= 8 ? clean : `${clean.slice(0, 8)}…`;
}

/**
 * Produces a strictly sanitized local diagnostics object.
 * Never includes lyrics, song titles, songbook entries, recordings, or personal device names.
 */
export function buildDiagnosticsReport(input: DiagnosticsInput): SanitizedDiagnosticsReport {
  return {
    generatedAt: new Date().toISOString(),
    sampleRate: typeof input.sampleRate === "number" && Number.isFinite(input.sampleRate) ? input.sampleRate : null,
    audioContextState: input.audioContextState || "uninitialized",
    pendingEvents: Math.max(0, Math.floor(input.pendingEvents)),
    audioOwner: input.audioOwner,
    transportState: input.transportState || "stopped",
    activeProjectIdShort: shortenProjectId(input.activeProjectId),
    lastWriteStatus: input.writeState.status,
    lastSavedAt: input.writeState.lastSavedAt > 0 ? new Date(input.writeState.lastSavedAt).toISOString() : null,
    lastWriteErrorCode: input.writeState.lastErrorCode,
    recoveryStatus: input.writeState.recoveryStatus,
    recoveryUpdatedAt: input.writeState.recoveryUpdatedAt > 0 ? new Date(input.writeState.recoveryUpdatedAt).toISOString() : null,
    pendingWrites: input.writeState.pendingWrites,
    dirty: Boolean(input.dirty),
    revision: input.revision,
    missingAudioCount: Math.max(0, Math.floor(input.missingAudioCount)),
    storageAvailable: Boolean(input.storageAvailable),
    privacyNote: "Excludes song titles, lyrics, songbook notes, audio recordings, and personal device names.",
  };
}
