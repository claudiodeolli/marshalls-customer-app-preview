// Lock on the modals and open states the client has approved: reschedule and
// cancel confirmations, the time zone help, the booking choices, payment,
// teleconsulta, the attendance steps and the open side menu. Each state gets
// a photo and a style record, on mobile and desktop.
//
// When a registered request changes one of these on purpose, update with:
//   npx playwright test tests/e2e/trava-estados.spec.js --update-snapshots
// and cite the request ID in the commit (see pedidos/MODELO-COMMIT.md).
const { test, expect } = require('@playwright/test');
const { CLIENT_STATES, MOBILE_ONLY_STATES, SCREENSHOT_OPTIONS, VIEWPORTS, collectStyles } = require('./helpers/trava');

for (const [viewportName, viewportOptions] of Object.entries(VIEWPORTS)) {
  test.describe(viewportName, () => {
    test.use(viewportOptions);

    const states = viewportName === 'mobile' ? [...CLIENT_STATES, ...MOBILE_ONLY_STATES] : CLIENT_STATES;
    for (const state of states) {
      test(`${state.name} continua igual ao aprovado`, async ({ page }) => {
        await state.open(page);

        await expect(page).toHaveScreenshot(`${viewportName}-${state.name}.png`, SCREENSHOT_OPTIONS);
        expect(await collectStyles(page)).toMatchSnapshot(`${viewportName}-${state.name}-estilos.json`);
      });
    }
  });
}
