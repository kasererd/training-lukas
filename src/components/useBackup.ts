import { useState } from 'react';
import { createBackup } from '../storage/backup.ts';
import { handOver } from '../storage/backup-file.ts';
import type { Snapshot } from '../storage/db.ts';
import type { StoreActions } from '../storage/useStore.ts';

/** Creates a backup file. The file already contains its own date as the last backup. */
export function useBackup(data: Snapshot, actions: StoreActions) {
  const [message, setMessage] = useState<string>();

  async function save(share: boolean): Promise<boolean> {
    try {
      const now = new Date();
      const lastBackupAt = now.toISOString();
      const result = await handOver(createBackup({ ...data, settings: { ...data.settings, lastBackupAt } }, now), { share });
      if (result === 'cancelled') return false;
      actions.settings({ lastBackupAt });
      setMessage(result === 'downloaded' ? 'Die Sicherung liegt im Ordner „Downloads“ am Handy.' : 'Sicherung weitergegeben.');
      return true;
    } catch {
      setMessage('Die Sicherung konnte nicht erstellt werden.');
      return false;
    }
  }
  return { save, message };
}
