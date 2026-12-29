// Hands a backup file over to the phone. The app itself sends nothing.
import { type Backup, backupFileName } from './backup.ts';

function download(file: File): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

export type HandedOver = 'shared' | 'downloaded' | 'cancelled';

/** Opens the share menu where the browser allows this kind of file, else downloads it. */
export async function handOver(backup: Backup, { share }: { share: boolean }): Promise<HandedOver> {
  const file = new File([JSON.stringify(backup)], backupFileName(new Date(backup.exportedAt)), { type: 'application/json' });
  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Some browsers refuse JSON files only at this point.
    }
  }
  download(file);
  return 'downloaded';
}
