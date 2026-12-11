import { MMKV } from 'nitro-mmkv';

/**
 * The app's MMKV store (`nitro-mmkv`), opened on first use. Every call is synchronous and never
 * throws: when the store cannot be opened or a call fails, reads return `undefined` and writes
 * return `false`, so the app keeps working without persistence.
 */

export const appStorage = {
  isAvailable,
  readString,
  readBoolean,
  write,
};

const STORE_ID = 'shelfmark';

let store: MMKV | null | undefined;

function open(): MMKV | null {
  if (store === undefined) {
    try {
      store = new MMKV({ id: STORE_ID });
    } catch (error) {
      console.warn('Shelfmark storage is unavailable:', error);
      store = null;
    }
  }
  return store;
}

/** True when the store opened. */
function isAvailable(): boolean {
  return open() !== null;
}

function readString(key: string): string | undefined {
  try {
    return open()?.getString(key);
  } catch {
    return undefined;
  }
}

function readBoolean(key: string): boolean | undefined {
  try {
    return open()?.getBoolean(key);
  } catch {
    return undefined;
  }
}

/** Returns whether the value was saved. */
function write(key: string, value: string | boolean): boolean {
  const opened = open();
  if (opened === null) return false;
  try {
    opened.set(key, value);
    return true;
  } catch (error) {
    console.warn(`Shelfmark storage could not save "${key}":`, error);
    return false;
  }
}
