// Lock on every client screen, whole page from top to bottom, on mobile and
// desktop. Two checks per screen:
//   - the full-page photo (what trava-visual.spec.js does only for the part
//     visible when the screen opens);
//   - the style record: rounding, colours, font, borders and heights of every
//     button, field, card and heading. A small change like a round button
//     turning square fails here even when the photo is within tolerance.
//
// When a registered request changes one of these on purpose, update with:
//   npx playwright test tests/e2e/trava-telas.spec.js --update-snapshots
// and cite the request ID in the commit (see pedidos/MODELO-COMMIT.md).
const { test, expect } = require('@playwright/test');
const {
  CLIENT_SCREENS,
  SCREENSHOT_OPTIONS,
  VIEWPORTS,
  collectStyles,
  fileName,
  openStableScreen,
} = require('./helpers/trava');

for (const [viewportName, viewportOptions] of Object.entries(VIEWPORTS)) {
  test.describe(viewportName, () => {
    test.use(viewportOptions);

    for (const route of CLIENT_SCREENS) {
      test(`${route} inteira continua igual à aprovada`, async ({ page }) => {
        await openStableScreen(page, route);

        await expect(page).toHaveScreenshot(`${fileName(viewportName, route)}-inteira.png`, {
          ...SCREENSHOT_OPTIONS,
          fullPage: true,
        });
        expect(await collectStyles(page)).toMatchSnapshot(`${fileName(viewportName, route)}-estilos.json`);
      });
    }
  });
}
