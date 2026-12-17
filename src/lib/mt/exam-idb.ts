export interface ExamResponseEntry {
  o?: 'a' | 'b' | 'c' | 'd' | null;
  r?: boolean;
  t: number;
}

export interface ExamCheckpointRecord {
  attempt_id: string;
  device_id: string;
  responses: Record<string, ExamResponseEntry>;
  current_index: number;
  savedAt: number;
}

const DB_NAME = 'mt_exam_recovery';
const DB_VERSION = 1;
const STORE_NAME = 'checkpoints';

function openExamDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'attempt_id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveExamCheckpointIdb(record: ExamCheckpointRecord): Promise<void> {
  const db = await openExamDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadExamCheckpointIdb(
  attemptId: string
): Promise<ExamCheckpointRecord | null> {
  const db = await openExamDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(attemptId);
      req.onsuccess = () => {
        const val = req.result as ExamCheckpointRecord | undefined;
        db.close();
        resolve(val ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function deleteExamCheckpointIdb(attemptId: string): Promise<void> {
  const db = await openExamDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(attemptId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
