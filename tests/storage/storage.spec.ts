import { type Page, expect, test } from '@playwright/test';

// The modules run in the page, so types come from the source and code from the server.
type Db = typeof import('../../src/storage/db.ts');
type BackupModule = typeof import('../../src/storage/backup.ts');
type Engine = typeof import('../../src/logic/program-engine.ts');

async function open(page: Page) {
  await page.goto('./');
  await page.evaluate(async () => {
    const load = (path: string) => import(/* @vite-ignore */ `/training-lukas/src/${path}`);
    Object.assign(window, {
      db: await load('storage/db.ts'),
      backup: await load('storage/backup.ts'),
      engine: await load('logic/program-engine.ts'),
    });
  });
}

declare global {
  interface Window {
    db: Db;
    backup: BackupModule;
    engine: Engine;
  }
}

const seed = (page: Page) =>
  page.evaluate(async () => {
    const { db, engine } = window;
    const program = { ...engine.createProgram({ pullUps: 0, pushUps: 0, plankSeconds: 0 }), nextSession: 5 };
    const now = new Date(2026, 0, 5, 12);
    const session = engine.createSession(program, { id: 'one', now, sessions: [] });
    session.sets.push({ exerciseId: 'ring-pull-up', level: 1, setIndex: 0, reps: 6, completedAt: now.toISOString() });
    await db.saveProgram(program);
    await db.saveSettings({ volume: 0.5 });
    await db.saveSession(session);
  });

test('an interrupted session can be continued after a restart', async ({ page }) => {
  await open(page);
  await seed(page);
  await page.close();
  const again = await page.context().newPage();
  await open(again);
  const found = await again.evaluate(async () => {
    const { sessions } = await window.db.loadAll();
    const active = window.db.findActive(sessions)!;
    return { id: active.id, sets: active.sets.length, next: window.engine.nextOpenSet(active) };
  });
  expect(found).toEqual({ id: 'one', sets: 1, next: { exerciseId: 'ring-pull-up', setIndex: 1 } });
});

test('finishing stores session, program and test together', async ({ page }) => {
  await open(page);
  await seed(page);
  const result = await page.evaluate(async () => {
    const { db, engine } = window;
    const program = { ...(await db.loadAll()).program!, nextSession: 18 };
    const session = engine.finishSession(engine.createSession(program, { id: 'test', now: new Date(), sessions: [] }), new Date(), true);
    const values = { pullUps: 1, pushUps: 2, squats60s: 3, plankSeconds: 4 };
    const result = { sessionId: 'test', type: 'final' as const, round: 1, date: session.startedAt, ...values };
    await db.saveFinished(session, program, result);
    await db.saveFinished(session, program, result); // A double tap must not store it twice.
    const all = await db.loadAll();
    return { next: all.program?.nextSession, tests: all.tests.length, active: db.findActive(all.sessions)?.id, count: all.sessions.length };
  });
  expect(result).toEqual({ next: 18, tests: 1, active: 'one', count: 2 });
});

test('a start test typed in by hand is stored without a session', async ({ page }) => {
  await open(page);
  const all = await page.evaluate(async () => {
    const { db, engine } = window;
    const values = { pullUps: 1, pushUps: 8, squats60s: 1, plankSeconds: 40 };
    const test = { sessionId: null, type: 'start' as const, round: 1, date: new Date().toISOString(), ...values };
    await db.saveManualTest({ ...test, pushUps: 1 }, engine.createProgram(values));
    await db.saveManualTest(test, engine.createProgram(values)); // Saving again replaces the first one.
    return db.loadAll();
  });
  expect(all.sessions).toEqual([]);
  expect(all.tests).toHaveLength(1);
  expect(all.tests).toMatchObject([{ sessionId: null, pushUps: 8 }]);
  expect(all.program).toMatchObject({ nextSession: 1, levels: { 'ring-pull-up': 4, 'side-plank': 2 } });
});

test('export, clear and import restore the same state', async ({ page }) => {
  await open(page);
  await seed(page);
  const { before, empty, after } = await page.evaluate(async () => {
    const { db, backup } = window;
    const before = await db.loadAll();
    const file = JSON.stringify(backup.createBackup(before, new Date()));
    await db.replaceAll({ program: undefined, sessions: [], tests: [], settings: {} });
    const empty = await db.loadAll();
    const read = backup.parseBackup(file);
    if (read.ok) await db.replaceAll(read.backup);
    return { before, empty, after: await db.loadAll() };
  });
  expect(empty.sessions).toEqual([]);
  expect(empty.program).toBeUndefined();
  expect(after).toEqual(before);
});

test('a failed import leaves the stored data untouched', async ({ page }) => {
  await open(page);
  await seed(page);
  const { before, after, failed, rejected } = await page.evaluate(async () => {
    const { db, backup } = window;
    const before = await db.loadAll();
    const rejected = [backup.parseBackup('{"schemaVersion":1}'), backup.parseBackup('{"schemaVersion":99}')];
    // Even if a broken record got this far, the transaction must roll back.
    const broken = { ...before, sessions: [...before.sessions, { round: 1 } as never] };
    const failed = await db.replaceAll(broken).then(() => false, () => true);
    return { before, after: await db.loadAll(), failed, rejected };
  });
  expect(rejected).toEqual([{ ok: false, error: 'damaged' }, { ok: false, error: 'unknown-version' }]);
  expect(failed).toBe(true);
  expect(after).toEqual(before);
});
