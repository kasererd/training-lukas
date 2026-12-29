import { expect, test } from '@playwright/test';

test('starts completely without network and calls no other server', async ({ page, context }) => {
  const foreign: string[] = [];
  page.on('request', (r) => { if (new URL(r.url()).hostname !== 'localhost') foreign.push(r.url()); });
  await page.goto('./');
  // Wait until every file is stored on the device.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Rudern an den Ringen' })).toBeVisible();
  await page.getByRole('button', { name: 'Countdown starten' }).click();
  await expect(page.getByRole('timer')).toHaveText('9');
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

test('countdown: extend, skip, finish', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  const timer = page.getByRole('timer');
  await page.getByRole('button', { name: '90 s' }).click();
  await expect(timer).toHaveText('1:30');
  await page.getByRole('button', { name: 'Countdown starten' }).click();
  await page.getByRole('button', { name: '+15 s' }).click();
  // fastForward behaves like a phone that slept: timers fire at most once.
  await page.clock.fastForward(60_000);
  await expect(timer).toHaveText(/^4[45]$/);
  await page.getByRole('button', { name: 'Überspringen' }).click();
  await expect(timer).toHaveText('1:30');
  await page.getByRole('button', { name: '10 s' }).click();
  await page.getByRole('button', { name: 'Countdown starten' }).click();
  await page.clock.fastForward(11_000);
  await expect(timer).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Countdown starten' })).toBeVisible();
  await page.getByRole('button', { name: '45 s' }).click();
  await expect(timer).toHaveText('45');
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
  await page.goto('./');
  await page.getByRole('button', { name: 'Countdown starten' }).click();
  const starts = () => page.evaluate(() => (window as unknown as { starts: number[] }).starts);
  await expect.poll(async () => (await starts()).length).toBeGreaterThanOrEqual(5);
  const planned = (await starts()).slice(-5);
  [5, 7, 8, 9, 10].forEach((s, i) => expect(Math.abs(planned[i]! - s)).toBeLessThan(0.1));
});

test('planned tones follow +15 s, skipping and a sleeping phone', async ({ page }) => {
  await page.addInitScript(() => {
    const live = new Set<AudioNode>();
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
  await page.goto('./');
  const start = page.getByRole('button', { name: 'Countdown starten' });

  await start.click();
  await expect.poll(planned).toBe(5);
  await page.getByRole('button', { name: '+15 s' }).click();
  await expect.poll(planned).toBe(4); // no half-time tone any more
  await page.getByRole('button', { name: 'Überspringen' }).click();
  await expect.poll(planned).toBe(0);

  await start.click();
  await expect.poll(planned).toBe(5);
  await page.evaluate(() => (window as unknown as State).state.audio.suspend());
  await page.clock.fastForward(15_000);
  await expect(page.getByRole('timer')).toHaveText('0');
  await expect.poll(planned).toBe(0); // nothing left that could play late
});

test('animation moves, and shows two stills with reduced motion', async ({ page }) => {
  await page.goto('./');
  const torso = page.locator('[data-part=near-torso]');
  const before = await torso.getAttribute('d');
  await expect.poll(() => torso.getAttribute('d')).not.toBe(before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(torso).toHaveCount(2);
  const still = await torso.first().getAttribute('d');
  await page.waitForTimeout(1200);
  expect(await torso.first().getAttribute('d')).toBe(still);
});

for (const width of [360, 430]) {
  test(`layout at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto('./');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const time = page.getByRole('timer');
    expect(await time.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(72);
    for (const button of await page.getByRole('button').all()) {
      const box = (await button.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
    }
    const main = (await page.getByRole('button', { name: 'Countdown starten' }).boundingBox())!;
    expect(main.y).toBeGreaterThan(950 * (2 / 3));
  });
}
