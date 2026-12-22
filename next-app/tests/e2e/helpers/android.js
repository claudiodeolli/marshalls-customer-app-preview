// A page as an Android phone draws it. Playwright's deviceScaleFactor does not
// round borders to whole screen dots like a real device, so the browser itself
// starts at the phone's pixel density (P-261222-W02).
const { test: base, chromium } = require('@playwright/test');

const ANDROID_PHONE = { width: 384, height: 740, density: 2.8125 };

const test = base.extend({
  androidBrowser: [
    async ({}, use) => {
      const browser = await chromium.launch({
        args: [
          `--force-device-scale-factor=${ANDROID_PHONE.density}`,
          `--window-size=${ANDROID_PHONE.width},${ANDROID_PHONE.height}`,
          // Phones float the scrollbar over the page; a computer reserves 10px.
          '--enable-features=OverlayScrollbar',
        ],
      });
      await use(browser);
      await browser.close();
    },
    { scope: 'worker' },
  ],
  page: async ({ androidBrowser, baseURL }, use) => {
    // The project's iPhone options cannot be combined with a real window size.
    const context = await androidBrowser.newContext({
      baseURL,
      viewport: null,
      deviceScaleFactor: undefined,
      isMobile: undefined,
    });
    await use(await context.newPage());
    await context.close();
  },
});

module.exports = { ANDROID_PHONE, test };
