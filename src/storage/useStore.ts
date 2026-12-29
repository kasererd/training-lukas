import { useEffect, useMemo, useRef, useState } from 'react';
import { type AppSettings, type TestValues, readSettings } from '../logic/settings.ts';
import type { ProgramState, Session, TestResult } from '../logic/types.ts';
import {
  type Snapshot, deleteSession, loadAll, replaceAll, saveCorrected, saveFinished, saveManualTest, saveProgram, saveSession, saveSettings,
} from './db.ts';

export type StoreError = 'load' | 'save' | undefined;

/** Holds everything in memory and writes every change to the database at once. */
export function useStore() {
  const [data, setData] = useState<Snapshot>();
  const [error, setError] = useState<StoreError>();
  // Several changes in one tap must build on each other, not on the last render.
  const latest = useRef<Snapshot>(undefined);

  const actions = useMemo(() => {
    const show = (next: Snapshot) => {
      latest.current = next;
      setData(next);
    };
    const load = () =>
      loadAll().then(
        (snapshot) => { show(snapshot); setError(undefined); },
        () => setError('load'),
      );
    const save = (write: Promise<void>) =>
      write.then(
        () => { setError(undefined); return true; },
        () => { setError('save'); return false; },
      );
    const current = () => latest.current!;
    const mergeSettings = (change: Record<string, unknown>) => {
      const settings = { ...current().settings, ...change };
      show({ ...current(), settings });
      void save(saveSettings(settings));
    };
    /** Writes first and shows the new state only when it is stored; false when that failed. */
    const saveAndLoad = async (write: Promise<void>): Promise<boolean> => {
      const saved = await save(write);
      if (saved) await load();
      return saved;
    };
    return {
      load,
      session(session: Session) {
        const others = current().sessions.filter((s) => s.id !== session.id);
        const sessions = [...others, session].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
        show({ ...current(), sessions });
        void save(saveSession(session));
      },
      program(program: ProgramState) {
        show({ ...current(), program });
        void save(saveProgram(program));
      },
      settings: (change: Partial<AppSettings>) => mergeSettings(change),
      testDraft: (sessionId: string, values: Partial<TestValues>) => mergeSettings({ testDraft: { sessionId, values } }),
      // These resolve to false when saving failed, so the screen can stay open.
      finish: (session: Session, program: ProgramState, test?: TestResult) => saveAndLoad(saveFinished(session, program, test)),
      manualTest: (test: TestResult, program: ProgramState) => saveAndLoad(saveManualTest(test, program)),
      correct: (session: Session, test?: TestResult) => saveAndLoad(saveCorrected(session, test)),
      removeSession: (id: string) => saveAndLoad(deleteSession(id)),
      replaceAll: (snapshot: Snapshot) => saveAndLoad(replaceAll(snapshot)),
    };
  }, []);

  useEffect(() => { void actions.load(); }, [actions]);

  const settings = useMemo(() => readSettings(data?.settings ?? {}), [data?.settings]);
  return { data, settings, error, actions };
}

export type StoreActions = ReturnType<typeof useStore>['actions'];
