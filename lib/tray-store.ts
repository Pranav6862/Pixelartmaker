"use client";

/**
 * Tray storage.
 *
 * The Tray is a small local holding area shared by every image tool, so a result
 * from one tool can be picked up by the next one without re-uploading. Files are
 * kept as Blobs in IndexedDB, which is the only browser store that survives a
 * full page navigation (the site is a static export, so moving between tools is
 * a real document load) and can hold multi-megabyte images.
 *
 * Nothing here ever leaves the device: no network calls, no server.
 */

const DB_NAME = "pixelartmaker-tray";
const DB_VERSION = 1;
const STORE = "items";

/** How many images the Tray keeps. Older ones fall off the end. */
export const TRAY_MAX_ITEMS = 12;
/** Largest single image the Tray will hold. */
export const TRAY_MAX_ITEM_BYTES = 25 * 1024 * 1024;
/** Soft ceiling for the whole Tray, so we do not fill the user's browser quota. */
export const TRAY_MAX_TOTAL_BYTES = 80 * 1024 * 1024;

export type TrayItem = {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: number;
  /** Which tool produced it, shown in the panel so the list is readable. */
  source: string;
  width?: number;
  height?: number;
  blob: Blob;
};

export type TrayInput = {
  blob: Blob;
  name: string;
  source: string;
};

export type TrayFailure = "unavailable" | "unsupported" | "too-large" | "full";

export class TrayError extends Error {
  reason: TrayFailure;
  constructor(reason: TrayFailure, message: string) {
    super(message);
    this.name = "TrayError";
    this.reason = reason;
  }
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.reject(new TrayError("unavailable", "This browser cannot keep a Tray."));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      reject(new TrayError("unavailable", "This browser cannot keep a Tray."));
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new TrayError("unavailable", "The Tray is not available in this browser."));
    request.onblocked = () => reject(new TrayError("unavailable", "The Tray is blocked by another tab."));
  });
  // A failed open should be retried next time rather than cached forever.
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Tray storage failed."));
  });
}

async function readAll(db: IDBDatabase): Promise<TrayItem[]> {
  const store = db.transaction(STORE, "readonly").objectStore(STORE);
  const rows = await requestToPromise(store.getAll() as IDBRequest<TrayItem[]>);
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}

async function writeItems(db: IDBDatabase, items: TrayItem[]): Promise<void> {
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  for (const item of items) store.put(item);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Tray storage failed."));
    tx.onabort = () => reject(tx.error ?? new Error("Tray storage failed."));
  });
}

async function deleteIds(db: IDBDatabase, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  for (const id of ids) store.delete(id);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Tray storage failed."));
    tx.onabort = () => reject(tx.error ?? new Error("Tray storage failed."));
  });
}

/** True when the browser can hold a Tray at all (no private-mode surprises). */
export async function trayAvailable(): Promise<boolean> {
  try {
    await openDb();
    return true;
  } catch {
    return false;
  }
}

export async function listTrayItems(): Promise<TrayItem[]> {
  const db = await openDb();
  return readAll(db);
}

export async function getTrayItem(id: string): Promise<TrayItem | null> {
  const db = await openDb();
  const store = db.transaction(STORE, "readonly").objectStore(STORE);
  const row = await requestToPromise(store.get(id) as IDBRequest<TrayItem | undefined>);
  return row ?? null;
}

async function measure(blob: Blob): Promise<{ width?: number; height?: number }> {
  // Dimensions are a nicety for the panel; never block a save on them.
  if (typeof createImageBitmap !== "function") return {};
  try {
    const bitmap = await createImageBitmap(blob);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return {};
  }
}

/**
 * Adds one image. An identical file (same name, size and type) is replaced
 * rather than duplicated, so re-saving an updated result does not clutter the
 * Tray. Oldest entries are dropped to stay within the caps.
 */
export async function addTrayItem(input: TrayInput): Promise<{ item: TrayItem; replaced: boolean }> {
  const { blob, name, source } = input;
  const type = blob.type || "image/png";
  if (!type.startsWith("image/")) {
    throw new TrayError("unsupported", "The Tray holds images only.");
  }
  if (blob.size > TRAY_MAX_ITEM_BYTES) {
    throw new TrayError("too-large", `The Tray holds images up to ${Math.round(TRAY_MAX_ITEM_BYTES / (1024 * 1024))} MB.`);
  }
  const db = await openDb();
  const existing = await readAll(db);
  const duplicate = existing.find((item) => item.name === name && item.size === blob.size && item.type === type);
  const dimensions = await measure(blob);
  const item: TrayItem = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    type,
    size: blob.size,
    createdAt: Date.now(),
    source,
    ...dimensions,
    blob,
  };

  const kept = [item, ...existing.filter((row) => row.id !== duplicate?.id)];
  const survivors: TrayItem[] = [];
  let total = 0;
  for (const row of kept) {
    if (survivors.length >= TRAY_MAX_ITEMS) break;
    if (total + row.size > TRAY_MAX_TOTAL_BYTES && survivors.length > 0) continue;
    survivors.push(row);
    total += row.size;
  }
  const dropped = kept.filter((row) => !survivors.includes(row)).map((row) => row.id);

  try {
    await writeItems(db, [item]);
  } catch (error) {
    const quotaExceeded = error instanceof DOMException && (error.name === "QuotaExceededError" || error.code === 22);
    throw new TrayError("full", quotaExceeded ? "This browser is out of storage. Remove a Tray image and try again." : "The image could not be saved to the Tray.");
  }
  if (dropped.length) await deleteIds(db, dropped);
  return { item, replaced: Boolean(duplicate) };
}

export async function removeTrayItem(id: string): Promise<void> {
  const db = await openDb();
  await deleteIds(db, [id]);
}

export async function clearTrayItems(): Promise<void> {
  const db = await openDb();
  const all = await readAll(db);
  await deleteIds(db, all.map((item) => item.id));
}
