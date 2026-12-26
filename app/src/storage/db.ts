// Project persistence. IndexedDB in the browser; the factory is injected so tests can use an in-memory IndexedDB.
import { parseProject, type Project } from "./project.ts";

export interface ProjectSummary { id: string; name: string; updatedAt: number }
export interface AudioBlob { data: ArrayBuffer; mime: string }

export interface RecoverySnapshot {
  readonly version: 1;
  readonly projectId: string;
  readonly projectName: string;
  readonly savedAt: number;
  readonly updatedAt: number;
  readonly revision: number;
  readonly project: Project;
  readonly songbookRaw?: string | null;
  readonly stars?: string[];
}

export type StorageErrorCode =
  | "quota"
  | "permission"
  | "blocked"
  | "corrupt"
  | "unavailable"
  | "transaction";

export interface ClassifiedStorageError {
  readonly code: StorageErrorCode;
  readonly message: string;
  readonly action: string;
}

export function classifyStorageError(err: unknown): ClassifiedStorageError {
  const name = err instanceof Error ? err.name : "";
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const lower = `${name} ${msg}`.toLowerCase();
  if (lower.includes("quota") || lower.includes("ns_error_dom_quota") || lower.includes("disk full")) {
    return {
      code: "quota",
      message: "Browser storage is full, so this change was not saved locally.",
      action: "Export JSON or a .pocket backup right now, then free space or remove older projects.",
    };
  }
  if (lower.includes("securityerror") || lower.includes("permission") || lower.includes("private")) {
    return {
      code: "permission",
      message: "Browser storage permission is blocked in this profile.",
      action: "Export JSON or a .pocket backup to keep your song, or allow site storage in browser settings.",
    };
  }
  if (lower.includes("blocked") || lower.includes("versionerror")) {
    return {
      code: "blocked",
      message: "Local storage is waiting on another open Pocket Rehearsal tab.",
      action: "Close other tabs for this site and click Save again, or Export JSON as a backup.",
    };
  }
  if (lower.includes("could not be opened") || lower.includes("validation") || lower.includes("corrupt") || lower.includes("json")) {
    return {
      code: "corrupt",
      message: msg || "The stored project record is damaged and could not be opened.",
      action: "Open another project, restore a .pocket backup, or import a JSON copy.",
    };
  }
  if (lower.includes("not available") || lower.includes("unavailable")) {
    return {
      code: "unavailable",
      message: "IndexedDB storage is unavailable in this browser session.",
      action: "Use Export JSON or Portable Backup to save your work to disk.",
    };
  }
  return {
    code: "transaction",
    message: msg || "Browser storage transaction failed before saving.",
    action: "Retry Save, or Export JSON / Portable Backup so you do not lose your current edits.",
  };
}

export interface ProjectStore {
  save(project: Project): Promise<void>;
  addWithAudio(project: Project, recordings: ReadonlyMap<string, AudioBlob>): Promise<void>;
  load(id: string): Promise<Project | undefined>;
  list(): Promise<ProjectSummary[]>;
  remove(id: string): Promise<void>;
  putAudio(id: string, data: ArrayBuffer, mime: string): Promise<void>;
  getAudio(id: string): Promise<AudioBlob | undefined>;
  saveRecovery(snapshot: RecoverySnapshot): Promise<void>;
  loadRecovery(projectId: string): Promise<RecoverySnapshot | undefined>;
  listRecoveries(): Promise<RecoverySnapshot[]>;
  removeRecovery(projectId: string, expected?: RecoverySnapshot): Promise<void>;
  deleteAudioIfUnreferenced(audioId: string): Promise<boolean>;
  close(): void;
}

interface ProjectRecord { id: string; name: string; updatedAt: number; data: unknown }
interface AudioRecord { id: string; mime: string; data: ArrayBuffer }
interface RecoveryRecord {
  version: 1;
  projectId: string;
  projectName: string;
  savedAt: number;
  updatedAt: number;
  revision: number;
  data: unknown;
  songbookRaw?: string | null;
  stars?: string[];
}

export interface IndexedDbStoreOptions { factory?: IDBFactory; dbName?: string; now?: () => number }

const DB_VERSION = 2;

const request = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error("IndexedDB request failed"));
  });

const done = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });

export function projectReferencesAudio(data: unknown, audioId: string): boolean {
  // load() also accepts records containing serialized project JSON.
  if (typeof data === "string") {
    try { data = JSON.parse(data); }
    catch { return true; } // Cannot establish that deleting a take is safe.
  }
  if (!data || typeof data !== "object") return false;
  const tracks = (data as { tracks?: unknown }).tracks;
  if (!Array.isArray(tracks)) return false;
  const mixer = (data as { mixer?: Record<string, { fx?: { cabIrAssetId?: unknown } }> }).mixer;
  if (mixer && typeof mixer === "object") {
    for (const busKey of ["group", "room", "delay", "master"]) {
      if (mixer[busKey]?.fx?.cabIrAssetId === audioId) return true;
    }
  }
  for (const track of tracks) {
    if ((track as { fx?: { cabIrAssetId?: unknown } })?.fx?.cabIrAssetId === audioId) {
      return true;
    }
    const samplerZones = (track as { samplerPatch?: { zones?: unknown } })?.samplerPatch?.zones;
    if (Array.isArray(samplerZones)) {
      for (const zone of samplerZones) {
        if ((zone as { assetId?: unknown })?.assetId === audioId) return true;
      }
    }
    const clips = (track as { clips?: unknown })?.clips;
    if (!Array.isArray(clips)) continue;
    for (const clip of clips) {
      if ((clip as { kind?: unknown; audioId?: unknown })?.kind === "audio" && (clip as { audioId?: unknown }).audioId === audioId) {
        return true;
      }
    }
    const plugins = (track as { plugins?: unknown })?.plugins;
    if (Array.isArray(plugins)) {
      for (const inst of plugins) {
        const assets = (inst as { assets?: unknown })?.assets;
        if (!Array.isArray(assets)) continue;
        for (const asset of assets) {
          if ((asset as { role?: unknown; id?: unknown })?.role === "audio" && (asset as { id?: unknown }).id === audioId) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

function recoveryRecord(snapshot: RecoverySnapshot, now: () => number): RecoveryRecord {
  const data = parseProject(snapshot.project);
  if (snapshot.version !== 1 || snapshot.projectId !== data.id ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      !Number.isFinite(snapshot.savedAt) || !Number.isFinite(snapshot.updatedAt)) {
    throw Error("Invalid recovery snapshot.");
  }
  return {
    version: 1, projectId: data.id, projectName: data.name, data,
    savedAt: snapshot.savedAt, updatedAt: snapshot.updatedAt || now(), revision: snapshot.revision,
    songbookRaw: snapshot.songbookRaw, stars: snapshot.stars ? [...snapshot.stars] : undefined,
  };
}

function supersedes(existing: RecoveryRecord | undefined, next: RecoveryRecord): boolean {
  if (!existing) return true;
  // Revisions restart at zero when the project is reopened.
  return next.updatedAt >= existing.updatedAt &&
    (next.savedAt > existing.savedAt || next.revision >= existing.revision);
}

function matchesRecovery(rec: RecoveryRecord | undefined, expected: RecoverySnapshot): boolean {
  return rec?.projectId === expected.projectId && rec.savedAt === expected.savedAt &&
    rec.updatedAt === expected.updatedAt && rec.revision === expected.revision;
}

function hydrateRecovery(rec: RecoveryRecord): RecoverySnapshot | undefined {
  if (!rec || rec.version !== 1 || typeof rec.projectId !== "string") return undefined;
  try {
    const project = parseProject(rec.data);
    if (project.id !== rec.projectId) return undefined;
    return {
      version: 1,
      projectId: rec.projectId,
      projectName: typeof rec.projectName === "string" ? rec.projectName : project.name,
      savedAt: typeof rec.savedAt === "number" && Number.isFinite(rec.savedAt) ? rec.savedAt : 0,
      updatedAt: typeof rec.updatedAt === "number" && Number.isFinite(rec.updatedAt) ? rec.updatedAt : 0,
      revision: typeof rec.revision === "number" && Number.isFinite(rec.revision) ? rec.revision : 0,
      project,
      songbookRaw: typeof rec.songbookRaw === "string" || rec.songbookRaw === null ? rec.songbookRaw : undefined,
      stars: Array.isArray(rec.stars) ? rec.stars.filter((s): s is string => typeof s === "string") : undefined,
    };
  } catch {
    return undefined;
  }
}

export class IndexedDbProjectStore implements ProjectStore {
  private factory: IDBFactory;
  private dbName: string;
  private now: () => number;
  private dbPromise?: Promise<IDBDatabase>;

  constructor(o: IndexedDbStoreOptions = {}) {
    const f = o.factory ?? (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    if (!f) throw new Error("IndexedDB is not available in this environment");
    this.factory = f;
    this.dbName = o.dbName ?? "songwriting-studio";
    this.now = o.now ?? (() => Date.now());
  }

  private open(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      let syncFailed = false;
      const pending = new Promise<IDBDatabase>((resolve, reject) => {
        let req: IDBOpenDBRequest;
        try {
          req = this.factory.open(this.dbName, DB_VERSION);
        } catch (err) {
          syncFailed = true;
          reject(err);
          return;
        }
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" });
          if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio", { keyPath: "id" });
          if (!db.objectStoreNames.contains("recovery")) db.createObjectStore("recovery", { keyPath: "projectId" });
        };
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => {
            db.close();
            if (this.dbPromise === pending) this.dbPromise = undefined;
          };
          db.onclose = () => {
            if (this.dbPromise === pending) this.dbPromise = undefined;
          };
          resolve(db);
        };
        req.onerror = () => {
          if (this.dbPromise === pending) this.dbPromise = undefined;
          reject(req.error ?? new Error("Could not open IndexedDB"));
        };
        req.onblocked = () => {
          if (this.dbPromise === pending) this.dbPromise = undefined;
          reject(new Error("IndexedDB open is blocked by another tab using an older version"));
        };
      });
      if (!syncFailed) this.dbPromise = pending;
      else return pending;
    }
    return this.dbPromise;
  }

  async save(project: Project): Promise<void> {
    const valid = parseProject(project); // never persist something we could not load again
    const db = await this.open();
    const tx = db.transaction("projects", "readwrite");
    const rec: ProjectRecord = { id: valid.id, name: valid.name, updatedAt: this.now(), data: valid };
    tx.objectStore("projects").put(rec);
    await done(tx);
  }

  /** A duplicate key or quota failure must roll back the complete restore. */
  async addWithAudio(project: Project, recordings: ReadonlyMap<string, AudioBlob>): Promise<void> {
    const valid = parseProject(project);
    const db = await this.open();
    const tx = db.transaction(["projects", "audio"], "readwrite");
    try {
      const record: ProjectRecord = { id: valid.id, name: valid.name, updatedAt: this.now(), data: valid };
      tx.objectStore("projects").add(record);
      const audio = tx.objectStore("audio");
      for (const [id, { mime, data }] of recordings) audio.add({ id, mime, data });
    } catch (error) {
      // A synchronous structured-clone failure will not abort a transaction by itself.
      tx.abort();
      throw error;
    }
    await done(tx);
  }

  async load(id: string): Promise<Project | undefined> {
    const db = await this.open();
    const rec = (await request(db.transaction("projects").objectStore("projects").get(id))) as ProjectRecord | undefined;
    if (!rec) return undefined;
    try {
      const project = parseProject(rec.data);
      if (project.id !== id) throw Error("Project ID does not match its storage key.");
      return project;
    }
    catch (e) { (e as Error).message = `Stored project "${id}" could not be opened. ${(e as Error).message}`; throw e; }
  }

  async list(): Promise<ProjectSummary[]> {
    const db = await this.open();
    const all = (await request(db.transaction("projects").objectStore("projects").getAll())) as ProjectRecord[];
    return all.map(({ id, name, updatedAt }) => ({ id, name, updatedAt })).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async remove(id: string): Promise<void> {
    const db = await this.open();
    const tx = db.transaction("projects", "readwrite");
    tx.objectStore("projects").delete(id);
    await done(tx);
  }

  async putAudio(id: string, data: ArrayBuffer, mime: string): Promise<void> {
    if (!id.trim()) throw new Error("Audio id required");
    const db = await this.open();
    const tx = db.transaction("audio", "readwrite");
    const rec: AudioRecord = { id, mime, data };
    tx.objectStore("audio").put(rec);
    await done(tx);
  }

  async getAudio(id: string): Promise<AudioBlob | undefined> {
    const db = await this.open();
    const rec = (await request(db.transaction("audio").objectStore("audio").get(id))) as AudioRecord | undefined;
    return rec ? { data: rec.data, mime: rec.mime } : undefined;
  }

  async saveRecovery(snapshot: RecoverySnapshot): Promise<void> {
    const rec = recoveryRecord(snapshot, this.now);
    const db = await this.open();
    const tx = db.transaction("recovery", "readwrite");
    const store = tx.objectStore("recovery");
    const getReq = store.get(rec.projectId);
    getReq.onsuccess = () => {
      if (supersedes(getReq.result, rec)) store.put(rec);
    };
    await done(tx);
  }

  async loadRecovery(projectId: string): Promise<RecoverySnapshot | undefined> {
    const db = await this.open();
    const rec = (await request(db.transaction("recovery").objectStore("recovery").get(projectId))) as RecoveryRecord | undefined;
    return rec ? hydrateRecovery(rec) : undefined;
  }

  async listRecoveries(): Promise<RecoverySnapshot[]> {
    const db = await this.open();
    const all = (await request(db.transaction("recovery").objectStore("recovery").getAll())) as RecoveryRecord[];
    const out: RecoverySnapshot[] = [];
    for (const rec of all) {
      const h = hydrateRecovery(rec);
      if (h) out.push(h);
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async removeRecovery(projectId: string, expected?: RecoverySnapshot): Promise<void> {
    const db = await this.open();
    const tx = db.transaction("recovery", "readwrite");
    const store = tx.objectStore("recovery");
    if (expected) {
      const read = store.get(projectId);
      read.onsuccess = () => {
        if (matchesRecovery(read.result, expected)) store.delete(projectId);
      };
    } else store.delete(projectId);
    await done(tx);
  }

  /** Only delete an audio blob if no saved project or recovery snapshot references it. */
  async deleteAudioIfUnreferenced(audioId: string): Promise<boolean> {
    if (!audioId.trim()) return false;
    const db = await this.open();
    const tx = db.transaction(["projects", "recovery", "audio"], "readwrite");
    let deleted = false;
    const pReq = tx.objectStore("projects").getAll();
    pReq.onsuccess = () => {
      const projects = (pReq.result ?? []) as ProjectRecord[];
      for (const p of projects) {
        if (projectReferencesAudio(p.data, audioId)) return;
      }
      const rReq = tx.objectStore("recovery").getAll();
      rReq.onsuccess = () => {
        const recoveries = (rReq.result ?? []) as RecoveryRecord[];
        for (const r of recoveries) {
          if (projectReferencesAudio(r.data, audioId)) return;
        }
        const audio = tx.objectStore("audio");
        const key = audio.getKey(audioId);
        key.onsuccess = () => {
          if (key.result === undefined) return;
          audio.delete(audioId);
          deleted = true;
        };
      };
    };
    await done(tx);
    return deleted;
  }

  close(): void {
    this.dbPromise?.then((db) => db.close(), () => {});
    this.dbPromise = undefined;
  }
}

/** In-memory store with the same contract (tests, and a fallback when IndexedDB is unavailable). */
export class MemoryProjectStore implements ProjectStore {
  private projects = new Map<string, ProjectRecord>();
  private audio = new Map<string, AudioRecord>();
  private recoveries = new Map<string, RecoveryRecord>();
  private now: () => number;
  constructor(now: () => number = () => Date.now()) { this.now = now; }
  async save(p: Project) { const v = parseProject(p); this.projects.set(v.id, { id: v.id, name: v.name, updatedAt: this.now(), data: structuredClone(v) }); }
  async addWithAudio(project: Project, recordings: ReadonlyMap<string, AudioBlob>) {
    const valid = parseProject(project);
    if (this.projects.has(valid.id)) throw Error("Project already exists.");
    const copies: AudioRecord[] = [];
    for (const [id, { mime, data }] of recordings) {
      if (this.audio.has(id)) throw Error("Audio already exists.");
      copies.push({ id, mime, data: data.slice(0) });
    }
    this.projects.set(valid.id, { id: valid.id, name: valid.name, updatedAt: this.now(), data: valid });
    for (const rec of copies) this.audio.set(rec.id, rec);
  }
  async load(id: string) { const r = this.projects.get(id); return r ? parseProject(structuredClone(r.data)) : undefined; }
  async list() { return [...this.projects.values()].map(({ id, name, updatedAt }) => ({ id, name, updatedAt })).sort((a, b) => b.updatedAt - a.updatedAt); }
  async remove(id: string) { this.projects.delete(id); }
  async putAudio(id: string, data: ArrayBuffer, mime: string) { this.audio.set(id, { id, mime, data: data.slice(0) }); }
  async getAudio(id: string) { const r = this.audio.get(id); return r ? { data: r.data.slice(0), mime: r.mime } : undefined; }
  async saveRecovery(snapshot: RecoverySnapshot) {
    const rec = recoveryRecord(snapshot, this.now);
    if (supersedes(this.recoveries.get(rec.projectId), rec)) this.recoveries.set(rec.projectId, rec);
  }
  async loadRecovery(projectId: string) {
    const rec = this.recoveries.get(projectId);
    return rec ? hydrateRecovery(structuredClone(rec)) : undefined;
  }
  async listRecoveries() {
    const out: RecoverySnapshot[] = [];
    for (const rec of this.recoveries.values()) {
      const h = hydrateRecovery(structuredClone(rec));
      if (h) out.push(h);
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  }
  async removeRecovery(projectId: string, expected?: RecoverySnapshot) {
    if (!expected || matchesRecovery(this.recoveries.get(projectId), expected)) this.recoveries.delete(projectId);
  }
  async deleteAudioIfUnreferenced(audioId: string): Promise<boolean> {
    for (const p of this.projects.values()) if (projectReferencesAudio(p.data, audioId)) return false;
    for (const r of this.recoveries.values()) if (projectReferencesAudio(r.data, audioId)) return false;
    return this.audio.delete(audioId);
  }
  close() {}
}
