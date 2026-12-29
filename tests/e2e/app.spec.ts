import { type Page, expect, test } from '@playwright/test';
import { button, doRepsSet, enterStartTest, open, skipWarmup, stored, timer } from './helpers.ts';

test('complete session without network, nothing is sent to other servers', async ({ page, context }) => {
  const foreign: string[] = [];
  page.on('request', (r) => { if (new URL(r.url()).hostname !== 'localhost') foreign.push(r.url()); });
  await page.goto('./');
  // Wait until every file is stored on the device.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await context.setOffline(true);
  await page.reload();
  await button(page, 'Verstanden').click();
  await enterStartTest(page);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  // Phase 1: six exercises with two sets, wrists with one.
  for (let i = 0; i < 13; i++) await doRepsSet(page);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await page.getByRole('textbox').fill('Band kurz gefasst');
  await button(page, 'Fertig').click();
  await expect(page.getByText('Einheit 2 von 18')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Einheit 2 von 18')).toBeVisible();
  await expect(page.getByLabel('A/B erledigt')).toHaveCount(1);
  const { sessions, program } = await stored(page);
  expect(sessions).toMatchObject([{ status: 'completed', kind: 'A', note: 'Band kurz gefasst' }]);
  expect(sessions[0].sets).toHaveLength(13);
  expect(Object.keys(sessions[0].reserve)).toHaveLength(7);
  expect(program.nextSession).toBe(2);
  expect(foreign).toEqual([]);
});

test('manifest makes the app installable', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifest = await (await request.get(new URL(href!, page.url()).href)).json();
  expect(manifest).toMatchObject({ start_url: '/training-lukas/', scope: '/training-lukas/', display: 'standalone' });
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, page.url()).href);
    expect(response.headers()['content-type']).toBe('image/png');
  }
});

test('tones are planned on the audio clock', async ({ page }) => {
  await page.addInitScript(() => {
    // Wall-clock time of each planned tone relative to the tap: starting audio may take
    // a moment, but the tones must still match the countdown.
    const starts: number[] = [];
    let tapped = 0;
    Object.assign(window, { starts });
    window.addEventListener('click', () => { tapped = Date.now(); }, true);
    const original = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when = 0) {
      starts.push((Date.now() - tapped) / 1000 + when - this.context.currentTime);
      original.call(this, when);
    };
  });
  await open(page);
  await button(page, 'Einstellungen').click();
  await button(page, 'Ton testen (10 s)').click();
  const starts = () => page.evaluate(() => (window as unknown as { starts: number[] }).starts);
  await expect.poll(async () => (await starts()).length).toBeGreaterThanOrEqual(5);
  const planned = (await starts()).slice(-5);
  [5, 7, 8, 9, 10].forEach((s, i) => expect(Math.abs(planned[i]! - s)).toBeLessThan(0.1));
});

test('planned tones follow the rest: no half-time tone, skipping and a silent audio clock', async ({ page }) => {
  await page.addInitScript(() => {
    const live = new Set<AudioNode>();
    navigator.vibrate = () => { Object.assign(window, { vibrated: true }); return true; };
    const state = { live, audio: undefined as AudioContext | undefined };
    Object.assign(window, { state });
    const { start, disconnect } = OscillatorNode.prototype;
    OscillatorNode.prototype.start = function (when) {
      state.audio = this.context as AudioContext;
      live.add(this);
      start.call(this, when);
    };
    OscillatorNode.prototype.disconnect = function (this: OscillatorNode) {
      live.delete(this);
      (disconnect as () => void).call(this);
    } as typeof disconnect;
  });
  type State = { state: { live: Set<AudioNode>; audio: AudioContext } };
  const planned = () => page.evaluate(() => (window as unknown as State).state.live.size);
  await page.clock.install();
  await open(page);
  await button(page, 'Einstellungen').click();
  await page.getByRole('checkbox', { name: 'Vibration am Ende' }).check();
  await page.getByRole('navigation').getByRole('button', { name: 'Start' }).click();
  await enterStartTest(page);
  await button(page, 'Starten').click();
  await skipWarmup(page);
  await expect.poll(planned).toBe(0);
  await button(page, 'Satz fertig').click();
  await expect.poll(planned).toBe(4);
  await button(page, 'Überspringen').click();
  await expect.poll(planned).toBe(0);

  await button(page, 'Satz fertig').click();
  await expect.poll(planned).toBe(4);
  // E.g. a phone call: the time is up on time, but the audio clock stands still.
  await page.evaluate(() => (window as unknown as State).state.audio.suspend());
  await page.clock.runFor(90_500);
  await expect(page.getByText('Pause vorbei')).toBeVisible();
  await expect.poll(planned).toBe(0);
  expect(await page.evaluate(() => 'vibrated' in window)).toBe(true); // vibration replaces the missing tone
});

test('animation moves, and shows two stills with reduced motion', async ({ page }) => {
  await open(page);
  await button(page, 'Übungen').click();
  await button(page, /^Rudern an den Ringen/).click();
  const torso = page.locator('[data-part=near-torso]');
  const before = await torso.getAttribute('d');
  await expect.poll(() => torso.getAttribute('d')).not.toBe(before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(torso).toHaveCount(2);
  const still = await torso.first().getAttribute('d');
  await page.waitForTimeout(1200);
  expect(await torso.first().getAttribute('d')).toBe(still);
});

test('warm-up animation keeps running while the countdown updates every second', async ({ page }) => {
  await open(page);
  await enterStartTest(page);
  await button(page, 'Starten').click();
  for (let i = 0; i < 2; i++) await button(page, 'Station überspringen').click();
  await expect(page.getByRole('heading', { name: 'Katze-Kuh' })).toBeVisible();
  // One cycle takes 5.6 s. Restarted every second, the head would hardly leave its first position.
  const head = page.locator('[data-part=head]');
  const heights: number[] = [];
  for (let i = 0; i < 20; i++) {
    heights.push(await head.evaluate((path) => (path as SVGGraphicsElement).getBBox().y));
    await page.waitForTimeout(200);
  }
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(5);
});

async function checkLayout(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  for (const element of await page.getByRole('button').all()) {
    const box = (await element.boundingBox())!;
    expect(Math.min(box.width, box.height), await element.innerText()).toBeGreaterThanOrEqual(48);
  }
}

for (const width of [360, 430]) {
  test(`layout at ${width} px`, async ({ page }) => {
    const fontSize = (role: 'timer' | 'spinbutton') =>
      page.getByRole(role).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    const inLowerThird = async (name: string) =>
      expect((await button(page, name).boundingBox())!.y).toBeGreaterThan(950 * (2 / 3));
    await page.setViewportSize({ width, height: 950 });
    await open(page);
    await checkLayout(page, width);
    await enterStartTest(page);
    await checkLayout(page, width);
    await button(page, 'Übungen ansehen').click();
    await checkLayout(page, width);
    await inLowerThird('Starten');
    await button(page, 'Starten').click();
    await expect(timer(page)).toBeVisible();
    await checkLayout(page, width);
    await skipWarmup(page);
    await checkLayout(page, width);
    await inLowerThird('Satz fertig');
    await button(page, 'Satz fertig').click();
    await expect(timer(page)).toBeVisible();
    await checkLayout(page, width);
    expect(await fontSize('timer')).toBeGreaterThanOrEqual(72);
    expect(await fontSize('spinbutton')).toBeGreaterThanOrEqual(72);
  });
}
