import { type Page, expect } from '@playwright/test';

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
export const timer = (page: Page) => page.getByRole('timer');

/** First start: confirm the safety notes. */
export async function open(page: Page) {
  await page.goto('./');
  await button(page, 'Verstanden').click();
}

export async function enterStartTest(page: Page) {
  await button(page, 'Werte sind schon bekannt').click();
  await page.getByRole('spinbutton', { name: 'Liegestütze am Stück' }).fill('10');
  await button(page, 'Speichern').click();
  await expect(page.getByText('Einheit 1 von 18')).toBeVisible();
}

export async function skipWarmup(page: Page) {
  await button(page, 'Aufwärmen beenden').click();
}

/** One set on repetitions including the reserve question and the rest. */
export async function doRepsSet(page: Page) {
  await button(page, 'Satz fertig').click();
  const reserve = button(page, 'Reserve 2');
  await expect(page.getByRole('spinbutton').first()).toBeVisible();
  if (await reserve.isVisible()) await reserve.click();
  await button(page, /^(Überspringen|Zum Abschluss)$/).click();
}

type Stored = { program?: any; settings?: any; sessions: any[]; tests: any[] };

/** Reads the real database of the app. */
export const stored = (page: Page): Promise<Stored> =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('training');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const read = (request: IDBRequest) => new Promise<any>((resolve) => { request.onsuccess = () => resolve(request.result); });
    const tx = db.transaction(['sessions', 'tests', 'state']);
    const [sessions, tests, program, settings] = await Promise.all([
      read(tx.objectStore('sessions').getAll()), read(tx.objectStore('tests').getAll()),
      read(tx.objectStore('state').get('program')), read(tx.objectStore('state').get('settings')),
    ]);
    db.close();
    return { sessions, tests, program, settings };
  });

/** Puts program and sessions into the database of the opened app and restarts it. */
export async function seed(page: Page, data: { program?: object; sessions?: object[] }) {
  await page.evaluate(async ({ program, sessions = [] }) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('training');
      request.onsuccess = () => resolve(request.result);
    });
    const tx = db.transaction(['sessions', 'state'], 'readwrite');
    if (program) tx.objectStore('state').put(program, 'program');
    for (const session of sessions) tx.objectStore('sessions').put(session);
    await new Promise((resolve) => { tx.oncomplete = resolve; });
    db.close();
  }, data);
  await page.reload();
}
