import { useEffect, useMemo, useRef, useState } from 'react';
import { type AppSettings, type TestValues, readSettings } from '../logic/settings.ts';
import type { ProgramState, Session, TestResult } from '../logic/types.ts';
import { type Snapshot, loadAll, saveFinished, saveManualTest, saveProgram, saveSession, saveSettings } from './db.ts';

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
      /** Resolves to false when saving failed, so the screen can stay open. */
      async finish(session: Session, program: ProgramState, test?: TestResult): Promise<boolean> {
        const saved = await save(saveFinished(session, program, test));
        if (saved) await load();
        return saved;
      },
      async manualTest(test: TestResult, program: ProgramState): Promise<boolean> {
        const saved = await save(saveManualTest(test, program));
        if (saved) await load();
        return saved;
      },
    };
  }, []);

  useEffect(() => { void actions.load(); }, [actions]);

  const settings = useMemo(() => readSettings(data?.settings ?? {}), [data?.settings]);
  return { data, settings, error, actions };
}

export type StoreActions = ReturnType<typeof useStore>['actions'];
