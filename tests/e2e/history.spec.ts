import fs from 'node:fs/promises';
import { type Page, expect, test } from '@playwright/test';
import { button, enterStartTest, open, seed, stored, trackTones } from './helpers.ts';

const DAY = 86_400_000;
/** Sessions on the last days, newest last; each with one set of push-ups. */
const past = (count: number, change: (i: number) => object = () => ({})) =>
  Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.now() - (count - i) * DAY).toISOString();
    return {
      id: `past-${i}`, round: 1, sessionNumber: 1, kind: 'A', mode: 'full', status: 'completed', reducedSets: false,
      startedAt: date, finishedAt: date, reserve: {},
      sets: [{ exerciseId: 'feet-elevated-push-up', level: i < 2 ? 1 : 2, setIndex: 0, reps: 8 + i, completedAt: date }],
      ...change(i),
    };
  });

async function prepare(page: Page, sessions: object[]) {
  await open(page);
  await enterStartTest(page);
  await seed(page, { sessions });
  await expect(page.getByRole('heading', { name: 'Training', exact: true })).toBeVisible();
}
const openTab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click();
const snapshot = async (page: Page) => {
  const { sessions, tests, program, settings } = await stored(page);
  return { sessions, tests, program, settings };
};

/** Creates a backup in the settings and returns the path of the file. */
async function backUp(page: Page): Promise<string> {
  const waiting = page.waitForEvent('download');
  await button(page, 'Sicherung erstellen').click();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/^workout-backup-\d{4}-\d{2}-\d{2}\.json$/);
  await expect.poll(async () => (await stored(page)).settings.lastBackupAt).toBeTruthy();
  return download.path();
}

async function deleteAll(page: Page) {
  await button(page, 'Alle Daten löschen').click();
  await button(page, 'Weiter').click();
  await button(page, 'Endgültig löschen').click();
  await expect(button(page, 'Verstanden')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  // The share menu belongs to the operating system; here the file is always downloaded.
  await page.addInitScript(() => Object.assign(navigator, { canShare: undefined }));
});

test('history: calendar, chart, best values; correcting and deleting a session updates them', async ({ page }) => {
  await prepare(page, past(4));
  await openTab(page, 'Verlauf');
  await expect(page.getByRole('img', { name: 'Verlauf Liegestütze' })).toBeVisible();
  await expect(page.getByText(/^11 Wdh\., Stufe 2/)).toBeVisible();
  const bests = page.locator('dl').filter({ hasText: 'Stufe 1:' });
  await expect(bests).toContainText('11 Wdh.');
  await expect(bests).toContainText('9 Wdh.');
  // A session may lie in the month before.
  if ((await page.getByRole('list', { name: 'Einheiten im Monat' }).getByRole('button').count()) === 0) await button(page, 'Voriger Monat').click();
  const newest = page.getByRole('list', { name: 'Einheiten im Monat' }).getByRole('button').first();
  await newest.click();
  await expect(button(page, 'Änderungen speichern')).toBeDisabled();
  await page.getByRole('spinbutton', { name: 'Satz 1' }).fill('15');
  await button(page, 'Änderungen speichern').click();
  await expect(bests).toContainText('15 Wdh.');
  await newest.click();
  await button(page, 'Einheit löschen').click();
  await button(page, 'Behalten').click();
  await button(page, 'Einheit löschen').click();
  await button(page, 'Löschen').click();
  await expect(bests).toContainText('10 Wdh.');
  await expect(bests).not.toContainText('15 Wdh.');
  expect((await stored(page)).sessions).toHaveLength(3);
});

test('deleting a test session removes its result as well', async ({ page }) => {
  await prepare(page, []);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('training');
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction(['sessions', 'tests'], 'readwrite');
    const date = new Date().toISOString();
    tx.objectStore('sessions').put({
      id: 'final', round: 1, sessionNumber: 18, kind: 'test', mode: 'full', status: 'completed', reducedSets: false,
      startedAt: date, finishedAt: date, sets: [], reserve: {},
    });
    tx.objectStore('tests').add({ sessionId: 'final', type: 'final', round: 1, date, pullUps: 1, pushUps: 21, squats60s: 1, plankSeconds: 1 });
    await new Promise((resolve) => { tx.oncomplete = resolve; });
    db.close();
  });
  await page.reload();
  await openTab(page, 'Verlauf');
  await expect(page.getByRole('row', { name: 'Liegestütze am Stück 10 21' })).toBeVisible();
  await page.getByRole('button', { name: /Abschlusstest/ }).click();
  await page.getByRole('spinbutton', { name: 'Liegestütze am Stück' }).fill('22');
  await button(page, 'Änderungen speichern').click();
  await expect(page.getByRole('row', { name: 'Liegestütze am Stück 10 22' })).toBeVisible();
  await page.getByRole('button', { name: /Abschlusstest/ }).click();
  await button(page, 'Einheit löschen').click();
  await button(page, 'Löschen').click();
  await expect(page.getByText('In diesem Monat gibt es keine Einheiten.')).toBeVisible();
  expect((await stored(page)).tests).toMatchObject([{ type: 'start' }]);
});

test('a note on an aborted start test creates no program', async ({ page }) => {
  await open(page);
  await button(page, 'Starttest starten').click();
  await button(page, 'Beenden').click();
  await button(page, 'Test abbrechen').click();
  await openTab(page, 'Verlauf');
  await page.getByRole('list', { name: 'Einheiten im Monat' }).getByRole('button').click();
  await page.getByLabel('Notiz').fill('Später');
  await button(page, 'Änderungen speichern').click();
  await openTab(page, 'Start');
  await expect(button(page, 'Starttest starten')).toBeVisible();
  const { program, sessions } = await stored(page);
  expect(program).toBeUndefined();
  expect(sessions).toMatchObject([{ status: 'aborted', note: 'Später' }]);
});

test('an active session is mentioned before everything is deleted', async ({ page }) => {
  await open(page);
  await button(page, 'Starttest starten').click();
  await expect.poll(async () => (await stored(page)).sessions.length).toBe(1);
  await page.reload();
  await openTab(page, 'Einstellungen');
  await button(page, 'Alle Daten löschen').click();
  await expect(page.getByRole('dialog')).toContainText('angefangene Einheit geht dabei verloren');
});

test('backup, delete everything, import: exactly the same state again', async ({ page }) => {
  await prepare(page, past(3, () => ({ note: 'Notiz' })));
  await openTab(page, 'Einstellungen');
  await page.getByText('Pausen je Übung').click();
  await button(page, 'Unterarmstütz: mehr').click();
  const file = await backUp(page);
  const before = await snapshot(page);
  expect(before.settings.rests).toEqual({ plank: 50 });

  await deleteAll(page);
  expect(await snapshot(page)).toEqual({ sessions: [], tests: [], program: undefined, settings: {} });

  await button(page, 'Verstanden').click();
  await expect(button(page, 'Starttest starten')).toBeVisible();
  await openTab(page, 'Einstellungen');
  await expect(button(page, 'Sicherung erstellen')).toBeDisabled();
  await page.getByLabel('Sicherung einspielen').setInputFiles(file);
  await expect(page.getByRole('dialog')).toContainText('enthält 3 Einheiten');
  await button(page, 'Ersetzen').click();
  await expect(page.getByText('Einheit 1 von 18')).toBeVisible();
  expect(await snapshot(page)).toEqual(before);
});

test('import: damaged files change nothing; the current state is saved before it is replaced', async ({ page }, info) => {
  await prepare(page, past(2));
  await openTab(page, 'Einstellungen');
  const file = await backUp(page);
  const before = await snapshot(page);
  const input = page.getByLabel('Sicherung einspielen');
  const content = JSON.parse(await fs.readFile(file, 'utf8'));
  for (const [name, text, message] of [
    ['damaged', '{"schemaVersion":1', 'keine gültige Sicherung'],
    ['foreign', JSON.stringify({ hello: 'world' }), 'keine gültige Sicherung'],
    ['newer', JSON.stringify({ ...content, schemaVersion: 99 }), 'anderen Version der App'],
  ] as const) {
    const path = info.outputPath(`${name}.json`);
    await fs.writeFile(path, text);
    await input.setInputFiles(path);
    await expect(page.getByRole('alert')).toContainText(message);
  }
  expect(await snapshot(page)).toEqual(before);

  const smaller = info.outputPath('smaller.json');
  await fs.writeFile(smaller, JSON.stringify({ ...content, sessions: content.sessions.slice(0, 1) }));
  await input.setInputFiles(smaller);
  await expect(page.getByRole('dialog')).toContainText('enthält 1 Einheit.');
  const waiting = page.waitForEvent('download');
  await button(page, 'Ersetzen').click();
  const copy = JSON.parse(await fs.readFile(await (await waiting).path(), 'utf8'));
  expect(copy.sessions).toHaveLength(2);
  await expect.poll(async () => (await stored(page)).sessions.length).toBe(1);
});

test('reminder after six sessions without a backup', async ({ page }) => {
  await prepare(page, past(5));
  await expect(page.getByText('Sicherung fällig')).toBeHidden();
  await seed(page, { sessions: past(6) });
  await expect(page.getByText('6 Einheiten sind noch in keiner Sicherung', { exact: false })).toBeVisible();
  const waiting = page.waitForEvent('download');
  await button(page, 'Jetzt sichern').click();
  await waiting;
  await expect(page.getByText('Sicherung fällig')).toBeHidden();
  await expect.poll(async () => (await stored(page)).settings.lastBackupAt).toBeTruthy();
  await page.reload();
  await expect(page.getByText('Einheit 1 von 18')).toBeVisible();
  await expect(page.getByText('Sicherung fällig')).toBeHidden();
});

test('own rest is used; tempo tones only when switched on', async ({ page }) => {
  const { planned } = await trackTones(page);
  await open(page);
  await enterStartTest(page);
  const { program } = await stored(page);
  await seed(page, { program: { ...program, nextSession: 2 } });
  await openTab(page, 'Einstellungen');
  await page.getByText('Pausen je Übung').click();
  await page.getByRole('spinbutton', { name: 'Pike-Liegestütz' }).fill('120');
  await page.getByRole('checkbox', { name: /Takttöne/ }).check();
  await expect.poll(async () => (await stored(page)).settings.tempoTones).toBe(true);
  await openTab(page, 'Start');
  await button(page, 'Starten').click();
  await button(page, 'Aufwärmen beenden').click();
  await button(page, 'Satz fertig').click();
  await expect(page.getByRole('timer')).toHaveText(/^(2:00|1:5\d)$/);
  for (let i = 0; i < 2; i++) await button(page, 'Übung überspringen').click();
  await expect(page.getByText(/Danach: Liegestütze, langsam/)).toBeVisible();
  await button(page, /^(Überspringen|Weiter)$/).click();
  await button(page, /^Takt starten/).click();
  await expect(button(page, 'Takt stoppen')).toBeVisible();
  await expect.poll(planned).toBeGreaterThan(20);
  await button(page, 'Takt stoppen').click();
  await expect.poll(planned).toBe(0);
  // Finishing the set replaces the tempo by the four tones of the rest.
  await button(page, /^Takt starten/).click();
  await expect.poll(planned).toBeGreaterThan(20);
  await button(page, 'Satz fertig').click();
  await expect.poll(planned).toBe(4);
});

for (const width of [360, 430]) {
  test(`layout of history and settings at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await prepare(page, past(8));
    const check = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await openTab(page, 'Verlauf');
    await expect(page.getByRole('img', { name: 'Verlauf Liegestütze' })).toBeVisible();
    await check();
    await openTab(page, 'Einstellungen');
    await page.getByText('Pausen je Übung').click();
    await expect(page.getByRole('spinbutton', { name: 'Unterarmstütz' })).toBeVisible();
    await check();
  });
}
