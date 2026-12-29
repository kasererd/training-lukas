import { expect, test } from 'vitest';
import { type Backup, backupFileName, createBackup, parseBackup } from '../../src/storage/backup.ts';
import { BASE, day, perfect, session } from './helpers.ts';

const backup = createBackup(
  {
    program: { ...BASE, nextSession: 6 },
    sessions: [perfect(session(), BASE), perfect(session({ sessionNumber: null, note: 'Notiz' }), BASE)],
    tests: [{ sessionId: null, type: 'start', round: 1, date: day(0).toISOString(), pullUps: 0, pushUps: 1, squats60s: 1, plankSeconds: 1 }],
    settings: { volume: 0.5 },
  },
  day(1),
);

const changed = (change: (data: any) => void) => {
  const data = structuredClone(backup) as Backup;
  change(data);
  return parseBackup(JSON.stringify(data));
};

test('a backup is read back unchanged', () => {
  expect(parseBackup(JSON.stringify(backup))).toEqual({ ok: true, backup });
});

test('file name with the local date', () => {
  expect(backupFileName(new Date(2026, 0, 5, 0, 30))).toBe('workout-backup-2026-01-05.json');
});

test('damaged files are rejected', () => {
  const damaged = { ok: false, error: 'damaged' };
  for (const text of ['', 'hello', 'null', '[]', '{}', JSON.stringify(backup).slice(0, -20)]) {
    expect(parseBackup(text), text.slice(0, 20)).toEqual(damaged);
  }
  expect(changed((d) => delete d.program)).toEqual(damaged);
  expect(changed((d) => { d.program.nextSession = 19; })).toEqual(damaged);
  expect(changed((d) => { d.program.levels['plank'] = 9; })).toEqual(damaged);
  expect(changed((d) => { d.sessions[0].sets[0].reps = -1; })).toEqual(damaged);
  expect(changed((d) => { d.sessions[0].sets[0].exerciseId = 'unknown'; })).toEqual(damaged);
  expect(changed((d) => { d.sessions[0].startedAt = 'yesterday'; })).toEqual(damaged);
  expect(changed((d) => { d.sessions[1].id = d.sessions[0].id; })).toEqual(damaged);
  expect(changed((d) => { d.surprise = 1; })).toEqual(damaged);
});

test('contradictory files are rejected', () => {
  const cases: Record<string, (d: any) => void> = {
    'A with an even number': (d) => { d.sessions[0].sessionNumber = 4; },
    'A without a number': (d) => { d.sessions[0].sessionNumber = null; },
    'C with a number': (d) => { d.sessions[1].sessionNumber = 5; },
    'short C': (d) => { d.sessions[1].mode = 'short'; },
    'set without a value': (d) => { delete d.sessions[0].sets[0].reps; },
    'seconds instead of reps': (d) => { delete d.sessions[0].sets[0].reps; d.sessions[0].sets[0].seconds = 5; },
    'one side only': (d) => { delete d.sessions[0].sets.find((s: any) => s.exerciseId === 'hip-bridge').repsLeft; },
    'same set twice': (d) => { d.sessions[0].sets.push(d.sessions[0].sets[0]); },
    'missing levels': (d) => { d.program.levels = {}; },
  };
  for (const [name, change] of Object.entries(cases)) {
    expect(changed(change), name).toEqual({ ok: false, error: 'damaged' });
  }
});

test('unknown versions are rejected', () => {
  expect(changed((d) => { d.schemaVersion = 99; })).toEqual({ ok: false, error: 'unknown-version' });
});
