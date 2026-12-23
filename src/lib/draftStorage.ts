import {
  BudgetSettings,
  FlowStroke,
  ImageAdjustments,
  Locale,
  MosaicCell,
  MosaicSettings,
  PaletteColor,
} from './types';

const DRAFT_META_KEY = 'tessacut_studio_draft_v3';
const LOCALE_KEY = 'tessacut_studio_locale';
const IDB_NAME = 'tessacut_studio_db';
const IDB_STORE = 'images';
const IDB_IMG_KEY = 'custom_uploaded_image';

export interface PersistedDraftMeta {
  version: 3;
  savedAt: number;
  locale: Locale;
  activeSampleId: string;
  projectName: string;
  hasCustomImage: boolean;
  sampleSrc?: string;
  settings: MosaicSettings;
  adjustments: ImageAdjustments;
  budget: BudgetSettings;
  disabledColorIds: string[];
  customColorsByScope: Record<string, PaletteColor[]>;
  overrides: [string, Partial<MosaicCell>][];
  completedColors: string[];
  flowStrokes?: FlowStroke[];
  maskTogglePoints?: { xNorm: number; yNorm: number; forceSubject: boolean }[];
}

function openImageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveImageToIdb(dataUrl: string | null): Promise<void> {
  try {
    const db = await openImageDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (dataUrl) {
        store.put(dataUrl, IDB_IMG_KEY);
      } else {
        store.delete(IDB_IMG_KEY);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB errors in restricted private browsing modes
  }
}

async function loadImageFromIdb(): Promise<string | null> {
  try {
    const db = await openImageDb();
    const res = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_IMG_KEY);
      req.onsuccess = () =>
        resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export function savePreferredLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // ignore
  }
}

export function loadPreferredLocale(): Locale | null {
  try {
    const val = localStorage.getItem(LOCALE_KEY);
    return val === 'en' || val === 'uk' ? val : null;
  } catch {
    return null;
  }
}

export async function saveStudioDraft(
  meta: Omit<PersistedDraftMeta, 'version' | 'savedAt'>,
  imageSrc: string
): Promise<void> {
  try {
    const isCustomDataUrl = imageSrc.startsWith('data:');
    const payload: PersistedDraftMeta = {
      ...meta,
      version: 3,
      savedAt: Date.now(),
      hasCustomImage: isCustomDataUrl,
      sampleSrc: isCustomDataUrl ? undefined : imageSrc,
    };
    localStorage.setItem(DRAFT_META_KEY, JSON.stringify(payload));
    if (isCustomDataUrl) {
      await saveImageToIdb(imageSrc);
    } else {
      await saveImageToIdb(null);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadStudioDraft(): Promise<{
  meta: PersistedDraftMeta;
  imageSrc: string | null;
} | null> {
  try {
    const raw = localStorage.getItem(DRAFT_META_KEY);
    if (!raw) return null;
    const meta = JSON.parse(raw) as PersistedDraftMeta;
    if (!meta || meta.version !== 3) return null;

    let imageSrc: string | null = meta.sampleSrc ?? null;
    if (meta.hasCustomImage) {
      imageSrc = await loadImageFromIdb();
    }
    return { meta, imageSrc };
  } catch {
    return null;
  }
}
