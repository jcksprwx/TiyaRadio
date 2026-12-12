import { expect, test } from '@playwright/test';

const MOCK_STATIONS = [
  {
    stationuuid: '11111111-1111-1111-1111-111111111111',
    name: 'All India Radio FM Gold',
    url: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio005/playlist.m3u8',
    url_resolved: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio005/playlist.m3u8',
    tags: 'news,hindi',
    country: 'India',
    countrycode: 'IN',
    state: 'New Delhi',
    language: 'hindi',
    votes: 1420,
    codec: 'AAC',
    bitrate: 128,
    hls: 1,
    lastcheckok: 1,
    geo_lat: 28.6139,
    geo_long: 77.209,
  },
];

const MOCK_COUNTRIES = [
  { name: 'India', iso_3166_1: 'IN', stationcount: 150 },
  { name: 'United Kingdom', iso_3166_1: 'GB', stationcount: 400 },
];

test.describe('Tiya Radio user journeys', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/json/stations/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_STATIONS),
      }),
    );
    await page.route('**/json/countries**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_COUNTRIES),
      }),
    );
    await page.route('**/json/tags**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ name: 'news', stationcount: 500 }]),
      }),
    );
  });

  test('loads homepage, searches stations, favourites persist across reload, and switches language', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText('Tiya Radio').first()).toBeVisible();

    // Navigate to Explore
    await page.goto('/explore?q=India');
    await expect(page.getByText('All India Radio FM Gold').first()).toBeVisible();

    // Add to favourites
    const favBtn = page
      .getByRole('button', { name: /add to favourites/i })
      .first();
    await favBtn.click();

    // Reload and verify persistence on /favorites
    await page.goto('/favorites');
    await page.reload();
    await expect(page.getByText('All India Radio FM Gold')).toBeVisible();

    // Change language to Hindi on Settings
    await page.goto('/settings');
    await page.selectOption('#settings-lang', 'hi');
    await expect(page.getByText('सेटिंग्स').first()).toBeVisible();
  });
});
