import { type Page, expect, test } from '@playwright/test';
import { button, doRepsSet, enterStartTest, open, seed, skipWarmup, stored, timer } from './helpers.ts';

const DAY = 86_400_000;
const NOW = new Date(2026, 0, 14, 12); // a Wednesday

/** Program at a given session with all levels at 1 except the given ones. */
async function openAt(page: Page, nextSession: number, levels = {}, sessions: object[] = []) {
  await page.clock.install({ time: NOW });
  await open(page);
  await enterStartTest(page);
  const { program } = await stored(page);
  await seed(page, { program: { ...program, nextSession, levels: { ...program.levels, ...levels } }, sessions });
}

const oldSession = (id: string, daysAgo: number, sessionNumber: number, sets: object[] = []) => {
  const startedAt = new Date(NOW.getTime() - daysAgo * DAY).toISOString();
  return {
    id, round: 1, sessionNumber, kind: sessionNumber === 18 ? 'test' : sessionNumber % 2 ? 'A' : 'B', mode: 'full', status: 'completed',
    reducedSets: false, startedAt, finishedAt: startedAt, reserve: {},
    sets: sets.map((set) => ({ completedAt: startedAt, ...set })),
  };
};

test('guided start test keeps its values after a restart and sets the levels', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await open(page);
  await button(page, 'Starttest starten').click();
  await expect(page.getByRole('heading', { name: 'Hampelmänner, leise' })).toBeVisible();
  await skipWarmup(page);
  await button(page, 'Fertig, Wert eintragen').click();
  await page.getByRole('spinbutton').fill('5');
  await expect(timer(page)).toHaveText('3:00');
  await button(page, 'Überspringen').click();
  await button(page, 'Fertig, Wert eintragen').click();
  await button(page, 'Anzahl: mehr').click();
  // Saving takes a moment; without waiting the reload could overtake it.
  await expect.poll(async () => (await stored(page)).settings.testDraft.values).toEqual({ pullUps: 5, pushUps: 1 });
  await page.reload();

  await button(page, 'Fortsetzen').click();
  await expect(page.getByRole('heading', { name: 'Kniebeugen in 60 s' })).toBeVisible();
  await button(page, 'Starten').click();
  await page.clock.runFor(10_500);
  await expect(page.getByText('Kniebeugen zählen')).toBeVisible();
  await page.clock.runFor(60_500);
  await page.getByRole('spinbutton').fill('12');
  await button(page, 'Überspringen').click();
  await button(page, 'Starten').click();
  await button(page, 'Sofort beginnen').click();
  await page.clock.runFor(41_000);
  await button(page, 'Fertig').click();
  await expect(page.getByRole('heading', { name: 'Ergebnis prüfen' })).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: 'Unterarmstütz in Sekunden' })).toHaveValue(/^4[12]$/);
  await button(page, 'Speichern').click();
  await expect(page.getByText('Einheit 1 von 18')).toBeVisible();
  const { tests, program, sessions } = await stored(page);
  expect(tests).toMatchObject([{ type: 'start', pullUps: 5, pushUps: 1, squats60s: 12, sessionId: sessions[0].id }]);
  expect(program.levels).toMatchObject({ 'ring-pull-up': 5, 'feet-elevated-push-up': 1, 'side-plank': 2 });
  expect(sessions).toMatchObject([{ kind: 'test', status: 'completed' }]);
});

test('an aborted start test leaves no program behind', async ({ page }) => {
  await open(page);
  await button(page, 'Starttest starten').click();
  await button(page, 'Beenden').click();
  await button(page, 'Test abbrechen').click();
  await expect(button(page, 'Starttest starten')).toBeVisible();
  const { program, sessions } = await stored(page);
  expect(program).toBeUndefined();
  expect(sessions).toMatchObject([{ status: 'aborted' }]);
});

test('warm-up runs by itself', async ({ page }) => {
  await openAt(page, 1);
  await button(page, 'Starten').click();
  await expect(page.getByText('Gleich geht es los')).toBeVisible();
  await page.clock.runFor(5_200);
  await expect(timer(page)).toHaveText(/^4[45]$/);
  await page.clock.runFor(45_200);
  await expect(page.getByText('Station 2 von 6')).toBeVisible();
  for (let i = 0; i < 5; i++) await button(page, 'Station überspringen').click();
  await expect(button(page, 'Satz fertig')).toBeVisible();
});

test('rest runs while typing, survives a sleeping phone, and can be extended', async ({ page }) => {
  await openAt(page, 1);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  await button(page, 'Satz fertig').click();
  await expect(timer(page)).toHaveText(/^1:(30|29)$/);
  await button(page, 'Wdh.: mehr').click();
  await button(page, '+15 s').click();
  // fastForward behaves like a phone that slept: timers fire at most once.
  await page.clock.fastForward(60_000);
  await expect(timer(page)).toHaveText(/^4[345]$/);
  await page.clock.fastForward(60_000);
  await expect(page.getByText('Pause vorbei')).toBeVisible();
  await button(page, 'Weiter').click();
  await expect(page.getByText('Satz 2 von 2')).toBeVisible();
  expect((await stored(page)).sessions.at(-1).sets).toMatchObject([{ exerciseId: 'ring-pull-up', reps: 7 }]);
});

test('closing the app: continue at the next set, back button asks first', async ({ page }) => {
  await openAt(page, 1);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  await doRepsSet(page);
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeVisible();
  await button(page, 'Weiter trainieren').click();
  await expect(page.getByText('Satz 2 von 2')).toBeVisible();
  await page.reload();
  await button(page, 'Fortsetzen').click();
  // The last set can still be corrected.
  await button(page, 'Wdh.: mehr').click();
  await button(page, 'Weiter').click();
  await expect(page.getByText('Satz 2 von 2')).toBeVisible();
  await button(page, 'Letzten Satz ändern').click();
  await expect(page.getByRole('spinbutton')).toHaveValue('7');
  await button(page, 'Weiter').click();
  await page.goBack();
  await button(page, 'Später fortsetzen').click();
  await expect(button(page, 'Fortsetzen')).toBeVisible();
});

test('ended early: does not count and stays open', async ({ page }) => {
  await openAt(page, 1);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  await doRepsSet(page);
  await button(page, 'Beenden').click();
  await button(page, 'Einheit beenden').click();
  await expect(page.getByRole('heading', { name: 'Vorzeitig beendet' })).toBeVisible();
  await button(page, 'Fertig').click();
  await expect(page.getByText('Einheit 1 von 18')).toBeVisible();
  expect((await stored(page)).sessions.at(-1).status).toBe('aborted');
});

test('exercise on time: lead, weaker side first, other side, held time', async ({ page }) => {
  await openAt(page, 6);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  for (let i = 0; i < 4; i++) await button(page, 'Übung überspringen').click();
  await expect(page.getByRole('heading', { name: 'Seitstütz' })).toBeVisible();
  await button(page, 'Satz starten').click();
  await expect(page.getByText('Links: Position einnehmen')).toBeVisible();
  await page.clock.runFor(10_200);
  await expect(page.getByText('Links: Halten')).toBeVisible();
  await page.clock.runFor(40_200);
  await expect(page.getByText('Rechts: Position einnehmen')).toBeVisible();
  // Nothing is stored before both sides are done.
  expect((await stored(page)).sessions.at(-1).sets).toEqual([]);
  await button(page, 'Sofort beginnen').click();
  await page.clock.runFor(20_500);
  await button(page, 'Fertig').click();
  await expect(page.getByRole('spinbutton', { name: 'Links' })).toHaveValue('40');
  const [set] = (await stored(page)).sessions.at(-1).sets;
  expect(set.secondsLeft).toBe(40);
  expect(set.secondsRight).toBeGreaterThanOrEqual(20);
  expect(set.secondsRight).toBeLessThanOrEqual(21);
});

test('level suggestion with hint, new best, accepting changes the level', async ({ page }) => {
  const last = [0, 1, 2].map((setIndex) => ({ exerciseId: 'bulgarian-split-squat', level: 1, setIndex, repsLeft: 11, repsRight: 11 }));
  await openAt(page, 6, {}, [oldSession('old', 4, 4, last)]);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  for (let i = 0; i < 3; i++) await doRepsSet(page);
  await button(page, 'Übung überspringen').click();
  await doRepsSet(page);
  await button(page, 'Übung überspringen').click();
  await expect(page.getByText('Letztes Mal: 11/11, 11/11, 11/11')).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await button(page, 'Satz fertig').click();
    await button(page, 'Links: mehr').click();
    await button(page, 'Rechts: mehr').click();
    if (i === 2) await button(page, 'Reserve 1').click();
    await button(page, 'Überspringen').click();
  }
  await button(page, 'Beenden').click();
  await button(page, 'Einheit beenden').click();
  await expect(page.getByText('Bulgarische Kniebeuge, Stufe 1: 12')).toBeVisible();
  await expect(page.getByText('Nur annehmen, wenn der vordere Fuß auf beiden Seiten ruhig steht.')).toBeVisible();
  await button(page, 'Annehmen').click();
  await expect(page.getByText('Gilt ab der nächsten Einheit')).toBeVisible();
  await button(page, 'Fertig').click();
  await expect(page.getByText('Einheit 7 von 18')).toBeVisible();
  const { program } = await stored(page);
  expect(program).toMatchObject({ nextSession: 7, levels: { 'bulgarian-split-squat': 2 } });
});

test('closed during the last rest of an exercise: the reserve question comes back', async ({ page }) => {
  await openAt(page, 1);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  await doRepsSet(page);
  await button(page, 'Satz fertig').click();
  await expect.poll(async () => (await stored(page)).sessions.at(-1).sets.length).toBe(2);
  await page.reload();
  await button(page, 'Fortsetzen').click();
  await button(page, 'Reserve 1').click();
  await button(page, 'Weiter').click();
  await expect(page.getByRole('heading', { name: 'Liegestütze' })).toBeVisible();
  expect((await stored(page)).sessions.at(-1).reserve).toEqual({ 'ring-pull-up': 1 });
});

test('more weight: accepted once even if the app is closed before the end; the note is kept', async ({ page }) => {
  await openAt(page, 6);
  const { program } = await stored(page);
  const at = NOW.toISOString();
  const sets = [
    ...[0, 1, 2].map((setIndex) => ({ exerciseId: 'bulgarian-split-squat', level: 5, setIndex, repsLeft: 12, repsRight: 12, extraLoadKg: 10 })),
    { exerciseId: 'pike-push-up', level: 1, setIndex: 0, reps: 6 }, { exerciseId: 'slow-push-up', level: 1, setIndex: 0, reps: 8 },
  ].map((set) => ({ ...set, completedAt: at }));
  await seed(page, {
    program: { ...program, levels: { ...program.levels, 'bulgarian-split-squat': 5 }, extraLoadKg: { 'bulgarian-split-squat': 10 } },
    sessions: [{ ...oldSession('open', 0, 6), status: 'active', sets, reserve: { 'bulgarian-split-squat': 2 } }],
  });
  const toSummary = async () => {
    await button(page, 'Fortsetzen').click();
    await button(page, 'Beenden').click();
    await button(page, 'Einheit beenden').click();
  };
  await toSummary();
  await page.getByRole('textbox').fill('Notiz');
  await button(page, 'Annehmen').click();
  await expect.poll(async () => (await stored(page)).sessions.at(-1).note).toBe('Notiz');
  await page.reload();
  await toSummary();
  await expect(page.getByRole('textbox')).toHaveValue('Notiz');
  await expect(page.getByText(/12,5 kg/)).toBeVisible();
  await button(page, 'Annehmen').click();
  await button(page, 'Fertig').click();
  await expect(page.getByText('Einheit 7 von 18')).toBeVisible();
  expect((await stored(page)).program.extraLoadKg).toEqual({ 'bulgarian-split-squat': 12.5 });
});

test('level can be changed during training, the rest announces rebuilding', async ({ page }) => {
  await openAt(page, 1, { 'ring-pull-up': 2, 'feet-elevated-push-up': 1 });
  await button(page, 'Starten').click();
  await skipWarmup(page);
  await button(page, 'Stufe ändern').click();
  await page.getByRole('dialog').getByRole('button', { name: /Ringe tief/ }).click();
  await button(page, 'Fertig').click();
  await expect(page.getByText('Stufe 1: Ringe tief')).toBeVisible();
  await doRepsSet(page);
  await button(page, 'Satz fertig').click();
  await expect(page.getByText('Umbau: Box 40 cm')).toBeVisible();
  expect((await stored(page)).sessions.at(-1).sets).toMatchObject([{ level: 1 }, { level: 1 }]);
});

test('short version: 60 s warm-up, three exercises, counts for the program', async ({ page }) => {
  await openAt(page, 5);
  await button(page, /^Kurzversion/).click();
  await page.clock.runFor(5_200);
  await expect(timer(page)).toHaveText(/^(1:00|59)$/);
  await button(page, 'Station überspringen').click();
  for (let i = 0; i < 6; i++) await doRepsSet(page);
  await button(page, 'Fertig').click();
  await expect(page.getByText('Einheit 6 von 18')).toBeVisible();
});

test('session C: no warm-up, counts for the week only', async ({ page }) => {
  await openAt(page, 5);
  await button(page, 'Einheit C starten').click();
  await expect(page.getByRole('heading', { name: 'Handrücken heben, langsam senken' })).toBeVisible();
  for (let i = 0; i < 6; i++) await doRepsSet(page);
  await button(page, 'Beenden').click();
  await button(page, 'Einheit beenden').click();
  await button(page, 'Fertig').click();
  await expect(page.getByText('Einheit 5 von 18')).toBeVisible();
  await expect(page.getByLabel('C erledigt')).toHaveCount(1);
  await expect(page.getByText(/schon trainiert/)).toHaveCount(0);
});

test('hints after training yesterday and after a long break', async ({ page }) => {
  await openAt(page, 5, { 'ring-row': 3 }, [oldSession('old', 1, 4)]);
  await expect(page.getByText('Du hast gestern schon trainiert.')).toBeVisible();
  await seed(page, { sessions: [oldSession('old', 21, 4)] });
  await expect(page.getByText('Nach 21 Tagen Pause')).toBeVisible();
  await button(page, 'Ja, leichter').click();
  await expect(button(page, 'Ja, leichter')).toHaveCount(0);
  expect((await stored(page)).program.levels['ring-row']).toBe(2);
});

test('final test compares with the start, then a new round begins at 4', async ({ page }) => {
  await openAt(page, 18);
  await expect(button(page, /^Kurzversion/)).toHaveCount(0);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  await button(page, 'Fertig, Wert eintragen').click();
  await button(page, 'Überspringen').click();
  await button(page, 'Fertig, Wert eintragen').click();
  await page.getByRole('spinbutton').fill('15');
  await button(page, 'Überspringen').click();
  await button(page, 'Wert eintragen').click();
  await button(page, 'Überspringen').click();
  await button(page, 'Wert eintragen').click();
  await expect(page.getByRole('row', { name: 'Liegestütze am Stück 10 15' })).toBeVisible();
  await button(page, 'Speichern').click();
  await expect(page.getByRole('heading', { name: 'Runde 1 geschafft' })).toBeVisible();
  await button(page, 'Neue Runde beginnen').click();
  await expect(page.getByText('Einheit 4 von 18')).toBeVisible();
  expect((await stored(page)).program).toMatchObject({ round: 2, nextSession: 4 });
});
