// Project persistence. IndexedDB in the browser; the factory is injected so tests can use an in-memory IndexedDB.
import { parseProject, type Project } from "./project.ts";

export interface ProjectSummary { id: string; name: string; updatedAt: number }
export interface AudioBlob { data: ArrayBuffer; mime: string }

export interface ProjectStore {
  save(project: Project): Promise<void>;
  addWithAudio(project: Project, recordings: ReadonlyMap<string, AudioBlob>): Promise<void>;
  load(id: string): Promise<Project | undefined>;
  list(): Promise<ProjectSummary[]>;
  remove(id: string): Promise<void>;
  putAudio(id: string, data: ArrayBuffer, mime: string): Promise<void>;
  getAudio(id: string): Promise<AudioBlob | undefined>;
  close(): void;
}

interface ProjectRecord { id: string; name: string; updatedAt: number; data: unknown }
interface AudioRecord { id: string; mime: string; data: ArrayBuffer }

export interface IndexedDbStoreOptions { factory?: IDBFactory; dbName?: string; now?: () => number }

const request = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error ?? new Error("IndexedDB request failed")); });
const done = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });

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
    this.dbPromise ??= new Promise((resolve, reject) => {
      const req = this.factory.open(this.dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" });
        if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Could not open IndexedDB"));
      req.onblocked = () => reject(new Error("IndexedDB open is blocked by another tab using an older version"));
    });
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
    try { return parseProject(rec.data); }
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

  close(): void {
    this.dbPromise?.then((db) => db.close(), () => {});
    this.dbPromise = undefined;
  }
}

/** In-memory store with the same contract (tests, and a fallback when IndexedDB is unavailable). */
export class MemoryProjectStore implements ProjectStore {
  private projects = new Map<string, ProjectRecord>();
  private audio = new Map<string, AudioRecord>();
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
  close() {}
}
