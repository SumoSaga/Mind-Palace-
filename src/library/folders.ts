import { cachedDriveToken, cachedFullDriveToken, getDriveFileToken, getDriveToken, getFullDriveToken } from '../gdocs/google';
import type { Item } from '../store';
import type { DriveFile } from './classify';
import { driveError } from './drive';

/**
 * Mind Palace folders: real folders in Google Drive, inside one folder named
 * "Mind Palace" that the app makes the first time it is needed. A folder shows
 * on the canvas as a card; things dropped on the card are saved into the
 * folder in Drive, and opening it lists what is there.
 *
 * Writing uses Google's "drive.file" permission, which only reaches files and
 * folders this app has made itself, never the rest of the Drive. A folder you
 * already had can be put on the canvas too; the first time something is put
 * into one of those, Google is asked for access to the whole Drive.
 */

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
export const FOLDER_TYPE = 'application/vnd.google-apps.folder';
const GOOGLE_DOC = 'application/vnd.google-apps.document';
/** Small files go in one request; larger ones in Google's two-step upload. */
const SIMPLE_LIMIT = 4 * 1024 * 1024;

// --- events: a folder's contents changed; a folder should be opened ----------

const changed = new Set<(folderId: string) => void>();
export function onFolderChanged(listener: (folderId: string) => void) {
  changed.add(listener);
  return () => void changed.delete(listener);
}

export interface FolderRef {
  id: string;
  name: string;
}
const openers = new Set<(folder: FolderRef | null) => void>();
/** Opens a folder in the Library panel. */
export const openFolder = (folder: FolderRef) => openers.forEach((l) => l(folder));
/** Opens the Library panel at the top of the Drive. */
export const openLibrary = () => openers.forEach((l) => l(null));
export function onOpenFolder(listener: (folder: FolderRef | null) => void) {
  openers.add(listener);
  return () => void openers.delete(listener);
}

// --- Drive requests ------------------------------------------------------------

/** A Drive error, remembering whether Google said "no access to that file" (as opposed to anything else). */
async function failure(response: Response): Promise<Error & { noAccess?: boolean }> {
  const err: Error & { noAccess?: boolean } = await driveError(response);
  err.noAccess = response.status === 404 || (response.status === 403 && !/switched off/.test(err.message));
  return err;
}

async function drive<T>(url: string, init: RequestInit, token: string): Promise<T> {
  const response = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
  if (!response.ok) throw await failure(response);
  return (await response.json()) as T;
}

let rootFolder: Promise<string> | null = null;

/** The "Mind Palace" folder at the top of My Drive, made if it is not there yet. */
function mindPalaceFolder(token: string): Promise<string> {
  rootFolder ??= (async () => {
    const q = "appProperties has { key='mindPalace' and value='root' } and trashed = false";
    const found = await drive<{ files: Array<{ id: string }> }>(
      `${API}?${new URLSearchParams({ q, fields: 'files(id)', pageSize: '1' })}`,
      {},
      token,
    );
    if (found.files[0]) return found.files[0].id;
    const made = await drive<{ id: string }>(
      `${API}?fields=id`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Mind Palace', mimeType: FOLDER_TYPE, appProperties: { mindPalace: 'root' } }),
      },
      token,
    );
    return made.id;
  })().catch((err: unknown) => {
    rootFolder = null;
    throw err;
  });
  return rootFolder;
}

/** Makes a folder inside "Mind Palace" in Google Drive and returns its id. */
export async function createFolder(name: string): Promise<string> {
  const token = await getDriveFileToken();
  const parent = await mindPalaceFolder(token);
  const made = await drive<{ id: string }>(
    `${API}?fields=id`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: FOLDER_TYPE, parents: [parent], appProperties: { mindPalace: 'folder' } }),
    },
    token,
  );
  return made.id;
}

/**
 * Saves data into a folder in Drive. With `convertTo`, Google turns it into
 * one of its own types (plain text into a Google Doc).
 */
export async function uploadToFolder(folderId: string, blob: Blob, name: string, convertTo?: string): Promise<void> {
  const full = cachedFullDriveToken();
  try {
    await upload(full ?? (await getDriveFileToken()), folderId, blob, name, convertTo);
  } catch (err) {
    // A folder Mind Palace did not make (one you already had) is out of reach
    // of the narrow permission: ask once for access to the whole Drive, and retry.
    if (full || !(err as { noAccess?: boolean }).noAccess) throw err;
    await upload(await getFullDriveToken(), folderId, blob, name, convertTo);
  }
  changed.forEach((l) => l(folderId));
}

async function upload(token: string, folderId: string, blob: Blob, name: string, convertTo?: string): Promise<void> {
  const type = blob.type || 'application/octet-stream';
  const meta = JSON.stringify({ name, parents: [folderId], ...(convertTo ? { mimeType: convertTo } : {}) });
  if (blob.size <= SIMPLE_LIMIT) {
    const boundary = `mindpalace${Math.random().toString(36).slice(2)}`;
    const body = new Blob([
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${type}\r\n\r\n`,
      blob,
      `\r\n--${boundary}--`,
    ]);
    await drive(`${UPLOAD}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body }, token);
  } else {
    const start = await fetch(`${UPLOAD}?uploadType=resumable&fields=id`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type },
      body: meta,
    });
    if (!start.ok) throw await failure(start);
    const session = start.headers.get('Location');
    if (!session) throw new Error('Google did not accept the upload. Try a smaller file.');
    const put = await fetch(session, { method: 'PUT', headers: { 'Content-Type': type }, body: blob });
    if (!put.ok) throw await failure(put);
  }
}

/**
 * Folders already in Google Drive, most recently changed first, for putting
 * one on the canvas instead of making a new one. Mind Palace's own come first.
 */
export async function listFolders(search = ''): Promise<Array<DriveFile & { ours: boolean }>> {
  const token = await getDriveToken();
  const terms = [`mimeType = '${FOLDER_TYPE}'`, 'trashed = false'];
  const words = search.trim().replace(/['\\]/g, '');
  if (words) terms.push(`name contains '${words}'`);
  const params = new URLSearchParams({
    q: terms.join(' and '),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,appProperties)',
    pageSize: '40',
  });
  const result = await drive<{ files: Array<DriveFile & { appProperties?: Record<string, string> }> }>(`${API}?${params}`, {}, token);
  const listed = result.files
    .filter((f) => f.appProperties?.mindPalace !== 'root')
    .map((f) => ({ ...f, ours: f.appProperties?.mindPalace === 'folder' }));
  return [...listed.filter((f) => f.ours), ...listed.filter((f) => !f.ours)];
}

/**
 * What is in a folder, newest first. Uses a Drive token already granted in
 * this session; returns null when there is none, rather than opening a sign-in window.
 */
export async function peekFolder(folderId: string): Promise<DriveFile[] | null> {
  const token = cachedDriveToken();
  if (!token) return null;
  const params = new URLSearchParams({
    q: `'${folderId}' in parents and trashed = false`,
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,thumbnailLink)',
    pageSize: '50',
  });
  const result = await drive<{ files: DriveFile[] }>(`${API}?${params}`, {}, token);
  return result.files;
}

// --- putting workspace items into a folder --------------------------------------

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** True for the kinds of item that can be saved into a folder. */
export const canGoInFolder = (item: Item) =>
  item.type === 'image' || item.type === 'text' || item.type === 'pdf' || item.type === 'video' || item.type === 'model';

/** Saves a workspace item into a Drive folder: pictures and files as they are, text as a Google Doc. */
export async function putItemInFolder(item: Item, folderId: string): Promise<void> {
  if (item.type === 'text') {
    const text = item.text ?? '';
    const first = text.replace(/[#*_{}]/g, '').trim().split('\n')[0].slice(0, 60).trim();
    await uploadToFolder(folderId, new Blob([text], { type: 'text/plain' }), first || 'Text', GOOGLE_DOC);
    return;
  }
  const address = item.type === 'image' ? item.src : item.url;
  if (!address || !canGoInFolder(item)) throw new Error('Only pictures, text, PDFs, videos and 3D models can be put in a folder.');
  const blob = await (await fetch(address)).blob();
  const extension = EXTENSIONS[blob.type];
  const name = item.label ?? (extension ? `Picture.${extension}` : 'File');
  await uploadToFolder(folderId, blob, name);
}
