import { useEffect, useState } from 'react';
import type { DragEvent } from 'react';
import { downloadAddress, droppedAddresses, PageAddress } from '../dropped';
import { canWriteDrive, getDriveFileToken, getFullDriveToken, SignInBlocked } from '../gdocs/google';
import { showNotice } from '../notice';
import type { Item } from '../store';
import type { DriveFile } from './classify';
import { onFolderChanged, openFolder, peekFolder, uploadToFolder } from './folders';

/**
 * A Mind Palace folder on the canvas: its name, a peek at what is inside, and
 * a button to open it. Drop pictures or files from the computer on it, or drag
 * things on the canvas onto it, to save them into the folder in Google Drive.
 */
export function FolderCard({ item }: { item: Item }) {
  const folderId = item.driveId ?? '';
  const [files, setFiles] = useState<DriveFile[] | null>(null);
  const [version, setVersion] = useState(0);
  const [over, setOver] = useState(false);
  const [saving, setSaving] = useState(0);

  useEffect(() => onFolderChanged((id) => id === folderId && setVersion((v) => v + 1)), [folderId]);
  useEffect(() => {
    let live = true;
    peekFolder(folderId)
      .then((list) => live && setFiles(list))
      .catch(() => live && setFiles(null));
    return () => {
      live = false;
    };
  }, [folderId, version]);

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation(); // not also added to the canvas
    setOver(false);
    // Read what was dropped now: it is gone once this event is over.
    const dropped: Array<File | string> = Array.from(e.dataTransfer.files);
    if (!dropped.length) dropped.push(...droppedAddresses(e.dataTransfer));
    if (!dropped.length) return;
    // Google's permission window can only open from a click, not from a drop:
    // without permission yet, hold on to what was dropped and ask for a click.
    if (!canWriteDrive()) {
      setWaiting((w) => [...w, ...dropped]);
      return;
    }
    await save(dropped);
  }

  /** Things dropped while Google's permission was needed, kept until the button below is clicked. */
  const [waiting, setWaiting] = useState<Array<File | string>>([]);
  /** Which permission the waiting things need: to save at all, or (for a folder Mind Palace did not make) the whole Drive. */
  const [whole, setWhole] = useState(false);

  async function allowAndSave() {
    const things = waiting;
    try {
      await (whole ? getFullDriveToken() : getDriveFileToken());
    } catch (err) {
      showNotice(`Google did not give permission: ${err instanceof Error ? err.message : String(err)}`, true);
      return;
    }
    setWaiting([]);
    setWhole(false);
    await save(things);
  }

  async function save(things: Array<File | string>) {
    for (const thing of things) {
      setSaving((n) => n + 1);
      let file: File | null = null;
      try {
        // A picture or file dragged out of a web page is downloaded first.
        file = typeof thing === 'string' ? await downloadAddress(thing) : thing;
        await uploadToFolder(folderId, file, file.name);
        showNotice(`Saved ${file.name} in ${item.label ?? 'the folder'}.`);
      } catch (err) {
        if (err instanceof SignInBlocked && file) {
          // A folder you already had: saving there needs the wider permission, asked for with a click.
          setWaiting((w) => [...w, file!]);
          setWhole(true);
          continue;
        }
        const what = typeof thing === 'string' ? 'That' : thing.name;
        const why =
          err instanceof PageAddress
            ? 'it is a link to a web page. Drag the picture itself, or open the page and drag from there.'
            : err instanceof Error
              ? err.message
              : String(err);
        showNotice(`${what} was not saved: ${why}`, true);
      } finally {
        setSaving((n) => n - 1);
      }
    }
  }

  const open = () => openFolder({ id: folderId, name: item.label ?? 'Folder' });

  return (
    <div
      className={`folder-card${over ? ' folder-target' : ''}`}
      data-folder={folderId}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => void onDrop(e)}
      onDoubleClick={open}
    >
      <div className="folder-tab" />
      <div className="folder-peek">
        {files?.slice(0, 4).map((f) =>
          f.thumbnailLink ? (
            <img key={f.id} src={f.thumbnailLink} alt="" draggable={false} referrerPolicy="no-referrer" />
          ) : (
            <span key={f.id}>{f.name}</span>
          ),
        )}
      </div>
      <strong>{item.label ?? 'Folder'}</strong>
      {waiting.length > 0 && (
        <button className="folder-allow primary" onPointerDown={(e) => e.stopPropagation()} onClick={() => void allowAndSave()}>
          {whole ? 'Allow saving into this folder' : 'Allow saving to Drive'} ({waiting.length})
        </button>
      )}
      <span className="folder-count">
        {saving
          ? 'Saving…'
          : files
            ? `${files.length} ${files.length === 1 ? 'item' : 'items'} · drop things here`
            : 'Google Drive folder · drop things here'}
      </span>
      <button onPointerDown={(e) => e.stopPropagation()} onClick={open}>
        Open
      </button>
    </div>
  );
}
